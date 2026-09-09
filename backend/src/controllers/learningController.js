const db = require('../db');

exports.getMaterials = async (req, res) => {
  try {
    let sql = 'SELECT lm.*, u.full_name AS author_name FROM learning_materials lm LEFT JOIN users u ON u.id = lm.author_id WHERE lm.is_published = 1';
    const vals = [];
    if (req.query.category)     { sql += ' AND lm.category = ?';         vals.push(req.query.category); }
    if (req.query.content_type) { sql += ' AND lm.content_type = ?';     vals.push(req.query.content_type); }
    if (req.query.language)     { sql += ' AND lm.language = ?';         vals.push(req.query.language); }
    if (req.query.search)       { sql += ' AND (lm.title LIKE ? OR lm.description LIKE ?)'; vals.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    sql += ' ORDER BY lm.created_at DESC';
    const r = await db.query(sql, vals);
    res.json({ materials: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMaterial = async (req, res) => {
  try {
    const r = await db.query('SELECT lm.*, u.full_name AS author_name FROM learning_materials lm LEFT JOIN users u ON u.id = lm.author_id WHERE lm.id = ? AND lm.is_published = 1', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Material not found.' });
    res.json({ material: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateProgress = async (req, res) => {
  const pct    = Math.min(100, Math.max(0, parseInt(req.body.progress_percent, 10)));
  const status = req.body.status || (pct === 100 ? 'completed' : pct > 0 ? 'in_progress' : 'started');
  const done   = pct === 100 ? new Date() : null;
  try {
    await db.query(
      'INSERT INTO learning_progress (user_id, material_id, progress_percent, status, completed_at) VALUES (?,?,?,?,?) ON DUPLICATE KEY UPDATE progress_percent = VALUES(progress_percent), status = VALUES(status), completed_at = VALUES(completed_at), updated_at = NOW()',
      [req.user.id, req.params.id, pct, status, done]
    );
    const r = await db.query('SELECT * FROM learning_progress WHERE user_id = ? AND material_id = ?', [req.user.id, req.params.id]);
    res.json({ progress: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyProgress = async (req, res) => {
  try {
    const r = await db.query('SELECT lp.*, lm.title, lm.content_type, lm.category, lm.thumbnail_url FROM learning_progress lp JOIN learning_materials lm ON lm.id = lp.material_id WHERE lp.user_id = ? ORDER BY lp.updated_at DESC', [req.user.id]);
    res.json({ progress: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createMaterial = async (req, res) => {
  const { title, description, content_type, category, content_url, content_body, thumbnail_url, duration_minutes, language, is_free } = req.body;
  if (!title || !content_type || !category) return res.status(400).json({ error: 'title, content_type, category required.' });
  try {
    const published = req.user.role === 'admin' ? 1 : 0;
    const ins = await db.query(
      'INSERT INTO learning_materials (title, description, content_type, category, content_url, content_body, thumbnail_url, duration_minutes, author_id, language, is_published, is_free) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      [title, description||null, content_type, category, content_url||null, content_body||null, thumbnail_url||null, duration_minutes||null, req.user.id, language||'en', published, is_free !== undefined ? (is_free ? 1 : 0) : 1]
    );
    const r = await db.query('SELECT * FROM learning_materials WHERE id = ?', [ins.insertId]);
    res.status(201).json({ material: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMaterial = async (req, res) => {
  const allowed = ['title','description','content_type','category','content_url','content_body','thumbnail_url','duration_minutes','language','is_published','is_free'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()');
  let where = 'id = ?'; values.push(req.params.id);
  if (req.user.role !== 'admin') { where += ' AND author_id = ?'; values.push(req.user.id); }
  try {
    await db.query(`UPDATE learning_materials SET ${fields.join(', ')} WHERE ${where}`, values);
    const r = await db.query('SELECT * FROM learning_materials WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Material not found.' });
    res.json({ material: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteMaterial = async (req, res) => {
  try {
    await db.query('DELETE FROM learning_materials WHERE id = ?', [req.params.id]);
    res.json({ message: 'Material deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
