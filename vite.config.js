import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { readFileSync } from 'node:fs'

// Batch 3: the app version is written in ONE place only — package.json.
// It is injected at build time as __APP_VERSION__ / __BUILD_DATE__ and read
// through src/utils/version.js, so no other file ever types a version number
// (scripts/check-release.mjs fails the build if one does).
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8'))

// Serves /media/*.opus with the correct Content-Type in the DEV server.
// Vite's dev server infers Content-Type from a trimmed internal MIME
// database (not the full IANA list) — `.opus` is exactly the kind of
// less-common extension that can fall through it and get served as
// `application/octet-stream` (or with no Content-Type at all) instead of
// `audio/ogg`. A wrong/missing Content-Type is a common reason a browser
// refuses to play an <audio> source outright, even when the file itself
// is perfectly valid. This has no effect on the PRODUCTION build (a
// static host like Cloudflare Pages serves files with its own MIME
// detection, independent of Vite entirely) — it only patches local
// `npm run dev` testing, which is where this was actually observed.
function opusMimeTypePlugin() {
  return {
    name: 'opus-mime-type',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.split('?')[0].endsWith('.opus')) {
          res.setHeader('Content-Type', 'audio/ogg')
        }
        next()
      })
    },
  }
}

// Vite config — base: './' makes the built assets use relative paths,
// which works well on Cloudflare Pages regardless of the project's URL path.
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_DATE__: JSON.stringify(new Date().toISOString().slice(0, 10)),
  },
  plugins: [
    react(),
    opusMimeTypePlugin(),
    VitePWA({
      // 'autoUpdate' means a new deploy replaces the cached service worker
      // silently on next load — no "update available" prompt to build.
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.png',
        'brand.jpg',
        'favicon.ico',
        'favicon-32.png',
        'favicon-48.png',
        'apple-touch-icon.png',
        'icon-maskable-192.png',
        'icon-maskable-512.png',
      ],
      manifest: {
        // v1.0.1: explicit, stable identity + scope. Share sheets / install
        // UIs resolve the app's name and icon from this manifest, so it must
        // be unambiguous.
        id: '/',
        scope: '/',
        name: 'منصة النورانية للأطفال',
        short_name: 'النورانية',
        description: 'منصة ألعاب تعليمية تفاعلية للأطفال لتعلّم القاعدة النورانية خطوة بخطوة، من خلال ألعاب تعليمية ممتعة.',
        lang: 'ar',
        dir: 'rtl',
        start_url: '/',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#9b5de5',
        // See public/icon.png / icon-192.png / icon-512.png — generated
        // from the image provided for this app's icon. 'any maskable'
        // lets Android crop it into a circle/squircle safely since the
        // source image already has generous padding around the subject.
        // v1.0.1 (share-sheet icon fix): the old manifest declared ONE file
        // per size with `purpose: 'any maskable'`, which Chrome's
        // Lighthouse/installability checks recommend against and which some
        // OS share sheets / launchers resolve inconsistently (a full-bleed
        // image cropped by the mask, or no icon at all). Now each size is
        // declared twice with a single purpose each: a normal 'any' icon
        // and a dedicated 'maskable' icon with the safe-zone padding
        // already baked in (public/icon-maskable-*.png).
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache the built app shell; media files in public/media are
        // fetched normally (not precached) since lesson content varies.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,jpeg,webp,ttf,woff,woff2}'],
        // Batch 3: stated explicitly (it matches the plugin's default) so that
        // offline navigation to any page can never silently lose its fallback;
        // check-release.mjs fails the build if this line is removed. ttf/woff/
        // woff2 are added to the precache NOW so the local fonts that will be
        // supplied later work offline without touching this file again.
        navigateFallback: 'index.html',
      },
    }),
  ],
  base: './',
  // Not strictly required for files under public/media/ (Vite always
  // serves public/ as-is, regardless of this setting — it only matters
  // for files imported as a JS/CSS module, e.g. `import x from
  // './foo.opus'`), but added for completeness/certainty rather than
  // relying on that distinction being obvious later.
  assetsInclude: ['**/*.opus'],
  build: {
    outDir: 'dist',
  },
})
