const { prisma, toDate } = require('../db');

exports.getJobs = async (req, res) => {
  try {
    const where = { status: 'open' };
    if (req.query.location) where.location = { contains: String(req.query.location), mode: 'insensitive' };
    if (req.query.job_type) where.job_type = String(req.query.job_type);
    if (req.query.search) {
      const q = String(req.query.search);
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rows = await prisma.farmJob.findMany({
      where,
      include: {
        poster: { select: { full_name: true } },
        farm: { select: { name: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    const jobs = rows.map(({ poster, farm, ...j }) => ({
      ...j,
      poster_name: poster?.full_name ?? null,
      farm_name: farm?.name ?? null,
    }));
    res.json({ jobs });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getJob = async (req, res) => {
  try {
    const row = await prisma.farmJob.findUnique({
      where: { id: Number(req.params.id) },
      include: {
        poster: { select: { full_name: true } },
        farm: { select: { name: true, location: true } },
      },
    });
    if (!row) return res.status(404).json({ error: 'Job not found.' });
    const { poster, farm, ...j } = row;
    res.json({
      job: {
        ...j,
        poster_name: poster?.full_name ?? null,
        farm_name: farm?.name ?? null,
        farm_location: farm?.location ?? null,
      },
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.createJob = async (req, res) => {
  const { farm_id, title, description, location, job_type, required_skills, duration, compensation, schedule, application_deadline } = req.body;
  if (!title || !description) return res.status(400).json({ error: 'title and description required.' });
  try {
    const job = await prisma.farmJob.create({
      data: {
        posted_by: req.user.id,
        farm_id: farm_id ? Number(farm_id) : null,
        title,
        description,
        location: location || null,
        job_type: job_type || 'full_time',
        required_skills: required_skills || [],
        duration: duration || null,
        compensation: compensation || null,
        schedule: schedule || null,
        application_deadline: toDate(application_deadline),
      },
    });
    res.status(201).json({ job });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateJob = async (req, res) => {
  const data = {};
  const allowed = ['title', 'description', 'location', 'job_type', 'duration', 'compensation', 'schedule', 'status'];
  for (const k of allowed) {
    if (req.body[k] !== undefined) data[k] = req.body[k];
  }
  if (req.body.application_deadline !== undefined) data.application_deadline = toDate(req.body.application_deadline);
  if (req.body.required_skills !== undefined)      data.required_skills      = req.body.required_skills;
  if (!Object.keys(data).length) return res.status(400).json({ error: 'No fields.' });

  try {
    const existing = await prisma.farmJob.findFirst({
      where: { id: Number(req.params.id), posted_by: req.user.id },
    });
    if (!existing) return res.status(404).json({ error: 'Job not found.' });
    const job = await prisma.farmJob.update({ where: { id: existing.id }, data });
    res.json({ job });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.deleteJob = async (req, res) => {
  try {
    await prisma.farmJob.updateMany({
      where: { id: Number(req.params.id), posted_by: req.user.id },
      data: { status: 'closed' },
    });
    res.json({ message: 'Job closed.' });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyJobs = async (req, res) => {
  try {
    const rows = await prisma.farmJob.findMany({
      where: { posted_by: req.user.id },
      include: { farm: { select: { name: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({ jobs: rows.map(({ farm, ...j }) => ({ ...j, farm_name: farm?.name ?? null })) });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.applyForJob = async (req, res) => {
  const { cover_message, experience, skills, availability } = req.body;
  try {
    const application = await prisma.jobApplication.create({
      data: {
        job_id: Number(req.params.id),
        applicant_id: req.user.id,
        cover_message: cover_message || null,
        experience: experience || null,
        skills: skills || [],
        availability: availability || null,
      },
    });
    res.status(201).json({ application });
  } catch (e) {
    if (e.code === 'P2002') return res.status(409).json({ error: 'Already applied.' });
    console.error(e); res.status(500).json({ error: 'Internal server error.' });
  }
};

exports.getApplications = async (req, res) => {
  try {
    const job = await prisma.farmJob.findFirst({
      where: { id: Number(req.params.id), posted_by: req.user.id },
      select: { id: true },
    });
    if (!job) return res.status(403).json({ error: 'Not authorized.' });

    const rows = await prisma.jobApplication.findMany({
      where: { job_id: job.id },
      include: { applicant: { select: { full_name: true, email: true, phone_number: true } } },
      orderBy: { created_at: 'desc' },
    });
    res.json({
      applications: rows.map(({ applicant, ...ja }) => ({ ...ja, ...applicant })),
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.updateApplicationStatus = async (req, res) => {
  const { status } = req.body;
  const valid = ['reviewed', 'shortlisted', 'rejected', 'hired'];
  if (!valid.includes(status)) return res.status(400).json({ error: `status must be: ${valid.join(', ')}` });
  try {
    const existing = await prisma.jobApplication.findFirst({
      where: { id: Number(req.params.id), job: { posted_by: req.user.id } },
    });
    if (!existing) return res.status(404).json({ error: 'Application not found.' });
    const application = await prisma.jobApplication.update({
      where: { id: existing.id },
      data: { status },
    });
    res.json({ application });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};

exports.getMyApplications = async (req, res) => {
  try {
    const rows = await prisma.jobApplication.findMany({
      where: { applicant_id: req.user.id },
      include: {
        job: { select: { title: true, location: true, job_type: true, status: true } },
      },
      orderBy: { created_at: 'desc' },
    });
    res.json({
      applications: rows.map(({ job, ...ja }) => ({
        ...ja,
        job_title: job?.title ?? null,
        job_location: job?.location ?? null,
        job_type: job?.job_type ?? null,
        job_status: job?.status ?? null,
      })),
    });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Internal server error.' }); }
};
