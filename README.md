# Beyond Zasya

The new beyondzasya.com front end, built with Next.js 16 (App Router, Cache Components) and Tailwind CSS 4. Articles,
vrat kathas, pages, authors and web stories come from the existing WordPress site through its REST API. Videos
come from YouTube, and the Panchang comes from Smriti.

> This Next.js version has breaking changes from older releases. Read the guides in `node_modules/next/dist/docs/`
> before changing framework code (see `AGENTS.md`).

## Setup

Requires Node 20 or later.

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

### Environment variables

`.env.example` lists all of them with comments. Only one is required, also for `npm run build`: without
`WORDPRESS_API_URL` every WordPress page builds as an error or empty state. `.env*` files are not in git, so a
fresh clone or copy needs its own.

| Variable | Needed for |
| --- | --- |
| `WORDPRESS_API_URL` | **Required.** The wp/v2 REST base, e.g. `https://beyondzasya.com/wp-json/wp/v2` |
| `YOUTUBE_API_KEY` | Full `/videos` archive (without it, only the latest 15 uploads from RSS) |
| `GA_PROPERTY_ID`, `GA_CLIENT_EMAIL`, `GA_PRIVATE_KEY` | "Most read" lists from Google Analytics (without them, a hand-picked list) |
| `SMTP_*`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL` | Contact form email |
| `BREVO_*` | Newsletter sign-up |
| `GA_ID` | GA4 measurement id (`G-…`); analytics loads only after cookie consent |
| `SMRITI_API_URL` | Panchang API base (defaults to `https://smriti-api.zasyasolutions.com/v1`) |

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Type check. Runs `next typegen` first: types such as `LayoutProps` are generated into `.next/types` (`npm install` also generates them, so `npx tsc --noEmit` works after it) |
| `npm run check:urls -- <baseUrl>` | Compare every live sitemap URL with `<baseUrl>` (see below) |

## URL check (launch parity)

`scripts/check-urls.mjs` reads the live Rank Math sitemaps (`https://beyondzasya.com/sitemap_index.xml`). It
requests each path on both the live site and `<baseUrl>` without following redirects, and compares:

- the HTTP status
- the redirect target
- the `<title>`
- the canonical link

It also requests an unknown URL twice on each site to catch soft 404s, meaning a missing page that answers 200.

```bash
npm run build && npm run start                     # in one terminal
npm run check:urls -- http://localhost:3000         # in another
```

The script prints a summary and every mismatch, and writes the same report to `url-check-diff.txt` (git-ignored). It
exits with `1` when anything differs, or with `2` when the arguments are wrong or the live sitemaps can't be read.

Options:

- `--live <url>`: the reference site (default `https://beyondzasya.com`)
- `--out <file>`: where to write the report
- `--concurrency <n>`: how many paths to check at once (default 4)
- `--limit <n>`: check only the first `n` URLs, for a quick run

## Layout

- `app/`: routes. `app/[...path]` serves posts, vrat kathas and category pages at their live-site paths.
- `app/_components/`: shared UI.
- `lib/`: data access (`wordpress.ts`, `youtube.ts`, `smriti.ts`, `analytics.ts`) and helpers (`routes.ts` maps live
  URLs to local routes).
