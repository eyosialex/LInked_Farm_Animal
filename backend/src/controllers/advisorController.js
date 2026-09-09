const db = require('../db');

const getFarmerId  = async (uid) => { const r = await db.query('SELECT id FROM farmers WHERE user_id = ?', [uid]); if (!r.rows[0]) throw new Error('Farmer profile not found.'); return r.rows[0].id; };
const getAdvisorId = async (uid) => { const r = await db.query('SELECT id FROM advisors WHERE user_id = ?', [uid]); if (!r.rows[0]) throw new Error('Advisor profile not found.'); return r.rows[0].id; };

// GET /api/advisors
exports.getAdvisors = async (req, res) => {
  try {
    let sql = 'SELECT a.*, u.full_name, u.email, u.phone_number FROM advisors a JOIN users u ON u.id = a.user_id WHERE u.is_active = 1';
    const vals = [];
    if (req.query.specialization) { sql += ' AND a.specialization LIKE ?'; vals.push(`%${req.query.specialization}%`); }
    if (req.query.location)        { sql += ' AND a.location LIKE ?';        vals.push(`%${req.query.location}%`); }
    if (req.query.verified === 'true') sql += ' AND a.is_verified = 1';
    sql += ' ORDER BY a.rating DESC, a.review_count DESC';
    const r = await db.query(sql, vals);
    res.json({ advisors: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/advisors/:id
exports.getAdvisor = async (req, res) => {
  try {
    const r = await db.query('SELECT a.*, u.full_name, u.email, u.phone_number FROM advisors a JOIN users u ON u.id = a.user_id WHERE a.id = ? AND u.is_active = 1', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Advisor not found.' });
    const rev = await db.query(
      'SELECT ar.*, u.full_name AS farmer_name FROM advisor_reviews ar JOIN farmers f ON f.id = ar.farmer_id JOIN users u ON u.id = f.user_id WHERE ar.advisor_id = ? AND ar.is_moderated = 1 ORDER BY ar.created_at DESC LIMIT 10',
      [req.params.id]
    );
    res.json({ advisor: r.rows[0], reviews: rev.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/advisors/profile/me
exports.getMyProfile = async (req, res) => {
  try {
    const r = await db.query('SELECT a.*, u.full_name, u.email, u.phone_number FROM advisors a JOIN users u ON u.id = a.user_id WHERE a.user_id = ?', [req.user.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Advisor profile not found.' });
    res.json({ advisor: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// PATCH /api/advisors/profile/me
exports.updateMyProfile = async (req, res) => {
  const allowed = ['specialization','experience_years','location','service_area','in_person_fee','online_fee','bio'];
  const fields = []; const values = [];
  for (const k of allowed) { if (req.body[k] !== undefined) { fields.push(`${k} = ?`); values.push(req.body[k]); } }
  if (req.body.languages)    { fields.push('languages = ?');    values.push(JSON.stringify(req.body.languages)); }
  if (req.body.availability) { fields.push('availability = ?'); values.push(JSON.stringify(req.body.availability)); }
  if (!fields.length) return res.status(400).json({ error: 'No fields.' });
  fields.push('updated_at = NOW()');
  values.push(req.user.id);
  try {
    await db.query(`UPDATE advisors SET ${fields.join(', ')} WHERE user_id = ?`, values);
    const r = await db.query('SELECT * FROM advisors WHERE user_id = ?', [req.user.id]);
    res.json({ advisor: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings
exports.createBooking = async (req, res) => {
  const { advisor_id, booking_type, animal_id, issue_description, farm_location, latitude, longitude, preferred_date, preferred_time, fee, notes } = req.body;
  if (!advisor_id || !booking_type) return res.status(400).json({ error: 'advisor_id and booking_type required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const ins = await db.query(
      'INSERT INTO advisor_bookings (farmer_id, advisor_id, booking_type, animal_id, issue_description, farm_location, latitude, longitude, preferred_date, preferred_time, fee, notes) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
      [fid, advisor_id, booking_type, animal_id||null, issue_description||null, farm_location||null, latitude||null, longitude||null, preferred_date||null, preferred_time||null, fee||null, notes||null]
    );
    const r = await db.query('SELECT * FROM advisor_bookings WHERE id = ?', [ins.insertId]);
    res.status(201).json({ booking: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// GET /api/advisors/bookings
exports.getBookings = async (req, res) => {
  try {
    let sql, vals;
    if (req.user.role === 'farmer') {
      const fid = await getFarmerId(req.user.id);
      sql  = 'SELECT b.*, u.full_name AS advisor_name FROM advisor_bookings b JOIN advisors a ON a.id = b.advisor_id JOIN users u ON u.id = a.user_id WHERE b.farmer_id = ? ORDER BY b.created_at DESC';
      vals = [fid];
    } else {
      const aid = await getAdvisorId(req.user.id);
      sql  = 'SELECT b.*, fu.full_name AS farmer_name FROM advisor_bookings b JOIN farmers f ON f.id = b.farmer_id JOIN users fu ON fu.id = f.user_id WHERE b.advisor_id = ? ORDER BY b.created_at DESC';
      vals = [aid];
    }
    const r = await db.query(sql, vals);
    res.json({ bookings: r.rows });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// PATCH /api/advisors/bookings/:id/status
exports.updateBookingStatus = async (req, res) => {
  const { status, confirmed_datetime } = req.body;
  const valid = ['confirmed','in_progress','completed','cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
  try {
    const aid = await getAdvisorId(req.user.id);
    await db.query('UPDATE advisor_bookings SET status = ?, confirmed_datetime = ?, updated_at = NOW() WHERE id = ? AND advisor_id = ?', [status, confirmed_datetime||null, req.params.id, aid]);
    const r = await db.query('SELECT * FROM advisor_bookings WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Booking not found.' });
    res.json({ booking: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// POST /api/advisors/bookings/:id/report
exports.submitVisitReport = async (req, res) => {
  const { observations, assessment, recommendations, follow_up_date } = req.body;
  if (!observations) return res.status(400).json({ error: 'observations required.' });
  try {
    const aid = await getAdvisorId(req.user.id);
    const bc  = await db.query('SELECT id FROM advisor_bookings WHERE id = ? AND advisor_id = ?', [req.params.id, aid]);
    if (!bc.rows[0]) return res.status(404).json({ error: 'Booking not found.' });
    const ins = await db.query(
      'INSERT INTO visit_reports (booking_id, advisor_id, observations, assessment, recommendations, follow_up_date) VALUES (?,?,?,?,?,?)',
      [req.params.id, aid, observations, assessment||null, recommendations||null, follow_up_date||null]
    );
    await db.query("UPDATE advisor_bookings SET status = 'completed', updated_at = NOW() WHERE id = ?", [req.params.id]);
    const r = await db.query('SELECT * FROM visit_reports WHERE id = ?', [ins.insertId]);
    res.status(201).json({ report: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings/:id/review
exports.submitReview = async (req, res) => {
  const { rating, review_text } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'rating 1-5 required.' });
  try {
    const fid  = await getFarmerId(req.user.id);
    const bk   = await db.query("SELECT id, advisor_id FROM advisor_bookings WHERE id = ? AND farmer_id = ? AND status = 'completed'", [req.params.id, fid]);
    if (!bk.rows[0]) return res.status(404).json({ error: 'Completed booking not found.' });
    const aid  = bk.rows[0].advisor_id;
    const ins  = await db.query('INSERT INTO advisor_reviews (booking_id, farmer_id, advisor_id, rating, review_text) VALUES (?,?,?,?,?)', [req.params.id, fid, aid, rating, review_text||null]);
    // Recalculate rating
    await db.query('UPDATE advisors SET rating = (SELECT ROUND(AVG(rating),2) FROM advisor_reviews WHERE advisor_id = ?), review_count = (SELECT COUNT(*) FROM advisor_reviews WHERE advisor_id = ?), updated_at = NOW() WHERE id = ?', [aid, aid, aid]);
    const r = await db.query('SELECT * FROM advisor_reviews WHERE id = ?', [ins.insertId]);
    res.status(201).json({ review: r.rows[0] });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'Already reviewed.' });
    console.error(e); res.status(500).json({ error: 'Internal server error.' });
  }
};
