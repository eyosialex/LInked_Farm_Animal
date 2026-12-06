require('dotenv').config();
const { PrismaClient } = require('@prisma/client');

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.__animalFarmPrisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (!globalForPrisma.__animalFarmPrisma) {
  globalForPrisma.__animalFarmPrisma = prisma;
}

const toDate = (v) => {
  if (!v) return null;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d;
};

const toNum = (v) => {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  return Number.isNaN(n) ? null : n;
};

const testConnection = async () => {
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
};

module.exports = { prisma, toDate, toNum, testConnection };
