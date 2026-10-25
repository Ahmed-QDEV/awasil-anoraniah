import { motion } from 'framer-motion'
import { ArrowRight, Menu } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { useLowPerformanceMode } from '../utils/performanceMonitor.js'

// Layout note: the header deliberately hardcodes its OWN `dir="ltr"`
// below, independent of the document's actual direction (which still
// flips per selected UI language — see I18nContext.jsx). That's what
// pins the hamburger/menu trigger to the physical right side of the
// screen UNCONDITIONALLY: under a plain flex row, the LAST JSX child
// renders at the physical right end under `dir="ltr"`, so putting the
// hamburger+back cluster last (and the mute cluster first)
// guarantees it always lands on the physical right — in Arabic, English,
// French, German, and Turkish alike — rather than following whichever
// direction the currently-selected UI language happens to use. A
// previous version relied on the inherited document `dir` (so the
// hamburger cluster only stayed physically right while the UI language
// was Arabic, and jumped to the physical LEFT the moment the player
// switched to English/French/German/Turkish) — this is the fix for that.
// Individual text runs (t('back'), the title, etc.) still render exactly
// per their own language regardless of this fixed outer `dir`, since a
// single text node's internal character order isn't affected by its
// container's direction — only the LEFT/RIGHT PLACEMENT of separate
// sibling elements is, which is exactly the thing being pinned here.
//
// `minimal`: used by GameContainer while a lesson is being played — hides
// the hamburger, dark-mode toggle, and the decorative star icon so the
// game screen stays distraction-free. Back + Share (via `right`) still
// show, since those are needed mid-game.
// `minimal`: used by GameContainer while a lesson is being played — hides
// the hamburger and the decorative star icon so the game screen stays
// distraction-free. Back + Share (via `right`) still show, since those
// are needed mid-game.
//
// The dark/light toggle used to live here, but now lives in Sidebar.jsx's
// "المظهر" (Appearance) section instead — grouped with the rest of the
// visual-preference controls (theme, animated background, font size)
// rather than sitting alone in the header.
export default function Header({ title, onBack, onOpenMenu, right, minimal = false }) {
  const { t } = useTranslation()
  // Auto-degradation: the continuously-animating wave is pure decoration
  // with a real, ongoing rendering cost (two animated SVG layers) — if
  // the device is visibly struggling (see utils/performanceMonitor.js),
  // swap it for a plain static line instantly. Reverts on its own the
  // moment performance recovers.
  const lowPerformance = useLowPerformanceMode()

  return (
    <header
      dir="ltr"
      className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 bg-white/70 dark:bg-gray-900/70 backdrop-blur-sm shadow-sm sticky top-0 z-20"
    >
      {/* Any per-screen extra (e.g. GameContainer's Share button via
          `right`) — physical LEFT, always. The mute toggle used to live
          here too; it now lives only in Sidebar.jsx (Appearance section)
          to avoid the same control appearing twice. */}
      <div className="flex items-center gap-2 shrink-0">{right}</div>

      <h1 className="flex items-center gap-2 text-xl sm:text-2xl font-extrabold text-gray-700 dark:text-gray-100 truncate">
        {!minimal && (
          <img
            src="/icon.png"
            alt=""
            className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl shrink-0 shadow-sm object-cover"
          />
        )}
        <span className="truncate">{title}</span>
      </h1>

      {/* Hamburger + back cluster — physical RIGHT, always (see the big
          comment above the component). */}
      <div className="flex items-center gap-2 shrink-0">
        {onBack && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onBack}
            aria-label={t('back')}
            // Explicit dark: override — text-candy-purple alone wasn't
            // reliably visible against the dark background.
            className="flex items-center gap-2 text-candy-purple dark:text-purple-300 font-extrabold text-lg sm:text-xl"
          >
            {/* v1.0.1: strict "up one level" Back (game → its lesson list) —
                replaces the old Home button. */}
            <ArrowRight className="w-6 h-6" />
            <span className="hidden sm:inline">{t('back')}</span>
          </motion.button>
        )}
        {!minimal && onOpenMenu && (
          <motion.button
            whileTap={{ scale: 0.85 }}
            onClick={onOpenMenu}
            className="p-2.5 rounded-full bg-white dark:bg-gray-800 shadow text-gray-500 dark:text-gray-300"
            title={t('menu')}
            aria-label={t('menu')}
          >
            <Menu className="w-5 h-5" />
          </motion.button>
        )}
      </div>

      {/* A slow, liquid-looking animated wave in the current theme's
          colors, instead of a flat strip — still makes the chosen theme
          obvious at a glance (see index.css for the --candy-* variables
          this reads, which change per theme), just with some life to it.
          `overflow-hidden` on this wrapper is load-bearing: each SVG
          inside is deliberately twice as wide as the strip itself (see
          index.css's header-wave-* comment for why), and without this
          clip they'd spill out sideways and could force the whole page
          to scroll horizontally. Purely decorative, so `aria-hidden`. */}
      {lowPerformance ? (
        // Performance fallback: the exact flat strip this wave originally
        // replaced — zero animation cost, same theme-color awareness.
        <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-l from-candy-pink via-candy-purple to-candy-blue" />
      ) : (
        <div className="absolute bottom-0 inset-x-0 h-3 sm:h-4 overflow-hidden pointer-events-none" aria-hidden="true">
          <svg
            className="header-wave-back absolute bottom-0 left-0 w-[200%] h-full"
            viewBox="0 0 200 20"
            preserveAspectRatio="none"
          >
            <path
              d="M0 12 Q 12.5 2 25 12 T 50 12 T 75 12 T 100 12 T 125 12 T 150 12 T 175 12 T 200 12 V20 H0 Z"
              fill="var(--candy-blue)"
              opacity="0.45"
            />
          </svg>
          <svg
            className="header-wave-front absolute bottom-0 left-0 w-[200%] h-full"
            viewBox="0 0 200 20"
            preserveAspectRatio="none"
          >
            <path
              d="M0 15 Q 10 7 20 15 T 40 15 T 60 15 T 80 15 T 100 15 T 120 15 T 140 15 T 160 15 T 180 15 T 200 15 V20 H0 Z"
              fill="var(--candy-purple)"
              opacity="0.85"
            />
          </svg>
        </div>
      )}
    </header>
  )
}
