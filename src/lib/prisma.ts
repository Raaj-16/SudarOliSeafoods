import { getCloudflareContext } from '@opennextjs/cloudflare';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
let productionPrisma: PrismaClient | undefined;

function createPrismaClient() {
  const connectionString = process.env.PRISMA_USE_HYPERDRIVE === 'true'
    ? getCloudflareContext().env.HYPERDRIVE?.connectionString
    : process.env.DATABASE_URL?.trim();

  if (!connectionString) {
    throw new Error('Database connection is not configured.');
  }

  return new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}

function getPrismaClient() {
  if (process.env.NODE_ENV === 'production') {
    productionPrisma ??= createPrismaClient();
    return productionPrisma;
  }

  globalForPrisma.prisma ??= createPrismaClient();
  return globalForPrisma.prisma;
}

export function hasDatabaseConfig() {
  if (process.env.PRISMA_USE_HYPERDRIVE === 'true') return true;

  const value = process.env.DATABASE_URL?.trim() ?? '';
  if (!value) return false;
  return !value.includes('USER:PASSWORD@HOST') && !value.includes('replace-with-your');
}

export const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = getPrismaClient();
    const value = Reflect.get(client, property, client);
    return typeof value === 'function' ? value.bind(client) : value;
  },
});
