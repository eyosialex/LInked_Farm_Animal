const db = require('../db');

const getFarmerId = async (userId) => {
  const r = await db.query('SELECT id FROM farmers WHERE user_id = ?', [userId]);
  if (!r.rows[0]) throw new Error('Farmer profile not found.');
  return r.rows[0].id;
};

const ownsAnimal = async (animalId, farmerId) => {
  const r = await db.query('SELECT id FROM animals WHERE id = ? AND farmer_id = ?', [animalId, farmerId]);
  return !!r.rows[0];
};

// ── Animals ──────────────────────────────────────────────────

exports.getAnimals = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    let sql = 'SELECT a.*, f.name AS farm_name FROM animals a JOIN farms f ON f.id = a.farm_id WHERE a.farmer_id = ?';
    const vals = [fid];
    if (req.query.farm_id) { sql += ' AND a.farm_id = ?'; vals.push(req.query.farm_id); }
    if (req.query.species)  { sql += ' AND a.species = ?'; vals.push(req.query.species); }
    if (req.query.status)   { sql += ' AND a.status = ?';  vals.push(req.query.status); }
    sql += ' ORDER BY a.created_at DESC';
    const r = await db.query(sql, vals);
    res.json({ animals: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createAnimal = async (req, res) => {
  const { farm_id, name, tag_id, species, breed, sex, birth_date, weight_kg, status, notes } = req.body;
  if (!farm_id || !species) return res.status(400).json({ error: 'farm_id and species are required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const fc  = await db.query('SELECT id FROM farms WHERE id = ? AND farmer_id = ?', [farm_id, fid]);
    if (!fc.rows[0]) return res.status(403).json({ error: 'Farm not found or not authorized.' });
    const ins = await db.query(
      'INSERT INTO animals (farm_id, farmer_id, name, tag_id, species, breed, sex, birth_date, weight_kg, status, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [farm_id, fid, name||null, tag_id||null, species, breed||null, sex||null, birth_date||null, weight_kg||null, status||'active', notes||null]
    );
    const r = await db.query('SELECT * FROM animals WHERE id = ?', [ins.insertId]);
    res.status(201).json({ animal: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getAnimal = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r   = await db.query('SELECT a.*, f.name AS farm_name FROM animals a JOIN farms f ON f.id = a.farm_id WHERE a.id = ? AND a.farmer_id = ?', [req.params.id, fid]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Animal not found.' });
    res.json({ animal: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateAnimal = async (req, res) => {
  const allowed = ['name','tag_id','species','breed','sex','birth_date','weight_kg','status','notes'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()');
  try {
    const fid = await getFarmerId(req.user.id);
    values.push(req.params.id, fid);
    await db.query(`UPDATE animals SET ${fields.join(', ')} WHERE id = ? AND farmer_id = ?`, values);
    const r = await db.query('SELECT * FROM animals WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Animal not found.' });
    res.json({ animal: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteAnimal = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r   = await db.query('DELETE FROM animals WHERE id = ? AND farmer_id = ?', [req.params.id, fid]);
    if (r.rowCount === 0) return res.status(404).json({ error: 'Animal not found.' });
    res.json({ message: 'Animal deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// ── Health Records ────────────────────────────────────────────

exports.getHealthRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const r = await db.query('SELECT * FROM animal_health_records WHERE animal_id = ? ORDER BY record_date DESC', [req.params.id]);
    res.json({ records: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createHealthRecord = async (req, res) => {
  const { record_type, description, diagnosis, treatment, medication, dosage, administered_by, record_date, next_due_date, notes } = req.body;
  if (!record_type || !description) return res.status(400).json({ error: 'record_type and description required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const ins = await db.query(
      'INSERT INTO animal_health_records (animal_id, record_type, description, diagnosis, treatment, medication, dosage, administered_by, record_date, next_due_date, notes, created_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      [req.params.id, record_type, description, diagnosis||null, treatment||null, medication||null, dosage||null, administered_by||null, record_date||new Date().toISOString().split('T')[0], next_due_date||null, notes||null, req.user.id]
    );
    const r = await db.query('SELECT * FROM animal_health_records WHERE id = ?', [ins.insertId]);
    res.status(201).json({ record: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Feed Records ──────────────────────────────────────────────

exports.getFeedRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const r = await db.query('SELECT * FROM animal_feed_records WHERE animal_id = ? ORDER BY feed_date DESC', [req.params.id]);
    res.json({ records: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createFeedRecord = async (req, res) => {
  const { feed_type, quantity_kg, frequency, feed_date, notes } = req.body;
  if (!feed_type) return res.status(400).json({ error: 'feed_type required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const ins = await db.query(
      'INSERT INTO animal_feed_records (animal_id, feed_type, quantity_kg, frequency, feed_date, notes, created_by) VALUES (?,?,?,?,?,?,?)',
      [req.params.id, feed_type, quantity_kg||null, frequency||null, feed_date||new Date().toISOString().split('T')[0], notes||null, req.user.id]
    );
    const r = await db.query('SELECT * FROM animal_feed_records WHERE id = ?', [ins.insertId]);
    res.status(201).json({ record: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Breeding Records ──────────────────────────────────────────

exports.getBreedingRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const r = await db.query('SELECT * FROM animal_breeding_records WHERE animal_id = ? ORDER BY breeding_date DESC', [req.params.id]);
    res.json({ records: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createBreedingRecord = async (req, res) => {
  const { sire_id, breeding_date, method, expected_birth, actual_birth, offspring_count, outcome, notes } = req.body;
  if (!breeding_date) return res.status(400).json({ error: 'breeding_date required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const ins = await db.query(
      'INSERT INTO animal_breeding_records (animal_id, sire_id, breeding_date, method, expected_birth, actual_birth, offspring_count, outcome, notes, created_by) VALUES (?,?,?,?,?,?,?,?,?,?)',
      [req.params.id, sire_id||null, breeding_date, method||null, expected_birth||null, actual_birth||null, offspring_count||null, outcome||'pending', notes||null, req.user.id]
    );
    const r = await db.query('SELECT * FROM animal_breeding_records WHERE id = ?', [ins.insertId]);
    res.status(201).json({ record: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
