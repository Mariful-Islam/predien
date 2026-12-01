const { Pool } = require('pg');

function getPool() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Set DATABASE_URL to your PostgreSQL connection string.');
  }
  if (!global.predienPostgres) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 30000,
    });
    pool.on('error', () => console.error('Unexpected idle PostgreSQL connection error'));
    global.predienPostgres = pool;
  }
  return global.predienPostgres;
}

module.exports = { getPool };
