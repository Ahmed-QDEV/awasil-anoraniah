import { Grid3x3, ListOrdered, Puzzle as PuzzleIcon, Shuffle, FolderTree, Target, Equal, Timer } from 'lucide-react'

// ---------------------------------------------------------------------------
// Each game type gets its OWN fixed, vibrant color identity — deliberately
// NOT built from the theme CSS variables (--candy-*). Those variables are
// reserved for the app's global chrome (background/header/sidebar, see
// useTheme.js + index.css) and switch with the user's theme choice. Game
// colors must stay stable and readable no matter what theme is active, so
// every value here is a fixed Tailwind color — plus a hand-picked text
// color (dark-on-light or light-on-dark, whichever actually has contrast;
// amber in particular needs dark text, not white).
//
// `labelKey`: translation key (see src/i18n/translations.js) for this game
// type's display name — used above a lesson's instructional subtitle, on
// its lesson-list card, and in per-lesson share meta. `label` (Arabic) is
// kept as a same-value fallback for any code path that hasn't been
// migrated to `t(meta.labelKey)` yet.
//
// `pill`: the "Play [Game]" button's inner label chip color on lesson
// cards — deliberately a lighter/brighter tint of this SAME game type's
// own gradient family (not an unrelated cycling color), so it reads as
// "this game's color, just lighter" rather than a random accent.
//
// IMPORTANT: Tailwind only generates classes it can find as literal
// strings in source — these class names must stay literal (not built via
// `bg-${color}-500` template interpolation) or Tailwind's build will drop
// them entirely.
// ---------------------------------------------------------------------------

export const GAME_TYPES = {
  MemoryMatch: {
    label: 'التطابق',
    hex: '#10b981', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeMemoryMatch',
    icon: Grid3x3,
    gradient: 'from-emerald-400 to-emerald-600',
    solid: 'bg-emerald-500 hover:bg-emerald-600',
    text: 'text-white',
    soft: 'bg-emerald-50 dark:bg-emerald-950/40',
    border: 'border-emerald-300 dark:border-emerald-700',
    accentText: 'text-emerald-600 dark:text-emerald-300',
    pill: 'bg-emerald-200 text-emerald-800',
  },
  Ordering: {
    label: 'الترتيب',
    hex: '#f97316', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeOrdering',
    icon: ListOrdered,
    gradient: 'from-orange-400 to-orange-600',
    solid: 'bg-orange-500 hover:bg-orange-600',
    text: 'text-white',
    soft: 'bg-orange-50 dark:bg-orange-950/40',
    border: 'border-orange-300 dark:border-orange-700',
    accentText: 'text-orange-600 dark:text-orange-300',
    pill: 'bg-orange-200 text-orange-800',
  },
  Puzzle: {
    label: 'البزل',
    hex: '#8b5cf6', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypePuzzle',
    icon: PuzzleIcon,
    gradient: 'from-violet-400 to-violet-600',
    solid: 'bg-violet-500 hover:bg-violet-600',
    text: 'text-white',
    soft: 'bg-violet-50 dark:bg-violet-950/40',
    border: 'border-violet-300 dark:border-violet-700',
    accentText: 'text-violet-600 dark:text-violet-300',
    pill: 'bg-violet-200 text-violet-800',
  },
  Anagram: {
    label: 'تهجئة الأحرف',
    hex: '#f59e0b', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeAnagram',
    icon: Shuffle,
    gradient: 'from-amber-300 to-amber-500',
    solid: 'bg-amber-400 hover:bg-amber-500',
    text: 'text-gray-900', // amber is light — dark text required for contrast
    soft: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-300 dark:border-amber-700',
    accentText: 'text-amber-600 dark:text-amber-300',
    pill: 'bg-amber-100 text-amber-900',
  },
  GroupSorting: {
    label: 'فرز المجموعات',
    hex: '#0ea5e9', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeGroupSorting',
    icon: FolderTree,
    gradient: 'from-sky-400 to-sky-600',
    solid: 'bg-sky-500 hover:bg-sky-600',
    text: 'text-white',
    soft: 'bg-sky-50 dark:bg-sky-950/40',
    border: 'border-sky-300 dark:border-sky-700',
    accentText: 'text-sky-600 dark:text-sky-300',
    pill: 'bg-sky-200 text-sky-800',
  },
  FindMatch: {
    label: 'العثور على المطابق',
    hex: '#f43f5e', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeFindMatch',
    icon: Target,
    gradient: 'from-rose-400 to-rose-600',
    solid: 'bg-rose-500 hover:bg-rose-600',
    text: 'text-white',
    soft: 'bg-rose-50 dark:bg-rose-950/40',
    border: 'border-rose-300 dark:border-rose-700',
    accentText: 'text-rose-600 dark:text-rose-300',
    pill: 'bg-rose-200 text-rose-800',
  },
  Equation: {
    label: 'تهجئة التشكيل',
    hex: '#6366f1', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeEquation',
    icon: Equal,
    gradient: 'from-indigo-400 to-indigo-600',
    solid: 'bg-indigo-500 hover:bg-indigo-600',
    text: 'text-white',
    soft: 'bg-indigo-50 dark:bg-indigo-950/40',
    border: 'border-indigo-300 dark:border-indigo-700',
    accentText: 'text-indigo-600 dark:text-indigo-300',
    pill: 'bg-indigo-200 text-indigo-800',
  },
  QuickTest: {
    label: 'اختبار سريع',
    hex: '#14b8a6', // used as the raw color source for animated-background particles/letters
    labelKey: 'gameTypeQuickTest',
    icon: Timer,
    gradient: 'from-teal-400 to-teal-600',
    solid: 'bg-teal-500 hover:bg-teal-600',
    text: 'text-white',
    soft: 'bg-teal-50 dark:bg-teal-950/40',
    border: 'border-teal-300 dark:border-teal-700',
    accentText: 'text-teal-600 dark:text-teal-300',
    pill: 'bg-teal-200 text-teal-800',
  },
}

// Short, game-type-aware description of a lesson's content, used on the
// lesson list cards. `t` is the translation function from useTranslation()
// — passed in rather than imported, since this is a plain util module, not
// a component/hook, and can't call useTranslation() itself.
export function getLessonSummary({ gameType, data }, t) {
  switch (gameType) {
    case 'MemoryMatch':
      return `${data.length} ${t('unitPairs')}`
    case 'Ordering':
      return `${data.length} ${t('unitOrderingItems')}`
    case 'Anagram':
      return `${data.length} ${t('unitWords')}`
    case 'GroupSorting':
      return `${data.length} ${t('unitGroups')}`
    case 'FindMatch':
      return `${data.length} ${t('unitQuestions')}`
    case 'Equation':
      return `${data.length} ${t('unitEquations')}`
    case 'QuickTest':
      return `${data.length} ${t('unitTimedQuiz')}`
    case 'Puzzle':
      return t('unitPuzzleImage')
    default:
      return ''
  }
}
