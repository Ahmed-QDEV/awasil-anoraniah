// Shared, single source of truth for the background/text colors games use
// inside framer-motion `animate` props for card/tile/option feedback
// states (idle, correct, wrong). This exists because an inline style set
// via `animate` ALWAYS overrides a `dark:bg-*`/`dark:text-*` Tailwind
// class on the same element — so any game that hardcoded a plain white
// idle background (e.g. `'rgb(255 255 255)'`) to animate smoothly stayed
// pure white even in dark mode, while its Tailwind `dark:text-gray-100`
// class (correctly) switched the text to a light color — producing
// exactly the "white text on a white card" bug in dark mode. Every game
// with an animated card background now reads its colors from here
// instead of hardcoding its own, so this is the ONE place to fix if a
// shade ever needs adjusting again.
//
// Usage: const dark = useIsDarkMode(); ...
//   backgroundColor: cardBg('correct', dark)
//   color: cardFg('correct', dark)

const BG = {
  idle: { light: 'rgb(255 255 255)', dark: 'rgb(31 41 55)' }, // white / gray-800
  correct: { light: 'rgb(240 253 244)', dark: 'rgb(6 78 59)' }, // green-50 / green-900-ish
  wrong: { light: 'rgb(254 242 242)', dark: 'rgb(69 10 10)' }, // red-50 / red-950-ish
}

const FG = {
  // Idle text should track each card's own accent/neutral text class in
  // most games (left to the caller's className) — this entry exists
  // mainly so callers have a single consistent "default" to fall back to
  // if they don't want to manage it via className.
  idle: { light: 'rgb(31 41 55)', dark: 'rgb(243 244 246)' }, // gray-800 / gray-100
  correct: { light: 'rgb(21 128 61)', dark: 'rgb(134 239 172)' }, // green-700 / green-300
  wrong: { light: 'rgb(185 28 28)', dark: 'rgb(252 165 165)' }, // red-700 / red-300
}

export function cardBg(state, isDark) {
  const entry = BG[state] || BG.idle
  return isDark ? entry.dark : entry.light
}

export function cardFg(state, isDark) {
  const entry = FG[state] || FG.idle
  return isDark ? entry.dark : entry.light
}
