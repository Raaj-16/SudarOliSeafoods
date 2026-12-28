# Sudar Oli Dry Sea Foods

A Next.js storefront and admin app for a small dry-fish shop. It uses Prisma with PostgreSQL (Neon), and is configured for Cloudflare Workers through OpenNext.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and set your PostgreSQL connection strings.
3. Generate the Prisma client and apply migrations:

   ```bash
   npm run db:generate
   npm run db:deploy
   npm run db:seed
   ```

4. Start Next.js with `npm run dev`.

Regular local development uses `DATABASE_URL` and does not require a Cloudflare Hyperdrive binding. The Hyperdrive local connection string is only needed when running the Cloudflare preview.

The seed script creates the initial catalog and synchronizes the configured administrator allowlist. Review product prices and set real stock levels in Admin before accepting enquiries.

## Deploy to Cloudflare Workers

This project uses OpenNext for Cloudflare, Wrangler, and Cloudflare Hyperdrive for PostgreSQL. Cloudflare account resources and production secrets must be configured before deployment.

1. Create a Hyperdrive configuration for the production Neon database, using the `HYPERDRIVE` binding name. Replace the all-zero placeholder ID in `wrangler.jsonc` with the ID of that configuration. The placeholder can pass Wrangler's dry run but cannot connect to a real database.
2. Add the production authentication, email, and upload settings in **Workers & Pages → your Worker → Settings → Variables and Secrets**. Use the exact HTTPS production origin for `AUTH_BASE_URL` and `https://<domain>/api/auth/google/callback` for `GOOGLE_REDIRECT_URI`. Keep secrets out of the repository.
3. From a trusted local environment, set `DATABASE_URL` and `DIRECT_URL` for the intended production Neon branch, then run `npm run db:generate`, `npm run db:deploy`, and `npm run db:seed`. Do not run these commands against development data by mistake.
4. For a local Cloudflare preview, copy `.dev.vars.example` to `.dev.vars`, enter local-only values, and set `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` to a direct PostgreSQL connection string. Then run `npm run preview`. Deploy with `npm run deploy`.
5. After deployment, verify `/api/health`, `/api/catalog`, administrator sign-in, product image upload, and a test enquiry. Follow [the production launch checklist](docs/production-launch-checklist.md) before accepting real enquiries.

Cloudflare uses the Hyperdrive binding at runtime; `DATABASE_URL` and `DIRECT_URL` are for local development and database commands. Product image uploads use Vercel Blob and require `BLOB_READ_WRITE_TOKEN`; the storefront itself does not depend on that service.

## Checks

```bash
npm run lint
npx tsc --noEmit
npm run build
npx opennextjs-cloudflare build
```

The Cloudflare build can take longer on Windows; OpenNext recommends WSL for the most reliable local build experience.

Read [the database, administrator sign-in, and WhatsApp enquiry guide](docs/storefront-submissions.md) for application behavior and configuration details.
