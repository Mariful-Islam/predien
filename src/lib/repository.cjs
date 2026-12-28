const { randomBytes } = require('node:crypto');
const { getPrisma } = require('./prisma.cjs');
const runtimeDb = {
  async query(sql, values = []) {
    const prisma = getPrisma();
    if (/^DELETE/i.test(sql)) return { rowCount: await prisma.$executeRawUnsafe(sql, ...values), rows: [] };
    return { rows: await prisma.$queryRawUnsafe(sql, ...values) };
  },
};
const { entities } = require('./entities.cjs');

const quote = (name) => `"${name}"`;
const placeholder = (field, index) => `$${index}${field === 'meta' ? '::jsonb' : ['date', 'post_date', 'createdAt', 'updatedAt'].includes(field) ? '::timestamptz' : field === 'keywords' ? '::text[]' : ''}`;
const referenceId = (value) => value && typeof value === 'object' ? String(value._id ?? value) : value;

function normalize(entity, input, { importing = false } = {}) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Expected an object');
  const output = {};
  for (const field of entity.fields) {
    if (input[field] === undefined) continue;
    let value = input[field];
    if (entity.refs?.includes(field)) value = value === '' ? null : referenceId(value);
    if (field === 'keywords') {
      if (!Array.isArray(value)) throw new Error('keywords must be an array');
      value = value.map(referenceId);
    }
    if (['star', 'vacancy'].includes(field) && value !== null) {
      if (value === '' || !Number.isFinite(Number(value))) throw new Error(`${field} must be a number`);
      value = Number(value);
    }
    if (field === 'meta' && value !== null && (typeof value !== 'object' || Array.isArray(value))) {
      throw new Error('meta must be an object');
    }
    if (!importing && entity.table === 'categories' && typeof value === 'string') {
      value = value.trim();
      if (field === 'slug') value = value.toLowerCase();
    }
    output[field] = value;
  }
  return output;
}

function createRepository(name, db = runtimeDb) {
  const entity = entities[name];
  if (!entity) throw new Error('Unknown entity');
  const fields = ['_id', ...entity.fields];
  const checked = (field) => {
    if (!fields.includes(field)) throw new Error('Invalid query field');
    return quote(field);
  };
  function where(filter, values) {
    const clauses = Object.entries(filter).map(([field, value]) => {
      const column = checked(field);
      if (Array.isArray(value)) {
        values.push(value);
        return `${column} = ANY($${values.length}::text[])`;
      }
      if (value === null) return `${column} IS NULL`;
      if (typeof value !== 'string' && typeof value !== 'number') throw new Error('Invalid filter value');
      values.push(value);
      return `${column} = $${values.length}`;
    });
    return clauses.length ? ` WHERE ${clauses.join(' AND ')}` : '';
  }
  function withSearch(clause, values, search) {
    if (!search) return clause;
    const columns = ['name', 'title', 'job_title', 'project_name', 'slug', 'short_description', 'description', 'review']
      .filter(field => fields.includes(field)).map(checked);
    values.push(search);
    return `${clause}${clause ? ' AND' : ' WHERE'} strpos(lower(concat_ws(' ', ${columns.join(', ')})), lower($${values.length})) > 0`;
  }
  function validate(data, partial = false) {
    for (const field of entity.required || []) {
      if (partial && !(field in data)) continue;
      if (data[field] === undefined || data[field] === null || data[field] === '') throw new Error(`${field} is required`);
    }
    if ('star' in data && (data.star < 1 || data.star > 5)) throw new Error('star must be between 1 and 5');
  }
  return {
    /** @param {Record<string, any>} filter
     * @param {{exclude?: string[], search?: string, sortBy?: string, order?: string, limit?: number, offset?: number}} options
     */
    async list(filter = {}, { exclude = [], search = '', sortBy = '_id', order = 'asc', limit, offset = 0 } = {}) {
      const values = [];
      let clause = where(filter, values);
      clause = withSearch(clause, values, search);
      const columns = fields.filter((field) => !exclude.includes(field)).map(quote).join(', ');
      let sql = `SELECT ${columns} FROM ${entity.table}${clause} ORDER BY ${checked(sortBy)} ${order === 'desc' ? 'DESC' : 'ASC'}, "_id" ASC`;
      if (limit !== undefined) {
        if (!Number.isSafeInteger(limit) || limit < 1 || !Number.isSafeInteger(offset) || offset < 0) throw new Error('Invalid pagination');
        values.push(limit, offset);
        sql += ` LIMIT $${values.length - 1} OFFSET $${values.length}`;
      }
      return (await db.query(sql, values)).rows;
    },
    async count(search = '', filter = {}) {
      const values = [];
      const clause = withSearch(where(filter, values), values, search);
      return Number((await db.query(`SELECT count(*) AS count FROM ${entity.table}${clause}`, values)).rows[0].count);
    },
    async get(filter, { populateTopic = false } = {}) {
      const values = [];
      const clause = where(filter, values);
      if (!clause) throw new Error('A lookup filter is required');
      const row = (await db.query(`SELECT ${fields.map(quote).join(', ')} FROM ${entity.table}${clause} ORDER BY "_id" LIMIT 1`, values)).rows[0] || null;
      if (row && populateTopic && name === 'Blog') {
        row.topic = row.topic ? await createRepository('Topic', db).get({ _id: row.topic }) : null;
      }
      return row;
    },
    async create(input, { importing = false } = {}) {
      const data = normalize(entity, input, { importing });
      validate(data);
      data._id = importing ? String(input._id) : randomBytes(12).toString('hex');
      if (importing && !input._id) throw new Error('Source record has no ID');
      const keys = Object.keys(data);
      const values = keys.map((field) => field === 'meta' && data[field] !== null ? JSON.stringify(data[field]) : data[field]);
      const result = await db.query(`INSERT INTO ${entity.table} (${keys.map(quote).join(', ')}) VALUES (${keys.map((field, index) => placeholder(field, index + 1)).join(', ')}) RETURNING ${fields.map(quote).join(', ')}`, values);
      return result.rows[0];
    },
    async update(filter, input) {
      const data = normalize(entity, input);
      validate(data, true);
      if (entity.timestamps) data.updatedAt = new Date();
      const keys = Object.keys(data);
      if (!keys.length) return this.get(filter);
      const values = keys.map((field) => field === 'meta' && data[field] !== null ? JSON.stringify(data[field]) : data[field]);
      const clause = where(filter, values);
      if (!clause) throw new Error('An update filter is required');
      // Match the former findOneAndUpdate behavior even for non-unique slugs.
      const result = await db.query(`UPDATE ${entity.table} SET ${keys.map((field, index) => `${checked(field)} = ${placeholder(field, index + 1)}`).join(', ')} WHERE "_id" = (SELECT "_id" FROM ${entity.table}${clause} ORDER BY "_id" LIMIT 1) RETURNING ${fields.map(quote).join(', ')}`, values);
      return result.rows[0] || null;
    },
    async remove(filter) {
      const values = [];
      const clause = where(filter, values);
      if (!clause) throw new Error('A deletion filter is required');
      const result = await db.query(`DELETE FROM ${entity.table} WHERE "_id" = (SELECT "_id" FROM ${entity.table}${clause} ORDER BY "_id" LIMIT 1)`, values);
      return { acknowledged: true, deletedCount: result.rowCount };
    },
  };
}
module.exports = { createRepository, normalize };
