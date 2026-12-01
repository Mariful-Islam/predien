const fs = require('node:fs/promises');
const path = require('node:path');
const { loadEnvConfig } = require('@next/env');
const { getPool } = require('../src/lib/postgres.cjs');

async function migrate(db) {
  await db.query('BEGIN');
  try {
    await db.query('SELECT pg_advisory_xact_lock(72634001)');
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    const directory = path.join(__dirname, '../database/migrations');
    const files = (await fs.readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
    for (const file of files) {
      const applied = await db.query('SELECT version FROM schema_migrations WHERE version = $1', [file]);
      if (applied.rowCount) continue;
      await db.query(await fs.readFile(path.join(directory, file), 'utf8'));
      await db.query('INSERT INTO schema_migrations(version) VALUES ($1)', [file]);
      console.log(`Applied ${file}`);
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

async function main() {
  loadEnvConfig(process.cwd());
  const pool = getPool();
  let client;
  try {
    client = await pool.connect();
    await migrate(client);
    console.log('PostgreSQL schema is up to date.');
  } finally {
    client?.release();
    await pool.end();
  }
}
if (require.main === module) main().catch((error) => {
  console.error(`Schema migration failed (${error.code || 'configuration/connection error'}). No pending schema changes were committed.`);
  process.exitCode = 1;
});
module.exports = { migrate };
