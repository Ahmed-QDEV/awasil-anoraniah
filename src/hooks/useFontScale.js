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

const STORAGE_KEY = 'app-font-scale'
const MIN_SCALE = 0.9
const MAX_SCALE = 1.25
const STEP = 0.05
// First-visit default: slightly larger than "normal" (1.0), per spec.
const DEFAULT_SCALE = 1.05

function clamp(value) {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value))
}

function readStored() {
  try {
    const stored = parseFloat(localStorage.getItem(STORAGE_KEY))
    return Number.isFinite(stored) ? clamp(stored) : DEFAULT_SCALE
  } catch {
    return DEFAULT_SCALE
  }
}

export function useFontScale() {
  const [scale, setScaleState] = useState(readStored)

  useEffect(() => {
    document.documentElement.style.setProperty('--font-scale', String(scale))
    try {
      localStorage.setItem(STORAGE_KEY, String(scale))
    } catch {
      /* non-fatal */
    }
  }, [scale])

  function setScale(value) {
    setScaleState(clamp(value))
  }

  return { scale, setScale, min: MIN_SCALE, max: MAX_SCALE, step: STEP }
}
