import { useAnimation } from 'framer-motion'
import { usePrefersReducedMotion } from './usePrefersReducedMotion.js'

// A single, short, non-looping "this just restarted" pulse — used by
// every game's Restart button so the feedback is visually consistent
// app-wide. Deliberately imperative (useAnimation + controls.start(),
// not a declarative `animate` prop keyed on a counter) so calling
// pulse() again while a previous pulse is still finishing simply
// restarts it cleanly, with no risk of stale timers or duplicate
// transitions stacking up.
//
// Usage:
//   const { controls, pulse } = useRestartPulse()
//   ...
//   <motion.div animate={controls} className="...">{...game content...}</motion.div>
//   ...
//   function handleRestart() {
//     game.restart()
//     pulse()
//   }
export function useRestartPulse() {
  const controls = useAnimation()
  const prefersReducedMotion = usePrefersReducedMotion()

  function pulse() {
    if (prefersReducedMotion) return // no-op: respects the OS/browser setting
    controls.start({
      scale: [1, 1.03, 1],
      transition: { duration: 0.35, ease: 'easeOut' },
    })
  }

  return { controls, pulse }
}
