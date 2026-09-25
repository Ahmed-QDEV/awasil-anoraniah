import { useState, useCallback, useMemo } from 'react'
import { buildGameCards, gridColumnsFor } from '../utils/gameLogic.js'
import { fireConfetti } from '../utils/confettiBurst.js'
import { CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { playCorrect, playWrong, playCustomAudio } from '../utils/audioManager.js'
import { useTimerSession } from './useTimerSession.js'

// Must match the CSS flip transition duration in index.css
// (.flip-card { transition: transform 0.5s ... }) — used below to hold
// off the wrong-answer shake/red feedback until both cards have actually
// finished turning face-up, not while they're still mid-rotation. A small
// margin on top of the raw 500ms accounts for animation-timing jitter on
// slower devices/browsers.
const FLIP_DURATION_MS = 550
const WRONG_FEEDBACK_MS = 700

// All the actual memory-match game mechanics live here: shuffling, flip
// state, match checking, win detection. Fed by a lesson's `pairs` array
// (see src/data/lessons.js for where those come from).
export function useMemoryGame(pairs) {
  const totalPairs = pairs.length
  const session = useTimerSession()

  // Cards are built ONCE from the initial `pairs` via this lazy
  // initializer. Lesson data is local and synchronous (no network fetch
  // to wait on), so there's no "pairs arrived late" case to catch up on
  // here anymore — the only thing that should ever reshuffle is an
  // explicit restart() call below. (A previous version also reshuffled
  // in a useEffect keyed on the pairs' identity, which fired redundantly
  // right after mount and caused a second, unwanted reshuffle — that's
  // what was fighting with MemoryMatchGame's reveal timer and left cards
  // unclickable. Removed.)
  const [cards, setCards] = useState(() => buildGameCards(pairs))
  const [flipped, setFlipped] = useState([])
  const [matchedPairIds, setMatchedPairIds] = useState(new Set())
  // pairIds currently mid-way through their gradual "just matched" green
  // transition (see CORRECT_COLOR_TRANSITION in GameCard.jsx) — kept
  // separate from matchedPairIds so the UI can distinguish "correct and
  // already settled" from "correct and still fading in".
  const [celebratingPairIds, setCelebratingPairIds] = useState(new Set())
  // instanceIds currently flashing red/shaking after a wrong guess.
  const [wrongIds, setWrongIds] = useState([])
  const [moves, setMoves] = useState(0)
  const [locked, setLocked] = useState(false)
  const [won, setWon] = useState(false)

  const columns = useMemo(() => gridColumnsFor(cards.length), [cards.length])

  const restart = useCallback(() => {
    // Cancel any pending correct-transition / wrong-feedback timer from
    // the PREVIOUS attempt FIRST — otherwise a stale callback could fire
    // after this reset and show wrong-feedback for cards that no longer
    // exist, or unlock the board mid-new-attempt unexpectedly.
    session.invalidate()
    setCards(buildGameCards(pairs))
    setFlipped([])
    setMatchedPairIds(new Set())
    setCelebratingPairIds(new Set())
    setWrongIds([])
    setMoves(0)
    setWon(false)
    setLocked(false)
  }, [pairs, session])

  const triggerWin = useCallback(() => {
    session.setTimeoutSafe(() => {
      setWon(true)
      fireConfetti()
    }, 300)
  }, [session])

  const handleCardClick = useCallback(
    (card) => {
      if (locked) return
      if (flipped.includes(card.instanceId)) return
      if (matchedPairIds.has(card.pairId)) return
      if (flipped.length === 2) return

      const nextFlipped = [...flipped, card.instanceId]
      setFlipped(nextFlipped)

      if (nextFlipped.length === 2) {
        setMoves((m) => m + 1)
        const [firstId, secondId] = nextFlipped
        const first = cards.find((c) => c.instanceId === firstId)
        const second = cards.find((c) => c.instanceId === secondId)

        if (first.pairId === second.pairId) {
          // Correct match: lock the board and hold here for the full
          // gradual green transition (CORRECT_DELAY_MS) BEFORE playing the
          // correct SFX / confetti / unlocking — the visual must finish
          // first, not just start.
          const pairId = first.pairId
          setLocked(true)
          setMatchedPairIds((prev) => new Set(prev).add(pairId))
          setCelebratingPairIds((prev) => new Set(prev).add(pairId))
          setFlipped([])
          session.setTimeoutSafe(() => {
            setCelebratingPairIds((prev) => {
              const next = new Set(prev)
              next.delete(pairId)
              return next
            })
            playCorrect()
            // This pair's own `successAudio` (if any — GUIDE.md), the
            // instant IT specifically is matched — not tied to whether
            // the whole board is finished yet (that's triggerWin() below,
            // a separate concern: matching the last pair fires both this
            // AND, a moment later, the win fanfare).
            playCustomAudio(pairs.find((p) => p.id === pairId)?.successAudio)
            setLocked(false)
            setMatchedPairIds((current) => {
              if (current.size === totalPairs) triggerWin()
              return current
            })
          }, CORRECT_DELAY_MS)
        } else {
          // Wrong pair: lock immediately (prevents race conditions from
          // extra taps while the two cards are still mid-flip), but hold
          // off the actual red/shake feedback + wrong SFX until BOTH
          // cards have fully finished flipping face-up (FLIP_DURATION_MS)
          // — showing it any earlier meant the shake started while the
          // card was still visually turning, which read as broken rather
          // than intentional. `moves` was already counted once above,
          // synchronously, regardless of this delay — no double-counting,
          // and there's no overall game timer here to accidentally pause.
          setLocked(true)
          session.setTimeoutSafe(() => {
            playWrong()
            setWrongIds(nextFlipped)
            session.setTimeoutSafe(() => {
              setFlipped([])
              setWrongIds([])
              setLocked(false)
            }, WRONG_FEEDBACK_MS)
          }, FLIP_DURATION_MS)
        }
      }
    },
    [locked, flipped, matchedPairIds, cards, totalPairs, triggerWin, session]
  )

  return {
    cards,
    flipped,
    matchedPairIds,
    celebratingPairIds,
    wrongIds,
    moves,
    won,
    columns,
    totalPairs,
    restart,
    handleCardClick,
  }
}
