import { useEffect, useState } from 'react'

// A single shared source of truth for "should this app play decorative /
// non-essential motion?" — used by the restart pulse, the idle letter
// wiggle in Anagram, and (at the plain-CSS level, separately) the
// animated backgrounds. Re-evaluates live if the OS setting changes
// mid-session (e.g. the player's parent flips it in system settings
// while the tab is open), not just once at mount.
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const handler = (e) => setReduced(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])

  return reduced
}
