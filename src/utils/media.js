// ---------------------------------------------------------------------------
// media.js — tolerant loading of files from public/media.
//
// WHY THIS EXISTS
// A lesson can say `/media/cat.png` while the file that was actually copied
// into public/media is `cat.jpg`, `cat.PNG` or `cat.webp` — or an audio clip
// is referenced as `.mp3` but saved as `.opus`. Worse, BOTH the Vite dev
// server AND Cloudflare Pages answer a request for a file that doesn't exist
// with `index.html` and status 200 (single-page-app fallback) — so the
// browser gets "a successful response" that is really an HTML page, and just
// reports an undecodable image/audio instead of a clean 404.
//
// This module therefore:
//   1. builds a list of candidate URLs for a path (same name, other common
//      extensions, upper/lower-case) — see candidateUrls();
//   2. finds the first candidate that is REALLY an image/audio file, never
//      trusting a 200 status alone — see probeImage() / resolveAudioSrc().
//
// No lesson data has to change: writing the extension "wrong" (or not at
// all) is fine as long as a file with that name exists in some common format.
// ---------------------------------------------------------------------------

export const IMAGE_EXTS = ['png', 'jpg', 'jpeg', 'webp', 'avif', 'gif', 'svg', 'bmp']
export const AUDIO_EXTS = ['mp3', 'opus', 'ogg', 'm4a', 'wav', 'aac', 'webm', 'flac']

const EXTS_BY_KIND = { image: IMAGE_EXTS, audio: AUDIO_EXTS }

// Encode spaces / non-ASCII characters in a path exactly once. decodeURI
// first so an already-encoded path is not double-encoded (%20 -> %2520).
function safeUrl(url) {
  try {
    return encodeURI(decodeURI(url))
  } catch {
    return url
  }
}

/**
 * Ordered, de-duplicated list of URLs worth trying for `src`:
 *   1. the path exactly as written
 *   2. the same extension in the other letter case (.png -> .PNG)
 *   3. the same base name with every other extension of that media kind,
 *      lower-case first, then upper-case
 * `kind` is 'image' | 'audio'. Query string / hash, if any, are kept on the
 * first (as-written) candidate only.
 */
export function candidateUrls(src, kind) {
  if (!src || typeof src !== 'string') return []
  const trimmed = src.trim()
  if (!trimmed) return []
  // Remote / inline URLs are never rewritten — nothing to guess there.
  if (/^(data:|blob:|https?:)/i.test(trimmed)) return [trimmed]

  const exts = EXTS_BY_KIND[kind] || []
  const cut = trimmed.search(/[?#]/)
  const pathOnly = cut === -1 ? trimmed : trimmed.slice(0, cut)

  const lastSlash = pathOnly.lastIndexOf('/')
  const lastDot = pathOnly.lastIndexOf('.')
  const hasExt = lastDot > lastSlash + 1 // a dot inside the file name, not a leading-dot name
  const currentExt = hasExt ? pathOnly.slice(lastDot + 1) : ''
  // If the current "extension" isn't a known one for this kind (e.g. the
  // name itself contains a dot) treat the whole thing as the base name.
  const knownExt = hasExt && exts.includes(currentExt.toLowerCase())
  const base = knownExt ? pathOnly.slice(0, lastDot) : pathOnly

  const list = [trimmed]
  if (knownExt) {
    list.push(`${base}.${currentExt.toLowerCase()}`, `${base}.${currentExt.toUpperCase()}`)
  }
  exts.forEach((ext) => list.push(`${base}.${ext}`))
  exts.forEach((ext) => list.push(`${base}.${ext.toUpperCase()}`))

  return [...new Set(list.map(safeUrl))]
}

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

const imageCache = new Map() // src -> { url, width, height } (successes only)

function loadOne(url, timeoutMs) {
  return new Promise((resolve) => {
    const img = new Image()
    let done = false
    const finish = (ok) => {
      if (done) return
      done = true
      clearTimeout(timer)
      img.onload = null
      img.onerror = null
      resolve(ok ? { url, width: img.naturalWidth || 1, height: img.naturalHeight || 1 } : null)
    }
    const timer = setTimeout(() => finish(false), timeoutMs)
    img.onload = () => finish(true)
    img.onerror = () => finish(false)
    img.src = url
  })
}

/**
 * Tries every candidate URL for `src` in order and resolves with the first
 * one that really decodes as an image:
 *   { ok: true,  url, width, height, tried }
 *   { ok: false, tried }            // nothing worked — `tried` lists what was attempted
 * Successful results are cached for the session (a puzzle restart or
 * re-entering a lesson costs nothing).
 */
export async function probeImage(src, { timeoutMs = 12000 } = {}) {
  const cached = imageCache.get(src)
  if (cached) return { ok: true, ...cached, tried: [cached.url] }

  const candidates = candidateUrls(src, 'image')
  const tried = []
  for (const url of candidates) {
    tried.push(url)
    const found = await loadOne(url, timeoutMs)
    if (found) {
      imageCache.set(src, found)
      return { ok: true, ...found, tried }
    }
  }
  return { ok: false, tried }
}

// ---------------------------------------------------------------------------
// Audio
// ---------------------------------------------------------------------------

const audioCache = new Map() // src -> resolved url string | null (null = nothing found)
const audioPending = new Map() // src -> in-flight Promise

async function looksLikeAudio(url) {
  try {
    let res = await fetch(url, { method: 'HEAD' })
    // A few hosts reject HEAD outright — ask for a single byte instead.
    if (res.status === 405 || res.status === 501) {
      res = await fetch(url, { headers: { Range: 'bytes=0-0' } })
    }
    if (!res.ok) return false
    const type = (res.headers.get('content-type') || '').toLowerCase()
    // The SPA fallback answers 200 + text/html for any missing file — that
    // is the exact case being defended against here.
    if (type.includes('text/html')) return false
    return true
  } catch {
    // Network error (offline PWA, blocked HEAD, ...) — can't tell, so
    // don't reject: let the <audio> element itself have the final say.
    return true
  }
}

/**
 * Resolves with the first candidate URL for `src` that the server really
 * serves as a non-HTML file, or `null` when none does. Cached; concurrent
 * calls for the same path share one lookup.
 */
export function resolveAudioSrc(src) {
  if (!src) return Promise.resolve(null)
  if (audioCache.has(src)) return Promise.resolve(audioCache.get(src))
  if (audioPending.has(src)) return audioPending.get(src)

  const job = (async () => {
    for (const url of candidateUrls(src, 'audio')) {
      if (await looksLikeAudio(url)) {
        audioCache.set(src, url)
        return url
      }
    }
    audioCache.set(src, null)
    // eslint-disable-next-line no-console
    console.warn(
      `[media] No audio file found for "${src}". Tried: ${candidateUrls(src, 'audio').join(', ')}. ` +
        'Check that the file is inside public/media/ (not src/) and that its name matches exactly.'
    )
    return null
  })().finally(() => audioPending.delete(src))

  audioPending.set(src, job)
  return job
}

/** Synchronous peek: the resolved URL if already known, `null` if known-missing, `undefined` if not yet looked up. */
export function peekResolvedAudio(src) {
  return audioCache.has(src) ? audioCache.get(src) : undefined
}
