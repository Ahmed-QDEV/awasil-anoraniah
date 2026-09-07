import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Share2, AlertTriangle } from 'lucide-react'
import Header from '../components/Header.jsx'
import Toast from '../components/Toast.jsx'
import { GAME_TYPES } from '../utils/gameTypes.js'
import { TAP_BOUNCE, HOVER_BOUNCE } from '../utils/motionPresets.js'
import { updateDocumentMeta } from '../utils/documentMeta.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick } from '../utils/audioManager.js'

import MemoryMatchGame from '../games/MemoryMatchGame.jsx'
import OrderingGame from '../games/OrderingGame.jsx'
import PuzzleGame from '../games/PuzzleGame.jsx'
import AnagramGame from '../games/AnagramGame.jsx'
import GroupSortingGame from '../games/GroupSortingGame.jsx'
import FindMatchGame from '../games/FindMatchGame.jsx'
import EquationGame from '../games/EquationGame.jsx'
import QuickTestGame from '../games/QuickTestGame.jsx'

const GAME_COMPONENTS = {
  MemoryMatch: MemoryMatchGame,
  Ordering: OrderingGame,
  Puzzle: PuzzleGame,
  Anagram: AnagramGame,
  GroupSorting: GroupSortingGame,
  FindMatch: FindMatchGame,
  Equation: EquationGame,
  QuickTest: QuickTestGame,
}

// The lesson CONTENT (Al-Qaida Al-Nooraniya) is always authored in Arabic,
// so these game boards must always lay out right-to-left — even when the
// player has switched the app's UI language to English/French/etc (LTR).
// Without this, e.g. Ordering's drag list or Equation's tile slots would
// silently flip to a left-to-right reading order that doesn't match the
// Arabic letters/words actually printed on them.
const RTL_LOCKED_GAME_TYPES = new Set(['Equation', 'Ordering', 'Anagram'])

// Dynamic dispatcher: looks up lesson.gameType in GAME_COMPONENTS and
// renders it, passing lesson.data straight through. Each game component
// owns its own internal state/restart — this container only supplies the
// shared chrome (title, home button, share-by-URL) and forwards the
// onLessonComplete callback (owned by App.jsx — see useCompletedLessons.js
// for why it's a single shared instance rather than one per page) to
// whichever game is active, so it fires once when that game's win state
// triggers.
//
// The header is deliberately "minimal" here (see Header.jsx) — no
// hamburger menu, no dark-mode toggle, no decorative star icon — so the
// game screen itself stays distraction-free. Those controls are only
// relevant on the lesson list.
export default function GameContainer({ lesson, onHome, onLessonComplete }) {
  const [toast, setToast] = useState(null)
  const meta = GAME_TYPES[lesson.gameType]
  const GameComponent = GAME_COMPONENTS[lesson.gameType]
  const { t } = useTranslation()

  // Per-lesson document title + OG/Twitter meta so a shared link carries
  // that lesson's context (see documentMeta.js for the SPA-crawler caveat).
  useEffect(() => {
    const origin = window.location.origin
    updateDocumentMeta({
      title: `${lesson.lessonName} — ${t('appName')}`,
      description: meta ? `${t('play')} ${t(meta.labelKey)}: ${lesson.lessonName}` : lesson.lessonName,
      image: `${origin}/social-preview.jpg`,
    })
    return () => {
      updateDocumentMeta({ title: t('appName'), description: t('appName'), image: `${origin}/social-preview.jpg` })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id])

  function handleShare() {
    playClick()
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => setToast({ type: 'success', message: t('linkCopied') }))
      .catch(() => setToast({ type: 'error', message: t('linkCopyFailed') }))
  }

  if (!GameComponent) {
    // Defensive fallback — shouldn't normally happen since
    // normalizeLessons() in gameData.js already filters unknown
    // GameTypes out of src/data/lessons.js at load time.
    return (
      <div>
        <Header title={lesson.lessonName} onHome={onHome} minimal />
        <div className="max-w-md mx-auto mt-10 text-center bg-orange-50 dark:bg-orange-950/40 rounded-3xl p-8 flex flex-col items-center gap-3">
          <AlertTriangle className="w-12 h-12 text-orange-400" />
          <p className="text-orange-600 dark:text-orange-300 font-bold">Unsupported game type: {lesson.gameType}</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Header
        title={lesson.lessonName}
        onHome={onHome}
        minimal
        right={
          <motion.button
            whileTap={TAP_BOUNCE}
            whileHover={HOVER_BOUNCE}
            onClick={handleShare}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-full bg-white dark:bg-gray-800 shadow text-candy-purple dark:text-purple-300 font-bold text-sm"
            title={t('share')}
          >
            <Share2 className="w-4 h-4" />
            <span className="hidden sm:inline">{t('share')}</span>
          </motion.button>
        }
      />

      {/* Game Type name — restored above each game's own instructional
          subtitle (which lives inside the game component itself), using
          that game type's fixed accent color/icon from gameTypes.js. */}
      {meta && (
        <div className={`flex items-center justify-center gap-2 pt-3 font-extrabold text-lg ${meta.accentText}`}>
          <meta.icon className="w-5 h-5" />
          {t(meta.labelKey)}
        </div>
      )}

      <div dir={RTL_LOCKED_GAME_TYPES.has(lesson.gameType) ? 'rtl' : undefined}>
        <GameComponent data={lesson.data} onComplete={() => onLessonComplete?.(lesson.id)} />
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
