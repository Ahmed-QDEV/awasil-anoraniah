import { splitCategoryHeading } from '../utils/categoryHeading.js'

// Renders a category heading with the generic word(s) ("الحروف",
// "الحروف الهجائية", "حرفا") two typographic steps SMALLER and visually
// secondary, and the actual descriptor ("المفردة", "المتحركة", "اللين",
// etc.) larger and dominant — see categoryHeading.js for the exact
// splitting rules. Falls back to a single plain heading for any category
// name that doesn't match a known pattern, so this is safe to use
// unconditionally for every category, including future ones.
//
// IMPORTANT — RTL correctness under an LTR UI language: the two parts are
// two SEPARATE sibling <span> elements laid out with flexbox. Flexbox's
// visual left/right order follows the CONTAINER's `direction`, not the
// document's — so without an explicit direction here, this heading would
// flip to read backwards (small part on the left, large part on the
// right) the instant the player switches the UI language to English/
// French/German/Turkish, even though the category text itself is always
// Arabic. `dir="rtl"` + `direction: rtl` pins this heading's own layout
// to RTL unconditionally, regardless of the surrounding document's
// direction. `unicode-bidi: isolate` additionally prevents this Arabic
// heading from being treated as part of any neighboring LTR bidi run it
// might sit next to (e.g. the numeric "2 / 5" progress label beside it).
export default function CategoryHeading({ category, className = '', light = false }) {
  const { small, large } = splitCategoryHeading(category)
  const isolateStyle = { direction: 'rtl', unicodeBidi: 'isolate' }

  if (!small) {
    return (
      <h2
        dir="rtl"
        style={isolateStyle}
        className={`text-xl font-extrabold ${light ? 'text-white' : 'text-gray-700 dark:text-gray-200'} ${className}`}
      >
        {large}
      </h2>
    )
  }

  return (
    <h2
      dir="rtl"
      style={isolateStyle}
      className={`flex items-baseline flex-wrap gap-x-2 gap-y-0.5 ${className}`}
    >
      <span className={`text-sm sm:text-base font-bold ${light ? 'text-white/75' : 'text-gray-400 dark:text-gray-500'}`}>
        {small}
      </span>
      <span className={`text-2xl sm:text-3xl font-extrabold ${light ? 'text-white' : 'text-gray-800 dark:text-gray-100'}`}>
        {large}
      </span>
    </h2>
  )
}
