const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Pool } = require('pg');
const { randomBytes } = require('node:crypto');
require('@next/env').loadEnvConfig(process.cwd());
const { ObjectId } = require('mongodb');
const { migrate } = require('../scripts/migrate-postgres.cjs');
const { importData } = require('../scripts/import-mongodb.cjs');
const { createRepository } = require('../src/lib/repository.cjs');
const { entities } = require('../src/lib/entities.cjs');

async function database() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL before running database integration tests.');
  const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1, connectionTimeoutMillis: 10000 });
  const client = await pool.connect();
  const schema = `predien_test_${randomBytes(8).toString('hex')}`;
  await client.query(`CREATE SCHEMA "${schema}"`);
  await client.query(`SET search_path TO "${schema}"`);
  const db = {
    query: (...args) => client.query(...args),
    async close() {
      try {
        await client.query('ROLLBACK');
        await client.query('SET search_path TO public');
        await client.query(`DROP SCHEMA "${schema}" CASCADE`);
      } finally {
        client.release();
        await pool.end();
      }
    },
  };
  try { await migrate(db); } catch (error) { await db.close(); throw error; }
  return db;
}
const keyword = { name: 'Web Development', slug: 'web-development', meta: { title: 'Learn web', keywords: 'web,code' } };
const job = { job_title: 'Developer', slug: 'developer', description: '<p>Build software</p>', salary_range: 'Negotiable', vacancy: '2', duration: 'Full time', location: 'Remote' };

function sourceFixture() {
  const id = () => new ObjectId();
  const now = new Date('2025-04-03T12:00:00Z');
  const categoryId = id(), parentId = id(), topicId = id(), keywordId = id();
  const records = {
    categories: [{ _id: categoryId, name: 'Engineering', slug: 'engineering', createdAt: now, updatedAt: now }],
    topics: [
      { _id: topicId, name: 'Frontend', slug: 'frontend', parent: parentId, createdAt: now, updatedAt: now },
      { _id: parentId, name: 'Software', slug: 'software', parent: null, createdAt: now, updatedAt: now },
    ],
    keywords: [{ _id: keywordId, ...keyword, createdAt: now, updatedAt: now }],
    blogs: [{ _id: id(), title: 'First article', slug: 'first-article', description: '<p>Hello</p>', category: categoryId, topic: topicId, keywords: [keywordId], date: now, meta: { title: 'First' }, legacyField: 'preserved in audit', __v: 4 }],
    jobs: [{ _id: id(), ...job, vacancy: 2, post_date: now }],
    projects: [{ _id: id(), project_name: 'Project', slug: 'project', brief: 'Summary', description: 'Details', type: 'web', post_date: now }],
    products: [{ _id: id(), name: 'Product', slug: 'product', description: 'Product content' }],
    reviews: [{ _id: id(), name: 'Client', position: 'Founder', review: 'Excellent', star: 5, location: 'Dhaka', createdAt: now, updatedAt: now }],
    applications: [{ _id: id(), name: 'Candidate', slug: 'candidate', email: 'test@example.com', phone: '0123', address: 'Dhaka', department: 'CS', university: 'University', cover_letter: 'Hello', post_date: now }],
  };
  return { records, collection: (name) => ({ find: () => records[name] || [] }) };
}

test('schema migration is repeatable; CRUD preserves API IDs, rich text, metadata and validation', async () => {
  const db = await database();
  try {
    await migrate(db);
    const keywords = createRepository('Keyword', db);
    const created = await keywords.create(keyword);
    assert.match(created._id, /^[a-f0-9]{24}$/);
    assert.deepEqual(created.meta, keyword.meta);
    await assert.rejects(keywords.create(keyword), { code: '23505' });
    await assert.rejects(keywords.create({ slug: 'missing-name' }), /name is required/);
    const updated = await keywords.update({ slug: keyword.slug }, { name: 'Updated', _id: 'forbidden' });
    assert.equal(updated._id, created._id);
    assert.equal(updated.name, 'Updated');
    assert.ok(updated.updatedAt >= created.updatedAt);
    assert.equal(await keywords.get({ slug: 'missing' }), null);
    assert.equal(await keywords.update({ slug: 'missing' }, { name: 'No match' }), null);
    assert.deepEqual(await keywords.remove({ _id: created._id }), { acknowledged: true, deletedCount: 1 });
    assert.deepEqual(await keywords.remove({ _id: created._id }), { acknowledged: true, deletedCount: 0 });
    const jobs = createRepository('Job', db);
    assert.equal((await jobs.create(job)).vacancy, 2);
    const reviews = createRepository('Review', db);
    await assert.rejects(reviews.create({ name: 'A', position: 'B', review: 'C', star: 6, location: 'D' }), /between 1 and 5/);
  } finally { await db.close(); }
});

