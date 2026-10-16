// ---------------------------------------------------------------------------
// categoryPatterns.js (v1.0.1) — the Arabic character pool drawn, as a faded
// animated grid, behind each of the 10 category cards on the home screen
// (see components/CategoryPattern.jsx). Keyed by the category's exact name
// (utils/categories.js), same convention as categoryColors.js.
//
// Every pool shows what that category is actually about, using the SAME
// kind of glyph clusters the lessons use:
//   المفردة   — the 28 isolated letters
//   المركبة   — joined (connected) letter forms, drawn with tatweel (ـ)
//   المقطعة   — the "disconnected letters" that open some surahs
//   المتحركة  — letters with fatha / damma / kasra
//   المنونة   — letters with tanween (ً ٌ ٍ)
//   الصغيرة   — small (dagger) alif ٰ, small waw ۥ, small ya ۦ on letters
//   المدية    — madd: fatha+alif, damma+waw, kasra+ya (and آ)
//   حرفا اللين — fatha + waw/ya sukoon (أَوْ، أَيْ …)
//   الساكنة   — letters with sukoon
//   المشددة   — letters with shadda (+ a short vowel)
// ---------------------------------------------------------------------------

const FATHA = 'َ'
const DAMMA = 'ُ'
const KASRA = 'ِ'
const SUKOON = 'ْ'
const SHADDA = 'ّ'
const FATHATAN = 'ً'
const DAMMATAN = 'ٌ'
const KASRATAN = 'ٍ'
const DAGGER_ALIF = 'ٰ'
const SMALL_WAW = 'ۥ'
const SMALL_YA = 'ۦ'
const TATWEEL = 'ـ'

const ALL_LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي']
// Letters that take a mark above/below cleanly and look good at card scale.
const BASE_LETTERS = [...'بتثجحخدذرزسشصضطظعغفقكلمنه']
// Letters that connect to the NEXT letter (can take a leading tatweel form).
const JOINING_LETTERS = [...'بتثجحخسشصضطظعغفقكلمنهي']

const combine = (letters, ...marks) => letters.flatMap((l) => marks.map((m) => `${l}${m}`))

export const CATEGORY_PATTERN_CHARS = {
  'الحروف الهجائية المفردة': ALL_LETTERS,

  'الحروف الهجائية المركبة': JOINING_LETTERS.flatMap((l) => [`${l}${TATWEEL}`, `${TATWEEL}${l}${TATWEEL}`, `${TATWEEL}${l}`]),

  'الحروف المقطعة': ['الم', 'المص', 'الر', 'المر', 'كهيعص', 'طه', 'طسم', 'طس', 'يس', 'ص', 'حم', 'عسق', 'ق', 'ن'],

  'الحروف المتحركة': combine(BASE_LETTERS, FATHA, DAMMA, KASRA),

  'الحروف المنونة': combine(BASE_LETTERS, FATHATAN, DAMMATAN, KASRATAN),

  'الحروف الصغيرة': [
    ...combine(BASE_LETTERS.slice(0, 14), `${FATHA}${DAGGER_ALIF}`),
    ...combine(BASE_LETTERS.slice(4, 18), `${DAMMA}${SMALL_WAW}`),
    ...combine(BASE_LETTERS.slice(8, 22), `${KASRA}${SMALL_YA}`),
  ],

  'الحروف المدية': [
    ...combine(BASE_LETTERS.slice(0, 12), `${FATHA}ا`),
    ...combine(BASE_LETTERS.slice(6, 18), `${DAMMA}و`),
    ...combine(BASE_LETTERS.slice(12, 24), `${KASRA}ي`),
    'آ',
    'آ',
  ],

  'حرفا اللين': [
    ...combine(BASE_LETTERS.slice(0, 13), `${FATHA}و${SUKOON}`),
    ...combine(BASE_LETTERS.slice(8, 21), `${FATHA}ي${SUKOON}`),
  ],

  'الحروف الساكنة': combine(BASE_LETTERS, SUKOON),

  'الحروف المشددة': [
    ...combine(BASE_LETTERS, `${FATHA}${SHADDA}`).slice(0, 14),
    ...combine(BASE_LETTERS.slice(5), `${DAMMA}${SHADDA}`).slice(0, 10),
    ...combine(BASE_LETTERS.slice(10), `${KASRA}${SHADDA}`).slice(0, 10),
  ],
}

const FALLBACK_CHARS = ALL_LETTERS

export function categoryPatternChars(category) {
  return CATEGORY_PATTERN_CHARS[category] || FALLBACK_CHARS
}
