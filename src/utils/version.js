// Batch 3: the ONLY place the app version is read. The number itself lives in
// package.json and is injected by vite.config.js (`define`) at build time —
// never type a version here or anywhere else in src/.
// The typeof guards keep the file safe if it is ever loaded outside Vite.
export const APP_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'
export const BUILD_DATE = typeof __BUILD_DATE__ !== 'undefined' ? __BUILD_DATE__ : ''
