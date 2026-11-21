<div align="center">

# Ambo Market

**Marketplace de classificados grátis em Angola** - cars, real estate, electronics, jobs and services.
Peer-to-peer buying and selling, commission-free.

[![Nuxt](https://img.shields.io/badge/Nuxt-4.4-00DC82?logo=nuxt&logoColor=white)](https://nuxt.com)
[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com)
[![Cloudflare](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com)

</div>

---

## About

**Ambo Market** is a classifieds web platform for Angola. Users post listings, search and
filter items, save favorites, chat with sellers and contact them directly (phone / WhatsApp).

The app is server-side rendered with Nuxt 4 and runs on Cloudflare Workers; data, auth and
file storage are powered by Supabase. The UI is entirely in Portuguese (Angola).

### Key features

- **Search** - full-text search with Portuguese stemming and accent-insensitivity (`movel` matches `móvel`)
- **Filters** - by category, city, price and attributes (year, fuel, area, etc.)
- **Posting** - three-step form with client-side photo compression and a draft that survives login
- **Chat** - buyer-seller dialogs with realtime delivery
- **Favorites** - saved listings per account
- **Seller contact** - phone revealed on click, WhatsApp with a pre-filled message
- **Profiles** - public seller page and a private dashboard (`/my/*`)
- **Moderation** - reports, blocklist and a Telegram bot with action buttons
- **SEO** - SSR, sitemaps, JSON-LD, city-specific copy, `/llms.txt`
- **Blog** - articles powered by `@nuxt/content`

## Tech stack

| Layer | Stack |
|-------|-------|
| Framework | [Nuxt 4](https://nuxt.com) (Vue 3.5, SSR, Nitro) |
| UI | [@nuxt/ui 4](https://ui.nuxt.com) + Tailwind CSS v4 |
| Backend / DB | [Supabase](https://supabase.com) (Postgres, Auth, Storage, Realtime) |
| Hosting | [Cloudflare Workers](https://workers.cloudflare.com) (Nitro preset `cloudflare_module`) |
| Blog storage | Cloudflare D1 (`@nuxt/content`) |
| Forms | vee-validate + yup |
| Images | compressed in the browser (`browser-image-compression`), stored in Supabase Storage |

## Requirements

- **Node.js 24** (see [`.nvmrc`](.nvmrc))
- **npm** (the project uses `package-lock.json`)
- A **[Supabase](https://supabase.com) project** with the app schema (see [`supabase/schema.sql`](supabase/schema.sql))

## Getting started

```bash
# 1. Clone the repository
git clone <repo-url> ambo && cd ambo

# 2. Switch to the required Node version (if you use nvm)
nvm install
nvm use

# 3. Install dependencies
npm install

# 4. Create .env from the example and fill in the values
cp .env.example .env

# 5. Start the dev server
npm run dev
```

The app will be available at **http://localhost:3000**.

## Environment variables

All variables live in [`.env.example`](.env.example). Copy it to `.env` and fill in the values.

| Variable | Required | Description |
|----------|:--------:|-------------|
| `NUXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NUXT_PUBLIC_SUPABASE_KEY` | yes | Public `anon` key |
| `NUXT_SUPABASE_SERVICE_KEY` | yes | Secret `service_role` key (server only) |
| `NUXT_PUBLIC_APP_BASE_URL` | yes | Public base URL (SEO meta, sitemap, share links) |
| `NUXT_PUBLIC_GTM_ID` | no | Google Tag Manager container ID |
| `NUXT_PUBLIC_GTM_ENABLED` | no | `true` enables loading GTM |
| `NUXT_GOOGLE_ADSENSE_ID` | no | Google AdSense ID |
| `NUXT_TELEGRAM_BOT_TOKEN` | no | Moderation bot token; without it notifications are skipped |
| `NUXT_TELEGRAM_CHAT_ID` | no | Chat that receives moderation notifications |
| `NUXT_TELEGRAM_WEBHOOK_SECRET` | no | Secret for the bot buttons webhook |
| `NUXT_FACEBOOK_PAGE_ID` | no | Facebook page for the "publish to FB" bot button |
| `NUXT_FACEBOOK_PAGE_TOKEN` | no | Facebook page access token |

> Supabase keys: **Dashboard -> Project Settings -> API**.
> The `service_role` key is secret: never commit it, use it on the server only.

## Project structure

```
├── components/        Vue components (App, Listing, Product, PostForm, Filter, Seo, UI)
├── composables/       reusable logic (useApi, useListingPage, usePosts, useUser...)
├── constants/         reference data (categories, cities, attributes, SEO texts, analytics events)
├── content/           blog articles (@nuxt/content)
├── middleware/        route middleware (auth, filters, validation)
├── pages/             pages and routing
│   ├── [cityId]/...   listings: city -> category -> subcategory -> brand, and product pages
│   ├── my/            user dashboard (listings, favorites, chats, settings)
│   ├── product/       listing creation and the short /product/:id link
│   └── user/          public seller profile
├── plugins/           Nuxt plugins (seo, location, gtm, auth redirect)
├── server/
│   ├── api/           REST endpoints (posts, users, favorites, chats, feedback, telegram)
│   ├── db/            SQL migrations applied by hand in the Supabase SQL Editor
│   └── utils/         server utilities (auth, posts, images, moderation, rateLimit)
├── supabase/          schema dump of the production database
├── tests/             unit tests (vitest)
├── types/             shared TypeScript types, including generated database types
├── utils/             pure helpers shared by client and server
├── wrangler.jsonc     Cloudflare Workers configuration
└── nuxt.config.ts     Nuxt configuration
```

All requests to `/api` go through [`composables/useApi.ts`](composables/useApi.ts); pages and
components do not call `$fetch` directly.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with HMR on `:3000` |
| `npm run build` | Production build for Cloudflare Workers (`.output/`) |
| `npm run lint` | Run ESLint |
| `npm run lintfix` | Auto-fix with ESLint |
| `npm test` | Unit tests (vitest) |
| `npm run typecheck` | Type check (vue-tsc) |

## Database

The schema lives in Supabase. After changing it, refresh the dump and the generated types:

```bash
supabase db dump --remote --schema public -f supabase/schema.sql
supabase gen types typescript --linked > types/database.types.ts
```

Migrations in [`server/db`](server/db) are plain SQL files. Each one says in its header whether
it must run before or after the code deploy.

## Deployment

The app is deployed to Cloudflare Workers from git: a push to `master` triggers the build
(`npm run build`) and the deploy described by [`wrangler.jsonc`](wrangler.jsonc).

- Environment variables are set in the Cloudflare dashboard. `keep_vars` in `wrangler.jsonc`
  keeps them across deploys: do not remove it.
- Blog articles are stored in the D1 database `ambo-content`; the dump is loaded on the first
  request after a deploy.

To check the production bundle locally, stop the dev server (it shares `.nuxt` with the build)
and run:

```bash
npm run build
npx wrangler dev .output/server/index.mjs --assets .output/public --port 8787 --local
```

`wrangler dev` reads variables from `.dev.vars` (see [`.dev.vars.example`](.dev.vars.example)).

## Development

- Code is linted with [`@wiopriph/nuxt4-eslint-config`](https://github.com/wiopriph/nuxt4-eslint-config); run `npm run lint`, `npm test` and `npm run typecheck` before pushing.
- UI strings follow the European Portuguese norm used in Angola, see [`docs/glossario-pt-ao.md`](docs/glossario-pt-ao.md).

---

<div align="center">
<sub>Ambo Market · classificados grátis em Angola</sub>
</div>
