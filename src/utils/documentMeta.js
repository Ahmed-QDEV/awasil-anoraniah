// Updates the document <title> and OG/Twitter meta tags so sharing a
// lesson's link carries lesson-specific context. IMPORTANT caveat: this is
// a client-side-only SPA with no server-side rendering, so most social
// platforms' link-preview crawlers (which don't execute JavaScript) will
// still see the tags baked into index.html at build time, not these
// runtime updates. This does correctly update the browser tab title and
// any in-app/JS-based preview, and costs nothing to have in place for
// platforms that do render JS previews — just don't expect it alone to
// guarantee a rich preview on every sharing platform.
export function updateDocumentMeta({ title, description, image }) {
  if (title) document.title = title

  const setMeta = (selector, content) => {
    if (!content) return
    const el = document.querySelector(selector)
    if (el) el.setAttribute('content', content)
  }

  setMeta('meta[property="og:title"]', title)
  setMeta('meta[property="og:description"]', description)
  setMeta('meta[property="og:image"]', image)
  setMeta('meta[property="og:url"]', window.location.href)
  setMeta('meta[name="twitter:title"]', title)
  setMeta('meta[name="twitter:description"]', description)
  setMeta('meta[name="twitter:image"]', image)
}
