const db = require('../db');

exports.getUsers = async (req, res) => {
  try {
    let sql = 'SELECT id, full_name, email, phone_number, role, is_active, created_at FROM users WHERE 1=1';
    const vals = [];
    if (req.query.role)   { sql += ' AND role = ?'; vals.push(req.query.role); }
    if (req.query.search) { sql += ' AND (full_name LIKE ? OR email LIKE ?)'; vals.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    sql += ' ORDER BY created_at DESC';
    const r = await db.query(sql, vals);
    res.json({ users: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.setUserStatus = async (req, res) => {
  const { is_active } = req.body;
  if (is_active === undefined) return res.status(400).json({ error: 'is_active required.' });
  try {
    await db.query('UPDATE users SET is_active = ?, updated_at = NOW() WHERE id = ?', [is_active ? 1 : 0, req.params.id]);
    const r = await db.query('SELECT id, full_name, email, role, is_active FROM users WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'User not found.' });
    res.json({ user: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.verifyAdvisor = async (req, res) => {
  const { is_verified } = req.body;
  if (is_verified === undefined) return res.status(400).json({ error: 'is_verified required.' });
  try {
    await db.query('UPDATE advisors SET is_verified = ?, updated_at = NOW() WHERE id = ?', [is_verified ? 1 : 0, req.params.id]);
    const r = await db.query('SELECT * FROM advisors WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Advisor not found.' });
    res.json({ advisor: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.verifySeller = async (req, res) => {
  const { is_verified } = req.body;
  if (is_verified === undefined) return res.status(400).json({ error: 'is_verified required.' });
  try {
    await db.query('UPDATE sellers SET is_verified = ?, updated_at = NOW() WHERE id = ?', [is_verified ? 1 : 0, req.params.id]);
    const r = await db.query('SELECT * FROM sellers WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Seller not found.' });
    res.json({ seller: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.moderateReview = async (req, res) => {
  const { is_moderated } = req.body;
  if (is_moderated === undefined) return res.status(400).json({ error: 'is_moderated required.' });
  try {
    await db.query('UPDATE advisor_reviews SET is_moderated = ? WHERE id = ?', [is_moderated ? 1 : 0, req.params.id]);
    const r = await db.query('SELECT * FROM advisor_reviews WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Review not found.' });
    res.json({ review: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getStats = async (req, res) => {
  try {
    const [u,f,a,an,b,o,j,l] = await Promise.all([
      db.query('SELECT COUNT(*) AS cnt FROM users'),
      db.query('SELECT COUNT(*) AS cnt FROM farmers'),
      db.query('SELECT COUNT(*) AS cnt FROM advisors WHERE is_verified = 1'),
      db.query("SELECT COUNT(*) AS cnt FROM animals WHERE status = 'active'"),
      db.query('SELECT COUNT(*) AS cnt FROM advisor_bookings'),
      db.query('SELECT COUNT(*) AS cnt FROM orders'),
      db.query("SELECT COUNT(*) AS cnt FROM farm_jobs WHERE status = 'open'"),
      db.query('SELECT COUNT(*) AS cnt FROM learning_materials WHERE is_published = 1'),
    ]);
    res.json({ stats: {
      total_users:        parseInt(u.rows[0].cnt),
      total_farmers:      parseInt(f.rows[0].cnt),
      verified_advisors:  parseInt(a.rows[0].cnt),
      active_animals:     parseInt(an.rows[0].cnt),
      total_bookings:     parseInt(b.rows[0].cnt),
      total_orders:       parseInt(o.rows[0].cnt),
      open_jobs:          parseInt(j.rows[0].cnt),
      published_materials:parseInt(l.rows[0].cnt),
    }});
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getAuditLogs = async (req, res) => {
  try {
    const r = await db.query('SELECT al.*, u.full_name, u.email FROM audit_logs al LEFT JOIN users u ON u.id = al.user_id ORDER BY al.created_at DESC LIMIT 200');
    res.json({ logs: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getKnowledgeDocs = async (req, res) => {
  try {
    const r = await db.query('SELECT kd.*, COUNT(kc.id) AS chunk_count FROM knowledge_documents kd LEFT JOIN knowledge_chunks kc ON kc.document_id = kd.id GROUP BY kd.id ORDER BY kd.created_at DESC');
    res.json({ documents: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createKnowledgeDoc = async (req, res) => {
  const { title, source, category, animal_type, language } = req.body;
  if (!title) return res.status(400).json({ error: 'title required.' });
  try {
    const ins = await db.query('INSERT INTO knowledge_documents (title, source, category, animal_type, language, created_by) VALUES (?,?,?,?,?,?)', [title, source||null, category||null, animal_type||null, language||'en', req.user.id]);
    const r   = await db.query('SELECT * FROM knowledge_documents WHERE id = ?', [ins.insertId]);
    res.status(201).json({ document: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateKnowledgeDoc = async (req, res) => {
  const allowed = ['title','source','category','animal_type','language','is_active'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()'); values.push(req.params.id);
  try {
    await db.query(`UPDATE knowledge_documents SET ${fields.join(', ')} WHERE id = ?`, values);
    const r = await db.query('SELECT * FROM knowledge_documents WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Document not found.' });
    res.json({ document: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteKnowledgeDoc = async (req, res) => {
  try {
    await db.query('DELETE FROM knowledge_documents WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
