# Production launch checklist

Complete these steps before accepting customer enquiries.

## 1. Database and catalog

- For local development and database commands, use the pooled `DATABASE_URL` for app traffic and the direct `DIRECT_URL` for migrations. In Cloudflare, connect the Worker to Neon through the `HYPERDRIVE` binding configured in `wrangler.jsonc`; do not store database credentials in source control.
- Run `npm run db:generate`, `npm run db:deploy`, and `npm run db:seed`.
- Verify `/api/health` reports a connected database and `/api/catalog` returns the expected catalog and WhatsApp number.
- In the database provider, confirm automated backups or point-in-time recovery are enabled and record how to restore a backup before accepting orders.
- In Admin → Products, confirm every product name, pack size, price, photo, and stock count. Seeded stock is zero by design; set actual availability before opening the shop.
- Confirm the listed contact address, phone numbers, map, operating hours, FSSAI license number, and delivery information with the business owner.

## 2. Administrator access

- Set `ADMIN_EMAILS` in the production deployment environment to only the shop owners' approved Google account email addresses. The seed script synchronizes these addresses to the database admin allowlist.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI` in the production deployment environment. Use the exact HTTPS callback URL `https://<production-domain>/api/auth/google/callback` and register the same URL in Google Cloud Console → OAuth client → Authorized redirect URIs. Production sign-in intentionally fails closed if the redirect URI is missing or invalid.
- Configure `AUTH_BASE_URL` as the production HTTPS origin. For customer registration and password recovery, also set `RESEND_API_KEY` and `AUTH_EMAIL_FROM` to a verified sender in Resend; if these are unset, email-based account flows remain unavailable.
- In Google Cloud Console, review the OAuth consent screen, authorized domains, and published/test-user status. Do not treat a successful local OAuth flow as proof that production sign-in is configured.
- Test sign-in for each approved account. Confirm an unapproved account cannot access `/admin/products` or `/api/admin/*`.
- Test that non-admin accounts cannot access `/admin/*` pages or `/api/admin/*` endpoints.

## 3. Storefront and manual payment flow

- Set the WhatsApp business number in Admin → Store settings and confirm it opens the correct `wa.me` chat from both a product page and the cart.
- Add a product to the cart, change its quantity, and verify the enquiry message includes the current product, pack, quantity, and price.
- Confirm out-of-stock packs cannot be added, and that one remaining pack shows its weight in the availability message.
- Confirm submitting a WhatsApp enquiry does not decrement stock. The shop owner should confirm availability and delivery charges, send the QR code manually, and update stock after confirming the order.
- No payment gateway credentials, checkout callback, or payment webhook are needed for this workflow.

## 4. Admin operations

- Upload and replace a product photo after setting `BLOB_READ_WRITE_TOKEN`.
- Create a product, edit its content and pack prices, update stock, add/remove a pack size, hide/show a listing, and delete a duplicate.
- Confirm products with order history are hidden rather than permanently deleted, and that edits create audit log entries.
- Submit a test contact form and bulk enquiry; confirm both appear in Admin → Inquiries.
- The scheduled Meta business-notification dispatcher is currently disabled. Do not rely on automated notifications; the customer WhatsApp enquiry itself opens a direct conversation with the shop.

## 5. Policies and release

- Review `/privacy`, `/terms`, `/shipping`, and `/refunds` with the business owner. Ensure the pages describe enquiry-based ordering and manual QR payment rather than online checkout.
- Run `npm run lint`, `npx tsc --noEmit`, and `npx opennextjs-cloudflare build`; run the Playwright suite if browser tests are configured.
- Repeat the storefront and admin checks on desktop and mobile.
- Configure database backups, production monitoring, and an incident contact before launch.
- In the deployment provider, verify production environment variables are scoped to Production, redeploy after changing them, and confirm the deployed `/api/health` and `/api/catalog` responses. Record the production URL, deployment identifier, backup restore procedure, monitoring alert destination, and incident contact. Do not run load tests against production without an agreed low-impact limit.

## Cloudflare Workers setup

1. In Cloudflare, create a Hyperdrive configuration for the intended production Neon database. Use the `HYPERDRIVE` binding name and replace the all-zero placeholder ID in `wrangler.jsonc`. The placeholder is not a usable resource ID; `wrangler deploy --dry-run` does not verify that it exists.
2. In **Workers & Pages → your Worker → Settings → Variables and Secrets**, configure the production app values:
   - `ADMIN_EMAILS`: only the approved shop-owner email addresses.
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`: Google OAuth settings, with the exact callback `https://<production-domain>/api/auth/google/callback`.
   - `AUTH_BASE_URL`: the canonical public HTTPS origin with no path or trailing slash.
   - `RESEND_API_KEY` and `AUTH_EMAIL_FROM`: required only for customer email verification and password recovery.
   - `BLOB_READ_WRITE_TOKEN`: required only for administrator product image uploads; uploads use Vercel Blob, independently of the Cloudflare hosting platform.
   Keep secrets server-side and out of source control. `PRISMA_USE_HYPERDRIVE=true` is already set in `wrangler.jsonc`.
3. Add the production domain to the Worker and complete Cloudflare DNS setup. Register the OAuth callback in Google Cloud Console and verify the consent-screen domain.
4. Verify the production Neon branch's backups and restore process. From a trusted local environment, set that branch's `DATABASE_URL` and direct `DIRECT_URL`, then run migrations and seed only the intended production catalog/admin allowlist.
5. Deploy with `npm run deploy`. After deployment, test `/api/health`, `/api/catalog`, approved and unapproved admin access, image upload if configured, and the enquiry flow. Repeat the checks after changing Worker variables or secrets.
6. Configure Cloudflare Worker monitoring and an alert destination; confirm the database provider also alerts on connection, storage, and backup failures. Record the production URL, deployment identifier, backup restore procedure, monitoring alert destination, and incident contact. Do not run load tests against production without an agreed low-impact limit.

## Current environment limitations

This workspace can verify only the local configuration. It cannot verify production provider settings, live environment-variable values, backup restoration, monitoring, or OAuth consent/redirect registration. Configure and verify these in the deployment provider and Google Cloud Console, preferably in staging; do not assume a successful production connection from a local build.
