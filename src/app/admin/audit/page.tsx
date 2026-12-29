import { ScrollText } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/require-auth';

export const dynamic = 'force-dynamic';

export default async function AdminAuditPage() {
  await requireAdmin();
  const entries = await prisma.auditLog.findMany({ orderBy: { at: 'desc' }, take: 200 });

  return (
    <main className="admin-page">
      <div className="admin-content">
        <header className="admin-page-heading">
          <div>
            <p className="admin-eyebrow">Store activity</p>
            <h1>Activity log</h1>
            <p>A record of recent administrative changes.</p>
          </div>
          <span className="admin-count-badge"><ScrollText size={15} aria-hidden="true" /> {entries.length} records</span>
        </header>
        <div className="admin-audit-list">
          {entries.length ? entries.map((entry) => (
            <article key={entry.id} className="admin-audit-card">
              <div>
                <p className="admin-audit-action">{entry.entity} updated</p>
                <p className="admin-audit-id">Record {entry.entityId}</p>
                <details className="admin-audit-details">
                  <summary>View change details</summary>
                  <pre>{JSON.stringify({ before: entry.beforeJson, after: entry.afterJson }, null, 2)}</pre>
                </details>
              </div>
              <div className="admin-audit-time">
                <p>Admin {entry.adminId}</p>
                <time>{new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' }).format(entry.at)}</time>
              </div>
            </article>
          )) : (
            <div className="admin-empty-state">
              <ScrollText size={24} aria-hidden="true" />
              <h2>No activity recorded</h2>
              <p>Administrative changes will appear here.</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
