import confetti from 'canvas-confetti'

// The big celebratory burst — used once, when a whole game/lesson is won.
export function fireConfetti() {
  const end = Date.now() + 2000
  ;(function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0 } })
    confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  })()
}

// A small, localized burst for a single correct answer/word — distinct
// from fireConfetti() above, used by Anagram (per word) and FindMatch
// (per correct choice) so getting one right feels immediately rewarding
// without being as showy as finishing the whole lesson.
export function miniConfettiBurst() {
  confetti({ particleCount: 30, spread: 55, startVelocity: 28, origin: { y: 0.6 } })
}
