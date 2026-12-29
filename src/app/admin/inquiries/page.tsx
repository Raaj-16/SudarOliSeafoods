import { MessageCircle, PackageCheck } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

function toRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

export default async function AdminInquiriesPage() {
  await requireAdmin();
  const inquiries = await prisma.storefrontSubmission.findMany({
    where: { kind: { in: ['bulk', 'contact', 'enquiry'] } },
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return (
    <main className="admin-page">
      <div className="admin-content">
        <header className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Customer follow-up</p>
            <h1>Messages &amp; enquiries</h1>
            <p>Requests are not confirmed orders. Contact the customer to agree on availability, delivery and payment.</p>
          </div>
          <span className="admin-count-badge"><MessageCircle size={15} aria-hidden="true" /> {inquiries.length} recent</span>
        </header>

        <div className="admin-inquiry-list">
          {inquiries.length ? inquiries.map((inquiry) => {
            const payload = toRecord(inquiry.payload);
            const customer = toRecord(payload.customer);
            const items = Array.isArray(payload.items) ? payload.items : [];
            const kindLabel = inquiry.kind === 'bulk'
              ? 'Bulk request'
              : inquiry.kind === 'enquiry'
                ? 'Product enquiry'
                : 'Contact message';

            return (
              <article key={inquiry.id} className="admin-inquiry-card">
                <header className="admin-inquiry-header">
                  <span className={`admin-inquiry-icon kind-${inquiry.kind}`}>
                    {inquiry.kind === 'contact' ? <MessageCircle size={18} aria-hidden="true" /> : <PackageCheck size={18} aria-hidden="true" />}
                  </span>
                  <div className="admin-inquiry-customer">
                    <h2>{inquiry.customerName || 'Shopper'}</h2>
                    <p>{inquiry.customerPhone || 'No phone provided'}{inquiry.customerEmail ? ` · ${inquiry.customerEmail}` : ''}</p>
                  </div>
                  <span className="admin-kind-badge">{kindLabel}</span>
                  <time>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(inquiry.createdAt)}</time>
                </header>

                {(typeof customer.business === 'string' || typeof customer.location === 'string') && (
                  <div className="admin-inquiry-meta">
                    {typeof customer.business === 'string' && <p><strong>Business:</strong> {customer.business}</p>}
                    {typeof customer.location === 'string' && <p><strong>Location:</strong> {customer.location}</p>}
                  </div>
                )}

                {items.length > 0 && (
                  <ul className="admin-inquiry-items">
                    {items.map((item, index) => {
                      const row = toRecord(item);
                      const quantity = typeof row.quantityKg === 'number'
                        ? `${row.quantityKg} kg`
                        : typeof row.quantity === 'number'
                          ? `× ${row.quantity}${typeof row.variant === 'string' ? ` ${row.variant}` : ''}`
                          : 'Requested';
                      return <li key={`${inquiry.id}-${index}`}><span>{String(row.name ?? 'Product')}</span><strong>{quantity}</strong></li>;
                    })}
                  </ul>
                )}

                {typeof payload.message === 'string' && <p className="admin-inquiry-message">{payload.message}</p>}
                {typeof payload.notes === 'string' && <p className="admin-inquiry-message"><strong>Notes:</strong> {payload.notes}</p>}
                <p className="admin-follow-up-note">Follow up directly with the customer to confirm this request.</p>
              </article>
            );
          }) : (
            <div className="admin-empty-state">
              <MessageCircle size={24} aria-hidden="true" />
              <h2>No messages yet</h2>
              <p>Customer enquiries and contact messages will appear here when received.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
