import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// Vite config — base: './' makes the built assets use relative paths,
// which works well on Cloudflare Pages regardless of the project's URL path.
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // 'autoUpdate' means a new deploy replaces the cached service worker
      // silently on next load — no "update available" prompt to build.
      registerType: 'autoUpdate',
      includeAssets: ['icon.png', 'brand.jpg'],
      manifest: {
        name: 'النورانية للأطفال',
        short_name: 'النورانية',
        description: 'منصة ألعاب تعليمية تفاعلية للأطفال لتعليم القاعدة النورانية',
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
  build: {
    outDir: 'dist',
  },
})
