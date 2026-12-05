const { prisma } = require('../db');

exports.getUsers = async (req, res) => {
  try {
    const where = {};
    if (req.query.role) where.role = String(req.query.role);
    if (req.query.search) {
      const q = String(req.query.search);
      where.OR = [
        { full_name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }
    const users = await prisma.user.findMany({
      where,
      select: { id: true, full_name: true, email: true, phone_number: true, role: true, is_active: true, created_at: true },
      orderBy: { created_at: 'desc' },
    });
    res.json({ users });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.setUserStatus = async (req, res) => {
  const { is_active } = req.body;
  if (is_active === undefined) return res.status(400).json({ error: 'is_active required.' });
  try {
    const existing = await prisma.user.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) return res.status(404).json({ error: 'User not found.' });
    const user = await prisma.user.update({
      where: { id: existing.id },
      data: { is_active: Boolean(is_active) },
      select: { id: true, full_name: true, email: true, role: true, is_active: true },
    });
    res.json({ user });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.verifyAdvisor = async (req, res) => {
  const { is_verified } = req.body;
  if (is_verified === undefined) return res.status(400).json({ error: 'is_verified required.' });
  try {
    const existing = await prisma.advisor.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) return res.status(404).json({ error: 'Advisor not found.' });
    const advisor = await prisma.advisor.update({
      where: { id: existing.id },
      data: { is_verified: Boolean(is_verified) },
    });
    res.json({ advisor });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.verifySeller = async (req, res) => {
  const { is_verified } = req.body;
  if (is_verified === undefined) return res.status(400).json({ error: 'is_verified required.' });
  try {
    const existing = await prisma.seller.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) return res.status(404).json({ error: 'Seller not found.' });
    const seller = await prisma.seller.update({
      where: { id: existing.id },
      data: { is_verified: Boolean(is_verified) },
    });
    res.json({ seller });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.moderateReview = async (req, res) => {
  const { is_moderated } = req.body;
  if (is_moderated === undefined) return res.status(400).json({ error: 'is_moderated required.' });
  try {
    const existing = await prisma.advisorReview.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) return res.status(404).json({ error: 'Review not found.' });
    const review = await prisma.advisorReview.update({
      where: { id: existing.id },
      data: { is_moderated: Boolean(is_moderated) },
    });
    res.json({ review });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getStats = async (_req, res) => {
  try {
    const [
      total_users,
      total_farmers,
      verified_advisors,
      active_animals,
      total_bookings,
      total_orders,
      open_jobs,
      published_materials,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.farmer.count(),
      prisma.advisor.count({ where: { is_verified: true } }),
      prisma.animal.count({ where: { status: 'active' } }),
      prisma.advisorBooking.count(),
      prisma.order.count(),
      prisma.farmJob.count({ where: { status: 'open' } }),
      prisma.learningMaterial.count({ where: { is_published: true } }),
    ]);
    res.json({
      stats: {
        total_users,
        total_farmers,
        verified_advisors,
        active_animals,
        total_bookings,
        total_orders,
        open_jobs,
        published_materials,
      },
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getAuditLogs = async (_req, res) => {
  try {
    const rows = await prisma.auditLog.findMany({
      include: { user: { select: { full_name: true, email: true } } },
      orderBy: { created_at: 'desc' },
      take: 200,
    });
    const logs = rows.map(({ user, ...al }) => ({
      ...al,
      full_name: user?.full_name ?? null,
      email: user?.email ?? null,
    }));
    res.json({ logs });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getKnowledgeDocs = async (_req, res) => {
  try {
    const rows = await prisma.knowledgeDocument.findMany({
      include: { _count: { select: { chunks: true } } },
      orderBy: { created_at: 'desc' },
    });
    const documents = rows.map(({ _count, ...kd }) => ({
      ...kd,
      chunk_count: _count.chunks,
    }));
    res.json({ documents });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createKnowledgeDoc = async (req, res) => {
  const { title, source, category, animal_type, language } = req.body;
  if (!title) return res.status(400).json({ error: 'title required.' });
  try {
    const document = await prisma.knowledgeDocument.create({
      data: {
        title,
        source: source || null,
        category: category || null,
        animal_type: animal_type || null,
        language: language || 'en',
        created_by: req.user.id,
      },
    });
    res.status(201).json({ document });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateKnowledgeDoc = async (req, res) => {
  const data = {};
  const strFields = ['title', 'source', 'category', 'animal_type', 'language'];
  for (const k of strFields) {
    if (req.body[k] !== undefined) data[k] = req.body[k];
  }
  if (req.body.is_active !== undefined) data.is_active = Boolean(req.body.is_active);
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });

  try {
    const existing = await prisma.knowledgeDocument.findUnique({ where: { id: Number(req.params.id) } });
    if (!existing) return res.status(404).json({ error: 'Document not found.' });
    const document = await prisma.knowledgeDocument.update({ where: { id: existing.id }, data });
    res.json({ document });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteKnowledgeDoc = async (req, res) => {
  try {
    await prisma.knowledgeDocument.deleteMany({ where: { id: Number(req.params.id) } });
    res.json({ message: 'Deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
