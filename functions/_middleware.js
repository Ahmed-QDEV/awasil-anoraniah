// functions/_middleware.js — a Cloudflare Pages Function that runs at the
// EDGE, before the static site is served. See SOCIAL_SHARING.md at the
// project root for the full explanation and deployment checklist.
//
// WHY THIS EXISTS: this app is a client-only React SPA with no
// server-side rendering. src/utils/documentMeta.js already updates the
// <title>/og:*/twitter:* tags at runtime once React has mounted and
// figured out which lesson (if any) the URL points to — but most social
// platforms' link-preview crawlers (WhatsApp, Telegram, and many others)
// fetch the raw HTML and do NOT execute JavaScript, so they only ever see
// whatever is baked into index.html at build time — the generic app-wide
// defaults, never anything lesson-specific, no matter what
// documentMeta.js does at runtime. This function is what actually fixes
// that: it intercepts the HTML response before it reaches the client (or
// the crawler) and rewrites the meta tags directly in the markup itself,
// entirely server-side.
//
// WHAT IT DOES, for every request that resolves to an HTML document:
//   1. Always rewrites the (otherwise relative) og:image/twitter:image
//      and adds og:url/canonical using the REQUEST's actual origin — a
//      relative image URL is exactly the kind of thing WhatsApp's
//      crawler has historically failed to resolve reliably, so every
//      image/url reference crawlers see is always a full absolute
//      https://... URL, computed from the real deployed domain, not a
//      hardcoded one.
//   2. If the request additionally has a `?lesson=<id>` query param that
//      matches a real lesson (see lesson-manifest.json, regenerated every
//      build from src/data/lessons.js — never hand-maintained), it ALSO
//      overrides the title/description with that lesson's own name and
//      category, so pasting a specific lesson's share link shows that
//      lesson's name in the preview card, not just the app's generic name.
//
// For a request with no matching lesson id (or the manifest failed to
// load for some reason), the response falls back to steps that are still
// always safe: absolute URLs are still applied, just with the generic
// app-wide title/description — never a broken or half-rewritten tag.
import manifest from './lesson-manifest.json'

const SITE_NAME = 'النورانية للأطفال'

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function replaceMetaContent(html, attrMatch, value) {
  // attrMatch identifies the tag by its FIRST attribute (property=".." or
  // name=".."), then replaces only that tag's content="..." value —
  // deliberately not a blind global content="..." replace, since several
  // unrelated meta tags share that attribute name.
  const re = new RegExp(`(<meta ${attrMatch} content=")[^"]*(")`)
  return html.replace(re, `$1${escapeHtml(value)}$2`)
}

export async function onRequest(context) {
  const { request, next } = context

  if (request.method !== 'GET') return next()

  const response = await next()
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('text/html')) return response

  const url = new URL(request.url)
  const origin = `${url.protocol}//${url.host}`
  const lessonId = url.searchParams.get('lesson')
  const lesson = lessonId ? manifest.find((l) => l.id === lessonId) : null

  const title = lesson ? `${lesson.lessonName} — ${SITE_NAME}` : null
  const description = lesson ? `${lesson.category} • العب الآن مع ${SITE_NAME}: ${lesson.lessonName}` : null
  const absoluteImage = `${origin}/social-preview.jpg`
  const pageUrl = lesson ? `${origin}/?lesson=${encodeURIComponent(lessonId)}` : `${origin}${url.pathname}`

  let html = await response.text()

  if (title) {
    html = html.replace(/<title>.*?<\/title>/, `<title>${escapeHtml(title)}</title>`)
    html = replaceMetaContent(html, 'property="og:title"', title)
    html = replaceMetaContent(html, 'name="twitter:title"', title)
  }
  if (description) {
    html = replaceMetaContent(html, 'name="description"', description)
    html = replaceMetaContent(html, 'property="og:description"', description)
    html = replaceMetaContent(html, 'name="twitter:description"', description)
  }

  // Always applied, lesson or not — an absolute image/url is required for
  // reliable crawler previews regardless of which page is being shared.
  html = replaceMetaContent(html, 'property="og:image"', absoluteImage)
  html = replaceMetaContent(html, 'name="twitter:image"', absoluteImage)

  // og:url + canonical aren't in the static index.html at all — inject
  // them right after og:image if they're missing.
  if (!html.includes('property="og:url"')) {
    html = html.replace(
      /(<meta property="og:image:height"[^>]*\/>)/,
      `$1\n    <meta property="og:url" content="${escapeHtml(pageUrl)}" />`
    )
  } else {
    html = replaceMetaContent(html, 'property="og:url"', pageUrl)
  }
  if (!html.includes('rel="canonical"')) {
    html = html.replace('</head>', `    <link rel="canonical" href="${escapeHtml(pageUrl)}" />\n  </head>`)
  }

  return new Response(html, {
    status: response.status,
    statusText: response.statusText,
    headers: response.headers,
  })
}
