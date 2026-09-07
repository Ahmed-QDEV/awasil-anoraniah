import { useEffect, useState } from 'react'

// Mirrors useTheme.js's pattern exactly: persisted in localStorage, one
// simple string value. 'none' | 'particles' | 'letters' | 'geometric'.
// First-visit default: 'letters' (Floating Arabic Letters) per spec —
// once the player picks anything else, that choice always wins from then on.
const STORAGE_KEY = 'app-animated-background'
const VALID_VALUES = ['none', 'particles', 'letters', 'geometric']
const DEFAULT_BACKGROUND = 'letters'

function readStored() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return VALID_VALUES.includes(stored) ? stored : DEFAULT_BACKGROUND
  } catch {
    return DEFAULT_BACKGROUND
  }
}

export function useAnimatedBackground() {
  const [background, setBackgroundState] = useState(readStored)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, background)
    } catch {
      /* non-fatal */
    }
  }, [background])

  function setBackground(value) {
    if (VALID_VALUES.includes(value)) setBackgroundState(value)
  }

  return { background, setBackground }
}
