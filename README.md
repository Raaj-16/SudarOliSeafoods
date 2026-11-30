# Sudaroli-SeaFoods

This is the Sudar Oli Dry Sea Foods storefront and admin application, built with Next.js, Prisma, and PostgreSQL.

## Local development

Install dependencies, configure `.env.local`, apply the database schema, seed initial data, and start the app:

```bash
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

Configure administrator phone sign-in with a private `ADMIN_PHONE_NUMBERS` allowlist and a unique `ADMIN_PASSWORD` of at least 16 characters. Never use a default PIN or commit these values. Customer email/password registration and recovery require a verified Resend sender configured with `RESEND_API_KEY`, `AUTH_EMAIL_FROM`, and `AUTH_BASE_URL`; Google sign-in is also available.

For Windows PowerShell, if you need to run on port 3001, set `$env:PORT='3001'` before `npm run dev`.

## Operations and release

- Read [the production launch checklist](docs/production-launch-checklist.md) before deploying or accepting live orders.
- Read [the database, administrator sign-in, and WhatsApp enquiry guide](docs/storefront-submissions.md) for provider configuration.
- Run `npm run lint`, `npm run build`, and `npx playwright test` before release.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy on Cloudflare Workers

This project uses [OpenNext for Cloudflare](https://opennext.js.org/cloudflare) with Cloudflare Hyperdrive and Prisma's `pg` adapter. Create a Hyperdrive resource for the Neon database, replace the placeholder ID in `wrangler.jsonc`, and configure the Worker secrets listed in `.dev.vars.example` before deploying. For local preview, set `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` in the shell to a direct Postgres connection string. Then use:

```bash
npm run preview
npm run deploy
```

`npm run build` remains the Next.js build used by Vercel, which continues to read the pooled `DATABASE_URL`. Static assets are cached through `public/_headers`; no R2 incremental cache is configured because the app currently does not use ISR or on-demand revalidation. Set `BLOB_READ_WRITE_TOKEN` in Cloudflare to enable product image uploads.
