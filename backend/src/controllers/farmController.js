const { prisma, toNum } = require('../db');

const getFarmerId = async (userId) => {
  const f = await prisma.farmer.findUnique({ where: { user_id: userId }, select: { id: true } });
  if (!f) throw new Error('Farmer profile not found.');
  return f.id;
};

exports.getMyFarms = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const farms = await prisma.farm.findMany({
      where: { farmer_id: fid },
      orderBy: { created_at: 'desc' },
    });
    res.json({ farms });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.createFarm = async (req, res) => {
  const { name, farm_type, location, latitude, longitude, size_hectares, notes } = req.body;
  if (!name) return res.status(400).json({ error: 'Farm name is required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const farm = await prisma.farm.create({
      data: {
        farmer_id: fid,
        name,
        farm_type: farm_type || null,
        location: location || null,
        latitude: toNum(latitude),
        longitude: toNum(longitude),
        size_hectares: toNum(size_hectares),
        notes: notes || null,
      },
    });
    res.status(201).json({ farm });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getFarm = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const farm = await prisma.farm.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
    });
    if (!farm) return res.status(404).json({ error: 'Farm not found.' });
    res.json({ farm });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.updateFarm = async (req, res) => {
  const data = {};
  if (req.body.name !== undefined)          data.name          = req.body.name;
  if (req.body.farm_type !== undefined)     data.farm_type     = req.body.farm_type;
  if (req.body.location !== undefined)      data.location      = req.body.location;
  if (req.body.latitude !== undefined)      data.latitude      = toNum(req.body.latitude);
  if (req.body.longitude !== undefined)     data.longitude     = toNum(req.body.longitude);
  if (req.body.size_hectares !== undefined) data.size_hectares = toNum(req.body.size_hectares);
  if (req.body.notes !== undefined)         data.notes         = req.body.notes;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields to update.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const existing = await prisma.farm.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
    });
    if (!existing) return res.status(404).json({ error: 'Farm not found.' });
    const farm = await prisma.farm.update({
      where: { id: existing.id },
      data,
    });
    res.json({ farm });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

exports.deleteFarm = async (req, res) => {
  try {
    const fid = await getFarmerId(req.user.id);
    const r = await prisma.farm.deleteMany({
      where: { id: Number(req.params.id), farmer_id: fid },
    });
    if (r.count === 0) return res.status(404).json({ error: 'Farm not found.' });
    res.json({ message: 'Farm deleted.' });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};
