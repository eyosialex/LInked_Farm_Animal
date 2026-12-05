const { prisma } = require('../db');

const SPECIES_CATEGORY_MAP = {
  cattle: 'cattle',
  sheep: 'sheep',
  goats: 'goat',
  goat: 'goat',
  poultry: 'poultry',
  pig: 'pig',
};

const CATEGORY_FOR_SPECIES = {
  cattle: 'cattle',
  sheep: 'sheep',
  goat: 'goats',
  goats: 'goats',
  poultry: 'poultry',
  pig: 'pig',
};

const flattenMaterial = ({ author, ...m }) => ({
  ...m,
  author_name: author?.full_name ?? null,
});

exports.getMaterials = async (req, res) => {
  try {
    const where = { is_published: true };
    if (req.query.category)     where.category     = String(req.query.category);
    if (req.query.content_type) where.content_type = String(req.query.content_type);
    if (req.query.language)     where.language     = String(req.query.language);
    if (req.query.search) {
      const q = String(req.query.search);
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rows = await prisma.learningMaterial.findMany({
      where,
      include: { author: { select: { full_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({ materials: rows.map(flattenMaterial) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMaterial = async (req, res) => {
  try {
    const row = await prisma.learningMaterial.findFirst({
      where: { id: Number(req.params.id), is_published: true },
      include: { author: { select: { full_name: true } } },
    });
    if (!row) return res.status(404).json({ error: 'Material not found.' });
    res.json({ material: flattenMaterial(row) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateProgress = async (req, res) => {
  const pct = Math.min(100, Math.max(0, parseInt(req.body.progress_percent, 10) || 0));
  const status = req.body.status || (pct === 100 ? 'completed' : pct > 0 ? 'in_progress' : 'started');
  const completed_at = pct === 100 ? new Date() : null;
  const materialId = Number(req.params.id);
  try {
    const progress = await prisma.learningProgress.upsert({
      where: { user_id_material_id: { user_id: req.user.id, material_id: materialId } },
      create: { user_id: req.user.id, material_id: materialId, progress_percent: pct, status, completed_at },
      update: { progress_percent: pct, status, completed_at },
    });
    res.json({ progress });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyProgress = async (req, res) => {
  try {
    const rows = await prisma.learningProgress.findMany({
      where: { user_id: req.user.id },
      include: { material: { select: { title: true, content_type: true, category: true, thumbnail_url: true } } },
      orderBy: { updated_at: 'desc' },
    });
    res.json({
      progress: rows.map(({ material, ...lp }) => ({
        ...lp,
        title: material?.title ?? null,
        content_type: material?.content_type ?? null,
        category: material?.category ?? null,
        thumbnail_url: material?.thumbnail_url ?? null,
      })),
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyMaterials = async (req, res) => {
  try {
    const rows = await prisma.learningMaterial.findMany({
      where: { author_id: req.user.id },
      include: { author: { select: { full_name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({ materials: rows.map(flattenMaterial) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getForMyAnimals = async (req, res) => {
  try {
    const animals = await prisma.animal.findMany({
      where: { farmer: { user_id: req.user.id } },
      select: { species: true },
    });
    const species = [...new Set(animals.map((a) => a.species.toLowerCase()).filter(Boolean))];
    const categories = species.map((s) => CATEGORY_FOR_SPECIES[s] || s);

    const rows = await prisma.learningMaterial.findMany({
      where: { is_published: true },
      include: { author: { select: { full_name: true } } },
      orderBy: { created_at: 'desc' },
    });

    const materials = rows
      .map(flattenMaterial)
      .map((m) => ({
        ...m,
        matches_my_animals: categories.includes((m.category || '').toLowerCase()),
      }))
      .sort((a, b) => Number(b.matches_my_animals) - Number(a.matches_my_animals));

    res.json({ species, categories, materials });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createMaterial = async (req, res) => {
  const { title, description, content_type, category, content_url, content_body, thumbnail_url, duration_minutes, language, is_free, is_published } = req.body;
  if (!title || !content_type || !category) return res.status(400).json({ error: 'title, content_type, category required.' });
  try {
    const published = is_published !== undefined ? Boolean(is_published) : true;
    const row = await prisma.learningMaterial.create({
      data: {
        title,
        description: description || null,
        content_type,
        category,
        content_url: content_url || null,
        content_body: content_body || null,
        thumbnail_url: thumbnail_url || null,
        duration_minutes: duration_minutes ? Number(duration_minutes) : null,
        author_id: req.user.id,
        language: language || 'en',
        is_published: published,
        is_free: is_free !== undefined ? Boolean(is_free) : true,
      },
      include: { author: { select: { full_name: true } } },
    });
    const material = flattenMaterial(row);

    let notifiedFarmers = 0;
    const targetSpecies = SPECIES_CATEGORY_MAP[String(category).toLowerCase()] || null;
    if (published) {
      const authorName = material.author_name || 'Your Advisor';
      const notifTitle = targetSpecies
        ? `New ${category.replace(/_/g, ' ')} article: ${title}`
        : `New Article: ${title}`;
      const notifBody = description
        ? `${authorName} shared: ${description}`
        : `${authorName} posted a new ${category.replace(/_/g, ' ')} guide.`;
      const dataJson = { material_id: material.id, category, target_species: targetSpecies };

      let targetFarmers;
      if (targetSpecies) {
        targetFarmers = await prisma.user.findMany({
          where: {
            role: 'farmer',
            is_active: true,
            farmer: {
              animals: {
                some: { species: { equals: targetSpecies, mode: 'insensitive' } },
              },
            },
          },
          select: { id: true },
        });
      } else {
        targetFarmers = await prisma.user.findMany({
          where: { role: 'farmer', is_active: true },
          select: { id: true },
        });
      }

      if (targetFarmers.length > 0) {
        const resNotif = await prisma.notification.createMany({
          data: targetFarmers.map((u) => ({
            user_id: u.id,
            type: 'new_article',
            title: notifTitle,
            body: notifBody,
            data: dataJson,
          })),
        });
        notifiedFarmers = resNotif.count;
      }
    }

    res.status(201).json({ material, notified_farmers: notifiedFarmers, target_species: targetSpecies });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMaterial = async (req, res) => {
  const data = {};
  const strFields = ['title', 'description', 'content_type', 'category', 'content_url', 'content_body', 'thumbnail_url', 'language'];
  for (const k of strFields) {
    if (req.body[k] !== undefined) data[k] = req.body[k];
  }
  if (req.body.duration_minutes !== undefined) data.duration_minutes = req.body.duration_minutes ? Number(req.body.duration_minutes) : null;
  if (req.body.is_published !== undefined)     data.is_published     = Boolean(req.body.is_published);
  if (req.body.is_free !== undefined)          data.is_free          = Boolean(req.body.is_free);
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });

  try {
    const where = { id: Number(req.params.id) };
    if (req.user.role !== 'admin') where.author_id = req.user.id;
    const existing = await prisma.learningMaterial.findFirst({ where });
    if (!existing) return res.status(404).json({ error: 'Material not found.' });
    const material = await prisma.learningMaterial.update({ where: { id: existing.id }, data });
    res.json({ material });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteMaterial = async (req, res) => {
  try {
    const where = { id: Number(req.params.id) };
    if (req.user.role !== 'admin') where.author_id = req.user.id;
    const r = await prisma.learningMaterial.deleteMany({ where });
    if (r.count === 0) return res.status(404).json({ error: 'Material not found.' });
    res.json({ message: 'Material deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
