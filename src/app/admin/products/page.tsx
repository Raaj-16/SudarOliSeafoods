import { AdminProductsManager } from '@/components/admin-products-manager';
import { requireAdmin } from '@/lib/require-auth';

export default async function AdminProductsPage() {
  await requireAdmin();
  return (
    <main className="admin-page">
      <div className="admin-content">
        <header className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Store catalogue</p>
            <h1>Products &amp; stock</h1>
            <p>Keep product details, prices and available pack sizes accurate for shoppers.</p>
          </div>
        </header>
        <div className="admin-manager-panel"><AdminProductsManager /></div>
      </div>
    </main>
  );
}
