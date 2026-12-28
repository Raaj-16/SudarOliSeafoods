import { notFound } from 'next/navigation';
import { ProductDetailInteractions } from '@/components/product-detail-interactions';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CatalogUnavailablePage } from '@/components/catalog-unavailable-page';
import { getCatalogProducts, isCatalogUnavailableError } from '@/lib/catalog';
import type { Product } from '@/lib/store-data';
import { getStorefrontSettings, type StorefrontSettings } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let catalogProducts: Product[];
  let settings: StorefrontSettings | null;
  try {
    [catalogProducts, settings] = await Promise.all([
      getCatalogProducts(),
      getStorefrontSettings(),
    ]);
  } catch (error) {
    if (!isCatalogUnavailableError(error)) throw error;
    return <CatalogUnavailablePage />;
  }
  const product = catalogProducts.find((item) => item.slug === slug);

  if (!product) {
    notFound();
  }

  return (
    <>
      <SiteHeader />
      <main><ProductDetailInteractions product={product} related={catalogProducts.filter((item) => item.id !== product.id && item.category === product.category).slice(0, 4)} whatsappNumber={settings?.whatsappNumber ?? ''} /></main>
      <SiteFooter />
    </>
  );
}
