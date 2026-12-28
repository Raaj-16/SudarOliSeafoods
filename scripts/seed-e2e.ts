import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { seedStorefrontData } from '../src/lib/storefront-seed';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required to seed the E2E database.');

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

async function main() {
  await seedStorefrontData(prisma);
  await prisma.productVariant.updateMany({ data: { stockQty: 0 } });
  const nethili = await prisma.product.findUnique({ where: { slug: 'nethili-karuvadu' } });
  if (!nethili) throw new Error('The Nethili E2E fixture was not created.');
  await prisma.productVariant.updateMany({
    where: { productId: nethili.id },
    data: { stockQty: 1 },
  });
}

main()
  .then(async () => { await prisma.$disconnect(); })
  .catch(async (error: unknown) => {
    console.error('E2E fixture setup failed:', error instanceof Error ? error.message : 'unknown error');
    await prisma.$disconnect();
    process.exitCode = 1;
  });
