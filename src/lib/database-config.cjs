function databaseUrl({ direct = false, env = process.env } = {}) {
  const runtime = env.DATABASE_URL || env.POSTGRES_PRISMA_URL || env.POSTGRES_URL;
  const value = (direct ? env.DATABASE_URL_UNPOOLED || env.DIRECT_URL || runtime : runtime)?.trim();
  if (!value) throw new Error('Set DATABASE_URL in .env to your PostgreSQL connection string.');
  let url;
  try { url = new URL(value); } catch { throw new Error('The configured PostgreSQL connection string is not a valid URL.'); }
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('The database URL must start with postgresql:// or postgres://.');
  return value;
}
function prismaUrl(options) {
  const url = new URL(databaseUrl(options));
  if (!url.searchParams.has('connect_timeout')) url.searchParams.set('connect_timeout', '30');
  if (!url.searchParams.has('pool_timeout')) url.searchParams.set('pool_timeout', '30');
  return url.toString();
}
module.exports = { databaseUrl, prismaUrl };
