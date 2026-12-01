const { loadEnvConfig } = require('@next/env');
const { getPool } = require('../src/lib/postgres.cjs');
const { migrate } = require('./migrate-postgres.cjs');
const { hashPassword } = require('../src/lib/admin-auth.cjs');
async function main() {
  loadEnvConfig(process.cwd());
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password.length < 8) throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD (at least 8 characters) in .env.');
  const pool = getPool();
  let client;
  try {
    client = await pool.connect();
    await migrate(client);
    const result = await client.query(`INSERT INTO admins (username, email, password_hash)
      VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING id`,
      [username, email, hashPassword(password)]);
    console.log(result.rowCount ? 'Admin created. Sign in at /admin/login.' : 'Admin already exists; credentials were left unchanged.');
  } finally { client?.release(); await pool.end(); }
}
main().catch(error => { console.error(`Admin creation failed: ${error.code || error.message}`); process.exitCode = 1; });
