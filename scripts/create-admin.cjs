const { loadEnvConfig } = require('@next/env');
const { getPrisma } = require('../src/lib/prisma.cjs');
const { migratePrisma } = require('./migrate-postgres.cjs');
const { hashPassword } = require('../src/lib/admin-auth.cjs');
async function main() {
  loadEnvConfig(process.cwd());
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase() || null;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password || password.length < 8) throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD (at least 8 characters) in .env.');
  const prisma = getPrisma({ direct: true });
  try {
    await migratePrisma(prisma);
    const result = await prisma.$queryRawUnsafe(`INSERT INTO admins (username, email, password_hash)
      VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING id`,
      username, email, hashPassword(password));
    console.log(result.length ? 'Admin created. Sign in at /admin/login.' : 'Admin already exists; credentials were left unchanged.');
  } finally { await prisma.$disconnect(); }
}
main().catch(error => {
  const code = error.meta?.code || error.code;
  const hint = ['P1001', 'P1002', 'ETIMEDOUT', 'EAI_AGAIN', 'ENOTFOUND'].includes(code)
    ? 'Cannot reach PostgreSQL. Check the database hostname, network access, and DATABASE_URL_UNPOOLED in .env.'
    : ['P1000', '28P01'].includes(code) ? 'PostgreSQL rejected the credentials. Check the database username and password in .env.'
    : code ? `Database operation failed (${code}). Run npm run db:migrate to check schema setup.`
    : error.message;
  console.error(`Admin creation failed: ${hint}`);
  process.exitCode = 1;
});
