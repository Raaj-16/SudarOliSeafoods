# Storefront, admin sign-in, and WhatsApp enquiries

## Architecture

- Next.js App Router serves the storefront, admin portal, and API routes.
- PostgreSQL is accessed through Prisma. The catalog, pack prices, stock, store settings, enquiries, and audit history live in the database.
- Customers can browse products, save favourites, and build a cart without signing in. The cart is stored in the browser.
- Checkout is a WhatsApp enquiry, not a payment-gateway flow. The shop confirms availability and delivery charges in WhatsApp, then sends its payment QR code manually. Enquiries do not reserve or decrement stock.
- Product uploads use Vercel Blob. Product images included in `public/products` are used to seed new catalog items.

## Environment

Copy `.env.example` to `.env.local` for local development or set equivalent server-side values in the deployment provider:

- `DATABASE_URL`: pooled PostgreSQL connection string for application traffic.
- `DIRECT_URL`: direct PostgreSQL connection string for migrations.
- `ADMIN_EMAILS`: approved administrator Google account email addresses, comma-separated. Every configured address is granted admin access; keep this list limited to shop owners.
- Optional administrator phone sign-in uses `ADMIN_PHONE_NUMBERS` and `ADMIN_PASSWORD`. Set the password to a randomly generated secret of at least 16 characters. There are no built-in/default administrator phone numbers or passwords.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REDIRECT_URI`: Google sign-in configuration for administrator accounts.
- `BLOB_READ_WRITE_TOKEN`: required for administrator image uploads.
Never expose secrets through `NEXT_PUBLIC_` variables or commit them to source control. The WhatsApp number used to open customer enquiries is managed separately in Admin → Store settings.

## Database setup

1. Configure the PostgreSQL connection strings.
2. Run `npm run db:generate`.
3. Run `npm run db:deploy` to apply the Prisma migrations.
4. Add each shop owner's Google account email to `ADMIN_EMAILS` to grant admin access.
5. Run `npm run db:seed` to create the initial catalog and default storefront settings. Configured admin emails are synchronized to the allowlist; an empty value preserves any existing allowlist.
6. Review all seeded product prices and set actual pack stock in Admin → Products before accepting enquiries. Seeded stock is zero so the site does not claim unverified availability.

The seed maps the earlier sample catalog to the current Sudar Oli product names and adds the cleaned varieties. Existing pack prices and stock are preserved. Default product photos are refreshed from `public/products`; administrator-uploaded Blob images are preserved.

## Administrator sign-in

Only administrators sign in. They may use an allowlisted Google account or, when configured, a phone number from `ADMIN_PHONE_NUMBERS` and the server-only `ADMIN_PASSWORD`. The admin password must be at least 16 characters; it is never prefilled or included in application code. Remove any old default PINs from environment files. Phone sign-in is denied when the allowlist or password is missing. Customers browse, use the cart, and send WhatsApp enquiries without creating an account.

Sign-in attempts are rate-limited per administrator identifier and by the trusted client IP forwarded by Firebase App Hosting. Public contact, bulk, and WhatsApp enquiry submissions also share an IP-based limit in addition to the per-phone limit. Google sign-in rejects accounts that are not on the administrator allowlist.

Successful sign-in creates a random 30-day HttpOnly session cookie; only its hash is stored in PostgreSQL. Admin pages and APIs validate the database session and admin allowlist. Non-admin users receive a not-found response for protected admin routes.

## Catalog, inventory, and images

The shop and `/api/catalog` read active products, pack prices, and stock from PostgreSQL. Prices are stored in paise; admin product forms accept rupees. Admins can add products, edit product copy and photos, update each pack's price and stock, add or remove pack sizes, hide/show products, and delete duplicates. Product changes are written to the audit log. Catalog database failures return an unavailable response instead of a healthy-looking empty shop.

Stock is counted in packs for each variant. A pack size with one pack remaining is labelled “Only 250 g left” (or the applicable weight); zero is sold out. An enquiry does not reduce stock: update inventory in Admin after confirming the order.

## WhatsApp enquiries and notifications

The cart refreshes current prices and stock from `/api/catalog` before creating its WhatsApp message. The customer sends the enquiry directly to the store's configured WhatsApp number. The shop confirms availability and shipping, then shares the payment QR manually. No payment gateway is required or invoked.

`POST /api/storefront/enquiry` records the requested products and quantities for Admin → Inquiries. The customer does not need to be signed in. The scheduled Meta business-notification dispatcher is currently disabled; the customer WhatsApp enquiry works independently and does not require Meta API credentials.

Contact and bulk-order forms are also recorded for the admin. Review their status and delivery behavior in Admin → Inquiries.

## Local and production checks

Without database credentials, catalog and sign-in APIs remain unavailable; without Google OAuth credentials, Google sign-in is disabled; without `ADMIN_PHONE_NUMBERS` and `ADMIN_PASSWORD`, administrator phone sign-in is disabled. There is no development admin bypass.

Run `npm run test:unit` for isolated unit tests. The browser suite uses a separate E2E database: set `E2E_DATABASE_URL` to a dedicated direct PostgreSQL URL, then explicitly set `ALLOW_E2E_DB_RESET=true` in the shell before running `npm run test:e2e`. The script refuses to reset the configured application databases and always starts a fresh local server on port 3100. Never point `E2E_DATABASE_URL` at production.

Before launch, run `npm audit`, `npm audit --omit=dev`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`. Configure and test the real database, allowlisted Google accounts, image storage, WhatsApp number, and manual QR workflow before inviting customers.