test('keyword search, counts, sorting, pagination and SQL injection handling', async () => {
  const db = await database();
  try {
    const repo = createRepository('Keyword', db);
    for (const [name, slug] of [['Beta', 'b'], ['Alpha', 'a'], ['100%_literal', 'literal']]) await repo.create({ name, slug });
    assert.equal(await repo.count('AL'), 2);
    assert.deepEqual((await repo.list({}, { sortBy: 'name', offset: 1, limit: 1 })).map((row) => row.name), ['Alpha']);
    assert.equal((await repo.list({}, { search: '%_' })).length, 1);
    assert.equal(await repo.count("' OR 1=1 --"), 0);
    await assert.rejects(repo.list({}, { sortBy: 'name; DROP TABLE keywords' }), /Invalid query field/);
    assert.equal(await repo.count(), 3);
  } finally { await db.close(); }
});

test('blog topic population, project filtering and foreign key cleanup', async () => {
  const db = await database();
  try {
    const topics = createRepository('Topic', db);
    const topic = await topics.create({ name: 'Topic', slug: 'topic' });
    const blogs = createRepository('Blog', db);
    const blog = await blogs.create({ title: 'Blog', slug: 'blog', description: '<p>Content</p>', topic, keywords: [] });
    assert.equal((await blogs.get({ _id: blog._id }, { populateTopic: true })).topic.name, 'Topic');
    await topics.remove({ _id: topic._id });
    assert.equal((await blogs.get({ _id: blog._id })).topic, null);
    const projects = createRepository('Project', db);
    await projects.create({ project_name: 'Project', slug: 'project', brief: 'Brief', description: 'Heavy content', type: 'web' });
    const rows = await projects.list({ type: 'web' }, { exclude: ['description'] });
    assert.equal(rows.length, 1);
    assert.equal('description' in rows[0], false);
    assert.deepEqual(await projects.list({ type: 'mobile' }), []);
  } finally { await db.close(); }
});

test('MongoDB import dry run rolls back; apply preserves IDs/references and source-only fields; verify detects drift', async () => {
  const db = await database();
  const source = sourceFixture();
  try {
    await importData(db, source);
    assert.equal(Number((await db.query('SELECT count(*) AS count FROM blogs')).rows[0].count), 0);
    await importData(db, source, { apply: true });
    for (const [name, entity] of Object.entries(entities)) {
      const repo = createRepository(name, db);
      assert.equal((await repo.list()).length, source.records[entity.table].length);
    }
    const repo = createRepository('Blog', db);
    const blog = await repo.get({ slug: 'first-article' }, { populateTopic: true });
    assert.equal(blog._id, String(source.records.blogs[0]._id));
    assert.equal(blog.topic.name, 'Frontend');
    const archived = await db.query("SELECT document FROM mongo_import_documents WHERE collection = 'blogs'");
    assert.equal(archived.rows[0].document.legacyField, 'preserved in audit');
    await importData(db, source, { verifyOnly: true });
    await assert.rejects(importData(db, source, { apply: true }), /already applied/);
    await repo.update({ slug: 'first-article' }, { title: 'Changed' });
    await assert.rejects(importData(db, source, { verifyOnly: true }), /Verification mismatch/);
  } finally { await db.close(); }
});

test('late import failures roll back all collections and the audit archive; nonempty targets are refused', async () => {
  const db = await database();
  try {
    const broken = sourceFixture();
    broken.records.reviews[0].star = 9;
    await assert.rejects(importData(db, broken, { apply: true }));
    assert.equal(Number((await db.query('SELECT count(*) AS count FROM topics')).rows[0].count), 0);
    assert.equal(Number((await db.query('SELECT count(*) AS count FROM mongo_import_documents')).rows[0].count), 0);
    const orphan = sourceFixture();
    orphan.records.blogs[0].topic = new ObjectId();
    await assert.rejects(importData(db, orphan));
    await createRepository('Product', db).create({ name: 'Existing product' });
    await assert.rejects(importData(db, sourceFixture(), { apply: true }), /not empty/);
    assert.equal((await createRepository('Product', db).list()).length, 1);
  } finally { await db.close(); }
});

test('category hierarchy and filtered blog pagination are enforced in Postgres', async () => {
  const db = await database();
  try {
    const topics = createRepository('Topic', db);
    const blogs = createRepository('Blog', db);
    const root = await topics.create({ name: 'Root', slug: 'root' });
    const child = await topics.create({ name: 'Child', slug: 'child', parent: root._id });
    const leaf = await topics.create({ name: 'Leaf', slug: 'leaf', parent: child._id });
    await assert.rejects(topics.create({ name: 'Too deep', slug: 'too-deep', parent: leaf._id }), { code: '23514' });
    await assert.rejects(topics.update({ _id: root._id }, { parent: leaf._id }), { code: '23514' });
    for (let index = 0; index < 13; index++) {
      await blogs.create({ title: `Example ${index}`, slug: `example-${index}`, description: 'Article', topic: leaf._id });
    }
    await blogs.create({ title: 'Example outside filter', slug: 'outside-filter', description: 'Article' });
    const filter = { topic: [leaf._id, child._id] };
    assert.equal(await blogs.count('example', filter), 13);
    assert.equal((await blogs.list(filter, { search: 'example', limit: 12 })).length, 12);
    assert.equal((await blogs.list(filter, { search: 'example', limit: 12, offset: 12 })).length, 1);
  } finally { await db.close(); }
});
