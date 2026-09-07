import { GAME_TYPES } from './gameTypes.js'

// One shared, reusable color source for EVERY animated-background variant
// (particles, floating letters, geometric shapes) — derived directly from
// the registered game-type palette in gameTypes.js, not a separate
// hand-maintained list. If a new game type is registered later with its
// own `hex`, it automatically becomes an eligible random color here too,
// with nothing else to update.
export const PARTICLE_COLOR_POOL = Object.values(GAME_TYPES)
  .map((meta) => meta.hex)
  .filter(Boolean)

export function randomParticleColor() {
  return PARTICLE_COLOR_POOL[Math.floor(Math.random() * PARTICLE_COLOR_POOL.length)]
}
