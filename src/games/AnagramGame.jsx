import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RotateCcw } from 'lucide-react'
import WinModal from '../components/WinModal.jsx'
import { fireConfetti, miniConfettiBurst } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import {
  TAP_BOUNCE,
  HOVER_BOUNCE,
  SPRING_BOUNCE,
  WRONG_SHAKE_ANIMATE,
  WRONG_SHAKE_TRANSITION,
  CORRECT_COLOR_TRANSITION,
  CORRECT_DELAY_MS,
} from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong, playCustomAudio } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import SmartImage from '../components/SmartImage.jsx'

const IDLE_MS = 5000

// Scrambles a pre-defined, already-split array of blocks (see
// src/data/lessons.js / GUIDE.md — each lesson author decides exactly how
// a word breaks into tiles, e.g. `['رَ', 'بَّ', 'كَ']` for "رَبَّكَ"). The
// game itself does NOT split words anymore — it only shuffles whatever
// blocks it's given, verbatim.
function scrambleBlocks(blocks) {
  let scrambled = shuffle(blocks)
  if (blocks.length > 1 && scrambled.join('') === blocks.join('')) {
    scrambled = shuffle(blocks) // avoid the rare case of shuffling back to itself
  }
  return scrambled.map((ch, i) => ({ id: `${ch}-${i}-${Math.random().toString(36).slice(2, 6)}`, ch }))
}

