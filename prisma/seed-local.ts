import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { seedStorefrontData } from '../src/lib/storefront-seed';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required for the local-only seed.');

const database = new URL(databaseUrl);
const localHosts = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
if (!['postgres:', 'postgresql:'].includes(database.protocol) ||
    !localHosts.has(database.hostname) ||
    database.port !== '54329' ||
    decodeURIComponent(database.pathname.slice(1)) !== 'sudaroli_dev') {
  throw new Error('Local seed refused: DATABASE_URL must target loopback database sudaroli_dev.');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  await seedStorefrontData(prisma);
  await prisma.productVariant.updateMany({
    where: { sku: { in: ['NETHILI-250', 'MATHI-250'] } },
    data: { stockQty: 12 },
  });
  console.log('Local catalog and storefront settings seeded. Two Raw products have demo stock for development.');
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (error: unknown) => {
    console.error(error);
    await prisma.$disconnect();
    process.exitCode = 1;
  });
