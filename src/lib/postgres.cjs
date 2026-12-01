const { Pool } = require('pg');
const { databaseUrl } = require('./database-config.cjs');

function getPool({ direct = false } = {}) {
  const connectionString = databaseUrl({ direct });
  const key = direct ? 'predienPostgresDirect' : 'predienPostgres';
  if (!global[key] || global[key].ended) {
    const pool = new Pool({
      connectionString,
      max: 5,
      connectionTimeoutMillis: 30000,
      idleTimeoutMillis: 30000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
    });

    pool.on('error', (error) => {
      console.error('Unexpected PostgreSQL connection error:', {
        message: error.message,
        code: error.code,
      });
    });

    global[key] = pool;
  }

  return global[key];
}

module.exports = { getPool };