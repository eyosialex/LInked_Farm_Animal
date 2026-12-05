/**
 * setup_db.js — Generates the Prisma client and pushes the PostgreSQL schema.
 * Usage: node setup_db.js
 */
const { execSync } = require('child_process');

console.log('Generating Prisma Client and pushing schema to PostgreSQL...');
execSync('npx prisma generate', { stdio: 'inherit' });
execSync('npx prisma db push', { stdio: 'inherit' });
console.log('✅ PostgreSQL schema is synced via Prisma.');
