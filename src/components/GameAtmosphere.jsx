import { useMemo } from 'react'

// ---------------------------------------------------------------------------
// GameAtmosphere (v1.0.1) — the "magical depth" layer on a lesson/game
// screen: a soft, slowly breathing glow rising from the BOTTOM edge of the
// screen, and ~30 tiny dust motes drifting lazily around/above it (denser
// near the light). Purely decorative and non-interactive (pointer-events
// none, aria-hidden); everything is CSS-driven (see "Game atmosphere" in
// index.css), only `transform`/`opacity` animate, and it all stops under
// prefers-reduced-motion (a faint static dusting remains).
// ---------------------------------------------------------------------------

const DUST_COUNT = 30

function rand(min, max) {
  return min + Math.random() * (max - min)
}

export default function GameAtmosphere() {
  // Random layout is chosen once per mount (a new game = a new sky).
  const motes = useMemo(
    () =>
      Array.from({ length: DUST_COUNT }, (_, i) => {
        const duration = rand(16, 34) // slow
        return {
          id: i,
          x: rand(0, 100), // % from left
          // Biased toward the bottom: squaring a 0..1 random clusters motes near the light.
          y: Math.pow(Math.random(), 1.8) * 38, // vh from bottom
          size: rand(2, 5), // px — tiny
          duration,
          // Negative delay: each mote starts already mid-journey (no empty first seconds).
          delay: -rand(0, duration),
          dx: rand(-36, 36),
          rise: rand(14, 34), // vh travelled upward over one cycle
          opacity: rand(0.45, 0.95),
        }
      }),
    []
  )

  return (
    <div className="game-atmosphere" aria-hidden="true">
      <div className="game-light" />
      <div className="game-light-core" />
      {motes.map((m) => (
        <span
          key={m.id}
          className="game-dust"
          style={{
            '--x': `${m.x}%`,
            '--y': `${m.y}vh`,
            '--s': `${m.size}px`,
            '--d': `${m.duration}s`,
            '--delay': `${m.delay}s`,
            '--dx': `${m.dx}px`,
            '--rise': `${m.rise}vh`,
            '--o': m.opacity,
          }}
        />
      ))}
    </div>
  )
}
