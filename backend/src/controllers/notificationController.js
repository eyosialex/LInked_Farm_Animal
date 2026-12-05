const { prisma } = require('../db');

exports.getNotifications = async (req, res) => {
  try {
    const where = { user_id: req.user.id };
    if (req.query.unread_only === 'true') where.is_read = false;

    const [notifications, unread_count] = await Promise.all([
      prisma.notification.findMany({
        where,
        orderBy: { created_at: 'desc' },
        take: 50,
      }),
      prisma.notification.count({
        where: { user_id: req.user.id, is_read: false },
      }),
    ]);
    res.json({ notifications, unread_count });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.markRead = async (req, res) => {
  try {
    const existing = await prisma.notification.findFirst({
      where: { id: Number(req.params.id), user_id: req.user.id },
    });
    if (!existing) return res.status(404).json({ error: 'Notification not found.' });
    const notification = await prisma.notification.update({
      where: { id: existing.id },
      data: { is_read: true },
    });
    res.json({ notification });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.markAllRead = async (req, res) => {
  try {
    const r = await prisma.notification.updateMany({
      where: { user_id: req.user.id, is_read: false },
      data: { is_read: true },
    });
    res.json({ message: `Marked ${r.count} notification(s) as read.` });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteNotification = async (req, res) => {
  try {
    await prisma.notification.deleteMany({
      where: { id: Number(req.params.id), user_id: req.user.id },
    });
    res.json({ message: 'Notification deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createNotification = async (userId, type, title, body, data = null) => {
  try {
    await prisma.notification.create({
      data: { user_id: Number(userId), type, title, body, data },
    });
  } catch (e) { console.error('createNotification:', e); }
};
