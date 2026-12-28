import Link from 'next/link';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export function CatalogUnavailablePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="section" role="alert">
          <div className="wrap">
            <h1>Shop temporarily unavailable</h1>
            <p className="lead">We couldn&apos;t load the current product catalog. Please try again shortly or contact the shop.</p>
            <Link className="btn btn-outline" href="/contact">Contact the shop</Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
