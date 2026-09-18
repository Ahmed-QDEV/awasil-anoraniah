import { CATEGORIES } from './categories.js'

// QuickTest lessons always render last within their category, regardless
// of their position in src/data/lessons.js — a lightweight, purely
// presentational sort (doesn't mutate the shared `lessons` array). This
// is the single source of truth for "what order lessons appear in within
// a category", used both by LessonList.jsx (what's displayed) and by
// App.jsx's "next lesson / next category" logic (Win Modal button,
// Category View bottom button) — the two must always agree, or "next"
// could point somewhere the player never actually sees in the list.
export function sortWithQuickTestLast(lessonList) {
  return [...lessonList].sort((a, b) => {
    const aLast = a.gameType === 'QuickTest' ? 1 : 0
    const bLast = b.gameType === 'QuickTest' ? 1 : 0
    return aLast - bLast
  })
}

// Groups `lessons` by category (in the fixed CATEGORIES order), each
// group already sorted with sortWithQuickTestLast. Any lesson whose
// `category` isn't a known category falls back to CATEGORIES[0], mirroring
// normalizeLessons()'s own defensive behavior elsewhere.
export function groupLessonsByCategory(lessons) {
  const map = new Map()
  CATEGORIES.forEach((cat) => map.set(cat, []))
  lessons.forEach((lesson) => {
    const cat = CATEGORIES.includes(lesson.category) ? lesson.category : CATEGORIES[0]
    map.get(cat).push(lesson)
  })
  map.forEach((list, key) => map.set(key, sortWithQuickTestLast(list)))
  return map
}

// The next category AFTER `category` in CATEGORIES order that actually
// has at least one lesson — skips any empty category (e.g. a section
// whose data isn't authored yet) rather than sending the player to a
// blank screen. Returns null if `category` is the last non-empty one.
export function getNextNonEmptyCategory(category, lessonsByCategory) {
  const idx = CATEGORIES.indexOf(category)
  if (idx === -1) return null
  for (let i = idx + 1; i < CATEGORIES.length; i++) {
    if ((lessonsByCategory.get(CATEGORIES[i]) || []).length > 0) return CATEGORIES[i]
  }
  return null
}

// What "next" means after finishing a given lesson:
//   - Another lesson still left in the same category -> { type: 'lesson', id, category }
//   - That was the category's last lesson, and a later non-empty category
//     exists -> { type: 'category', category }
//   - That was the very last lesson of the very last category -> null
//     (nothing to advance to; callers should hide/omit their "next" UI)
export function getNextAfterLesson(lessonId, lessonsByCategory) {
  for (const [category, list] of lessonsByCategory) {
    const idx = list.findIndex((l) => l.id === lessonId)
    if (idx === -1) continue
    if (idx < list.length - 1) {
      return { type: 'lesson', id: list[idx + 1].id, category }
    }
    const nextCategory = getNextNonEmptyCategory(category, lessonsByCategory)
    return nextCategory ? { type: 'category', category: nextCategory } : null
  }
  return null
}
