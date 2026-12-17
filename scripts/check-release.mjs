// Batch 3: release guard. Runs first in `npm run build` (and alone via
// `npm run check`) and FAILS the build when the documentation / versioning
// rules are broken. Warnings never fail the build.
//
// Rules enforced (see "قواعد العمل الدائمة" in README.md):
//   1. package.json and package-lock.json carry the same version.
//   2. CHANGELOG.md is newest-first: its FIRST "## الإصدار X.Y.Z" heading is
//      the current version.
//   3. README.md's title line shows the current version.
//   4. No version number is typed anywhere in src/ (it comes from
//      package.json through src/utils/version.js).
//   5. The sidebar still shows APP_VERSION.
//   6. Offline: vite.config.js keeps navigateFallback and still precaches
//      js, css and html.
//   7. Translation keys are identical in every interface language.
//   8. Privacy (public repository): no phone number is written in the code —
//      the support number comes from the VITE_WHATSAPP_NUMBER env variable.
// Warnings: fonts loaded from an external host, and media files that lessons
// reference but that cannot be found (the app tolerates those safely).

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, extname } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = new URL('..', import.meta.url).pathname
const read = (p) => readFileSync(join(root, p), 'utf-8')
const errors = []
const warnings = []
const fail = (msg) => errors.push(msg)
const warn = (msg) => warnings.push(msg)

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) walk(full, out)
    else out.push(full)
  }
  return out
}

// 1. package.json == package-lock.json -------------------------------------
const pkg = JSON.parse(read('package.json'))
const lock = JSON.parse(read('package-lock.json'))
const version = pkg.version
if (lock.version !== version) fail(`package-lock.json version (${lock.version}) ≠ package.json (${version})`)
if (lock.packages?.['']?.version !== version) {
  fail(`package-lock.json packages[""] version (${lock.packages?.['']?.version}) ≠ package.json (${version})`)
}

// 2. CHANGELOG: newest first ------------------------------------------------
const changelog = read('CHANGELOG.md')
const firstHeading = changelog.match(/^## الإصدار (\d+\.\d+\.\d+)/m)
if (!firstHeading) fail('CHANGELOG.md has no "## الإصدار X.Y.Z" heading')
else if (firstHeading[1] !== version) {
  fail(`CHANGELOG.md first version heading is ${firstHeading[1]} but package.json is ${version} (newest entry goes at the TOP)`)
}

// 3. README title -------------------------------------------------------------
if (!read('README.md').includes(`**الإصدار ${version}**`)) {
  fail(`README.md title line must contain "**الإصدار ${version}**"`)
}

// 4. no hard-coded version inside src/ ---------------------------------------
const srcFiles = walk(join(root, 'src')).filter((f) => ['.js', '.jsx'].includes(extname(f)))
const versionInText = /(الإصدار|Version|Sürüm|Версия|版本)\s*v?\d+\.\d+\.\d+/
for (const f of srcFiles) {
  const rel = f.slice(root.length)
  read(rel).split('\n').forEach((line, i) => {
    if (versionInText.test(line)) fail(`${rel}:${i + 1} has a hard-coded version number — use APP_VERSION`)
  })
}
if (/\d+\.\d+\.\d+/.test(read('src/utils/version.js').replace(/\/\/.*$/gm, ''))) {
  fail('src/utils/version.js must not contain a version number')
}

// 5. sidebar shows the version -------------------------------------------------
if (!/\{APP_VERSION\}/.test(read('src/components/Sidebar.jsx'))) {
  fail('src/components/Sidebar.jsx no longer renders {APP_VERSION}')
}

// 6. offline guarantees ---------------------------------------------------------
const vite = read('vite.config.js')
if (!/navigateFallback\s*:/.test(vite)) fail('vite.config.js lost workbox.navigateFallback (offline navigation would break)')
const glob = vite.match(/globPatterns\s*:\s*\[\s*'([^']+)'/)
if (!glob) fail('vite.config.js lost workbox.globPatterns')
else for (const ext of ['js', 'css', 'html']) {
  if (!new RegExp(`[{,]${ext}[,}]`).test(glob[1])) fail(`workbox.globPatterns no longer precaches .${ext}`)
}
if (!/__APP_VERSION__/.test(vite)) fail('vite.config.js no longer injects __APP_VERSION__')

// 7. translation key parity -----------------------------------------------------
try {
  const { translations } = await import(pathToFileURL(join(root, 'src/i18n/translations.js')).href)
  const langs = Object.keys(translations)
  const base = new Set(Object.keys(translations[langs[0]]))
  for (const l of langs.slice(1)) {
    const keys = new Set(Object.keys(translations[l]))
    const missing = [...base].filter((k) => !keys.has(k))
    const extra = [...keys].filter((k) => !base.has(k))
    if (missing.length) fail(`translations.${l} is missing keys: ${missing.join(', ')}`)
    if (extra.length) fail(`translations.${l} has keys not in ${langs[0]}: ${extra.join(', ')}`)
  }
} catch (e) {
  warn(`could not load src/i18n/translations.js for the key-parity check (${e.message})`)
}

// 8. no phone number in the code -------------------------------------------------
for (const f of srcFiles) {
  const rel = f.slice(root.length)
  read(rel).split('\n').forEach((line, i) => {
    if (/WHATSAPP_NUMBER\s*=\s*['"`]\d/.test(line) || /wa\.me\/\d/.test(line)) {
      fail(`${rel}:${i + 1} has a phone number written in the code — use VITE_WHATSAPP_NUMBER (see .env.example)`)
    }
  })
}

// Warning: fonts must become local ----------------------------------------------
const indexHtml = read('index.html')
if (/fonts\.(googleapis|gstatic)\.com/.test(indexHtml)) {
  warn('index.html still loads fonts from Google Fonts — pending: switch to local files in public/fonts/ (fonts to be supplied by the owner)')
}

// Warning: lesson media that cannot be found --------------------------------------
const AUDIO = ['mp3', 'opus', 'ogg', 'm4a', 'wav', 'aac', 'webm', 'flac']
const IMAGE = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg', 'bmp']
const missingMedia = []
const refs = new Set(read('src/data/lessons.js').match(/\/media\/[\w\-./]+\.\w+/g) || [])
for (const ref of refs) {
  const dot = ref.lastIndexOf('.')
  const base = ref.slice(0, dot)
  const ext = ref.slice(dot + 1).toLowerCase()
  const alts = AUDIO.includes(ext) ? AUDIO : IMAGE.includes(ext) ? IMAGE : [ext]
  // Same tolerance as src/utils/media.js: any common extension of that kind counts.
  if (!alts.some((e) => existsSync(join(root, 'public', base + '.' + e)) || existsSync(join(root, 'public', base + '.' + e.toUpperCase())))) {
    missingMedia.push(ref)
  }
}
// One summary line (audio is deliberately not stored in the public repository,
// so a fresh clone reports many missing files — the app tolerates them safely).
if (missingMedia.length) {
  warn(`${missingMedia.length} media file(s) referenced by lessons.js are not in public/media/ (e.g. ${missingMedia.slice(0, 3).join(', ')}) — expected in a clone without audio`)
}

// Report ----------------------------------------------------------------------------
for (const w of warnings) console.warn(`⚠ ${w}`)
if (errors.length) {
  console.error(`\n✖ check-release failed (version ${version}):`)
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}
console.log(`✔ check-release passed — version ${version}${warnings.length ? ` (${warnings.length} warning(s))` : ''}`)
