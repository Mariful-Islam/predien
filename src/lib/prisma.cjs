const { PrismaClient } = require('@prisma/client');
const { prismaUrl } = require('./database-config.cjs');
function getPrisma({ direct = false } = {}) {
  const key = direct ? 'predienPrismaDirect' : 'predienPrisma';
  if (!global[key]) {
    global[key] = new PrismaClient({ datasources: { db: { url: prismaUrl({ direct }) } } });
  }
  return global[key];
}
module.exports = { getPrisma };
