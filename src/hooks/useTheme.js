import { useEffect, useState } from 'react'

// Manages both independent theme axes:
//   - colorTheme: 'pink' | 'blue' | 'sapphire' — swaps the CSS variables
//     that every bg-candy-*/text-candy-*/from-candy-* class reads (see
//     index.css)
//   - darkMode: boolean — toggles Tailwind's `dark:` variants app-wide
// Both persist across visits via localStorage and apply as classes on
// <html> (theme-<name> and dark), so plain CSS/Tailwind handles the
// actual re-theming — no per-component logic needed.
//
// First-visit defaults (no localStorage value yet): Sapphire theme
// (ياقوتي) + Light mode. Deliberately NOT derived from the browser/OS
// light-dark preference — once the player (or their parent) explicitly
// changes either setting, that choice is what persists from then on.

const COLOR_THEME_KEY = 'app-color-theme'
const DARK_MODE_KEY = 'app-dark-mode'
const VALID_THEMES = ['pink', 'blue', 'sapphire']
const DEFAULT_THEME = 'sapphire'

function readStoredTheme() {
  try {
    const stored = localStorage.getItem(COLOR_THEME_KEY)
    return VALID_THEMES.includes(stored) ? stored : DEFAULT_THEME
  } catch {
    return DEFAULT_THEME
  }
}

function readStoredDarkMode() {
  try {
    const stored = localStorage.getItem(DARK_MODE_KEY)
    // No saved choice yet -> default OFF/light (first-visit default).
    // Once the player toggles it at all, 'true'/'false' is stored and
    // always wins.
    if (stored === null) return false
    return stored === 'true'
  } catch {
    return false
  }
}

export function useTheme() {
  const [colorTheme, setColorTheme] = useState(readStoredTheme)
  const [darkMode, setDarkMode] = useState(readStoredDarkMode)

  useEffect(() => {
    document.documentElement.classList.remove(...VALID_THEMES.map((t) => `theme-${t}`))
    document.documentElement.classList.add(`theme-${colorTheme}`)
    try {
      localStorage.setItem(COLOR_THEME_KEY, colorTheme)
    } catch {
      /* non-fatal */
    }
  }, [colorTheme])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
    try {
      localStorage.setItem(DARK_MODE_KEY, String(darkMode))
    } catch {
      /* non-fatal */
    }
  }, [darkMode])

  return {
    colorTheme,
    setColorTheme,
    darkMode,
    toggleDarkMode: () => setDarkMode((d) => !d),
  }
}
