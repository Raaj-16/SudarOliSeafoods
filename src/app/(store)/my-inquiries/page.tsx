import Link from 'next/link';
import { Prisma } from '@prisma/client';
import { ArrowRight, MessageCircle, PackageCheck } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { requireCustomer } from '@/lib/require-auth';
import { hasDatabaseConfig, prisma } from '@/lib/prisma';

type InquiryItem = {
  name?: string;
  variant?: string;
  quantity?: number;
  quantityKg?: number;
};

function getInquiryItems(payload: unknown): InquiryItem[] {
  if (!payload || typeof payload !== 'object' || !('items' in payload)) return [];
  const items = payload.items;
  if (!Array.isArray(items)) return [];
  return items.filter((item): item is InquiryItem => Boolean(item) && typeof item === 'object');
}

export default async function MyInquiriesPage() {
  const user = await requireCustomer();
  const verifiedEmail = user.emailVerifiedAt && user.email ? user.email.toLowerCase() : null;
  const identityFilter: Prisma.StorefrontSubmissionWhereInput[] = [
    { userId: user.id },
    ...(verifiedEmail ? [{ customerEmail: { equals: verifiedEmail, mode: Prisma.QueryMode.insensitive } }] : []),
  ];
  const inquiries = hasDatabaseConfig()
    ? await prisma.storefrontSubmission.findMany({
        where: {
          kind: { in: ['enquiry', 'bulk'] },
          OR: identityFilter,
        },
        orderBy: { createdAt: 'desc' },
        take: 100,
      })
    : [];

  return (
    <>
      <SiteHeader />
      <main className="customer-history-page">
        <div className="wrap customer-history-wrap">
          <p className="contact-breadcrumb"><Link href="/">Home</Link><span>/</span>My history</p>
          <header className="customer-history-heading">
            <div>
              <p className="contact-kicker">Your Sudar Oli account</p>
              <h1>WhatsApp order history</h1>
              <p>
                These are requests you sent to the shop, not confirmed or paid orders.
                Availability, delivery and payment are confirmed with you on WhatsApp.
              </p>
            </div>
            <Link href="/products" className="commerce-primary-link">
              Browse the shop <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </header>

          {!user.emailVerifiedAt && (
            <p className="customer-history-note">
              Only requests sent while signed in appear here. Verify your account email to
              match future requests sent with that same email.
            </p>
          )}

          {inquiries.length === 0 ? (
            <section className="customer-history-empty">
              <span className="customer-history-empty-icon"><MessageCircle size={25} aria-hidden="true" /></span>
              <h2>No WhatsApp requests yet</h2>
              <p>
                When you send a cart enquiry or bulk request while signed in, it will be
                saved here for reference.
              </p>
              <Link href="/products" className="commerce-primary-link">
                Explore products <ArrowRight size={17} aria-hidden="true" />
              </Link>
            </section>
          ) : (
            <div className="customer-history-list">
              {inquiries.map((inquiry) => {
                const items = getInquiryItems(inquiry.payload);
                return (
                  <article key={inquiry.id} className="customer-history-card">
                    <div className="customer-history-card-heading">
                      <div className="customer-history-card-icon">
                        <PackageCheck size={20} aria-hidden="true" />
                      </div>
                      <div>
                        <p className="customer-history-type">
                          {inquiry.kind === 'bulk' ? 'Bulk WhatsApp request' : 'Product enquiry'}
                        </p>
                        <h2>
                          {new Intl.DateTimeFormat('en-IN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }).format(inquiry.createdAt)}
                        </h2>
                      </div>
                      <span className="customer-history-status">Sent for confirmation</span>
                    </div>
                    {items.length > 0 && (
                      <ul className="customer-history-items">
                        {items.map((item, index) => (
                          <li key={`${item.name ?? 'item'}-${index}`}>
                            <span>{item.name || 'Product request'}{item.variant ? ` · ${item.variant}` : ''}</span>
                            <strong>
                              {typeof item.quantityKg === 'number'
                                ? `${item.quantityKg} kg`
                                : typeof item.quantity === 'number'
                                  ? `× ${item.quantity}`
                                  : 'Requested'}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className="customer-history-reminder">
                      Payment and order confirmation happen directly with the shop.
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
