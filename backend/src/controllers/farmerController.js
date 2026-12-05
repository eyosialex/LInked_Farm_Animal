const { prisma } = require('../db');

exports.getMyProfile = async (req, res) => {
  try {
    const f = await prisma.farmer.findUnique({
      where: { user_id: req.user.id },
      include: { user: { select: { full_name: true, email: true, phone_number: true } } },
    });
    if (!f) return res.status(404).json({ error: 'Farmer profile not found.' });
    const { user, ...rest } = f;
    res.json({ farmer: { ...rest, ...user } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateMyProfile = async (req, res) => {
  const { location, preferred_language, bio } = req.body;
  const data = {};
  if (location !== undefined)           data.location           = location;
  if (preferred_language !== undefined) data.preferred_language = preferred_language;
  if (bio !== undefined)                data.bio                = bio;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields to update.' });
  try {
    const farmer = await prisma.farmer.update({
      where: { user_id: req.user.id },
      data,
    });
    res.json({ farmer });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
