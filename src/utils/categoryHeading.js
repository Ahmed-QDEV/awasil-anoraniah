// Splits a category heading string into a smaller/secondary "generic"
// part and a larger/dominant "descriptor" part, per the app's heading
// style (see CategoryHeading.jsx). Presentation-only — the category
// strings themselves (used for filtering/grouping in LessonList and
// matched 1:1 against src/utils/categories.js + each lesson's `category`
// field) are never modified, only how they're displayed.
//
// Rules (checked in this order — most specific first):
//   1. "الحروف الهجائية <X>"  -> small: "الحروف الهجائية", large: "<X>"
//      e.g. "الحروف الهجائية المفردة" / "الحروف الهجائية المركبة"
//   2. "حرفا <X>"             -> small: "حرفا", large: "<X>"
//      e.g. "حرفا اللين"
//   3. "الحروف <X>"           -> small: "الحروف", large: "<X>"
//      e.g. "الحروف المقطعة", "الحروف المتحركة", "الحروف المنونة",
//      "الحروف الصغيرة", "الحروف المدية", "الحروف الساكنة", "الحروف المشددة"
//   4. Anything else          -> no split (small: null, large: the whole string)
//      — a safe fallback for any future/unrecognized category, so this
//      never throws or renders blank for a name outside the rules above.
const PREFIX_RULES = [
  'الحروف الهجائية ',
  'حرفا ',
  'الحروف ',
]

export function splitCategoryHeading(name) {
  const trimmed = (name || '').trim()
  for (const prefix of PREFIX_RULES) {
    if (trimmed.startsWith(prefix)) {
      const rest = trimmed.slice(prefix.length).trim()
      if (rest) return { small: prefix.trim(), large: rest }
    }
  }
  return { small: null, large: trimmed }
}
