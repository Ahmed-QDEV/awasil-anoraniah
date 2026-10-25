import { useCallback, useMemo, useRef, useState } from 'react'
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
//
// NO GLOBAL LOCK: earlier versions had a single `locked` flag that froze
// the ENTIRE board — every card unclickable — for the whole duration of
// a just-resolved pair's feedback animation (the green settle, or the
// red shake). That meant a fast player had to sit and wait out an
// animation on cards they'd already finished with before they could even
// look at the next two. There is no such flag anymore: each resolved
// pair's feedback animation runs on its OWN independent timeout chain,
// touching only that pair's own card ids — any number of these can be
// "still settling" at once without blocking new clicks elsewhere on the
// board at all. The only things a click can never do are (a) select a
// card that's already face-up for any reason (matched, pending, or still
// mid-shake) and (b) complete a pair using the SAME card twice.
export function useMemoryGame(pairs) {
  const totalPairs = pairs.length
  const session = useTimerSession()

  // Cards are built ONCE from the initial `pairs` via this lazy
  // initializer. Lesson data is local and synchronous (no network fetch
  // to wait on), so there's no "pairs arrived late" case to catch up on
  // here anymore — the only thing that should ever reshuffle is an
  // explicit restart() call below.
  const [cards, setCards] = useState(() => buildGameCards(pairs))
  // Every instanceId CURRENTLY showing its face — matched pairs (forever,
  // once matched), the single pending first-card-of-a-pair, and any
  // card(s) still mid-way through their wrong-guess shake. A card is
  // rendered face-down the instant its id isn't in this Set.
  const [faceUpIds, setFaceUpIds] = useState(() => new Set())
  const [matchedPairIds, setMatchedPairIds] = useState(() => new Set())
  // pairIds currently mid-way through their gradual "just matched" green
  // transition (see CORRECT_COLOR_TRANSITION in GameCard.jsx) — kept
  // separate from matchedPairIds so the UI can distinguish "correct and
  // already settled" from "correct and still fading in".
  const [celebratingPairIds, setCelebratingPairIds] = useState(() => new Set())
  // instanceIds currently flashing red/shaking after a wrong guess —
  // a Set (not the 0-2-element array it used to be) because MULTIPLE
  // different wrong pairs can be mid-shake at the same time now.
  const [wrongIds, setWrongIds] = useState(() => new Set())
  const [moves, setMoves] = useState(0)
  const [won, setWon] = useState(false)

  // The single pending "first card of an unresolved pair" instanceId, or
  // null. A REF, deliberately not state: it must be read-and-cleared
  // synchronously the instant a second click comes in, with zero chance
  // of acting on a value that's one render behind — a plain state
  // variable updated via setState cannot give that guarantee if two
  // clicks ever land before React has re-rendered in between.
  const pendingIdRef = useRef(null)

  const columns = useMemo(() => gridColumnsFor(cards.length), [cards.length])

  const restart = useCallback(() => {
    // Cancel any pending correct-transition / wrong-feedback timers from
    // the PREVIOUS attempt FIRST — otherwise a stale callback could fire
    // after this reset and show feedback for cards that no longer exist.
    session.invalidate()
    pendingIdRef.current = null
    setCards(buildGameCards(pairs))
    setFaceUpIds(new Set())
    setMatchedPairIds(new Set())
    setCelebratingPairIds(new Set())
    setWrongIds(new Set())
    setMoves(0)
    setWon(false)
  }, [pairs, session])

  const triggerWin = useCallback(() => {
    session.setTimeoutSafe(() => {
      setWon(true)
      fireConfetti()
    }, 300)
  }, [session])

  const handleCardClick = useCallback(
    (card) => {
      if (faceUpIds.has(card.instanceId)) return // already face-up for any reason — ignore
      if (matchedPairIds.has(card.pairId)) return // redundant safety net alongside the check above

      if (pendingIdRef.current === null) {
        // First card of a new pair.
        pendingIdRef.current = card.instanceId
        setFaceUpIds((prev) => new Set(prev).add(card.instanceId))
        return
      }

      // Second card — evaluate immediately, and free up pairing for the
      // NEXT click right away (synchronously, via the ref) rather than
      // waiting for this pair's own feedback animation to finish. THIS is
      // what removes the old lock: nothing below this line ever blocks a
      // future call to handleCardClick from proceeding.
      const firstId = pendingIdRef.current
      pendingIdRef.current = null
      setMoves((m) => m + 1)
      setFaceUpIds((prev) => new Set(prev).add(card.instanceId))

      const first = cards.find((c) => c.instanceId === firstId)
      const second = card

      if (first.pairId === second.pairId) {
        // Correct match: hold here for the full gradual green transition
        // (CORRECT_DELAY_MS) before playing the correct SFX / checking
        // for a full-board win — the visual must finish first, not just
        // start. This timeout is scoped to THIS pairId only; it never
        // touches any other pair that might also be mid-feedback.
        const pairId = first.pairId
        setMatchedPairIds((prev) => new Set(prev).add(pairId))
        setCelebratingPairIds((prev) => new Set(prev).add(pairId))
        session.setTimeoutSafe(() => {
          setCelebratingPairIds((prev) => {
            const next = new Set(prev)
            next.delete(pairId)
            return next
          })
          playCorrect()
          // This pair's own `successAudio` (if any — GUIDE.md), the
          // instant IT specifically is matched — not tied to whether the
          // whole board is finished yet (that's triggerWin() below, a
          // separate concern: matching the last pair fires both this AND,
          // a moment later, the win fanfare).
          playCustomAudio(pairs.find((p) => p.id === pairId)?.successAudio)
          setMatchedPairIds((current) => {
            if (current.size === totalPairs) triggerWin()
            return current
          })
        }, CORRECT_DELAY_MS)
      } else {
        // Wrong pair: hold off the actual red/shake feedback + wrong SFX
        // until BOTH cards have fully finished flipping face-up
        // (FLIP_DURATION_MS) — showing it any earlier meant the shake
        // started while the card was still visually turning, which read
        // as broken rather than intentional. Both nested timeouts below
        // close over ONLY `wrongPairIds` (these two specific cards), so
        // several different wrong pairs can each be running their own
        // independent copy of this same chain at once without
        // interfering with each other.
        const wrongPairIds = [firstId, second.instanceId]
        session.setTimeoutSafe(() => {
          playWrong()
          setWrongIds((prev) => new Set([...prev, ...wrongPairIds]))
          session.setTimeoutSafe(() => {
            setFaceUpIds((prev) => {
              const next = new Set(prev)
              wrongPairIds.forEach((id) => next.delete(id))
              return next
            })
            setWrongIds((prev) => {
              const next = new Set(prev)
              wrongPairIds.forEach((id) => next.delete(id))
              return next
            })
          }, WRONG_FEEDBACK_MS)
        }, FLIP_DURATION_MS)
      }
    },
    [faceUpIds, matchedPairIds, cards, pairs, totalPairs, triggerWin, session]
  )

  // True only when every single guess was a first-try match — the fewest
  // moves the board can mathematically be won in is exactly `totalPairs`
  // (one guess per pair), so `moves === totalPairs` once `won` is true
  // means there was never a single wrong guess the whole game.
  const isPerfectWin = won && moves === totalPairs

  return {
    cards,
    faceUpIds,
    matchedPairIds,
    celebratingPairIds,
    wrongIds,
    moves,
    won,
    isPerfectWin,
    columns,
    totalPairs,
    restart,
    handleCardClick,
  }
}
