# Social Sharing Previews — Cloudflare Pages Setup

## Why this exists

This app is a client-only React SPA (no server-side rendering). Sharing a
lesson link works via `/?lesson=<lesson-id>` (see `App.jsx`), and
`src/utils/documentMeta.js` already updates the page's `<title>` and
`og:*`/`twitter:*` tags **at runtime**, once React has mounted.

The problem: most social platforms' link-preview crawlers (WhatsApp's in
particular, but also many others) fetch the raw HTML of a URL and **do
not execute JavaScript**. They only ever see whatever is literally baked
into `index.html` — never anything `documentMeta.js` changes at runtime.
Without a server-side fix, every shared lesson link would show the exact
same generic app-wide preview card, regardless of which lesson was
actually shared.

## How it's fixed here

A **Cloudflare Pages Function** — `functions/_middleware.js` — runs at
the edge, in front of every request, before the static `index.html` is
served. For any request whose response is HTML, it:

1. **Always** rewrites `og:image`/`twitter:image` to a full **absolute**
   `https://<your-actual-domain>/social-preview.jpg` URL (computed from
   the real request, not hardcoded), and adds `og:url` + a canonical
   `<link>` — both required for reliable crawler previews; a relative
   image URL is exactly the kind of thing WhatsApp's crawler has
   historically failed on.
2. **If** the request has `?lesson=<id>` and that id matches a real
   lesson, it *also* overrides `<title>`, `description`, `og:title`,
   `og:description`, `twitter:title`, and `twitter:description` with that
   specific lesson's name and category — so pasting a specific lesson's
   share link shows *that lesson's name*, not just the app's generic name.

The lesson lookup data (`functions/lesson-manifest.json`) is a small
`{id, lessonName, category}` list, **regenerated automatically on every
build** by `scripts/generate-lesson-manifest.mjs` (wired into
`npm run build` in `package.json`) — it reads directly from
`src/data/lessons.js`, so it can never drift out of sync with the actual
curriculum and never needs to be hand-edited.

The preview image itself is `public/social-preview.jpg` — a purpose-built
**1200×630** JPEG (the size virtually every platform expects for a
large-image link preview card), generated from the app's branding
artwork, not a stretched/cropped copy of the square app icon.

## Deployment requirements on Cloudflare Pages

- **No extra configuration needed** for the Function itself: Cloudflare
  Pages automatically detects and deploys any file under `/functions` as
  a Pages Function — `functions/_middleware.js` applies to every route by
  Pages Functions' own file-based routing convention (a `_middleware.js`
  file runs for all requests under the directory it lives in; at the
  project root, that's the whole site).
- **Build command**: make sure your Pages project's build command is
  `npm run build` (not `vite build` directly) — that's what runs
  `scripts/generate-lesson-manifest.mjs` first, so
  `functions/lesson-manifest.json` exists before the Function needs it.
  If your Pages project has a custom build command configured in its
  dashboard settings, verify it matches `package.json`'s `build` script
  rather than overriding it with a bare `vite build`.
- **Output directory**: `dist` (Vite's default) — should already be set
  from your existing Pages project, unrelated to this change.
- **No environment variables, secrets, or bindings are required** — the
  Function only reads the bundled JSON manifest and the incoming
  request's own URL; it makes no external network calls (no Google
  Sheets, no separate server, no KV/D1 needed).
- This repo has **no `wrangler.toml`** and doesn't need one for this
  feature — Pages' zero-config Functions detection is sufficient. If a
  `wrangler.toml`/`wrangler.jsonc` is added later for some other reason,
  just make sure it doesn't disable or redirect away from the default
  Functions directory.

## How to verify after deploying

This has **not** been tested on a live deployed HTTPS URL from within
this environment (no network access here to deploy or crawl a real
domain) — the above is a correct, complete implementation reviewed
carefully against Cloudflare Pages Functions' documented behavior, but
you should verify it yourself once deployed:

1. Deploy to Cloudflare Pages and open `https://<your-domain>/` in a
   normal browser — confirm the site still works exactly as before (the
   Function should be invisible for normal browsing; it only rewrites the
   HTML text, nothing about the app's behavior).
2. `curl -s https://<your-domain>/ | grep 'og:image'` — confirm the
   printed `content="..."` is a full `https://<your-domain>/social-preview.jpg`
   URL, not a relative `/social-preview.jpg`.
3. Pick any real lesson id from `src/data/lessons.js` and run:
   `curl -s "https://<your-domain>/?lesson=<that-id>" | grep -E 'og:title|og:description|<title>'`
   — confirm the lesson's own name/category appear, not the generic app name.
4. Use a real crawler-testing tool against the deployed URL — e.g.
   Meta's Sharing Debugger, Twitter/X's Card Validator, or simply pasting
   the `?lesson=` link into an actual WhatsApp chat to yourself — to
   confirm the rich preview card (image + lesson title) renders correctly
   end to end. Some platforms (WhatsApp especially) aggressively cache a
   URL's preview the first time they ever see it — if you test the same
   exact URL more than once, you may need to append a harmless dummy
   query param (e.g. `&v=2`) to force a fresh crawl.
