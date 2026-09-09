const bcrypt = require('bcrypt');
const jwt    = require('jsonwebtoken');
const db     = require('../db');

const JWT_SECRET  = process.env.JWT_SECRET || 'fallback_secret';
const SALT_ROUNDS = 12;

// ── helpers ──────────────────────────────────────────────────
const findById = async (id) => {
  const r = await db.query('SELECT * FROM users WHERE id = ?', [id]);
  return r.rows[0] || null;
};

// POST /api/auth/register
exports.register = async (req, res) => {
  const { full_name, email, phone_number, password, role } = req.body;
  if (!full_name || !email || !phone_number || !password)
    return res.status(400).json({ error: 'full_name, email, phone_number and password are required.' });

  const allowed  = ['farmer', 'advisor', 'seller', 'worker'];
  const userRole = allowed.includes(role) ? role : 'farmer';

  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const ins  = await db.query(
      'INSERT INTO users (full_name, email, phone_number, password_hash, role) VALUES (?,?,?,?,?)',
      [full_name, email.toLowerCase().trim(), phone_number.trim(), hash, userRole]
    );
    const newUser = await findById(ins.insertId);

    if (userRole === 'farmer')  await db.query('INSERT INTO farmers (user_id) VALUES (?)', [newUser.id]);
    if (userRole === 'advisor') await db.query('INSERT INTO advisors (user_id) VALUES (?)', [newUser.id]);
    if (userRole === 'seller')  await db.query('INSERT INTO sellers (user_id) VALUES (?)', [newUser.id]);

    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ message: 'Registration successful.', token, user: newUser });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Email or phone number already in use.' });
    console.error('register:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });
  try {
    const r    = await db.query('SELECT * FROM users WHERE email = ? AND is_active = 1', [email.toLowerCase().trim()]);
    const user = r.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Invalid credentials.' });

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ message: 'Login successful.', token, user: { id: user.id, full_name: user.full_name, email: user.email, phone_number: user.phone_number, role: user.role } });
  } catch (err) {
    console.error('login:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const r    = await db.query('SELECT id, full_name, email, phone_number, role, is_active, created_at FROM users WHERE id = ?', [req.user.id]);
    const user = r.rows[0];
    if (!user) return res.status(404).json({ error: 'User not found.' });

    let profile = null;
    if (user.role === 'farmer')  { const p = await db.query('SELECT * FROM farmers WHERE user_id = ?', [user.id]); profile = p.rows[0] || null; }
    if (user.role === 'advisor') { const p = await db.query('SELECT * FROM advisors WHERE user_id = ?', [user.id]); profile = p.rows[0] || null; }
    if (user.role === 'seller')  { const p = await db.query('SELECT * FROM sellers WHERE user_id = ?', [user.id]); profile = p.rows[0] || null; }

    res.json({ user, profile });
  } catch (err) {
    console.error('getMe:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// PATCH /api/auth/me
exports.updateMe = async (req, res) => {
  const { full_name, phone_number } = req.body;
  const fields = []; const values = [];
  if (full_name)    { fields.push('full_name = ?');    values.push(full_name); }
  if (phone_number) { fields.push('phone_number = ?'); values.push(phone_number); }
  if (!fields.length) return res.status(400).json({ error: 'No fields to update.' });
  fields.push('updated_at = NOW()');
  values.push(req.user.id);
  try {
    await db.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
    const r = await db.query('SELECT id, full_name, email, phone_number, role FROM users WHERE id = ?', [req.user.id]);
    res.json({ user: r.rows[0] });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Phone number already in use.' });
    console.error('updateMe:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// POST /api/auth/change-password
exports.changePassword = async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!current_password || !new_password) return res.status(400).json({ error: 'Both passwords required.' });
  if (new_password.length < 6) return res.status(400).json({ error: 'Min 6 characters.' });
  try {
    const r    = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    const user = r.rows[0];
    if (!(await bcrypt.compare(current_password, user.password_hash)))
      return res.status(401).json({ error: 'Current password incorrect.' });
    const hash = await bcrypt.hash(new_password, SALT_ROUNDS);
    await db.query('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated.' });
  } catch (err) {
    console.error('changePassword:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};
