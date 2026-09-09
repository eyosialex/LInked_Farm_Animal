const db = require('../db');

exports.getNotifications = async (req, res) => {
  try {
    let sql = 'SELECT * FROM notifications WHERE user_id = ?';
    if (req.query.unread_only === 'true') sql += ' AND is_read = 0';
    sql += ' ORDER BY created_at DESC LIMIT 50';
    const r    = await db.query(sql, [req.user.id]);
    const uc   = await db.query('SELECT COUNT(*) AS cnt FROM notifications WHERE user_id = ? AND is_read = 0', [req.user.id]);
    res.json({ notifications: r.rows, unread_count: parseInt(uc.rows[0].cnt, 10) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.markRead = async (req, res) => {
  try {
    await db.query('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    const r = await db.query('SELECT * FROM notifications WHERE id = ?', [req.params.id]);
    if (!r.rows[0]) return res.status(404).json({ error: 'Notification not found.' });
    res.json({ notification: r.rows[0] });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.markAllRead = async (req, res) => {
  try {
    const r = await db.query('UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0', [req.user.id]);
    res.json({ message: `Marked ${r.rowCount} notification(s) as read.` });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteNotification = async (req, res) => {
  try {
    await db.query('DELETE FROM notifications WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Notification deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createNotification = async (userId, type, title, body, data = null) => {
  try {
    await db.query('INSERT INTO notifications (user_id, type, title, body, data) VALUES (?,?,?,?,?)',
      [userId, type, title, body, data ? JSON.stringify(data) : null]);
  } catch (e) { console.error('createNotification:', e); }
};
