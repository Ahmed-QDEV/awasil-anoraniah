import { useMemo } from 'react'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion.js'
import { randomParticleColor } from '../utils/particleColors.js'

// Small pool of Arabic letters for the "floating letters" variant — pulled
// from the Qaida Nooraniya alphabet itself so it feels on-theme rather than
// generic decoration.
const ARABIC_LETTERS = ['ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ر', 'س', 'ش', 'ص', 'ط', 'ع', 'ف', 'ق', 'ل', 'م', 'ن', 'ه', 'و', 'ي']

// Neutral, generic shape outlines for the "geometric" variant — rendered
// via clip-path so a genuine triangle is possible (a plain border-radius
// box can only ever be a circle/rounded-square).
const SHAPE_CLIP_PATHS = [
  null, // circle — handled via border-radius instead of clip-path
  'polygon(50% 0%, 0% 100%, 100% 100%)', // triangle
  'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)', // hexagon
]

function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

function useDriftItems(count, build) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => Array.from({ length: count }, (_, i) => build(i)), [count])
}

// IMPORTANT: every drift item uses a NEGATIVE animation-delay (a random
// point already progressed into its own cycle) rather than a positive one.
// A positive delay means the element sits fully invisible (opacity 0, off
// the bottom of the viewport) until that many seconds have passed — with
// durations up to ~30s, that meant most particles/letters simply weren't
// visible yet for a long stretch right after the player picked a
// background, making it look like nothing had happened until they waited
// or reopened the screen. A negative delay tells the browser "act as if
// this animation already started this long ago", so every element appears
// already mid-flight, scattered across its whole cycle, immediately.
function negativeDelay(duration) {
  return -randomBetween(0, duration)
}

function Particles() {
  const items = useDriftItems(22, (i) => {
    const duration = randomBetween(14, 26)
    return {
      id: i,
      left: randomBetween(0, 100),
      size: randomBetween(6, 16),
      duration,
      delay: negativeDelay(duration),
      color: randomParticleColor(),
      opacity: randomBetween(0.25, 0.55),
      driftX: randomBetween(-40, 40),
      scale: randomBetween(0.8, 1.3),
    }
  })
  return (
    <div className="bg-anim-layer" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className="bg-anim-drift rounded-full"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            '--drift-opacity': p.opacity,
            '--drift-x': `${p.driftX}px`,
            '--drift-scale': p.scale,
          }}
        />
      ))}
    </div>
  )
}

function FloatingLetters() {
  const items = useDriftItems(16, (i) => {
    const duration = randomBetween(16, 30)
    return {
      id: i,
      left: randomBetween(0, 100),
      size: randomBetween(20, 40),
      duration,
      delay: negativeDelay(duration),
      letter: ARABIC_LETTERS[Math.floor(Math.random() * ARABIC_LETTERS.length)],
      color: randomParticleColor(),
      opacity: randomBetween(0.18, 0.4),
      driftX: randomBetween(-30, 30),
      rotate: randomBetween(-30, 30),
      scale: randomBetween(0.85, 1.2),
    }
  })
  return (
    <div className="bg-anim-layer" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className="bg-anim-drift font-noto-naskh font-bold"
          style={{
            left: `${p.left}%`,
            fontSize: p.size,
            color: p.color,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            '--drift-opacity': p.opacity,
            '--drift-x': `${p.driftX}px`,
            '--drift-rotate': `${p.rotate}deg`,
            '--drift-scale': p.scale,
          }}
        >
          {p.letter}
        </span>
      ))}
    </div>
  )
}

// Rewritten to share the SAME full-viewport drift system as Particles and
// FloatingLetters (previously this used a separate, small-amplitude
// up/down-only bounce that stayed pinned near its starting spot — visibly
// different and much more "rigid" than the other two variants). Each shape
// now floats the full height of the viewport with its own independent
// drift, a full multi-turn rotation around its own center, and a gentle
// scale/opacity pulse, exactly like the particles/letters do.
function GeometricShapes() {
  const items = useDriftItems(14, (i) => {
    const duration = randomBetween(15, 28)
    return {
      id: i,
      left: randomBetween(0, 100),
      size: randomBetween(20, 46),
      duration,
      delay: negativeDelay(duration),
      color: randomParticleColor(),
      opacity: randomBetween(0.15, 0.32),
      driftX: randomBetween(-50, 50),
      // A much larger rotation range than particles/letters — this is
      // what makes these genuinely "spin around their own center" rather
      // than just gently tilt.
      rotate: randomBetween(180, 540) * (Math.random() < 0.5 ? -1 : 1),
      scale: randomBetween(0.75, 1.35),
      clipPath: SHAPE_CLIP_PATHS[i % SHAPE_CLIP_PATHS.length],
    }
  })
  return (
    <div className="bg-anim-layer" aria-hidden="true">
      {items.map((p) => (
        <span
          key={p.id}
          className={`bg-anim-drift ${p.clipPath ? '' : 'rounded-full'}`}
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size,
            border: p.clipPath ? 'none' : `3px solid ${p.color}`,
            background: p.clipPath ? p.color : 'transparent',
            clipPath: p.clipPath || undefined,
            animationDuration: `${p.duration}s`,
            animationDelay: `${p.delay}s`,
            '--drift-opacity': p.opacity,
            '--drift-x': `${p.driftX}px`,
            '--drift-rotate': `${p.rotate}deg`,
            '--drift-scale': p.scale,
          }}
        />
      ))}
    </div>
  )
}

// type: 'none' | 'particles' | 'letters' | 'geometric' — see
// useAnimatedBackground.js. Renders a fixed, pointer-events-none layer
// behind the entire app (z-index below everything, see .bg-anim-layer in
// index.css) so it never interferes with taps/drags on real game content.
export default function AnimatedBackground({ type }) {
  // prefers-reduced-motion: don't even mount the animated layer — not
  // just pause it via CSS (index.css also has a belt-and-suspenders
  // media-query override for anyone who somehow reaches this without the
  // JS check, e.g. a cached bundle), so no animation frames are produced
  // and no extra DOM nodes exist for a player who asked for less motion.
  const prefersReducedMotion = usePrefersReducedMotion()
  if (prefersReducedMotion) return null

  if (type === 'particles') return <Particles />
  if (type === 'letters') return <FloatingLetters />
  if (type === 'geometric') return <GeometricShapes />
  return null
}
