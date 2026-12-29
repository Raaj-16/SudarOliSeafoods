import Link from 'next/link';
import { ArrowRight, CheckCircle2, MessageCircle, PackageCheck, Truck } from 'lucide-react';
import { BulkOrderForm } from '@/components/bulk-order-form';
import { CatalogUnavailablePage } from '@/components/catalog-unavailable-page';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { getCatalogProducts, isCatalogUnavailableError } from '@/lib/catalog';
import type { Product } from '@/lib/store-data';
import { getStorefrontSettings, type StorefrontSettings } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

export default async function BulkOrderPage() {
  let products: Product[];
  let settings: StorefrontSettings | null;
  try {
    [products, settings] = await Promise.all([getCatalogProducts(), getStorefrontSettings()]);
  } catch (error) {
    if (!isCatalogUnavailableError(error)) throw error;
    return <CatalogUnavailablePage />;
  }

  return (
    <>
      <SiteHeader />
      <main className="bulk-orders-page">
        <div className="wrap bulk-page-wrap">
          <p className="contact-breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/products">Shop</Link><span>/</span>Bulk orders</p>
          <header className="bulk-page-hero">
            <div className="bulk-page-hero-copy">
              <p className="contact-kicker">For restaurants, caterers and retailers</p>
              <h1>Good dry fish, in the quantities your business needs.</h1>
              <p>
                Choose your fish and share a few details. Our team will check the batch,
                confirm a quote and delivery options with you on WhatsApp.
              </p>
              <div className="bulk-process">
                <div><span><CheckCircle2 size={17} aria-hidden="true" /></span><strong>Choose fish</strong></div>
                <div><span><MessageCircle size={17} aria-hidden="true" /></span><strong>Get a WhatsApp quote</strong></div>
                <div><span><Truck size={17} aria-hidden="true" /></span><strong>Confirm delivery</strong></div>
              </div>
            </div>
            <aside className="bulk-page-note">
              <span className="bulk-page-note-icon"><PackageCheck size={23} aria-hidden="true" /></span>
              <p className="contact-kicker">Made to order</p>
              <h2>Ask first. Confirm together.</h2>
              <p>
                Sending a request doesn&apos;t place an order or take payment. We&apos;ll confirm
                availability, final pricing and payment directly with you.
              </p>
              <Link href="/contact">Need help first? Contact us <ArrowRight size={16} aria-hidden="true" /></Link>
            </aside>
          </header>
          <BulkOrderForm products={products} whatsappNumber={settings?.whatsappNumber ?? ''} />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
