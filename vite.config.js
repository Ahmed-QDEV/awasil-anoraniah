import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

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
  plugins: [
    react(),
    opusMimeTypePlugin(),
    VitePWA({
      // 'autoUpdate' means a new deploy replaces the cached service worker
      // silently on next load — no "update available" prompt to build.
      registerType: 'autoUpdate',
      includeAssets: ['icon.png', 'brand.jpg'],
      manifest: {
        name: 'منصة النورانية للأطفال',
        short_name: 'النورانية',
        description: 'منصة ألعاب تعليمية تفاعلية للأطفال لتعلّم القاعدة النورانية خطوة بخطوة، من خلال ألعاب تعليمية ممتعة.',
        lang: 'ar',
        dir: 'rtl',
        start_url: '.',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#9b5de5',
        // See public/icon.png / icon-192.png / icon-512.png — generated
        // from the image provided for this app's icon. 'any maskable'
        // lets Android crop it into a circle/squircle safely since the
        // source image already has generous padding around the subject.
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
      },
      workbox: {
        // Precache the built app shell; media files in public/media are
        // fetched normally (not precached) since lesson content varies.
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,jpeg,webp}'],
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
