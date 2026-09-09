const db = require('../db');

exports.getJobs = async (req, res) => {
  try {
    let sql = "SELECT j.*, u.full_name AS poster_name, f.name AS farm_name FROM farm_jobs j JOIN users u ON u.id = j.posted_by LEFT JOIN farms f ON f.id = j.farm_id WHERE j.status = 'open'";
    const vals = [];
    if (req.query.location) { sql += ' AND j.location LIKE ?'; vals.push(`%${req.query.location}%`); }
    if (req.query.job_type) { sql += ' AND j.job_type = ?';   vals.push(req.query.job_type); }
    if (req.query.search)   { sql += ' AND (j.title LIKE ? OR j.description LIKE ?)'; vals.push(`%${req.query.search}%`, `%${req.query.search}%`); }
    sql += ' ORDER BY j.created_at DESC';
    const r = await db.query(sql, vals);
    res.json({ jobs: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getJob = async (req, res) => {
  try {
    const r = await db.query('SELECT j.*, u.full_name AS poster_name, f.name AS farm_name, f.location AS farm_location FROM farm_jobs j JOIN users u ON u.id = j.posted_by LEFT JOIN farms f ON f.id = j.farm_id WHERE j.id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Job not found.' });
    res.json({ job: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createJob = async (req, res) => {
  const { farm_id, title, description, location, job_type, required_skills, duration, compensation, schedule, application_deadline } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'title and description required.' });
  try {
    const ins = await db.query(
      'INSERT INTO farm_jobs (posted_by, farm_id, title, description, location, job_type, required_skills, duration, compensation, schedule, application_deadline) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      [req.user.id, farm_id||null, title, description, location||null, job_type||'full_time', JSON.stringify(required_skills||[]), duration||null, compensation||null, schedule||null, application_deadline||null]
    );
    const r = await db.query('SELECT * FROM farm_jobs WHERE id = ?', [ins.insertId]);
    res.status(201).json({ job: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateJob = async (req, res) => {
  const allowed = ['title','description','location','job_type','duration','compensation','schedule','status','application_deadline'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (req.body.required_skills !== undefined) { fields.push('required_skills = ?'); values.push(JSON.stringify(req.body.required_skills)); }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()'); values.push(req.params.id, req.user.id);
  try {
    await db.query(`UPDATE farm_jobs SET ${fields.join(', ')} WHERE id = ? AND posted_by = ?`, values);
    const r = await db.query('SELECT * FROM farm_jobs WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Job not found.' });
    res.json({ job: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteJob = async (req, res) => {
  try {
    await db.query("UPDATE farm_jobs SET status = 'closed', updated_at = NOW() WHERE id = ? AND posted_by = ?", [req.params.id, req.user.id]);
    res.json({ message: 'Job closed.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyJobs = async (req, res) => {
  try {
    const r = await db.query('SELECT j.*, f.name AS farm_name FROM farm_jobs j LEFT JOIN farms f ON f.id = j.farm_id WHERE j.posted_by = ? ORDER BY j.created_at DESC', [req.user.id]);
    res.json({ jobs: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.applyForJob = async (req, res) => {
  const { cover_message, experience, skills, availability } = req.body;
  try {
    const ins = await db.query(
      'INSERT INTO job_applications (job_id, applicant_id, cover_message, experience, skills, availability) VALUES (?,?,?,?,?,?)',
      [req.params.id, req.user.id, cover_message||null, experience||null, JSON.stringify(skills||[]), availability||null]
    );
    const r = await db.query('SELECT * FROM job_applications WHERE id = ?', [ins.insertId]);
    res.status(201).json({ application: r.rows[0] });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Already applied.' });
    console.error(e); res.status(500).json({ error: 'Internal server error.' });
  }
};

exports.getApplications = async (req, res) => {
  try {
    const job = await db.query('SELECT id FROM farm_jobs WHERE id = ? AND posted_by = ?', [req.params.id, req.user.id]);
    if (!job.rows[0]) return res.status(403).json({ error: 'Not authorized.' });
    const r = await db.query('SELECT ja.*, u.full_name, u.email, u.phone_number FROM job_applications ja JOIN users u ON u.id = ja.applicant_id WHERE ja.job_id = ? ORDER BY ja.created_at DESC', [req.params.id]);
    res.json({ applications: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateApplicationStatus = async (req, res) => {
  const { status } = req.body;
  const valid = ['reviewed','shortlisted','rejected','hired'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be: ${valid.join(', ')}` });
  try {
    await db.query('UPDATE job_applications ja JOIN farm_jobs j ON ja.job_id = j.id SET ja.status = ?, ja.updated_at = NOW() WHERE ja.id = ? AND j.posted_by = ?', [status, req.params.id, req.user.id]);
    const r = await db.query('SELECT * FROM job_applications WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Application not found.' });
    res.json({ application: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyApplications = async (req, res) => {
  try {
    const r = await db.query('SELECT ja.*, j.title AS job_title, j.location AS job_location, j.job_type, j.status AS job_status FROM job_applications ja JOIN farm_jobs j ON j.id = ja.job_id WHERE ja.applicant_id = ? ORDER BY ja.created_at DESC', [req.user.id]);
    res.json({ applications: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
