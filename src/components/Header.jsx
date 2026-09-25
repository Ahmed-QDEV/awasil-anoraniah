import { motion } from 'framer-motion'
import { Home, Menu } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext.jsx'

// Layout note: the header deliberately hardcodes its OWN `dir="ltr"`
// below, independent of the document's actual direction (which still
// flips per selected UI language — see I18nContext.jsx). That's what
// pins the hamburger/menu trigger to the physical right side of the
// screen UNCONDITIONALLY: under a plain flex row, the LAST JSX child
// renders at the physical right end under `dir="ltr"`, so putting the
// hamburger+home cluster last (and the mute cluster first)
// guarantees it always lands on the physical right — in Arabic, English,
// French, German, and Turkish alike — rather than following whichever
// direction the currently-selected UI language happens to use. A
// previous version relied on the inherited document `dir` (so the
// hamburger cluster only stayed physically right while the UI language
// was Arabic, and jumped to the physical LEFT the moment the player
// switched to English/French/German/Turkish) — this is the fix for that.
// Individual text runs (t('home'), the title, etc.) still render exactly
// per their own language regardless of this fixed outer `dir`, since a
// single text node's internal character order isn't affected by its
// container's direction — only the LEFT/RIGHT PLACEMENT of separate
// sibling elements is, which is exactly the thing being pinned here.
//
// `minimal`: used by GameContainer while a lesson is being played — hides
// the hamburger, dark-mode toggle, and the decorative star icon so the
// game screen stays distraction-free. Home + Share (via `right`) still
// show, since those are needed mid-game.
// `minimal`: used by GameContainer while a lesson is being played — hides
// the hamburger and the decorative star icon so the game screen stays
// distraction-free. Home + Share (via `right`) still show, since those
// are needed mid-game.
//
// The dark/light toggle used to live here, but now lives in Sidebar.jsx's
// "المظهر" (Appearance) section instead — grouped with the rest of the
// visual-preference controls (theme, animated background, font size)
// rather than sitting alone in the header.
export default function Header({ title, onHome, onOpenMenu, right, minimal = false }) {
  const { t } = useTranslation()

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

      {/* Hamburger + home cluster — physical RIGHT, always (see the big
          comment above the component). */}
      <div className="flex items-center gap-2 shrink-0">
        {onHome && (
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={onHome}
            // Explicit dark: override — text-candy-purple alone wasn't
            // reliably visible against the dark background.
            className="flex items-center gap-2 text-candy-purple dark:text-purple-300 font-extrabold text-lg sm:text-xl"
          >
            <Home className="w-6 h-6" />
            <span className="hidden sm:inline">{t('home')}</span>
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

      {/* A thin, always-visible strip of the current theme's colors —
          makes the chosen theme obvious at a glance, not just a faint
          background tint (see index.css for the --candy-* variables this
          reads, which change per theme). */}
      <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-l from-candy-pink via-candy-purple to-candy-blue" />
    </header>
  )
}
