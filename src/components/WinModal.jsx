import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { PartyPopper, ArrowLeft } from 'lucide-react'
import { TAP_BOUNCE, HOVER_BOUNCE, SPRING_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'

export default function WinModal({
  title,
  subtitle,
  onRestart,
  restartLabel,
  // Dismiss-only — closes the modal (e.g. via a backdrop click) so the
  // player can look at their finished board, WITHOUT itself rendering any
  // button. Optional: if omitted, the backdrop simply isn't clickable to
  // dismiss (restart/secondaryAction remain the only ways out).
  onClose,
  // The "what's next" button — { label, onClick }. Normally "المرحلة
  // التالية" (next lesson in this category) or "الدرس التالي - <category>"
  // (this was the category's last lesson, so it's the next category
  // instead) — see getNextAfterLesson() in lessonOrdering.js, wired up in
  // App.jsx/GameContainer.jsx. Omitted entirely (no button rendered) once
  // there's truly nothing left to advance to (the very last lesson of the
  // very last category).
  secondaryAction,
  // Per-game accent (e.g. 'bg-emerald-500 hover:bg-emerald-600') — the win
  // button deliberately does NOT use the global theme color, matching the
  // rest of that game's color identity instead. Falls back to a neutral,
  // theme-independent blue if a game forgets to pass one.
  accentClass = 'bg-blue-500 hover:bg-blue-600',
}) {
  const { t } = useTranslation()
  const resolvedTitle = title ?? t('winTitle')
  const resolvedRestartLabel = restartLabel ?? t('playAgain')

  // A finished game board can be scrolled to almost anywhere (a tall
  // Ordering list, a Puzzle grid, the last card of a long Memory board) —
  // this modal itself is `fixed inset-0`, so it always covers the full
  // viewport regardless of scroll position, but the game board sitting
  // BEHIND it does not reset on its own, and once the modal is dismissed
  // (or the player exits from here) the page can appear to open scrolled
  // partway down, with the header pushed out of view. Reset immediately
  // and unconditionally the moment this modal actually appears.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={SPRING_BOUNCE}
        className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl p-8 w-full max-w-sm text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <motion.div animate={{ rotate: [0, -10, 10, -6, 0] }} transition={{ duration: 0.8, delay: 0.1 }}>
          <PartyPopper className="w-16 h-16 text-amber-400 mx-auto mb-3" />
        </motion.div>
        <h2 className="text-2xl font-extrabold text-gray-800 dark:text-gray-100 mb-1">{resolvedTitle}</h2>
        {subtitle && <p className="text-gray-500 dark:text-gray-400 mb-6">{subtitle}</p>}

        <div className="flex flex-col gap-2">
          <motion.button
            whileTap={TAP_BOUNCE}
            whileHover={HOVER_BOUNCE}
            transition={SPRING_BOUNCE}
            onClick={onRestart}
            className={`w-full py-3 rounded-2xl text-white font-bold transition-colors ${accentClass}`}
          >
            {resolvedRestartLabel}
          </motion.button>

          {secondaryAction && (
            <motion.button
              whileTap={TAP_BOUNCE}
              whileHover={HOVER_BOUNCE}
              transition={SPRING_BOUNCE}
              onClick={secondaryAction.onClick}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-bold transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> {secondaryAction.label}
            </motion.button>
          )}
        </div>
      </motion.div>
    </div>
  )
}
