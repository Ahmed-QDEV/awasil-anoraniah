// The exact interaction values used by the Anagram game — reused
// everywhere else in the app so every button/card/draggable item shares
// literally the same bouncy feel, not just similar-looking ones.
export const TAP_BOUNCE = { scale: 0.9 }
export const HOVER_BOUNCE = { scale: 1.05 }
export const SPRING_BOUNCE = { type: 'spring', stiffness: 500, damping: 20 }

// ---------------------------------------------------------------------------
// Shared "juicy feedback" presets — used by every game's correct/wrong
// answer handling so the feel is consistent app-wide:
//
// - Wrong answer: a quick horizontal shake, paired with the wrong SFX and
//   an immediate red highlight (see each game's wrongFlash/wrongShake
//   state) — no waiting, the child should see it react instantly.
// - Correct answer: the touched element(s) gradually fade to green over
//   CORRECT_DELAY_MS (1.5–2s, NOT an instant flash) via framer-motion's
//   `animate`. Progression (confetti + the correct SFX + moving to the
//   next question/card/word) is deliberately held until that transition
//   finishes — see each game's goNext()/triggerWin(), which now waits
//   CORRECT_DELAY_MS instead of a much shorter timeout, and interactions
//   stay disabled for the whole wait.
// ---------------------------------------------------------------------------
export const WRONG_SHAKE_ANIMATE = { x: [0, -10, 10, -10, 10, 0] }
export const WRONG_SHAKE_TRANSITION = { duration: 0.4 }

export const CORRECT_DELAY_MS = 1700 // within the requested 1.5–2s window
export const CORRECT_COLOR_TRANSITION = { duration: CORRECT_DELAY_MS / 1000, ease: 'easeInOut' }
