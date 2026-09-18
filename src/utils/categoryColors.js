// One vivid, kid-friendly gradient per category card (Level 1 of the home
// screen — see LessonList.jsx's CategoryCard). Keyed by the category's
// exact name (categories.js) rather than its position in the list, so a
// specific category always gets its assigned color regardless of where it
// sits in CATEGORIES — some categories have a specifically-requested hue;
// the rest just get a distinct color that doesn't collide with those.
//
// Each is a 3-stop gradient (first color repeated at the end) so the
// `animate-gradient-move` keyframes (tailwind.config.js) — which slide
// `background-position` back and forth against a 200%-wide canvas — loop
// seamlessly instead of visibly snapping back at the loop boundary.
const RED = 'linear-gradient(120deg, #f87171, #ef4444, #f87171)'
const PURPLE = 'linear-gradient(120deg, #c084fc, #9333ea, #c084fc)'
const ORANGE = 'linear-gradient(120deg, #fb923c, #f97316, #fb923c)'
const BLUE = 'linear-gradient(120deg, #60a5fa, #3b82f6, #60a5fa)'
const BROWN = 'linear-gradient(120deg, #b98a5e, #7c4a2d, #b98a5e)'
const GREEN = 'linear-gradient(120deg, #4ade80, #16a34a, #4ade80)'
const FUCHSIA = 'linear-gradient(120deg, #e879f9, #c026d3, #e879f9)'
// Not specifically requested — distinct hues for the remaining categories.
const PINK = 'linear-gradient(120deg, #f472b6, #ec4899, #f472b6)'
const CYAN = 'linear-gradient(120deg, #22d3ee, #0891b2, #22d3ee)'
const TEAL = 'linear-gradient(120deg, #2dd4bf, #0d9488, #2dd4bf)'

export const CATEGORY_GRADIENT_BY_NAME = {
  'الحروف الهجائية المفردة': PINK,
  'الحروف الهجائية المركبة': CYAN,
  'الحروف المقطعة': BROWN,
  'الحروف المتحركة': BLUE,
  'الحروف المنونة': FUCHSIA,
  'الحروف الصغيرة': TEAL,
  'الحروف المدية': RED,
  'حرفا اللين': GREEN,
  'الحروف الساكنة': ORANGE,
  'الحروف المشددة': PURPLE,
}

const FALLBACK_ORDER = [PINK, CYAN, BROWN, BLUE, FUCHSIA, TEAL, RED, GREEN, ORANGE, PURPLE]

// `category`: the category's exact name string. Falls back to cycling
// through the palette (by `fallbackIndex`, e.g. the category's position in
// CATEGORIES) for any category name not in the map above — keeps this
// robust if a category is ever renamed/added without updating this file.
export function categoryGradient(category, fallbackIndex = 0) {
  return CATEGORY_GRADIENT_BY_NAME[category] || FALLBACK_ORDER[fallbackIndex % FALLBACK_ORDER.length]
}
