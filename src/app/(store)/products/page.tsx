import { ProductsRack } from '@/components/products-rack';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { CatalogUnavailablePage } from '@/components/catalog-unavailable-page';
import { getCatalogProducts, isCatalogUnavailableError } from '@/lib/catalog';
import type { Product } from '@/lib/store-data';

export const dynamic = 'force-dynamic';

export default async function ProductsPage() {
  let products: Product[];
  try {
    products = await getCatalogProducts();
  } catch (error) {
    if (!isCatalogUnavailableError(error)) throw error;
    return <CatalogUnavailablePage />;
  }
  return (
    <>
      <SiteHeader />
      <main><ProductsRack products={products} /></main>
      <SiteFooter />
    </>
  );
}
