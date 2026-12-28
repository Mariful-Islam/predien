const { test } = require('node:test');
const assert = require('node:assert/strict');
const { databaseUrl, prismaUrl } = require('../src/lib/database-config.cjs');
const { migrate } = require('../scripts/migrate-postgres.cjs');
const pooled = 'postgresql://user:password@pool.example/db?sslmode=verify-full';
const direct = 'postgresql://user:password@direct.example/db?sslmode=verify-full';
test('runtime uses pooled URL; setup uses direct URL and falls back for local installations', () => {
  const env = { DATABASE_URL: pooled, DATABASE_URL_UNPOOLED: direct };
  assert.equal(databaseUrl({ env }), pooled);
  assert.equal(databaseUrl({ direct: true, env }), direct);
  assert.equal(databaseUrl({ direct: true, env: { DATABASE_URL: pooled } }), pooled);
  assert.equal(databaseUrl({ direct: true, env: { DATABASE_URL: pooled, DIRECT_URL: direct } }), direct);
  assert.throws(() => databaseUrl({ env: {} }), /Set DATABASE_URL/);
  assert.throws(() => databaseUrl({ env: { DATABASE_URL: 'https://invalid' } }), /postgresql/);
});
test('Prisma timeouts preserve TLS and explicit timeout settings', () => {
  const url = new URL(prismaUrl({ env: { DATABASE_URL: pooled + '&connect_timeout=12' } }));
  assert.equal(url.searchParams.get('sslmode'), 'verify-full');
  assert.equal(url.searchParams.get('connect_timeout'), '12');
  assert.equal(url.searchParams.get('pool_timeout'), '30');
});
function fixture(prismaHistory = [], fail = false) {
  const recorded = new Set(), scripts = [], queries = [];
  return { recorded, scripts, queries,
    async query(sql, values = []) {
      queries.push(sql);
      if (sql.includes('to_regclass')) return { rows: [{ name: prismaHistory.length ? '_prisma_migrations' : null }] };
      if (sql.startsWith('SELECT migration_name')) return { rows: prismaHistory.map(migration_name => ({ migration_name })) };
      if (sql.startsWith('SELECT version')) return { rows: [], rowCount: recorded.has(values[0]) ? 1 : 0 };
      if (sql.startsWith('INSERT INTO schema_migrations')) recorded.add(values[0]);
      return { rows: [], rowCount: 0 };
    },
    async queryScript(sql) { if (fail) throw new Error('DDL failed'); scripts.push(sql); }
  };
}
test('Prisma-managed schema is adopted without rerunning table creation; reruns are safe', async () => {
  const db = fixture(['001_initial', '002_import_audit', '003_admins', '004_form_submissions', '005_topic_hierarchy']);
  await migrate(db); await migrate(db);
  assert.equal(db.scripts.length, 0);
  assert.equal(db.recorded.size, 5);
  assert.ok(db.queries.some(sql => sql.includes('current_schema()')));
});
test('fresh databases run migrations and failed DDL rolls back', async () => {
  const fresh = fixture(); await migrate(fresh);
  assert.equal(fresh.scripts.length, 5);
  const failed = fixture([], true);
  await assert.rejects(migrate(failed), /DDL failed/);
  assert.equal(failed.queries.at(-1), 'ROLLBACK');
});
