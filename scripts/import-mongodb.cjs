const { loadEnvConfig } = require('@next/env');
const { MongoClient } = require('mongodb');
const { getPool } = require('../src/lib/postgres.cjs');
const { entities } = require('../src/lib/entities.cjs');
const { createRepository, normalize } = require('../src/lib/repository.cjs');
const { isDeepStrictEqual } = require('node:util');

// Convert BSON ObjectIds and dates to their existing API JSON representation.
const jsonValue = (value) => JSON.parse(JSON.stringify(value));
const migrationName = 'mongodb-to-postgresql-v1';

async function verifyDocument(repository, entity, document) {
  const expected = normalize(entity, document, { importing: true });
  const actual = await repository.get({ _id: String(document._id) });
  if (!actual) throw new Error(`Missing imported ${entity.table} record`);
  for (const [field, value] of Object.entries(expected)) {
    const comparable = ['date', 'post_date', 'createdAt', 'updatedAt'].includes(field) && value !== null
      ? new Date(value).toISOString() : value;
    if (!isDeepStrictEqual(jsonValue(actual[field]), jsonValue(comparable))) {
      throw new Error(`Verification mismatch in ${entity.table}.${field}`);
    }
  }
}

async function importData(db, source, { apply = false, verifyOnly = false } = {}) {
  await db.query('BEGIN');
  let active = true;
  try {
    await db.query('SELECT pg_advisory_xact_lock(72634002)');
    const completed = await db.query('SELECT counts FROM data_migrations WHERE name = $1', [migrationName]);
    if (completed.rowCount && !verifyOnly) {
      throw new Error('This import was already applied. Use --verify to compare the source and destination.');
    }
    // Block application writes during import/verification, including writes to empty tables.
    await db.query(`LOCK TABLE ${Object.values(entities).map((entity) => entity.table).join(', ')} IN SHARE ROW EXCLUSIVE MODE`);
    if (!verifyOnly) {
      for (const entity of Object.values(entities)) {
        const result = await db.query(`SELECT count(*) AS count FROM ${entity.table}`);
        if (Number(result.rows[0].count)) throw new Error(`Destination ${entity.table} is not empty; import refused.`);
      }
    }
    const counts = {};
    for (const [name, entity] of Object.entries(entities)) {
      const repository = createRepository(name, db);
      let count = 0;
      for await (const raw of source.collection(entity.table).find({})) {
        const document = jsonValue(raw);
        if (!verifyOnly) {
          await repository.create(document, { importing: true });
          await db.query('INSERT INTO mongo_import_documents(collection, source_id, document) VALUES ($1, $2, $3::jsonb)', [entity.table, String(document._id), JSON.stringify(document)]);
        }
        await verifyDocument(repository, entity, document);
        count++;
      }
      const result = await db.query(`SELECT count(*) AS count FROM ${entity.table}`);
      if (Number(result.rows[0].count) !== count) throw new Error(`Count mismatch for ${entity.table}`);
      counts[entity.table] = count;
      console.log(`${entity.table}: ${count} records verified`);
    }
    // Check deferred foreign keys even when a dry run will be rolled back.
    await db.query('SET CONSTRAINTS ALL IMMEDIATE');
    if (apply && !verifyOnly) {
      await db.query('INSERT INTO data_migrations(name, counts) VALUES ($1, $2::jsonb)', [migrationName, JSON.stringify(counts)]);
      await db.query('COMMIT');
    } else {
      await db.query('ROLLBACK');
    }
    active = false;
    return counts;
  } finally {
    if (active) await db.query('ROLLBACK');
  }
}

async function main() {
  loadEnvConfig(process.cwd());
  const args = process.argv.slice(2);
  if (args.some((arg) => !['--apply', '--verify'].includes(arg)) || (args.includes('--apply') && args.includes('--verify'))) {
    throw new Error('Use no arguments for a dry run, --apply to import, or --verify to compare.');
  }
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI to the source MongoDB database.');
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to the destination PostgreSQL database.');
  const mongo = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  const pool = getPool();
  let client;
  try {
    await mongo.connect();
    // The URI must name the source database, or specify MONGODB_DATABASE explicitly.
    const databaseName = process.env.MONGODB_DATABASE || decodeURIComponent(new URL(process.env.MONGODB_URI).pathname.slice(1));
    if (!databaseName) throw new Error('Specify the source database in MONGODB_URI or MONGODB_DATABASE.');
    client = await pool.connect();
    await importData(client, mongo.db(databaseName), { apply: args.includes('--apply'), verifyOnly: args.includes('--verify') });
    console.log(args.includes('--apply') ? 'Import committed. MongoDB was not changed.' : args.includes('--verify') ? 'Source and destination match.' : 'Dry run passed. All PostgreSQL data writes were rolled back.');
  } finally {
    client?.release();
    await Promise.all([mongo.close(), pool.end()]);
  }
}
if (require.main === module) main().catch((error) => {
  // Do not print driver errors, which can contain source documents or credentials.
  const safeMessage = /^(Set |Specify |Use |Destination |This import |Count mismatch|Verification mismatch|Missing imported)/.test(error.message) ? error.message : 'Check connectivity, required fields, unique values, and reference integrity.';
  console.error(`Import failed (${error.code || 'validation/connection error'}): ${safeMessage} No import changes were committed.`);
  process.exitCode = 1;
});
module.exports = { importData, verifyDocument };
