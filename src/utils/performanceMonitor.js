import { useEffect, useState } from 'react'

// ---------------------------------------------------------------------------
// performanceMonitor.js — a single, app-wide FPS watcher (same singleton +
// subscribe pattern as audioManager.js's mute state) that heavy decorative
// animations (AnimatedBackground's particles, Header's wave) can react to:
// when real frame timing shows the device is struggling, those are the
// first things worth turning off, since they add visual load for no
// functional purpose.
//
// HOW IT MEASURES: one shared requestAnimationFrame loop times the gap
// between consecutive frames and keeps a rolling average over the last
// SAMPLE_WINDOW frames (~1s at a healthy 60fps, more like 2–3s if already
// struggling — which is fine, that's still "soon enough" to react).
// requestAnimationFrame itself simply doesn't get called as often when the
// browser is dropping frames, so this reflects REAL rendering performance,
// not just a CPU-usage guess.
//
// HYSTERESIS: enters low-performance mode only once the rolling average
// drops below LOW_FPS_THRESHOLD, and only LEAVES it again once the average
// recovers above the higher RECOVER_FPS_THRESHOLD. A single shared
// threshold would flap on/off right around the boundary on a borderline
// device; two thresholds with a gap between them means recovering
// requires a clearly better framerate than the one that triggered it.
//
// LAZY: the measuring loop only runs while at least one subscriber exists
// (via useLowPerformanceMode() below) — no point spending any CPU on this
// on a screen nothing is reacting to it anyway.
// ---------------------------------------------------------------------------

const SAMPLE_WINDOW = 60
const LOW_FPS_THRESHOLD = 30
const RECOVER_FPS_THRESHOLD = 50

const listeners = new Set()
let isLow = false
let rafId = null
let lastFrameTime = null
let frameDurations = []

function sampleFrame(now) {
  if (lastFrameTime !== null) {
    const delta = now - lastFrameTime
    // Guard against a genuinely paused tab's one huge delta (the tab was
    // backgrounded, not actually lagging) skewing the rolling average —
    // see audioManager.js's own Page Visibility handling for the related
    // "backgrounded tabs don't mean poor performance" concern.
    if (delta > 0 && delta < 1000) {
      frameDurations.push(delta)
      if (frameDurations.length > SAMPLE_WINDOW) frameDurations.shift()
    }
  }
  lastFrameTime = now

  if (frameDurations.length >= 10) {
    const avgDelta = frameDurations.reduce((sum, d) => sum + d, 0) / frameDurations.length
    const avgFps = 1000 / avgDelta
    const nextIsLow = isLow ? avgFps < RECOVER_FPS_THRESHOLD : avgFps < LOW_FPS_THRESHOLD
    if (nextIsLow !== isLow) {
      isLow = nextIsLow
      listeners.forEach((cb) => cb(isLow))
    }
  }

  rafId = requestAnimationFrame(sampleFrame)
}

function start() {
  if (rafId !== null || typeof window === 'undefined') return
  lastFrameTime = null
  frameDurations = []
  rafId = requestAnimationFrame(sampleFrame)
}

function stop() {
  if (rafId === null) return
  cancelAnimationFrame(rafId)
  rafId = null
}

function subscribe(callback) {
  listeners.add(callback)
  start()
  return () => {
    listeners.delete(callback)
    if (listeners.size === 0) stop()
  }
}

/** React hook: true while the device appears to be struggling to keep up
 * with rendering (see the module-level comment above for the exact
 * thresholds/hysteresis). Starts `false` and only ever flips true after
 * a real sustained drop has been measured — never on first render. */
export function useLowPerformanceMode() {
  const [low, setLow] = useState(isLow)
  useEffect(() => subscribe(setLow), [])
  return low
}
