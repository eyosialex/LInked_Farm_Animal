require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT || '3306'),
  user:               process.env.DB_USER     || 'root',
  password:           process.env.DB_PASSWORD || '',
  database:           process.env.DB_NAME     || 'animal_farm',
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
});

/**
 * Drop-in replacement for the old pg query(text, params) interface.
 * Converts PostgreSQL $1,$2 placeholders → MySQL ? placeholders.
 * Returns { rows, rowCount } to match pg behaviour.
 */
const query = async (text, params = []) => {
  // Convert $1, $2, ... → ? (safety net in case any old-style query slips through)
  const sql = text.replace(/\$\d+/g, '?');
  const [result] = await pool.execute(sql, params || []);

  if (Array.isArray(result)) {
    return { rows: result, rowCount: result.length };
  }
  // INSERT / UPDATE / DELETE → ResultSetHeader
  return { rows: [], rowCount: result.affectedRows, insertId: result.insertId };
};

/**
 * Test the connection — called on server startup.
 */
const testConnection = async () => {
  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
};

module.exports = { query, pool, testConnection };
