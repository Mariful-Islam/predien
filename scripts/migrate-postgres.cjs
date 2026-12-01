const fs = require('node:fs/promises');
const path = require('node:path');
const { loadEnvConfig } = require('@next/env');
const { getPrisma } = require('../src/lib/prisma.cjs');

async function migrate(db) {
  await db.query('BEGIN');
  try {
    await db.query('SELECT pg_advisory_xact_lock(72634001)');
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
    // Prisma deploy and the legacy runner can both own existing installations.
    // Only completed, non-rolled-back Prisma migrations count as applied.
    const history = await db.query("SELECT to_regclass(format('%I._prisma_migrations', current_schema()))::text AS name");
    const prismaApplied = new Set(history.rows[0]?.name
      ? (await db.query('SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL')).rows.map(row => row.migration_name)
      : []);
    const directory = path.join(__dirname, '../prisma/migrations');
    const folders = (await fs.readdir(directory, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
    for (const folder of folders) {
      // Preserve migration IDs already recorded before moving into prisma/.
      const file = `${folder}.sql`;
      const applied = await db.query('SELECT version FROM schema_migrations WHERE version = $1', [file]);
      if (applied.rowCount) continue;
      if (prismaApplied.has(folder)) {
        await db.query('INSERT INTO schema_migrations(version) VALUES ($1)', [file]);
        continue;
      }
      const sql = await fs.readFile(path.join(directory, folder, 'migration.sql'), 'utf8');
      if (db.queryScript) await db.queryScript(sql);
      else await db.query(sql);
      await db.query('INSERT INTO schema_migrations(version) VALUES ($1)', [file]);
      console.log(`Applied ${file}`);
    }
    await db.query('COMMIT');
  } catch (error) {
    await db.query('ROLLBACK');
    throw error;
  }
}

async function migratePrisma(prisma) {
  await prisma.$transaction(async (tx) => {
    await migrate({
      async query(sql, values = []) {
        if (['BEGIN', 'COMMIT', 'ROLLBACK'].includes(sql)) return { rows: [], rowCount: 0 };
        if (/^SELECT/i.test(sql) && !sql.includes('pg_advisory_xact_lock')) {
          const rows = await tx.$queryRawUnsafe(sql, ...values);
          return { rows, rowCount: rows.length };
        }
        return { rows: [], rowCount: await tx.$executeRawUnsafe(sql, ...values) };
      },
      async queryScript(sql) {
        await tx.$executeRawUnsafe(`DO $predien_migration$ BEGIN\n${sql}\nEND $predien_migration$;`);
      },
    });
  }, { maxWait: 30000, timeout: 120000 });
}
async function main() {
  loadEnvConfig(process.cwd());
  const prisma = getPrisma({ direct: true });
  try {
    await migratePrisma(prisma);
    console.log('PostgreSQL schema is up to date.');
  } finally { await prisma.$disconnect(); }
}
if (require.main === module) main().catch((error) => {
  console.error(`Schema migration failed (${error.code || 'configuration/connection error'}). No pending schema changes were committed.`);
  process.exitCode = 1;
});
module.exports = { migrate, migratePrisma };
