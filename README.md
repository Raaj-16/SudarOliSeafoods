# Sudar Oli Dry Sea Foods

A Next.js storefront and admin app for a small dry-fish shop. It uses Prisma with Neon PostgreSQL and is designed to run as a server-rendered app on Firebase App Hosting.

## Local development

1. Install dependencies with `npm install`.
2. Install PostgreSQL locally. Configure `listen_addresses = 'localhost'` and `port = 54329`, then restart PostgreSQL. Create a dedicated `sudaroli_dev` database owned by the `sudaroli` user. The example credentials are `sudaroli` / `local_dev_only`; keep this server loopback-only.
3. Copy `.env.development.local.example` to `.env.development.local` (PowerShell: `Copy-Item .env.development.local.example .env.development.local`). If you use different local credentials, update both connection URLs in `.env.development.local`.
4. Generate Prisma Client, apply the migrations, and seed development data:

   ```bash
   npm run db:generate
   npm run db:local:migrate
   npm run db:local:seed
   ```

5. Start Next.js with `npm run dev`.

Development uses native PostgreSQL on loopback port `54329`; Firebase App Hosting continues to use the configured Neon `DATABASE_URL`. The local migration and seed commands refuse to run unless both database URLs target `sudaroli_dev` on loopback port `54329`, so they cannot migrate or seed the Neon URL in `.env.local`. Keep `.env.local` and all production credentials unchanged and uncommitted. The sample password is only for this loopback-only development database.

The local seed creates the storefront catalog and settings and adds demo stock to two Raw products so catalog and bulk-order flows can be tried locally. The production seed still synchronizes the configured administrator allowlist. Review actual stock levels in Admin before accepting live enquiries.

## Deploy to Firebase App Hosting

Use **Firebase App Hosting**, not static Firebase Hosting. This app needs a Node.js server for its Next.js pages, authentication routes, admin APIs, and Prisma database access. Firebase App Hosting is Google's managed Next.js option; it builds the app with Cloud Build and serves it on Cloud Run.

1. Create a Firebase project, enable the Blaze plan for App Hosting, and configure a budget alert.
2. In **Firebase Console → App Hosting**, create a backend. Connect this GitHub repository, select the production branch, set the app root to `/`, choose a region, and enable automatic rollouts. App Hosting deploys new commits pushed to the selected branch.
3. Before the first rollout, configure the backend's environment:
   - Secret values: `DATABASE_URL` (Neon pooled connection string), `GOOGLE_CLIENT_SECRET`, `ADMIN_PASSWORD` (only for phone login), `RESEND_API_KEY`, and `BLOB_READ_WRITE_TOKEN` (only if product image uploads are enabled).
   - Standard values: `ADMIN_EMAILS`, `ADMIN_PHONE_NUMBERS` (if used), `GOOGLE_CLIENT_ID`, `GOOGLE_REDIRECT_URI`, `AUTH_BASE_URL`, and `AUTH_EMAIL_FROM`.
   - `DIRECT_URL` is only needed in the trusted environment where migrations are run; it is not required by the hosted app.
4. Run migrations and seed the intended production Neon branch from a trusted local environment using its pooled `DATABASE_URL` and direct `DIRECT_URL`:

   ```bash
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

5. After the first rollout assigns the App Hosting URL, set `AUTH_BASE_URL` to that HTTPS origin and set `GOOGLE_REDIRECT_URI` to `https://<app-hosting-domain>/api/auth/google/callback`. Register the exact same callback in Google Cloud Console. If you add a custom domain, update these values and Google OAuth's authorized redirect URI to use it, then roll out again.
6. Verify `/api/health`, `/api/catalog`, administrator sign-in, an unapproved account's denied access, product image upload if enabled, and a test enquiry. Follow [the production launch checklist](docs/production-launch-checklist.md) before accepting real enquiries.

Keep server secrets in Firebase App Hosting's **Settings → Environment** as secrets; do not put them in the repository or prefix them with `NEXT_PUBLIC_`. Neon remains the relational database and existing Google OAuth, Resend, and Vercel Blob integrations remain separate services; Firebase Authentication and Firestore are not required for this deployment.

If a Cloudflare Workers build is still being triggered for this repository, disconnect the repository's Workers Builds integration in Cloudflare. It is separate from Firebase App Hosting and is not disabled by deleting Cloudflare files from this source tree.

## Checks

```bash
npm audit
npm audit --omit=dev
npm run test:unit
npm run lint
npx tsc --noEmit
npm run build
```

The Playwright browser suite requires a dedicated, non-production direct PostgreSQL database. Set `E2E_DATABASE_URL`, then explicitly set `ALLOW_E2E_DB_RESET=true` in your shell before running `npm run test:e2e`; the test command resets only that database and refuses to target the configured application database. See the [production launch checklist](docs/production-launch-checklist.md).

Read [the database, administrator sign-in, and WhatsApp enquiry guide](docs/storefront-submissions.md) for application behavior and configuration details.
