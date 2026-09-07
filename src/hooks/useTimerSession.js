import { useCallback, useEffect, useRef } from 'react'

// A shared "cancel everything on restart" utility for any game with
// delayed feedback: success/correct-answer transitions, wrong-answer
// delays, countdowns, or timers. Every timeout/interval scheduled through
// this hook is tagged with the CURRENT "generation" number at schedule
// time. Calling invalidate() (wired into each game's handleRestart, and
// automatically on unmount) both clears every pending timer immediately
// AND bumps the generation — so even in the narrow race window where a
// timer's callback is already queued to run right as invalidate() fires,
// it still checks its own captured generation against the current one
// before doing anything, and is guaranteed to be a no-op either way. This
// is what stops a stale callback from a PREVIOUS attempt (e.g. "show the
// win modal", "advance to the next question", "reveal the correct
// answer") from firing after the player has already pressed Restart.
export function useTimerSession() {
  const generationRef = useRef(0)
  const timeoutIdsRef = useRef(new Set())
  const intervalIdsRef = useRef(new Set())

  const invalidate = useCallback(() => {
    generationRef.current += 1
    timeoutIdsRef.current.forEach((id) => clearTimeout(id))
    timeoutIdsRef.current.clear()
    intervalIdsRef.current.forEach((id) => clearInterval(id))
    intervalIdsRef.current.clear()
  }, [])

  // Cleanup on unmount too — e.g. the player backs out to Home mid-transition.
  useEffect(() => invalidate, [invalidate])

  const setTimeoutSafe = useCallback((fn, delay) => {
    const gen = generationRef.current
    const id = setTimeout(() => {
      timeoutIdsRef.current.delete(id)
      if (gen === generationRef.current) fn()
    }, delay)
    timeoutIdsRef.current.add(id)
    return id
  }, [])

  const setIntervalSafe = useCallback((fn, delay) => {
    const gen = generationRef.current
    const id = setInterval(() => {
      if (gen !== generationRef.current) {
        clearInterval(id)
        intervalIdsRef.current.delete(id)
        return
      }
      fn()
    }, delay)
    intervalIdsRef.current.add(id)
    return id
  }, [])

  const clearTimeoutSafe = useCallback((id) => {
    clearTimeout(id)
    timeoutIdsRef.current.delete(id)
  }, [])

  const clearIntervalSafe = useCallback((id) => {
    clearInterval(id)
    intervalIdsRef.current.delete(id)
  }, [])

  // For a guard check inside a callback that was scheduled some OTHER
  // way (e.g. a framer-motion onAnimationComplete) rather than through
  // setTimeoutSafe itself — capture `generationRef.current` when the
  // action starts, then compare against isCurrent(capturedGen) when the
  // callback actually fires.
  const isCurrent = useCallback((gen) => gen === generationRef.current, [])
  const currentGeneration = useCallback(() => generationRef.current, [])

  return { setTimeoutSafe, setIntervalSafe, clearTimeoutSafe, clearIntervalSafe, invalidate, isCurrent, currentGeneration }
}
