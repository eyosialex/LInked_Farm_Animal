/**
 * setup_db.js  —  Creates the database and all tables.
 * Usage:  node setup_db.js
 */
require('dotenv').config();
const mysql = require('mysql2/promise');
const fs    = require('fs');
const path  = require('path');

const DB_NAME = process.env.DB_NAME || 'animal_farm';

const baseConfig = {
  host:           process.env.DB_HOST     || 'localhost',
  port:           parseInt(process.env.DB_PORT || '3306'),
  user:           process.env.DB_USER     || 'root',
  password:       process.env.DB_PASSWORD || '',
  connectTimeout: 10000,
};

async function setup() {
  console.log(`Connecting to MySQL at ${baseConfig.host}:${baseConfig.port} as '${baseConfig.user}'...`);

  let conn;
  try {
    conn = await mysql.createConnection(baseConfig);
    console.log('✅  Connected to MySQL!');
  } catch (err) {
    console.error('❌  Connection failed:', err.message);
    process.exit(1);
  }

  // Step 1: Create the database explicitly
  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\``);
    console.log(`✅  Database '${DB_NAME}' created (or already exists).`);
  } catch (err) {
    console.error('❌  Failed to create database:', err.message);
    await conn.end();
    process.exit(1);
  }

  // Step 2: Switch to it
  try {
    await conn.query(`USE \`${DB_NAME}\``);
    console.log(`✅  Switched to database '${DB_NAME}'.`);
  } catch (err) {
    console.error('❌  Failed to USE database:', err.message);
    await conn.end();
    process.exit(1);
  }

  // Step 3: Read schema and run each CREATE TABLE individually
  const schemaPath = path.join(__dirname, 'src', 'schema_mysql.sql');
  const fullSql    = fs.readFileSync(schemaPath, 'utf8');

  // Extract only CREATE TABLE statements (skip CREATE DATABASE, USE, --)
  const statements = fullSql
    .split(';')
    .map(s => s.trim())
    .filter(s =>
      s.length > 10 &&
      !s.startsWith('--') &&
      !/^\/\*/.test(s) &&
      !/^CREATE DATABASE/i.test(s) &&
      !/^USE\s/i.test(s)
    );

  console.log(`⏳  Running ${statements.length} table creation statements...`);

  let created = 0;
  let skipped = 0;

  for (const stmt of statements) {
    const preview = stmt.substring(0, 60).replace(/\n/g, ' ');
    try {
      await conn.query(stmt);
      created++;
      console.log(`  ✓  ${preview}...`);
    } catch (err) {
      if (err.code === 'ER_TABLE_EXISTS_ERROR') {
        skipped++;
        // Table already exists — fine
      } else {
        console.error(`  ✗  ERROR: ${err.message}`);
        console.error(`     SQL: ${preview}...`);
      }
    }
  }

  await conn.end();

  console.log('');
  console.log('─'.repeat(50));
  console.log(`✅  Complete! ${created} executed, ${skipped} already existed.`);
  console.log('');
  console.log('Next step — start the server:');
  console.log('   node src/server.js');
}

setup().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
