require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { prisma } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth',          require('./routes/auth'));
app.use('/api/ai',            require('./routes/ai'));
app.use('/api/farmers',       require('./routes/farmers'));
app.use('/api/farms',         require('./routes/farms'));
app.use('/api/animals',       require('./routes/animals'));
app.use('/api/advisors',      require('./routes/advisors'));
app.use('/api/marketplace',   require('./routes/marketplace'));
app.use('/api/jobs',          require('./routes/jobs'));
app.use('/api/learning',      require('./routes/learning'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/admin',         require('./routes/admin'));

app.get('/', (_req, res) => {
  res.json({ status: 'OK', service: 'Animal Farm API', health: '/api/health' });
});

app.get('/api/health', async (_req, res) => {
  let dbConnected = false;
  let dbError = null;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch (err) {
    const cleanMsg = String(err?.message || '').trim();
    dbError = cleanMsg ? cleanMsg.split('\n').pop().trim() : 'Database unreachable';
  }
  res.status(dbConnected ? 200 : 503).json({
    status: dbConnected ? 'OK' : 'DEGRADED',
    database: 'PostgreSQL (Prisma)',
    database_connected: dbConnected,
    ...(dbError ? { database_error: dbError } : {}),
    message: dbConnected
      ? 'Animal Farm API is running.'
      : 'Animal Farm API is running, but database connection failed.',
    timestamp: new Date(),
  });
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
