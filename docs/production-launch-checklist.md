# Production launch checklist

Complete these steps before accepting customer enquiries.

## 1. Database and catalog

- Use the pooled Neon `DATABASE_URL` for application traffic. Keep the direct `DIRECT_URL` in a trusted environment for Prisma migrations; do not store database credentials in source control.
- Run `npm run db:generate`, `npm run db:deploy`, and `npm run db:seed` against the intended production Neon branch only.
- Verify `/api/health` reports a connected database and `/api/catalog` returns the expected catalog and WhatsApp number.
- In Neon, confirm automated backups or point-in-time recovery are enabled and record how to restore a backup before accepting orders.
- In Admin → Products, confirm every product name, pack size, price, photo, and stock count. Seeded stock is zero by design; set actual availability before opening the shop.
- Confirm the listed contact address, phone numbers, map, operating hours, FSSAI license number, and delivery information with the business owner.

## 2. Administrator access

- Set `ADMIN_EMAILS` in Firebase App Hosting to only the shop owners' approved Google account email addresses. Every configured address receives admin access; the seed script synchronizes these addresses to the database admin allowlist.
- Configure `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`. Use the exact HTTPS callback `https://<app-hosting-domain>/api/auth/google/callback` and register the same URL in Google Cloud Console → OAuth client → Authorized redirect URIs. Production sign-in intentionally fails closed if the redirect URI is missing or invalid.
- Set `AUTH_BASE_URL` to the canonical public HTTPS origin. For customer registration and password recovery, also set `RESEND_API_KEY` and `AUTH_EMAIL_FROM` to a verified sender in Resend; if these are unset, email-based account flows remain unavailable.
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

- Upload and replace a product photo after setting `BLOB_READ_WRITE_TOKEN`. This token is for the existing Vercel Blob upload integration and is optional if image uploads are not needed.
- Create a product, edit its content and pack prices, update stock, add/remove a pack size, hide/show a listing, and delete a duplicate.
- Confirm products with order history are hidden rather than permanently deleted, and that edits create audit log entries.
- Submit a test contact form and bulk enquiry; confirm both appear in Admin → Inquiries.
- The scheduled Meta business-notification dispatcher is currently disabled. Do not rely on automated notifications; the customer WhatsApp enquiry itself opens a direct conversation with the shop.

## 5. Firebase App Hosting and release

- Create a Firebase project and enable the Blaze plan for App Hosting. Set a budget alert for Cloud Build, Cloud Run, and other billable resources.
- Create an App Hosting backend connected to this repository. Use the production branch and app root `/`; automatic rollouts deploy commits pushed to that branch. Firebase App Hosting is required for this dynamic Next.js app; static Firebase Hosting alone does not run the server routes and admin APIs.
- Configure server-side environment values in **Firebase Console → App Hosting → backend → Settings → Environment**. Store `DATABASE_URL`, `GOOGLE_CLIENT_SECRET`, `ADMIN_PASSWORD` (if phone login is used), `RESEND_API_KEY`, and `BLOB_READ_WRITE_TOKEN` as secrets. Set `ADMIN_EMAILS`, `ADMIN_PHONE_NUMBERS` (if used), `GOOGLE_CLIENT_ID`, `GOOGLE_REDIRECT_URI`, `AUTH_BASE_URL`, and `AUTH_EMAIL_FROM` as standard variables. Do not use `NEXT_PUBLIC_` for secrets. `DIRECT_URL` is only required in the trusted migration environment.
- After the first rollout assigns the app URL, update `AUTH_BASE_URL` and `GOOGLE_REDIRECT_URI` to that HTTPS origin, register the exact callback in Google Cloud Console, and redeploy. Repeat this if you later change to a custom domain.
- Run `npm audit`, `npm audit --omit=dev`, `npm run test:unit`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`.
- Run `npm run test:e2e` only with `E2E_DATABASE_URL` set to a dedicated, non-production direct PostgreSQL database and `ALLOW_E2E_DB_RESET=true` explicitly set in your shell. The command resets that database, applies migrations, seeds one orderable product and sold-out products, and launches its own server on port 3100. Never point it at production.
- Repeat the storefront and admin checks on desktop and mobile. Verify `/api/health` and `/api/catalog` on the deployed app.
- Configure Firebase App Hosting monitoring and an alert destination; confirm Neon alerts on connection, storage, and backup failures. Record the production URL, deployment identifier, backup restore procedure, monitoring alert destination, and incident contact. Do not run load tests against production without an agreed low-impact limit.

## Current environment limitations

This workspace can verify only the local configuration. It cannot verify Firebase project billing, App Hosting settings, live secret values, backup restoration, monitoring, OAuth consent/redirect registration, or the live E2E flows without a dedicated test database. Configure and verify these in Firebase, Google Cloud Console, and Neon; do not assume a successful local build proves production is configured.
