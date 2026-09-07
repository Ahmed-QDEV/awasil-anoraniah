import { useEffect } from 'react'

// The Sidebar itself (via framer-motion drag) handles swipe-to-CLOSE while
// it's open and mounted. Swipe-to-OPEN is trickier: the drawer isn't in
// the DOM at all while closed, so there's nothing for framer-motion to
// attach a drag gesture to. This hook listens on the whole window instead,
// but only reacts to touches that START within a thin zone right at the
// drawer's edge (where the sidebar lives, on the right) — a balanced
// threshold so it doesn't accidentally trigger on every horizontal swipe
// gesture across the app (e.g. dragging a puzzle piece or ordering item).
const EDGE_ZONE_PX = 24
const OPEN_THRESHOLD_PX = 60
const MAX_VERTICAL_DRIFT_PX = 40

export function useEdgeSwipeOpen(onOpen, enabled) {
  useEffect(() => {
    if (!enabled) return

    let startX = null
    let startY = null
    let tracking = false

    function handleTouchStart(e) {
      const touch = e.touches[0]
      if (window.innerWidth - touch.clientX <= EDGE_ZONE_PX) {
        startX = touch.clientX
        startY = touch.clientY
        tracking = true
      }
    }

    function handleTouchMove(e) {
      if (!tracking) return
      const touch = e.touches[0]
      const movedLeft = startX - touch.clientX // positive = moving toward opening
      const verticalDrift = Math.abs(touch.clientY - startY)

      if (verticalDrift > MAX_VERTICAL_DRIFT_PX) {
        tracking = false // looks like a vertical scroll, not a drawer swipe
        return
      }
      if (movedLeft > OPEN_THRESHOLD_PX) {
        onOpen()
        tracking = false
      }
    }

    function handleTouchEnd() {
      tracking = false
    }

    window.addEventListener('touchstart', handleTouchStart, { passive: true })
    window.addEventListener('touchmove', handleTouchMove, { passive: true })
    window.addEventListener('touchend', handleTouchEnd, { passive: true })
    return () => {
      window.removeEventListener('touchstart', handleTouchStart)
      window.removeEventListener('touchmove', handleTouchMove)
      window.removeEventListener('touchend', handleTouchEnd)
    }
  }, [onOpen, enabled])
}
