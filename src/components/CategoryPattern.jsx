import { useEffect, useMemo, useState } from 'react'
import { categoryPatternChars } from '../utils/categoryPatterns.js'

// ---------------------------------------------------------------------------
// CategoryPattern (v1.0.1) — the faded, animated, category-themed
// background of a home-screen category card.
//
// HOW IT WORKS (cheap on purpose — 10 of these live on screen at once):
//   1. A small TILE (TILE_COLS × TILE_ROWS cells) of Arabic characters is
//      drawn programmatically on an offscreen <canvas>, using the app's
//      own Arabic font (Amiri) once it has loaded. Which characters is
//      decided by utils/categoryPatterns.js (this category's pool), laid
//      out by a seeded PRNG so each card is different but stable across
//      renders. Every other row is offset by half a cell (brick layout)
//      and each glyph gets a tiny rotation/size jitter.
//   2. That tile becomes ONE repeating CSS background (a PNG data URL) on
//      a single <div> one tile larger than the card in each direction.
//   3. The div is moved by exactly one tile (translate3d) in an infinite
//      linear loop — the pattern repeats with that exact period, so the
//      loop is seamless — and because only `transform` animates, the
//      browser composites it on the GPU (the tile is rasterized once).
//      Odd-numbered cards run the loop in reverse so neighbouring cards
//      drift in opposite diagonal directions.
//
// Decorative only: aria-hidden, pointer-events none, very low opacity,
// and the motion stops under prefers-reduced-motion (index.css).
// ---------------------------------------------------------------------------

const CELL = 46 // px per grid cell (CSS pixels)
const TILE_COLS = 8
const TILE_ROWS = 6
export const TILE_W = CELL * TILE_COLS
export const TILE_H = CELL * TILE_ROWS
const FONT_FAMILY = 'Amiri, "Noto Naskh Arabic", Cairo, serif'

// mulberry32 — tiny deterministic PRNG, so a given category always draws
// the same layout (no flicker/reshuffle on re-render).
function makeRng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashString(str) {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

// Draws one tile and returns it as a data URL (or null if canvas is
// unavailable, in which case the card simply has no pattern).
function drawTile(category) {
  if (typeof document === 'undefined') return null
  const chars = categoryPatternChars(category)
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(TILE_W * dpr)
  canvas.height = Math.round(TILE_H * dpr)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.scale(dpr, dpr)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.direction = 'rtl'

  const rand = makeRng(hashString(category))
  let cursor = Math.floor(rand() * chars.length)

  for (let row = 0; row < TILE_ROWS; row += 1) {
    const rowOffset = row % 2 === 1 ? CELL / 2 : 0
    for (let col = 0; col < TILE_COLS; col += 1) {
      const ch = chars[cursor % chars.length]
      cursor += 1 + Math.floor(rand() * 3) // skip ahead a little so neighbours differ
      const size = 24 + rand() * 10
      const angle = (rand() - 0.5) * 0.45 // ≈ ±13°
      const cx = col * CELL + CELL / 2 + rowOffset
      const cy = row * CELL + CELL / 2
      // Draw the glyph at its nominal position AND one tile to the left,
      // so a glyph pushed past the right edge by the half-cell row offset
      // wraps around instead of being cut — keeps the repeat seamless.
      for (const dx of [0, -TILE_W]) {
        ctx.save()
        ctx.translate(cx + dx, cy)
        ctx.rotate(angle)
        ctx.font = `700 ${size}px ${FONT_FAMILY}`
        ctx.fillText(ch, 0, 0)
        ctx.restore()
      }
    }
  }
  try {
    return canvas.toDataURL('image/png')
  } catch {
    return null
  }
}

export default function CategoryPattern({ category, index = 0 }) {
  const [url, setUrl] = useState(() => drawTile(category))

  // The first draw may happen before Amiri has finished loading (falling
  // back to a system Arabic font) — redraw once the real font is ready.
  useEffect(() => {
    let cancelled = false
    const fonts = typeof document !== 'undefined' ? document.fonts : null
    if (fonts?.load) {
      fonts
        .load(`700 30px Amiri`, 'بَّ')
        .then(() => {
          if (!cancelled) setUrl(drawTile(category))
        })
        .catch(() => {})
    }
    return () => {
      cancelled = true
    }
  }, [category])

  const style = useMemo(
    () => ({
      backgroundImage: url ? `url(${url})` : undefined,
      backgroundSize: `${TILE_W}px ${TILE_H}px`,
      backgroundRepeat: 'repeat',
      '--tile-w': `${TILE_W}px`,
      '--tile-h': `${TILE_H}px`,
      // Slightly different speed per card so the grid never moves in lockstep.
      animationDuration: `${44 + (index % 5) * 6}s`,
      animationDirection: index % 2 === 0 ? 'normal' : 'reverse',
    }),
    [url, index]
  )

  if (!url) return null

  return (
    <div
      aria-hidden="true"
      className="cat-pattern-clip pointer-events-none absolute inset-0 overflow-hidden"
      // zIndex -1 + the card's `isolate` = behind the card's content, above its gradient.
      style={{ borderRadius: 'inherit', zIndex: -1 }}
    >
      <div className="cat-pattern-layer" style={style} />
    </div>
  )
}
