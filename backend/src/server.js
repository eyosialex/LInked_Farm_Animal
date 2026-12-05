require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { prisma, testConnection } = require('./db');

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

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'OK',
    database: 'PostgreSQL (Prisma)',
    message: 'Animal Farm API is running.',
    timestamp: new Date(),
  });
});

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;

testConnection()
  .then(() => {
    console.log('✅  PostgreSQL connected via Prisma.');
    app.listen(PORT, () => console.log(`🚀  Animal Farm API running on port ${PORT}`));
  })
  .catch((err) => {
    console.error('❌  Cannot connect to PostgreSQL:', err.message);
    console.error('   Check DATABASE_URL in .env or run docker compose up -d');
    process.exit(1);
  });

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
