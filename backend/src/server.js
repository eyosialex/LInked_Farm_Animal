require('dotenv').config();
const app = require('./app');
const { prisma, testConnection } = require('./db');

const PORT = parseInt(process.env.PORT || '5000', 10);

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀  Animal Farm API listening on 0.0.0.0:${PORT}`);

  testConnection()
    .then(() => {
      console.log('✅  PostgreSQL connected via Prisma.');
    })
    .catch((err) => {
      console.error('⚠️  PostgreSQL check failed at startup:', err.message);
    });
});

process.on('SIGTERM', async () => {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
});
