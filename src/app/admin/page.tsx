import Link from 'next/link';
import { ArrowRight, Boxes, ClipboardList, MessageCircle, PackageCheck, Sparkles } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  await requireAdmin();
  const requestKinds = { in: ['bulk', 'enquiry'] };
  const [activeProductCount, availablePackCount, inquiryCount, recentInquiries] = await Promise.all([
    prisma.product.count({ where: { isActive: true } }),
    prisma.productVariant.count({ where: { stockQty: { gt: 0 }, product: { isActive: true } } }),
    prisma.storefrontSubmission.count({ where: { kind: requestKinds } }),
    prisma.storefrontSubmission.findMany({
      where: { kind: requestKinds },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: { id: true, kind: true, customerName: true, createdAt: true },
    }),
  ]);

  const stats = [
    { label: 'Active products', value: activeProductCount, icon: Boxes, note: 'Listed in the storefront' },
    { label: 'Available pack sizes', value: availablePackCount, icon: PackageCheck, note: 'Currently in stock' },
    { label: 'WhatsApp enquiries', value: inquiryCount, icon: MessageCircle, note: 'Bulk and product requests' },
  ];

  return (
    <main className="admin-page">
      <div className="admin-content">
        <header className="admin-welcome">
          <div>
            <p className="admin-eyebrow"><Sparkles size={15} aria-hidden="true" /> Shop operations</p>
            <h1>Welcome to your shop desk</h1>
            <p>Keep your product details and stock up to date, then follow up with customers on WhatsApp.</p>
          </div>
          <Link href="/admin/products" className="admin-primary-link">Manage products <ArrowRight size={17} aria-hidden="true" /></Link>
        </header>

        <div className="admin-stat-grid">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <article className="admin-stat-card" key={stat.label}>
                <span className="admin-stat-icon"><Icon size={19} aria-hidden="true" /></span>
                <p>{stat.label}</p>
                <strong>{stat.value}</strong>
                <small>{stat.note}</small>
              </article>
            );
          })}
        </div>

        <div className="admin-dashboard-grid">
          <section className="admin-panel admin-recent-panel">
            <div className="admin-panel-heading">
              <div>
                <p className="admin-eyebrow">Customer follow-up</p>
                <h2>Recent WhatsApp requests</h2>
              </div>
              <Link href="/admin/inquiries" className="admin-text-link">All requests <ArrowRight size={15} aria-hidden="true" /></Link>
            </div>
            {recentInquiries.length ? (
              <div className="admin-recent-list">
                {recentInquiries.map((inquiry) => (
                  <div className="admin-recent-row" key={inquiry.id}>
                    <span className="admin-recent-icon"><MessageCircle size={16} aria-hidden="true" /></span>
                    <div><strong>{inquiry.customerName || 'Shopper'}</strong><small>{inquiry.kind === 'bulk' ? 'Bulk request' : 'Product enquiry'}</small></div>
                    <time>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(inquiry.createdAt)}</time>
                  </div>
                ))}
              </div>
            ) : (
              <div className="admin-empty-state"><MessageCircle size={21} aria-hidden="true" /><p>No WhatsApp requests yet.</p></div>
            )}
          </section>

          <section className="admin-panel admin-reminder-panel">
            <span className="admin-reminder-icon"><ClipboardList size={21} aria-hidden="true" /></span>
            <p className="admin-eyebrow">How orders work</p>
            <h2>Enquiry first. Confirmation on WhatsApp.</h2>
            <p>This shop does not take online payments. Confirm stock, delivery and payment with the customer directly before treating a request as an order.</p>
            <Link href="/admin/inquiries">Review customer requests <ArrowRight size={15} aria-hidden="true" /></Link>
          </section>
        </div>

        <section className="admin-quick-links">
          <div className="admin-panel-heading">
            <div><p className="admin-eyebrow">Shortcuts</p><h2>Manage your storefront</h2></div>
          </div>
          <div className="admin-shortcut-grid">
            {[
              { href: '/admin/products', title: 'Products & stock', description: 'Update descriptions, prices and availability.', icon: Boxes },
              { href: '/admin/inquiries', title: 'WhatsApp enquiries', description: 'See bulk and product requests from shoppers.', icon: MessageCircle },
              { href: '/admin/settings', title: 'Store settings', description: 'Keep your contact and delivery details current.', icon: ClipboardList },
            ].map((shortcut) => {
              const Icon = shortcut.icon;
              return (
                <Link className="admin-shortcut" href={shortcut.href} key={shortcut.href}>
                  <span><Icon size={19} aria-hidden="true" /></span>
                  <strong>{shortcut.title}</strong>
                  <p>{shortcut.description}</p>
                  <ArrowRight className="admin-shortcut-arrow" size={17} aria-hidden="true" />
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
