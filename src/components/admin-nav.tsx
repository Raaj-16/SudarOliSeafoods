'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Boxes, ExternalLink, LayoutDashboard, LogOut, MessageSquare, Settings, ScrollText } from 'lucide-react';

const navItems = [
  { label: 'Overview', href: '/admin', icon: LayoutDashboard },
  { label: 'Products & stock', href: '/admin/products', icon: Boxes },
  { label: 'WhatsApp enquiries', href: '/admin/inquiries', icon: MessageSquare },
  { label: 'Store settings', href: '/admin/settings', icon: Settings },
  { label: 'Activity log', href: '/admin/audit', icon: ScrollText },
];

export function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await fetch('/api/auth/session', { method: 'DELETE' });
    router.push('/');
    router.refresh();
  }

  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <Link href="/admin" className="admin-brand">
        <Image src="/logo-220.png" alt="" width={42} height={42} />
        <span><strong>Sudar Oli</strong><small>SHOP ADMIN</small></span>
      </Link>
      <p className="admin-nav-caption">Store management</p>
      <nav className="admin-nav-items">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`admin-nav-link${active ? ' is-active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="admin-nav-footer">
        <Link href="/" className="admin-nav-link admin-store-link">
          <ExternalLink size={17} aria-hidden="true" />
          <span>View storefront</span>
        </Link>
        <button type="button" onClick={signOut} className="admin-signout">
          <LogOut size={17} aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
