import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, ImageOff, Volume2 } from 'lucide-react'
import { TAP_BOUNCE, HOVER_BOUNCE, WRONG_SHAKE_ANIMATE, WRONG_SHAKE_TRANSITION, CORRECT_COLOR_TRANSITION } from '../utils/motionPresets.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg } from '../utils/cardFeedbackColors.js'
import SmartImage from './SmartImage.jsx'
import { resolveAudioSrc } from '../utils/media.js'
import { playGuarded } from '../utils/audioManager.js'

export const CARD_SIZE_CLASSES = {
  small: 'h-20 sm:h-24',
  medium: 'h-28 sm:h-36',
  large: 'h-36 sm:h-48',
}

// card: { instanceId, pairId, type: 'text'|'image'|'audio', content }
// content is either literal text, or a path/URL for image/audio types
// (typically a local '/media/...' path — see src/data/lessons.js).
// number: this card's position in the grid (1-based) — shown on its back
// instead of a generic '?' icon, so cards read as distinct/countable.
// celebrating: true for the ~2s window right after this card's pair was
// matched — the face gradually fades to green over that window instead of
// an instant color swap (see useMemoryGame.js CORRECT_DELAY_MS).
// isWrong: true for the brief window after a wrong guess — shakes + flashes red.
export default function GameCard({ card, isFlipped, isMatched, celebrating, isWrong, onClick, size = 'medium', number }) {
  const audioRef = useRef(null)
  const [imageFailed, setImageFailed] = useState(false)
  // Audio cards: starts with the path as written, then switches to the file
  // the server REALLY has (other extension, e.g. .opus instead of .mp3) —
  // see utils/media.js.
  const [audioSrc, setAudioSrc] = useState(card.content)
  const isDark = useIsDarkMode()

  useEffect(() => {
    if (card.type !== 'audio') return undefined
    let cancelled = false
    setAudioSrc(card.content)
    resolveAudioSrc(card.content).then((url) => {
      if (!cancelled && url) setAudioSrc(url)
    })
    return () => {
      cancelled = true
    }
  }, [card.content, card.type])

  // Reset the failed state whenever the card itself changes (e.g. after
  // restart reshuffles into a different card at this grid position).
  useEffect(() => {
    setImageFailed(false)
  }, [card.content])

  // Play the card's audio the moment it becomes flipped. playGuarded()
  // (audioManager.js) makes this Master-Sound-aware: a silent no-op while
  // muted, and still safely swallows an autoplay-blocked rejection the
  // same as the old direct .play().catch() did.
  useEffect(() => {
    if (isFlipped && card.type === 'audio' && audioRef.current) {
      audioRef.current.currentTime = 0
      playGuarded(audioRef.current)
    }
  }, [isFlipped, card.type])

  function replayAudio(e) {
    e.stopPropagation()
    if (audioRef.current) {
      audioRef.current.currentTime = 0
      playGuarded(audioRef.current)
    }
  }

  const clickable = !isFlipped && !isMatched

  return (
    <div className={`flip-scene ${CARD_SIZE_CLASSES[size]}`}>
      {/* IMPORTANT: the tap/hover scale (framer-motion) and the 3D flip
          (a plain CSS class, .is-flipped) must live on DIFFERENT elements.
          They both animate `transform` — putting whileTap/whileHover on
          the SAME element as the flip class made framer-motion take over
          that element's transform via inline styles, which silently wins
          over the CSS class's rotateY rule every time. That's what made
          clicks register correctly (game logic was fine) while the card
          never visually turned over. The outer motion.button only ever
          handles the tap "squish"; the inner plain div owns the flip. */}
      <motion.button
        type="button"
        onClick={onClick}
        disabled={!clickable}
        whileTap={clickable ? TAP_BOUNCE : undefined}
        whileHover={clickable ? HOVER_BOUNCE : undefined}
        animate={isWrong ? WRONG_SHAKE_ANIMATE : { x: 0 }}
        transition={isWrong ? WRONG_SHAKE_TRANSITION : { type: 'spring', stiffness: 500, damping: 20 }}
        className="w-full h-full"
        aria-label={isFlipped ? 'بطاقة مقلوبة' : `بطاقة رقم ${number}`}
      >
        <div className={`flip-card w-full h-full ${isFlipped || isMatched ? 'is-flipped' : ''}`}>
          {/* Face-down side — MemoryMatch's fixed game color (emerald),
              deliberately not tied to the global theme. Shows the card's
              own position number instead of a generic '?' — reads as a
              countable set of distinct cards rather than identical blanks. */}
          <div className="flip-face rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 shadow-md">
            <span className="font-black text-white/95 text-3xl sm:text-4xl drop-shadow">{number}</span>
          </div>

          {/* Face-up side — a matched card GRADUALLY fades to green over
              CORRECT_COLOR_TRANSITION (~1.7s) via framer-motion's
              `animate`, rather than snapping to the green ring instantly.
              A wrong guess flashes red immediately instead (no fade).
              Colors come from cardBg() (dark-mode-aware) rather than
              hardcoded literals — a plain 'white' here would silently
              override the `dark:bg-gray-700` class below every time,
              since an inline style from `animate` always wins over a
              Tailwind class, producing light text on a white card in
              dark mode. */}
          <motion.div
            initial={false}
            animate={{
              backgroundColor: isWrong ? cardBg('wrong', isDark) : isMatched ? cardBg('correct', isDark) : cardBg('idle', isDark),
              boxShadow: isMatched && !celebrating ? '0 0 0 4px rgb(134 239 172)' : '0 0 0 0px rgba(0,0,0,0)',
            }}
            transition={isWrong ? { duration: 0.15 } : CORRECT_COLOR_TRANSITION}
            className="flip-face flip-face-back rounded-2xl shadow-md p-2 dark:bg-gray-700"
          >
            {isMatched && !celebrating && <Check className="absolute top-1 left-1 w-5 h-5 text-green-500" />}

            {card.type === 'image' &&
              (imageFailed ? (
                <ImageOff className="w-1/3 h-1/3 text-gray-300" />
              ) : (
                <SmartImage
                  src={card.content}
                  alt=""
                  className="max-w-full max-h-full object-contain rounded-lg"
                  onFailed={() => setImageFailed(true)}
                />
              ))}

            {card.type === 'text' && (
              <span className="text-center font-extrabold text-gray-800 dark:text-gray-100 text-3xl sm:text-5xl break-words px-1">
                {card.content}
              </span>
            )}

            {card.type === 'audio' && (
              <>
                <button
                  type="button"
                  onClick={replayAudio}
                  className="w-1/3 h-1/3 flex items-center justify-center text-orange-500"
                  aria-label="إعادة تشغيل الصوت"
                >
                  <Volume2 className="w-full h-full" />
                </button>
                <audio ref={audioRef} src={audioSrc} preload="auto" />
              </>
            )}
          </motion.div>
        </div>
      </motion.button>
    </div>
  )
}
