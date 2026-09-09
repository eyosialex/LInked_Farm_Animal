const db = require('../db');

const getFarmerId = async (userId) => {
  const r = await db.query('SELECT id FROM farmers WHERE user_id = ?', [userId]);
  if (!r.rows[0]) throw new Error('Farmer profile not found.');
  return r.rows[0].id;
};

exports.getMyFarms = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r   = await db.query('SELECT * FROM farms WHERE farmer_id = ? ORDER BY created_at DESC', [fid]);
    res.json({ farms: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createFarm = async (req, res) => {
  const { name, farm_type, location, latitude, longitude, size_hectares, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Farm name is required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const ins = await db.query(
      'INSERT INTO farms (farmer_id, name, farm_type, location, latitude, longitude, size_hectares, notes) VALUES (?,?,?,?,?,?,?,?)',
      [fid, name, farm_type||null, location||null, latitude||null, longitude||null, size_hectares||null, notes||null]
    );
    const r = await db.query('SELECT * FROM farms WHERE id = ?', [ins.insertId]);
    res.status(201).json({ farm: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getFarm = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r   = await db.query('SELECT * FROM farms WHERE id = ? AND farmer_id = ?', [req.params.id, fid]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Farm not found.' });
    res.json({ farm: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateFarm = async (req, res) => {
  const allowed = ['name','farm_type','location','latitude','longitude','size_hectares','notes'];
  const fields = []; const values = [];
  for (const k of allowed) {
    if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); }
  }
  if (!fields.length) return res.status(400).json({ error: 'No fields to update.' });
  fields.push('updated_at = NOW()');
  try {
    const fid = await getFarmerId(req.user.id);
    values.push(req.params.id, fid);
    await db.query(`UPDATE farms SET ${fields.join(', ')} WHERE id = ? AND farmer_id = ?`, values);
    const r = await db.query('SELECT * FROM farms WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Farm not found.' });
    res.json({ farm: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteFarm = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r   = await db.query('DELETE FROM farms WHERE id = ? AND farmer_id = ?', [req.params.id, fid]);
    if (r.rowCount === 0) return res.status(404).json({ error: 'Farm not found.' });
    res.json({ message: 'Farm deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};
