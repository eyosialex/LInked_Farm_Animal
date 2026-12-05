const { prisma, toDate, toNum } = require('../db');

const getFarmerId = async (userId) => {
  const f = await prisma.farmer.findUnique({ where: { user_id: userId }, select: { id: true } });
  if (!f) throw new Error('Farmer profile not found.');
  return f.id;
};

const ownsAnimal = async (animalId, farmerId) => {
  const a = await prisma.animal.findFirst({
    where: { id: Number(animalId), farmer_id: farmerId },
    select: { id: true },
  });
  return !!a;
};

// ── Animals ──────────────────────────────────────────────────

exports.getAnimals = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const where = { farmer_id: fid };
    if (req.query.farm_id) where.farm_id = Number(req.query.farm_id);
    if (req.query.species) where.species = String(req.query.species);
    if (req.query.status)  where.status  = String(req.query.status);

    const rows = await prisma.animal.findMany({
      where,
      include: { farm: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
    });
    const animals = rows.map(({ farm, ...rest }) => ({ ...rest, farm_name: farm?.name ?? null }));
    res.json({ animals });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createAnimal = async (req, res) => {
  const { farm_id, name, tag_id, species, breed, sex, birth_date, weight_kg, status, notes } = req.body;
  if (!farm_id || !species) return res.status(400).json({ error: 'farm_id and species are required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const farm = await prisma.farm.findFirst({
      where: { id: Number(farm_id), farmer_id: fid },
      select: { id: true },
    });
    if (!farm) return res.status(403).json({ error: 'Farm not found or not authorized.' });

    const animal = await prisma.animal.create({
      data: {
        farm_id: Number(farm_id),
        farmer_id: fid,
        name: name || null,
        tag_id: tag_id || null,
        species,
        breed: breed || null,
        sex: sex || null,
        birth_date: toDate(birth_date),
        weight_kg: toNum(weight_kg),
        status: status || 'active',
        notes: notes || null,
      },
    });
    res.status(201).json({ animal });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getAnimal = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const row = await prisma.animal.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
      include: { farm: { select: { name: true } } },
    });
    if (!row) return res.status(404).json({ error: 'Animal not found.' });
    const { farm, ...rest } = row;
    res.json({ animal: { ...rest, farm_name: farm?.name ?? null } });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateAnimal = async (req, res) => {
  const data = {};
  if (req.body.name !== undefined)       data.name       = req.body.name;
  if (req.body.tag_id !== undefined)     data.tag_id     = req.body.tag_id;
  if (req.body.species !== undefined)    data.species    = req.body.species;
  if (req.body.breed !== undefined)      data.breed      = req.body.breed;
  if (req.body.sex !== undefined)        data.sex        = req.body.sex;
  if (req.body.birth_date !== undefined) data.birth_date = toDate(req.body.birth_date);
  if (req.body.weight_kg !== undefined)  data.weight_kg  = toNum(req.body.weight_kg);
  if (req.body.status !== undefined)     data.status     = req.body.status;
  if (req.body.notes !== undefined)      data.notes      = req.body.notes;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });

  try {
    const fid = await getFarmerId(req.user.id);
    const existing = await prisma.animal.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
    });
    if (!existing) return res.status(404).json({ error: 'Animal not found.' });
    const animal = await prisma.animal.update({
      where: { id: existing.id },
      data,
    });
    res.json({ animal });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteAnimal = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r = await prisma.animal.deleteMany({
      where: { id: Number(req.params.id), farmer_id: fid },
    });
    if (r.count === 0) return res.status(404).json({ error: 'Animal not found.' });
    res.json({ message: 'Animal deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// ── Health Records ────────────────────────────────────────────

exports.getHealthRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const records = await prisma.animalHealthRecord.findMany({
      where: { animal_id: Number(req.params.id) },
      orderBy: { record_date: 'desc' },
    });
    res.json({ records });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createHealthRecord = async (req, res) => {
  const { record_type, description, diagnosis, treatment, medication, dosage, administered_by, record_date, next_due_date, notes } = req.body;
  if (!record_type || !description) return res.status(400).json({ error: 'record_type and description required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const record = await prisma.animalHealthRecord.create({
      data: {
        animal_id: Number(req.params.id),
        record_type,
        description,
        diagnosis: diagnosis || null,
        treatment: treatment || null,
        medication: medication || null,
        dosage: dosage || null,
        administered_by: administered_by || null,
        record_date: toDate(record_date) || new Date(),
        next_due_date: toDate(next_due_date),
        notes: notes || null,
        created_by: req.user.id,
      },
    });
    res.status(201).json({ record });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Feed Records ──────────────────────────────────────────────

exports.getFeedRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const records = await prisma.animalFeedRecord.findMany({
      where: { animal_id: Number(req.params.id) },
      orderBy: { feed_date: 'desc' },
    });
    res.json({ records });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createFeedRecord = async (req, res) => {
  const { feed_type, quantity_kg, frequency, feed_date, notes } = req.body;
  if (!feed_type) return res.status(400).json({ error: 'feed_type required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const record = await prisma.animalFeedRecord.create({
      data: {
        animal_id: Number(req.params.id),
        feed_type,
        quantity_kg: toNum(quantity_kg),
        frequency: frequency || null,
        feed_date: toDate(feed_date) || new Date(),
        notes: notes || null,
        created_by: req.user.id,
      },
    });
    res.status(201).json({ record });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// ── Breeding Records ──────────────────────────────────────────

exports.getBreedingRecords = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const records = await prisma.animalBreedingRecord.findMany({
      where: { animal_id: Number(req.params.id) },
      orderBy: { breeding_date: 'desc' },
    });
    res.json({ records });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createBreedingRecord = async (req, res) => {
  const { sire_id, breeding_date, method, expected_birth, actual_birth, offspring_count, outcome, notes } = req.body;
  if (!breeding_date) return res.status(400).json({ error: 'breeding_date required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    if (!(await ownsAnimal(req.params.id, fid))) return res.status(404).json({ error: 'Animal not found.' });
    const record = await prisma.animalBreedingRecord.create({
      data: {
        animal_id: Number(req.params.id),
        sire_id: sire_id ? Number(sire_id) : null,
        breeding_date: toDate(breeding_date),
        method: method || null,
        expected_birth: toDate(expected_birth),
        actual_birth: toDate(actual_birth),
        offspring_count: offspring_count ? Number(offspring_count) : null,
        outcome: outcome || 'pending',
        notes: notes || null,
        created_by: req.user.id,
      },
    });
    res.status(201).json({ record });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
