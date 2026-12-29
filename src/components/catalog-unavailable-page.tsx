import Link from 'next/link';
import Image from 'next/image';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export function CatalogUnavailablePage() {
  return (
    <>
      <SiteHeader />
      <main className="catalog-outage-main">
        <section className="catalog-outage" aria-labelledby="catalog-outage-title" role="alert">
          <div className="catalog-outage-card">
            <div className="catalog-outage-copy">
              <p className="catalog-outage-status"><span aria-hidden="true" /> Shop update</p>
              <h1 id="catalog-outage-title">We&apos;re having trouble bringing today&apos;s catch to you.</h1>
              <p className="catalog-outage-description">
                Our product list isn&apos;t loading right now. Please check back shortly, or contact us and we&apos;ll help you find what&apos;s available.
              </p>
              <div className="catalog-outage-actions">
                <Link className="catalog-outage-primary" href="/contact">Contact the shop <span aria-hidden="true">→</span></Link>
                <Link className="catalog-outage-secondary" href="/how-we-dry">How we prepare our catch</Link>
              </div>
              <p className="catalog-outage-note">Items saved in your browser stay on your device while the catalog is unavailable.</p>
            </div>
            <aside className="catalog-outage-brand" aria-label="Sudar Oli Dry Sea Foods">
              <div className="catalog-outage-emblem">
                <Image src="/logo-220.png" alt="" width={176} height={176} priority />
              </div>
              <p className="catalog-outage-brand-name">Sudar Oli</p>
              <p className="catalog-outage-brand-caption">Dry sea foods · Tamil Nadu coast</p>
              <span className="catalog-outage-wave" aria-hidden="true" />
            </aside>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
