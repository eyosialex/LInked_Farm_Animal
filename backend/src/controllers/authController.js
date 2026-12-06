const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const { prisma } = require('../db');

const JWT_SECRET  = process.env.JWT_SECRET || 'fallback_secret_for_dev_only';
const SALT_ROUNDS = 12;

const safeUserSelect = {
  id: true,
  full_name: true,
  email: true,
  phone_number: true,
  role: true,
  is_active: true,
  created_at: true,
};

// POST /api/auth/register
exports.register = async (req, res) => {
  const { full_name, email, phone_number, password, role } = req.body;
  if (!full_name || !email || !phone_number || !password) {
    return res.status(400).json({ error: 'full_name, email, phone_number and password are required.' });
  }

  const allowed  = ['farmer', 'advisor', 'seller', 'worker'];
  const userRole = allowed.includes(role) ? role : 'farmer';

  try {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          full_name: full_name.trim(),
          email: email.toLowerCase().trim(),
          phone_number: phone_number.trim(),
          password_hash: hash,
          role: userRole,
        },
        select: safeUserSelect,
      });
      if (userRole === 'farmer')  await tx.farmer.create({ data: { user_id: user.id } });
      if (userRole === 'advisor') await tx.advisor.create({ data: { user_id: user.id } });
      if (userRole === 'seller')  await tx.seller.create({ data: { user_id: user.id } });
      return user;
    });

    const token = jwt.sign({ id: newUser.id, role: newUser.role }, JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ message: 'Registration successful.', token, user: newUser });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Email or phone number already in use.' });
    }
    console.error('register:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  try {
    const user = await prisma.user.findFirst({
      where: { email: email.toLowerCase().trim(), is_active: true },
    });
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
    res.json({
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        phone_number: user.phone_number,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('login:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// GET /api/auth/me
exports.getMe = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: safeUserSelect,
    });
    if (!user) return res.status(404).json({ error: 'User not found.' });

    let profile = null;
    if (user.role === 'farmer')  profile = await prisma.farmer.findUnique({ where: { user_id: user.id } });
    if (user.role === 'advisor') profile = await prisma.advisor.findUnique({ where: { user_id: user.id } });
    if (user.role === 'seller')  profile = await prisma.seller.findUnique({ where: { user_id: user.id } });

    res.json({ user, profile });
  } catch (err) {
    console.error('getMe:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

// PATCH /api/auth/me
exports.updateMe = async (req, res) => {
  const { full_name, phone_number } = req.body;
  const data = {};
  if (full_name)    data.full_name    = full_name;
  if (phone_number) data.phone_number = phone_number;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields to update.' });
  try {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: { id: true, full_name: true, email: true, phone_number: true, role: true },
    });
    res.json({ user });
  } catch (err) {
    if (err.code === 'P2002') return res.status(409).json({ error: 'Phone number already in use.' });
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
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { password_hash: true },
    });
    if (!user || !(await bcrypt.compare(current_password, user.password_hash))) {
      return res.status(401).json({ error: 'Current password incorrect.' });
    }
    const hash = await bcrypt.hash(new_password, SALT_ROUNDS);
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password_hash: hash },
    });
    res.json({ message: 'Password updated.' });
  } catch (err) {
    console.error('changePassword:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};