// data: array of { blocks: string[], word, image } — see
// src/data/lessons.js. `blocks` is the hand-authored, already-split list
// of draggable tiles for this word (each element typically a base letter
// plus whatever diacritic(s) ride on it). `word` is the same content
// reconstructed as a single string (blocks.join('')) purely for display —
// it is never re-split. `image` is optional (null if none was given).
export default function AnagramGame({ data: entries, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const [wordIndex, setWordIndex] = useState(0)
  const [pool, setPool] = useState(() => scrambleBlocks(entries[0]?.blocks || []))
  const [answer, setAnswer] = useState([])
  const [wrongShake, setWrongShake] = useState(false)
  // 'celebrating': the word was just completed correctly and its slots are
  // mid-way through the gradual green transition — locked, no SFX/confetti/
  // advance yet (see CORRECT_DELAY_MS in motionPresets.js).
  const [celebrating, setCelebrating] = useState(false)
  const [finished, setFinished] = useState(false)
  const [idle, setIdle] = useState(false)
  const [imageFailed, setImageFailed] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)
  const idleTimerRef = useRef(null)

  const currentBlocks = entries[wordIndex]?.blocks || []
  const currentWord = entries[wordIndex]?.word || currentBlocks.join('')
  const currentImage = entries[wordIndex]?.image || null
  const currentIntroAudio = entries[wordIndex]?.introAudio || null
  const currentSuccessAudio = entries[wordIndex]?.successAudio || null

  useEffect(() => {
    setImageFailed(false)
  }, [currentImage])

  // Plays the word's own `introAudio` (if any — see GUIDE.md) the moment
  // it appears on screen, i.e. every time `wordIndex` changes (including
  // the very first word on mount, and after Restart resets back to 0).
  useEffect(() => {
    playCustomAudio(currentIntroAudio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordIndex])

  // Idle animation: if nothing is tapped for 5s, the pool letters start a
  // playful wiggle/bounce loop to draw the child's attention back in.
  // Any interaction (a tap) resets the timer and stops it immediately.
  // Uses a plain ref + this effect's own cleanup (not useTimerSession) —
  // it's purely cosmetic and already self-isolating per word via the
  // [wordIndex] dependency below, so it needs no cross-word/restart
  // cancellation guarantees beyond what the effect cleanup already gives it.
  function resetIdleTimer() {
    setIdle(false)
    clearTimeout(idleTimerRef.current)
    idleTimerRef.current = setTimeout(() => setIdle(true), IDLE_MS)
  }

  useEffect(() => {
    resetIdleTimer()
    return () => clearTimeout(idleTimerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordIndex])

  // THE FIX for the "locked after a correct answer" bug: this function
  // previously never reset `celebrating` back to false after advancing —
  // so once a word was completed, EVERY subsequent word stayed
  // permanently locked (pickLetter's `if (celebrating) return` guard, and
  // the pool buttons' `disabled={celebrating}`, both stayed tripped
  // forever). `celebrating` (and `wrongShake`, for the same reason) are
  // now explicitly cleared here, unconditionally, whether advancing to
  // another word or finishing the whole lesson — so the very next
  // interaction the player makes is guaranteed to be un-locked.
  function goNext() {
    setCelebrating(false)
    setWrongShake(false)
    if (wordIndex + 1 >= entries.length) {
      setFinished(true)
      onComplete?.()
      fireConfetti()
    } else {
      const next = wordIndex + 1
      setWordIndex(next)
      setPool(scrambleBlocks(entries[next].blocks || []))
      setAnswer([])
    }
  }

  // The completion check lives HERE, run synchronously (via the
  // functional setState updater) at the exact moment a letter is placed,
  // instead of in a useEffect watching [answer]. `currentBlocks` is always
  // fresh here since pickLetter is a plain function recreated every
  // render (not memoized) — no dependency array, no possibility of a
  // stale closure holding onto the previous word.
  //
  // Compares against `currentBlocks.length` (the number of TILES), not
  // `currentWord.length` (the raw string's character count) — those two
  // can differ whenever a block contains more than one character (e.g. a
  // letter + its haraka combined into one block), and comparing against
  // the string length would then never be satisfied, silently freezing
  // the game right when the last tile is placed.
  function pickLetter(letterObj) {
    if (wrongShake || celebrating) return
    // Guard against a double-tap (or a tap landing while the exit
    // animation from a previous tap is still playing) re-processing a
    // letter that's already been removed from the pool — without this,
    // the SAME letter object could get pushed into `answer` twice,
    // desyncing the answer length from the word length. `pool` here is
    // always the latest value since pickLetter is recreated every render.
    if (!pool.some((l) => l.id === letterObj.id)) return
    resetIdleTimer()
    playClick()
    setPool((prev) => prev.filter((l) => l.id !== letterObj.id))
    setAnswer((prev) => {
      const next = [...prev, letterObj]
      if (next.length === currentBlocks.length) {
        const built = next.map((l) => l.ch).join('')
        if (built === currentWord) {
          // Correct word: hold the gradual green transition for the full
          // CORRECT_DELAY_MS before the SFX/confetti/next word — visual
          // must finish first. Scheduled through useTimerSession so a
          // Restart pressed during this window cancels it outright — a
          // stale advance-to-next-word can never fire for an attempt the
          // player already abandoned.
          setCelebrating(true)
          session.setTimeoutSafe(() => {
            playCorrect()
            playCustomAudio(currentSuccessAudio)
            miniConfettiBurst()
            goNext()
          }, CORRECT_DELAY_MS)
        } else {
          playWrong()
          setWrongShake(true)
          session.setTimeoutSafe(() => {
            setAnswer([])
            setPool(scrambleBlocks(currentBlocks))
            setWrongShake(false)
          }, 750)
        }
      }
      return next
    })
  }

  function returnLetter(letterObj) {
    if (wrongShake || celebrating) return
    resetIdleTimer()
    playClick()
    setPool((prev) => [...prev, letterObj])
    setAnswer((prev) => prev.filter((l) => l.id !== letterObj.id))
  }

  function handleRestart() {
    // Cancel any pending correct/wrong-transition timer from the
    // PREVIOUS attempt FIRST — otherwise a stale callback could fire
    // after this reset and advance past (or re-lock) the freshly-reset
    // first word.
    session.invalidate()
    playClick()
    pulse()
    setWordIndex(0)
    setPool(scrambleBlocks(entries[0]?.blocks || []))
    setAnswer([])
    setWrongShake(false)
    setCelebrating(false)
    setFinished(false)
    setModalDismissed(false)
    resetIdleTimer()
  }

  return (
    <motion.div dir="rtl" animate={controls} className="max-w-lg mx-auto p-4 sm:p-6 flex flex-col items-center gap-6">
      <p className="text-gray-400 dark:text-gray-500 text-sm font-bold">{t('anagramInstruction')}</p>
      <p className="text-gray-400 dark:text-gray-500 font-bold">
        {t('anagramWord')} {wordIndex + 1} {t('of')} {entries.length}
      </p>

      {/* Image hint area above the scrambled letters — only rendered at
          all when this word actually HAS a usable image (an `image` field
          was given AND it hasn't failed to load). No `image` field, or a
          URL that 404s, now means NO reserved box, no placeholder icon, no
          layout gap at all — the letters/blocks alone fill that space
          seamlessly, exactly as if `image` had never been part of the
          data shape for entries that don't use it. (Previously this
          always rendered a fixed-size frame — real image, or an
          "لا توجد صورة" placeholder otherwise — specifically to avoid the
          board jumping vertically between words with and without an
          image. That trade-off is intentionally reversed now: a clean,
          adaptive layout takes priority over a perfectly constant board
          height.) */}
      {currentImage && !imageFailed && (
        <motion.div
          key={currentImage}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={SPRING_BOUNCE}
          className="w-32 h-32 sm:w-40 sm:h-40 rounded-3xl overflow-hidden shadow-lg border-4 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 flex items-center justify-center shrink-0"
        >
          <SmartImage src={currentImage} alt="" className="w-full h-full object-cover" onFailed={() => setImageFailed(true)} />
        </motion.div>
      )}

      {/* Answer slots */}
      <motion.div
        animate={wrongShake ? WRONG_SHAKE_ANIMATE : { x: 0 }}
        transition={wrongShake ? WRONG_SHAKE_TRANSITION : { duration: 0.2 }}
        className="flex flex-wrap justify-center gap-2 min-h-[4rem]"
      >
        {currentBlocks.map((_, i) => {
          const letter = answer[i]
          return (
            <motion.button
              key={i}
              layout
              whileTap={letter && !celebrating ? TAP_BOUNCE : undefined}
              onClick={() => letter && returnLetter(letter)}
              animate={{
                backgroundColor: wrongShake
                  ? 'rgb(254 242 242)' // red-50
                  : celebrating
                    ? 'rgb(220 252 231)' // green-100
                    : letter
                      ? 'rgb(254 243 199)' // amber-100
                      : 'rgba(0,0,0,0)',
                borderColor: wrongShake
                  ? 'rgb(252 165 165)' // red-300
                  : celebrating
                    ? 'rgb(134 239 172)' // green-300
                    : letter
                      ? 'rgb(251 191 36)' // amber-400
                      : 'rgb(229 231 235)', // gray-200
              }}
              transition={wrongShake ? { duration: 0.15 } : celebrating ? CORRECT_COLOR_TRANSITION : { duration: 0.2 }}
              className={`w-20 h-20 sm:w-24 sm:h-24 rounded-xl border-2 flex items-center justify-center text-4xl sm:text-5xl font-extrabold ${
                wrongShake
                  ? 'text-red-500'
                  : letter
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'border-dashed text-gray-300 dark:text-gray-600'
              }`}
            >
              <AnimatePresence mode="popLayout">
                {letter && (
                  <motion.span
                    key={letter.id}
                    initial={{ scale: 0, rotate: -20 }}
                    animate={{ scale: 1, rotate: 0 }}
                    exit={{ scale: 0, rotate: 20, transition: { duration: 0.2, ease: 'easeIn' } }}
                    transition={SPRING_BOUNCE}
                  >
                    {letter.ch}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          )
        })}
      </motion.div>

      {/* Letter pool */}
      <div className="flex flex-wrap justify-center gap-2">
        <AnimatePresence mode="popLayout">
          {pool.map((letter, i) => (
            <motion.button
              key={letter.id}
              layout
              initial={{ scale: 0 }}
              animate={
                idle
                  ? { scale: 1, rotate: [0, -10, 10, -6, 0], y: [0, -8, 0] }
                  : { scale: 1, rotate: 0, y: 0 }
              }
              // IMPORTANT: this exit target carries its OWN embedded
              // `transition`, deliberately not relying on the shared
              // `transition` prop below. Framer Motion applies whatever
              // `transition` prop is on the component to every trigger —
              // animate AND exit — unless the target object itself
              // overrides it. When a letter was mid-idle-wiggle (transition:
              // { repeat: Infinity, ... }) at the exact moment it got
              // tapped and removed from `pool`, the exit animation
              // inherited that `repeat: Infinity` and never actually
              // finished — Framer kept re-running it in place instead of
              // unmounting. A letter now always exits with this same
              // short, finite, one-shot transition regardless of whether
              // it was idling when tapped.
              exit={{ scale: 0, transition: { duration: 0.2, ease: 'easeIn' } }}
              whileTap={TAP_BOUNCE}
              whileHover={!idle ? HOVER_BOUNCE : undefined}
              transition={
                idle
                  ? { duration: 1.1, repeat: Infinity, repeatDelay: 0.6 + (i % 4) * 0.25, delay: (i % 5) * 0.12 }
                  : SPRING_BOUNCE
              }
              onClick={() => pickLetter(letter)}
              disabled={celebrating}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white dark:bg-gray-700 border-2 border-gray-100 dark:border-gray-600 shadow-md font-extrabold text-4xl sm:text-5xl text-gray-700 dark:text-gray-100 disabled:opacity-70"
            >
              {letter.ch}
            </motion.button>
          ))}
        </AnimatePresence>
      </div>

      <motion.button
        whileTap={TAP_BOUNCE}
        whileHover={HOVER_BOUNCE}
        onClick={handleRestart}
        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      >
        <RotateCcw className="w-4 h-4" /> {t('anagramRestartFull')}
      </motion.button>

      {finished && !modalDismissed && (
        <WinModal
          subtitle={t('anagramWinSubtitle', { count: entries.length })}
          onRestart={handleRestart}
          onClose={() => setModalDismissed(true)}
          secondaryAction={secondaryAction}
          accentClass="bg-amber-500 hover:bg-amber-600"
        />
      )}
    </motion.div>
  )
}
