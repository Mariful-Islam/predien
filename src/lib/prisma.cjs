const { PrismaClient } = require('@prisma/client');

function getPrisma() {
  if (!global.predienPrisma) {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_PRISMA_URL || process.env.POSTGRES_URL;
    if (!url) throw new Error('Set DATABASE_URL to a PostgreSQL connection string.');
    global.predienPrisma = new PrismaClient({ datasources: { db: { url } } });
  }
  return global.predienPrisma;
}
module.exports = { getPrisma };
