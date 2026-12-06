require('dotenv').config();
const app = require('./app');
const { prisma, testConnection } = require('./db');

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
