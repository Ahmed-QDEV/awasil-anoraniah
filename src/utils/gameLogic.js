// Fisher-Yates shuffle
export function shuffle(array) {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// Turns a lesson's list of pairs ({ id, card1: {type, content}, card2 })
// into a shuffled list of individual playable cards, tagged with a shared
// `pairId` so the game board can check for matches. card1/card2 can differ
// (e.g. an image matched to its word) — see src/data/lessons.js for the format.
export function buildGameCards(pairs) {
  const cards = pairs.flatMap((pair) => [
    { instanceId: `${pair.id}-a`, pairId: pair.id, ...pair.card1 },
    { instanceId: `${pair.id}-b`, pairId: pair.id, ...pair.card2 },
  ])
  return shuffle(cards)
}

// Grid column count that looks balanced for a given number of cards.
// Capped at 4 — more than that makes cards look squished on phones/tablets,
// which is what this app is mostly played on.
export function gridColumnsFor(cardCount) {
  if (cardCount <= 4) return 2
  if (cardCount <= 9) return 3
  return 4
}
