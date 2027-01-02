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
| `REVALIDATE_SECRET` | Secret for the publish webhook `POST /api/revalidate/` (see below); blank refuses every call |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_AI_TOKEN`, `BLOB_READ_WRITE_TOKEN`, `ENGLISH_BLOB_BASE_URL` | English versions of articles (see "English versions" below); without them `/en/` pages show "Not yet available in English" |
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

## Share image

A page without its own `og:image` gets `public/images/site/share-default.jpg`. On Vercel its URL uses the project's
production domain (`VERCEL_PROJECT_PRODUCTION_URL`, so "Automatically expose System Environment Variables" must be on),
which works before beyondzasya.com is moved to this app. Redeploy after the DNS has moved (not between adding the domain
and moving it), so the URL changes to beyondzasya.com.

## Publish webhook

Saving a post, vrat katha or page in wp-admin refreshes it on the site within seconds, instead of waiting for the
cache to age out. WordPress calls `POST /api/revalidate/` with `Authorization: Bearer <secret>`.

1. Set `REVALIDATE_SECRET` (a long random value) in the Next.js environment.
2. Copy `wordpress/mu-plugins/beyond-zasya-revalidate.php` to `wp-content/mu-plugins/` on WordPress and add to
   `wp-config.php`:

   ```php
   define( 'BZ_REVALIDATE_URL', 'https://beyondzasya.com/api/revalidate/' );
   define( 'BZ_REVALIDATE_SECRET', '<same value as REVALIDATE_SECRET>' );
   ```

   `BZ_REVALIDATE_URL` must end in `/api/revalidate/` (the site uses `trailingSlash: true`, so a URL without the
   slash gets a 308 redirect) and must be reachable from the WordPress server: `localhost` only works if
   WordPress runs on the same machine as Next.
3. Test it (expect `{"ok":true,...}`; a wrong or missing secret gives 401):

   ```bash
   curl -X POST https://beyondzasya.com/api/revalidate/ \
     -H "Authorization: Bearer $REVALIDATE_SECRET" -H "Content-Type: application/json" \
     -d '{"type":"post","slug":"some-post-slug","link":"https://beyondzasya.com/gods/some-post-slug/"}'
   ```

## English versions

An article's English version lives at `/en/<the article's path>/`. It is made once, when the article is saved in
WordPress: the publish webhook above translates its text with Cloudflare Workers AI (`lib/translate.ts`, markup kept as
it was, `lib/html-segments.ts`), cleans it (`lib/sanitize-html.ts`) and stores it as JSON in Vercel Blob
(`lib/english-job.ts`). A page view only reads the stored file (`lib/english-store.ts`) and never translates. Files are
named after a hash of the Hindi text, so an edit that changes the text is shown in English only once it has been
translated again; until then the `/en/` page offers Google Translate and the Hindi article.

The English is machine translated, so search engines are kept off it until a person has read it: add the article's Hindi
path to `lib/reviewed-english.ts` to index it. Until then its `/en/` page is readable but `noindex`, without hreflang and
not in the sitemap.

To translate the articles that already exist, or to repair some, call `POST /api/english/` (same secret as the webhook)
through the thin client:

```bash
node --env-file=.env scripts/english-seed.mjs translate --url https://beyondzasya.com
```

Names with no English translation (gods, holy places, festivals) are written in English letters before translating, from `lib/name-glossary.ts`. After adding names there (and bumping `GLOSSARY_VERSION`), `retranslate` makes again the machine
translations that contain them; imported ones are kept.

`export` and `import` do the same with translations made elsewhere; `node scripts/english-seed.mjs` prints the usage.

## Outage check

Pages that were built while WordPress was up should keep answering (200) when it is down, and an unknown URL should
still be a 404. To check this, use a separate checkout so it doesn't touch the `.next` of a running dev server:

1. `npm ci`, then build against the real WordPress:

   ```bash
   WORDPRESS_API_URL=https://beyondzasya.com/wp-json/wp/v2 npm run build
   ```

2. Start it pointing at a dead address, on port 3100:

   ```bash
   WORDPRESS_API_URL=http://127.0.0.1:59999/wp-json/wp/v2 npx next start -p 3100
   ```

3. `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3100/<path>/` for five built pages (the home page, a
   category, a post, a vrat katha, an author): expect 200 each. The same for one URL that doesn't exist: expect 404.

In PowerShell, set the variable first (`$env:WORDPRESS_API_URL = "..."`) and then run the command; the `VAR=value cmd`
form is bash only.

## Layout

- `app/`: routes. `app/[...path]` serves posts, vrat kathas and category pages at their live-site paths.
- `app/_components/`: shared UI.
- `lib/`: data access (`wordpress.ts`, `youtube.ts`, `smriti.ts`, `analytics.ts`) and helpers (`routes.ts` maps live
  URLs to local routes).