const db = require('../db');

exports.getMyProfile = async (req, res) => {
  try {
    const r = await db.query(
      'SELECT f.*, u.full_name, u.email, u.phone_number FROM farmers f JOIN users u ON u.id = f.user_id WHERE f.user_id = ?',
      [req.user.id]
    );
    if (!r.rows[0]) return res.status(404).json({ error: 'Farmer profile not found.' });
    res.json({ farmer: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMyProfile = async (req, res) => {
  const { location, preferred_language, bio } = req.body;
  const fields = []; const values = [];
  if (location !== undefined)            { fields.push('location = ?');            values.push(location); }
  if (preferred_language !== undefined)  { fields.push('preferred_language = ?');  values.push(preferred_language); }
  if (bio !== undefined)                 { fields.push('bio = ?');                 values.push(bio); }
  if (!fields.length) return res.status(400).json({ error: 'No fields to update.' });
  fields.push('updated_at = NOW()');
  values.push(req.user.id);
  try {
    await db.query(`UPDATE farmers SET ${fields.join(', ')} WHERE user_id = ?`, values);
    const r = await db.query('SELECT * FROM farmers WHERE user_id = ?', [req.user.id]);
    res.json({ farmer: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
