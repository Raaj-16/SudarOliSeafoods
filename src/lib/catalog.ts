import { cache } from 'react';
import { hasDatabaseConfig, prisma } from '@/lib/prisma';
import type { Product } from '@/lib/store-data';
import { getAvailability } from '@/lib/availability';
import { getMemoryCached } from '@/lib/memory-cache';

export class CatalogUnavailableError extends Error {
  constructor() {
    super('The product catalog is temporarily unavailable.');
    this.name = 'CatalogUnavailableError';
  }
}

export function isCatalogUnavailableError(error: unknown): error is CatalogUnavailableError {
  return error instanceof CatalogUnavailableError;
}

const productSelect = {
  id: true,
  name: true,
  localName: true,
  slug: true,
  shortDescription: true,
  description: true,
  rating: true,
  featured: true,
  category: { select: { name: true } },
  variants: {
    select: { id: true, label: true, pricePaise: true, stockQty: true },
    orderBy: { pricePaise: 'asc' as const },
  },
  images: {
    select: { url: true },
    orderBy: { sortOrder: 'asc' as const },
    take: 1,
  },
};

function toStoreProduct(product: Awaited<ReturnType<typeof prisma.product.findFirstOrThrow<{ select: typeof productSelect }>>>): Product {
  const variants = product.variants.map((variant) => ({
    id: variant.id,
    label: variant.label,
    price: Math.round(variant.pricePaise / 100),
    stock: variant.stockQty,
  }));
  const availability = getAvailability(variants);
  return {
    id: product.slug,
    name: product.name,
    local: product.localName,
    slug: product.slug,
    category: product.category.name,
    badge: availability.badge,
    shortDescription: product.shortDescription,
    description: product.description,
    image: product.images[0]?.url ?? '',
    // "From" price = cheapest pack that can actually be bought, else cheapest overall.
    price: (variants.find((variant) => variant.stock > 0) ?? variants[0])?.price ?? 0,
    rating: product.rating,
    stock: Math.max(0, ...product.variants.map((variant) => variant.stockQty)),
    featured: product.featured,
    variants,
    availability,
  };
}

export const getCatalogProducts = cache(async function getCatalogProducts() {
  return getMemoryCached('catalog-products', 10_000, async () => {
    if (!hasDatabaseConfig()) throw new CatalogUnavailableError();
    try {
      const databaseProducts = await prisma.product.findMany({
        where: { isActive: true },
        select: productSelect,
        orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      });
      return databaseProducts.map(toStoreProduct);
    } catch (error) {
      console.error('getCatalogProducts error:', error instanceof Error ? error.message : 'Database query failed');
      throw new CatalogUnavailableError();
    }
  });
});

export const getCatalogProductBySlug = cache(async function getCatalogProductBySlug(slug: string) {
  const products = await getCatalogProducts();
  return products.find((product) => product.slug === slug);
});
