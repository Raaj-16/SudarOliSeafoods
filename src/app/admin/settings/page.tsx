import { AdminSettingsManager } from '@/components/admin-settings-manager';

export default function AdminSettingsPage() {
  return (
    <main className="admin-page">
      <div className="admin-content admin-settings-content">
        <header className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Your storefront</p>
            <h1>Store settings</h1>
            <p>Manage the contact details and delivery information shown to customers.</p>
          </div>
        </header>
        <div className="admin-manager-panel"><AdminSettingsManager /></div>
      </div>
    </main>
  );
}
