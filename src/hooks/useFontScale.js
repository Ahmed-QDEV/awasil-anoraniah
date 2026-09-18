import { useEffect, useState } from 'react'

// Sidebar > حجم الخط (font size). Applies a single CSS variable
// (--font-scale) on the document root — index.css uses it to scale
// html's base font-size, and since almost every Tailwind text-*/spacing
// utility in this app is rem-based, the entire type scale (including
// icons sized in rem, and most spacing) scales together with zero
// per-component work. Deliberately NOT applied via a transform: scale()
// wrapper — that would blur text and break click/drag hit-testing
// coordinates for dnd-kit, which is exactly the kind of "breaking the
// equation boards / game cards" this needed to avoid.
//
// Three discrete presets (small/medium/large) rather than a continuous
// slider — a slider let the child land on an arbitrary in-between value
// that was never actually verified to look right on every screen; three
// fixed, known-good sizes are simpler to reason about and to test.

const STORAGE_KEY = 'app-font-scale'

export const FONT_SIZES = ['small', 'medium', 'large']
const SCALE_BY_SIZE = { small: 0.9, medium: 1.0, large: 1.15 }
const DEFAULT_SIZE = 'medium'

function readStored() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    // Also gracefully handles anyone who still has a leftover value from
    // the OLD continuous slider (a plain number like "1.05") — that
    // string simply isn't one of the three preset keys below, so it
    // falls through to the medium default instead of applying a scale
    // that no longer corresponds to any selectable size.
    return stored && SCALE_BY_SIZE[stored] ? stored : DEFAULT_SIZE
  } catch {
    return DEFAULT_SIZE
  }
}

export function useFontScale() {
  const [size, setSizeState] = useState(readStored)
  const scale = SCALE_BY_SIZE[size]

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(scale))
    try {
      localStorage.setItem(STORAGE_KEY, size)
    } catch {
      /* non-fatal */
    }
  }, [size, scale])

  function setSize(next) {
    if (SCALE_BY_SIZE[next]) setSizeState(next)
  }

  return { size, setSize, scale, sizes: FONT_SIZES }
}
