import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { RotateCcw, Eye } from 'lucide-react'
import GameCard from '../components/GameCard.jsx'
import WinModal from '../components/WinModal.jsx'
import { useMemoryGame } from '../hooks/useMemoryGame.js'
import { TAP_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'

const SIZE_OPTIONS = [
  { value: 'small', label: 'صغير' },
  { value: 'medium', label: 'متوسط' },
  { value: 'large', label: 'كبير' },
]

// data: array of pairs [{ id, card1: {type, content}, card2 }] — see
// src/data/lessons.js
export default function MemoryMatchGame({ data: pairs, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const game = useMemoryGame(pairs)
  const [cardSize, setCardSize] = useState(() => localStorage.getItem('cardSize') || 'small')

  // Reveal-all-then-hide: show every card face-up for a few seconds so the
  // child can memorize the board, then flip them all down together to
  // start play. This timer is intentionally independent of game.cards'
  // identity (a previous version watched `[game.cards]`, which also
  // changed on an unrelated internal reshuffle right after mount and left
  // `revealing` — and therefore every card's disabled state — stuck).
  // It now runs exactly once on mount, and restart() explicitly re-arms
  // it via handleRestart below — nothing else can trigger it.
  const [revealing, setRevealing] = useState(true)
  const revealTimerRef = useRef(null)
  const [modalDismissed, setModalDismissed] = useState(false)

  function startReveal() {
    clearTimeout(revealTimerRef.current)
    setRevealing(true)
    // Doubled from the original 2–3s window (see task history) to give
    // kids more time to memorize the board before it flips face-down.
    const duration = 4000 + Math.random() * 2000 // 4–6s
    revealTimerRef.current = setTimeout(() => setRevealing(false), duration)
  }

  useEffect(() => {
    startReveal()
    return () => clearTimeout(revealTimerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (game.won) onComplete?.({ perfect: game.isPerfectWin })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.won])

  function handleRestart() {
    playClick()
    pulse()
    game.restart()
    startReveal()
    setModalDismissed(false)
  }

  function changeSize(size) {
    playClick()
    setCardSize(size)
    try {
      localStorage.setItem('cardSize', size)
    } catch {
      /* non-fatal */
    }
  }

  return (
    <motion.div animate={controls}>
      {revealing ? (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          className="max-w-4xl mx-auto px-4 pt-3 flex items-center justify-center"
        >
          <motion.p
            animate={{ scale: [1, 1.08, 1], opacity: [1, 0.7, 1] }}
            transition={{ duration: 0.9, repeat: Infinity, ease: 'easeInOut' }}
            className="flex items-center gap-2 text-emerald-600 dark:text-emerald-300 font-extrabold text-lg"
          >
            <Eye className="w-5 h-5" /> {t('memoryMatchMemorize')}
          </motion.p>
        </motion.div>
      ) : (
        <div className="max-w-4xl mx-auto px-4 pt-3 flex flex-col items-center gap-2">
          <p className="text-gray-400 dark:text-gray-500 text-sm font-bold">{t('memoryMatchInstruction')}</p>
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
            <span className="text-gray-600 dark:text-gray-300 font-bold text-lg">
              🎯 {t('memoryMatchAttempts')}: {game.moves}
            </span>
            <span className="text-gray-600 dark:text-gray-300 font-bold text-lg">
              ✅ {game.matchedPairIds.size} / {game.totalPairs}
            </span>
            <div className="flex gap-1 bg-white dark:bg-gray-800 rounded-full p-1 shadow-sm">
              {SIZE_OPTIONS.map((opt) => (
                <motion.button
                  key={opt.value}
                  whileTap={TAP_BOUNCE}
                  onClick={() => changeSize(opt.value)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition ${
                    cardSize === opt.value
                      ? 'bg-emerald-500 text-white'
                      : 'text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700'
                  }`}
                >
                  {opt.label}
                </motion.button>
              ))}
            </div>
            <motion.button
              whileTap={TAP_BOUNCE}
              onClick={handleRestart}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-gray-800 shadow text-emerald-600 dark:text-emerald-300 font-bold text-sm"
            >
              <RotateCcw className="w-4 h-4" /> {t('restart')}
            </motion.button>
          </div>
        </div>
      )}

      <main
        className="max-w-4xl mx-auto p-4 sm:p-6 grid gap-3 sm:gap-4"
        style={{ gridTemplateColumns: `repeat(${game.columns}, minmax(0, 1fr))` }}
      >
        {game.cards.map((card, i) => (
          <GameCard
            key={card.instanceId}
            card={card}
            number={i + 1}
            size={cardSize}
            isFlipped={revealing || game.faceUpIds.has(card.instanceId)}
            isMatched={game.matchedPairIds.has(card.pairId)}
            celebrating={game.celebratingPairIds.has(card.pairId)}
            isWrong={game.wrongIds.has(card.instanceId)}
            onClick={() => !revealing && game.handleCardClick(card)}
          />
        ))}
      </main>

      {game.won && !modalDismissed && (
        <WinModal
          title={t('winTitle')}
          subtitle={t('memoryMatchWinSubtitle', { count: game.moves })}
          onRestart={handleRestart}
          restartLabel={t('playAgain')}
          onClose={() => setModalDismissed(true)}
          secondaryAction={secondaryAction}
          accentClass="bg-emerald-500 hover:bg-emerald-600"
          variant={game.isPerfectWin ? 'perfect' : 'normal'}
        />
      )}
    </motion.div>
  )
}
