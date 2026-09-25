// Renders a (small, non-negative) integer using Eastern Arabic-Indic
// digits (٠١٢٣٤٥٦٧٨٩) instead of the Western ones the rest of the app's
// numbers (lesson numbers, timers, scores) intentionally keep — this is
// used ONLY for the big category-number badge on the home screen's
// Level-1 cards, where the Arabic form was specifically requested.
const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

export function toArabicDigits(n) {
  return String(n)
    .split('')
    .map((ch) => (ch >= '0' && ch <= '9' ? ARABIC_INDIC_DIGITS[Number(ch)] : ch))
    .join('')
}
