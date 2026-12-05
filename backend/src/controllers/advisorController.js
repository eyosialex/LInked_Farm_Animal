const { prisma, toDate, toNum } = require('../db');

const getFarmerId  = async (uid) => {
  const f = await prisma.farmer.findUnique({ where: { user_id: uid }, select: { id: true } });
  if (!f) throw new Error('Farmer profile not found.');
  return f.id;
};
const getAdvisorId = async (uid) => {
  const a = await prisma.advisor.findUnique({ where: { user_id: uid }, select: { id: true } });
  if (!a) throw new Error('Advisor profile not found.');
  return a.id;
};

// GET /api/advisors
exports.getAdvisors = async (req, res) => {
  try {
    const where = { user: { is_active: true } };
    if (req.query.specialization) where.specialization = { contains: String(req.query.specialization), mode: 'insensitive' };
    if (req.query.location)       where.location       = { contains: String(req.query.location), mode: 'insensitive' };
    if (req.query.verified === 'true') where.is_verified = true;

    const rows = await prisma.advisor.findMany({
      where,
      include: { user: { select: { full_name: true, email: true, phone_number: true } } },
      orderBy: [{ rating: 'desc' }, { review_count: 'desc' }],
    });
    const advisors = rows.map(({ user, ...rest }) => ({ ...rest, ...user }));
    res.json({ advisors });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/advisors/:id
exports.getAdvisor = async (req, res) => {
  try {
    const row = await prisma.advisor.findFirst({
      where: { id: Number(req.params.id), user: { is_active: true } },
      include: { user: { select: { full_name: true, email: true, phone_number: true } } },
    });
    if (!row) return res.status(404).json({ error: 'Advisor not found.' });
    const revRows = await prisma.advisorReview.findMany({
      where: { advisor_id: row.id, is_moderated: true },
      include: { farmer: { include: { user: { select: { full_name: true } } } } },
      orderBy: { created_at: 'desc' },
      take: 10,
    });
    const { user, ...rest } = row;
    const reviews = revRows.map(({ farmer, ...r }) => ({
      ...r,
      farmer_name: farmer?.user?.full_name ?? null,
    }));
    res.json({ advisor: { ...rest, ...user }, reviews });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/advisors/profile/me
exports.getMyProfile = async (req, res) => {
  try {
    const row = await prisma.advisor.findUnique({
      where: { user_id: req.user.id },
      include: { user: { select: { full_name: true, email: true, phone_number: true } } },
    });
    if (!row) return res.status(404).json({ error: 'Advisor profile not found.' });
    const { user, ...rest } = row;
    res.json({ advisor: { ...rest, ...user } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// PATCH /api/advisors/profile/me
exports.updateMyProfile = async (req, res) => {
  const data = {};
  if (req.body.specialization !== undefined)   data.specialization   = req.body.specialization;
  if (req.body.experience_years !== undefined) data.experience_years = Number(req.body.experience_years) || 0;
  if (req.body.location !== undefined)         data.location         = req.body.location;
  if (req.body.service_area !== undefined)     data.service_area     = req.body.service_area;
  if (req.body.in_person_fee !== undefined)    data.in_person_fee    = toNum(req.body.in_person_fee);
  if (req.body.online_fee !== undefined)       data.online_fee       = toNum(req.body.online_fee);
  if (req.body.bio !== undefined)              data.bio              = req.body.bio;
  if (req.body.languages !== undefined)        data.languages        = req.body.languages;
  if (req.body.availability !== undefined)     data.availability     = req.body.availability;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });
  try {
    const advisor = await prisma.advisor.update({
      where: { user_id: req.user.id },
      data,
    });
    res.json({ advisor });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings
exports.createBooking = async (req, res) => {
  const {
    advisor_id,
    booking_type,
    animal_id,
    grant_animal_access,
    animal_access_status,
    issue_description,
    farm_location,
    latitude,
    longitude,
    preferred_date,
    preferred_time,
    fee,
    notes,
  } = req.body;
  if (!advisor_id || !booking_type) return res.status(400).json({ error: 'advisor_id and booking_type required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const aid = Number(advisor_id);
    const animId = animal_id ? Number(animal_id) : null;

    if (animId) {
      const owns = await prisma.animal.findFirst({ where: { id: animId, farmer_id: fid }, select: { id: true } });
      if (!owns) return res.status(403).json({ error: 'Selected animal does not belong to your farm.' });
    }
    const accessStatus =
      animId && (grant_animal_access === true || animal_access_status === 'granted')
        ? 'granted'
        : 'none';

    const booking = await prisma.advisorBooking.create({
      data: {
        farmer_id: fid,
        advisor_id: aid,
        booking_type,
        animal_id: animId,
        animal_access_status: accessStatus,
        issue_description: issue_description || null,
        farm_location: farm_location || null,
        latitude: toNum(latitude),
        longitude: toNum(longitude),
        preferred_date: toDate(preferred_date),
        preferred_time: preferred_time || null,
        fee: toNum(fee),
        notes: notes || null,
      },
    });

    const adv = await prisma.advisor.findUnique({ where: { id: aid }, select: { user_id: true } });
    if (adv) {
      await prisma.notification.create({
        data: {
          user_id: adv.user_id,
          type: 'new_booking',
          title: 'New Consultation Request',
          body: issue_description || 'A farmer requested a consultation.',
          data: { booking_id: booking.id, animal_access_status: accessStatus },
        },
      });
    }
    res.status(201).json({ booking });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// GET /api/advisors/bookings
exports.getBookings = async (req, res) => {
  try {
    const where = {};
    if (req.user.role === 'farmer') {
      where.farmer_id = await getFarmerId(req.user.id);
    } else {
      where.advisor_id = await getAdvisorId(req.user.id);
    }

    const rows = await prisma.advisorBooking.findMany({
      where,
      include: {
        advisor: { include: { user: { select: { full_name: true } } } },
        farmer: { include: { user: { select: { full_name: true } } } },
        animal: { select: { name: true, tag_id: true, species: true, breed: true, status: true, weight_kg: true } },
        messages: { orderBy: { created_at: 'desc' }, take: 1 },
        _count: { select: { messages: true } },
      },
      orderBy: { created_at: 'desc' },
    });

    const bookings = rows.map(({ advisor, farmer, animal, messages, _count, ...b }) => {
      const latest = messages[0] || null;
      return {
        ...b,
        advisor_name: advisor?.user?.full_name ?? null,
        farmer_name: farmer?.user?.full_name ?? null,
        animal_name: animal?.name ?? null,
        animal_tag_id: animal?.tag_id ?? null,
        animal_species: animal?.species ?? null,
        animal_breed: animal?.breed ?? null,
        animal_status: animal?.status ?? null,
        animal_weight_kg: animal?.weight_kg ?? null,
        latest_message: latest?.message ?? null,
        latest_message_role: latest?.sender_role ?? null,
        message_count: _count.messages,
      };
    });
    res.json({ bookings });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// PATCH /api/advisors/bookings/:id/status
exports.updateBookingStatus = async (req, res) => {
  const { status, confirmed_datetime } = req.body;
  const valid = ['confirmed', 'in_progress', 'completed', 'cancelled'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
  try {
    const aid = await getAdvisorId(req.user.id);
    const existing = await prisma.advisorBooking.findFirst({
      where: { id: Number(req.params.id), advisor_id: aid },
    });
    if (!existing) return res.status(404).json({ error: 'Booking not found.' });
    const booking = await prisma.advisorBooking.update({
      where: { id: existing.id },
      data: { status, confirmed_datetime: toDate(confirmed_datetime) },
    });
    res.json({ booking });
  } catch (e) { console.error(e); res.status(500).json({ error: e.message }); }
};

// POST /api/advisors/bookings/:id/report
exports.submitVisitReport = async (req, res) => {
  const { observations, assessment, recommendations, follow_up_date } = req.body;
  if (!observations) return res.status(400).json({ error: 'observations required.' });
  try {
    const aid = await getAdvisorId(req.user.id);
    const existing = await prisma.advisorBooking.findFirst({
      where: { id: Number(req.params.id), advisor_id: aid },
    });
    if (!existing) return res.status(404).json({ error: 'Booking not found.' });

    const report = await prisma.$transaction(async (tx) => {
      const rep = await tx.visitReport.create({
        data: {
          booking_id: existing.id,
          advisor_id: aid,
          observations,
          assessment: assessment || null,
          recommendations: recommendations || null,
          follow_up_date: toDate(follow_up_date),
        },
      });
      await tx.advisorBooking.update({
        where: { id: existing.id },
        data: { status: 'completed' },
      });
      return rep;
    });
    res.status(201).json({ report });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings/:id/review
exports.submitReview = async (req, res) => {
  const { rating, review_text } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'rating 1-5 required.' });
  try {
    const fid = await getFarmerId(req.user.id);
    const bk = await prisma.advisorBooking.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid, status: 'completed' },
      select: { id: true, advisor_id: true },
    });
    if (!bk) return res.status(404).json({ error: 'Completed booking not found.' });

    const review = await prisma.$transaction(async (tx) => {
      const rev = await tx.advisorReview.create({
        data: {
          booking_id: bk.id,
          farmer_id: fid,
          advisor_id: bk.advisor_id,
          rating: Number(rating),
          review_text: review_text || null,
        },
      });
      const agg = await tx.advisorReview.aggregate({
        where: { advisor_id: bk.advisor_id },
        _avg: { rating: true },
        _count: { id: true },
      });
      await tx.advisor.update({
        where: { id: bk.advisor_id },
        data: {
          rating: Number((agg._avg.rating || 0).toFixed(2)),
          review_count: agg._count.id,
        },
      });
      return rev;
    });
    res.status(201).json({ review });
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'Already reviewed.' });
    console.error(e); res.status(500).json({ error: 'Internal server error.' });
  }
};

// GET /api/advisors/bookings/:id/messages
exports.getBookingMessages = async (req, res) => {
  try {
    const booking = await prisma.advisorBooking.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        farmer: { select: { user_id: true } },
        advisor: { select: { user_id: true } },
        animal: { select: { id: true, name: true, tag_id: true, species: true, breed: true, status: true, weight_kg: true } },
      },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.farmer.user_id !== req.user.id && booking.advisor.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }
    const msgRows = await prisma.bookingMessage.findMany({
      where: { booking_id: booking.id },
      include: { sender: { select: { full_name: true } } },
      orderBy: { created_at: 'asc' },
    });
    const messages = msgRows.map(({ sender, ...m }) => ({
      ...m,
      sender_name: sender?.full_name ?? null,
    }));
    res.json({ messages, animal: booking.animal || null });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings/:id/ask-status
exports.askAnimalStatus = async (req, res) => {
  const question = (req.body.question || req.body.message || '').trim() ||
    'Please share the current status, appetite, and symptoms of the animal.';
  try {
    const aid = await getAdvisorId(req.user.id);
    const booking = await prisma.advisorBooking.findFirst({
      where: { id: Number(req.params.id), advisor_id: aid },
      include: {
        farmer: { select: { user_id: true } },
        advisor: { include: { user: { select: { full_name: true } } } },
      },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const created = await prisma.$transaction(async (tx) => {
      const msg = await tx.bookingMessage.create({
        data: {
          booking_id: booking.id,
          sender_id: req.user.id,
          sender_role: 'advisor',
          message: question,
        },
        include: { sender: { select: { full_name: true } } },
      });
      if (booking.animal_access_status !== 'granted') {
        await tx.advisorBooking.update({
          where: { id: booking.id },
          data: { animal_access_status: 'requested' },
        });
      }
      await tx.notification.create({
        data: {
          user_id: booking.farmer.user_id,
          type: 'animal_status_request',
          title: 'Advisor Asked for Animal Status Access',
          body: `${booking.advisor?.user?.full_name || 'Your advisor'} asked: ${question}`,
          data: { booking_id: booking.id },
        },
      });
      return msg;
    });
    const { sender, ...m } = created;
    res.status(201).json({ message: { ...m, sender_name: sender?.full_name ?? null } });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// POST /api/advisors/bookings/:id/reply-status
exports.replyAnimalStatus = async (req, res) => {
  const message = (req.body.message || '').trim();
  const animalStatus = (req.body.animal_status || '').trim() || null;
  const grantAccess = req.body.grant_access !== false;
  if (!message && !animalStatus && req.body.grant_access === undefined) {
    return res.status(400).json({ error: 'Please provide an update message or animal status.' });
  }
  try {
    const fid = await getFarmerId(req.user.id);
    const booking = await prisma.advisorBooking.findFirst({
      where: { id: Number(req.params.id), farmer_id: fid },
      include: {
        farmer: { include: { user: { select: { full_name: true } } } },
        advisor: { select: { user_id: true } },
      },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });

    const nextAccess = grantAccess ? 'granted' : 'declined';
    const fullMsg =
      message ||
      (!grantAccess
        ? 'Declined animal status access request.'
        : animalStatus
          ? `Granted animal status access (${animalStatus}).`
          : 'Granted access to animal status and records.');

    const created = await prisma.$transaction(async (tx) => {
      await tx.advisorBooking.update({
        where: { id: booking.id },
        data: { animal_access_status: nextAccess },
      });
      if (grantAccess && booking.animal_id && animalStatus) {
        await tx.animal.updateMany({
          where: { id: booking.animal_id, farmer_id: fid },
          data: { status: animalStatus },
        });
      }
      const msg = await tx.bookingMessage.create({
        data: {
          booking_id: booking.id,
          sender_id: req.user.id,
          sender_role: 'farmer',
          message: fullMsg,
          animal_status: grantAccess ? animalStatus : null,
        },
        include: { sender: { select: { full_name: true } } },
      });
      await tx.notification.create({
        data: {
          user_id: booking.advisor.user_id,
          type: 'animal_status_reply',
          title: grantAccess ? 'Farmer Granted Animal Status Access' : 'Farmer Declined Status Access',
          body: `${booking.farmer?.user?.full_name || 'Farmer'}: ${fullMsg}`,
          data: { booking_id: booking.id, animal_status: animalStatus, access_status: nextAccess },
        },
      });
      return msg;
    });
    const { sender, ...m } = created;
    res.status(201).json({
      message: { ...m, sender_name: sender?.full_name ?? null },
      animal_access_status: nextAccess,
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

// GET /api/advisors/bookings/:id/animal-status
exports.getBookingAnimalDetails = async (req, res) => {
  try {
    const booking = await prisma.advisorBooking.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        farmer: { select: { user_id: true } },
        advisor: { select: { user_id: true } },
      },
    });
    if (!booking) return res.status(404).json({ error: 'Booking not found.' });
    if (booking.farmer.user_id !== req.user.id && booking.advisor.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    const accessStatus = booking.animal_access_status || 'none';
    if ((req.user.role === 'advisor' && accessStatus !== 'granted') || !booking.animal_id) {
      return res.json({
        access_status: accessStatus,
        animal: null,
        health_records: [],
        feed_records: [],
      });
    }

    const [anRow, health_records, feed_records] = await Promise.all([
      prisma.animal.findUnique({
        where: { id: booking.animal_id },
        include: { farm: { select: { name: true } } },
      }),
      prisma.animalHealthRecord.findMany({
        where: { animal_id: booking.animal_id },
        orderBy: { record_date: 'desc' },
        take: 10,
      }),
      prisma.animalFeedRecord.findMany({
        where: { animal_id: booking.animal_id },
        orderBy: { feed_date: 'desc' },
        take: 10,
      }),
    ]);

    const animal = anRow ? (() => { const { farm, ...r } = anRow; return { ...r, farm_name: farm?.name ?? null }; })() : null;
    res.json({ access_status: accessStatus, animal, health_records, feed_records });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
