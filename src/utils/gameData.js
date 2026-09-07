// ---------------------------------------------------------------------------
// gameData.js — normalizes hand-authored lesson data from src/data/lessons.js
// into the exact shape each game component expects.
//
// This is NOT a string parser anymore — src/data/lessons.js already
// contains clean arrays/objects. What this file does is fill in the small
// bits of bookkeeping so the content author never has to think about them:
//   - unique `id`s for every pair/item/category/question (auto-generated
//     from array position if not given)
//   - `categoryId` back-references for GroupSorting items
//   - a default `type: 'text'` for any atom that omits it
// It also drops anything malformed (missing content, unknown gameType,
// etc.) with a console.warn, so one typo in lessons.js doesn't crash the
// whole app — it just quietly skips that one lesson.
// ---------------------------------------------------------------------------

// A single "atom" of content: { type: 'text'|'image'|'audio', content }.
// `type` is optional and defaults to 'text' — only images/audio need it
// spelled out explicitly (see GUIDE.md for the full template per game).
function normalizeAtom(atom) {
  if (!atom || !atom.content) return null
  return { type: atom.type || 'text', content: atom.content }
}

// --- 1. MemoryMatch — data: [{ card1: atom, card2: atom }] -------------
function normalizeMemoryMatchData(pairs = []) {
  return pairs
    .map((p, i) => {
      const card1 = normalizeAtom(p?.card1)
      const card2 = normalizeAtom(p?.card2)
      if (!card1 || !card2) return null
      return { id: p.id || `pair-${i}`, card1, card2 }
    })
    .filter(Boolean)
}

// --- 2. Ordering — data: [atom, atom, ...] (correct order as written) --
function normalizeOrderingData(items = []) {
  return items
    .map((raw, i) => {
      const item = normalizeAtom(raw)
      return item ? { id: raw.id || `item-${i}`, ...item } : null
    })
    .filter(Boolean)
}

// --- 3. Puzzle — data: { imageUrl } -------------------------------------
function normalizePuzzleData(data = {}) {
  return { imageUrl: (data.imageUrl || '').trim() }
}

// --- 4. Anagram — data: ['word1', ...] OR [{ word, image? }, ...] ------
// Backward compatible with plain strings (no hint image). An object form
// adds an optional `image` shown above the scrambled letters for that word.
function normalizeAnagramData(entries = []) {
  return entries
    .map((entry) => {
      if (typeof entry === 'string') {
        const word = entry.trim()
        return word ? { word, image: null } : null
      }
      if (entry && typeof entry === 'object' && typeof entry.word === 'string' && entry.word.trim()) {
        return { word: entry.word.trim(), image: entry.image ? entry.image.trim() : null }
      }
      return null
    })
    .filter(Boolean)
}

// --- 5. GroupSorting — data: [{ name, items: [atom, atom] }] -----------
function normalizeGroupSortingData(categories = []) {
  return categories
    .map((cat, i) => {
      if (!cat?.name || !Array.isArray(cat.items)) return null
      const categoryId = cat.id || `cat-${i}`
      const items = cat.items
        .map((raw, j) => {
          const item = normalizeAtom(raw)
          return item ? { id: raw.id || `${categoryId}-item-${j}`, categoryId, ...item } : null
        })
        .filter(Boolean)
      return items.length ? { id: categoryId, name: cat.name, items } : null
    })
    .filter(Boolean)
}

// --- 6. FindMatch — data: [{ prompt: atom, answer: atom }] -------------
function normalizeFindMatchData(questions = []) {
  return questions
    .map((q, i) => {
      const prompt = normalizeAtom(q?.prompt)
      const answer = normalizeAtom(q?.answer)
      if (!prompt || !answer) return null
      return { id: q.id || `q-${i}`, prompt, answer }
    })
    .filter(Boolean)
}

// A part of an equation can be written as a bare string (auto-becomes a
// text atom — matches the simple `{ part1: 'ب', ... }` form) OR as a full
// atom object (`{ type: 'image', content: '/media/x.png' }`) when the
// part needs to be a picture rather than a letter/word.
function normalizeEquationPart(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim()
    return trimmed ? { type: 'text', content: trimmed } : null
  }
  return normalizeAtom(value)
}

// --- 7. Equation — data: [{ part1, part2, result }, ...] ---------------
// Each part1/part2/result is either a plain string or an atom (see
// normalizeEquationPart above). One lesson can contain several equations,
// played one at a time in sequence — same pattern as Anagram/FindMatch.
function normalizeEquationData(equations = []) {
  return equations
    .map((eq, i) => {
      const part1 = normalizeEquationPart(eq?.part1)
      const part2 = normalizeEquationPart(eq?.part2)
      const result = normalizeEquationPart(eq?.result)
      if (!part1 || !part2 || !result) return null
      return { id: eq?.id || `eq-${i}`, part1, part2, result }
    })
    .filter(Boolean)
}

const NORMALIZERS = {
  MemoryMatch: normalizeMemoryMatchData,
  Ordering: normalizeOrderingData,
  Puzzle: normalizePuzzleData,
  Anagram: normalizeAnagramData,
  GroupSorting: normalizeGroupSortingData,
  FindMatch: normalizeFindMatchData,
  Equation: normalizeEquationData,
  // QuickTest is a timed variation of FindMatch — same data shape
  // (prompt/answer pairs), different play mechanics (see QuickTestGame.jsx).
  QuickTest: normalizeFindMatchData,
}

const UNCATEGORIZED = 'أخرى'

// Validates + normalizes the raw lessons array authored in
// src/data/lessons.js into ready-to-play lessons. Called once, at import
// time, from src/data/lessons.js itself.
export function normalizeLessons(rawLessons) {
  const lessons = []

  rawLessons.forEach((raw, index) => {
    if (!raw?.lessonName || !raw?.gameType) {
      console.warn('[lessons.js] تم تجاهل درس بلا lessonName أو gameType:', raw)
      return
    }

    const normalize = NORMALIZERS[raw.gameType]
    if (!normalize) {
      console.warn(`[lessons.js] نوع لعبة غير معروف "${raw.gameType}" في الدرس "${raw.lessonName}" — تم تجاهله.`)
      return
    }

    const data = normalize(raw.data)
    const isEmpty = Array.isArray(data) ? data.length === 0 : !data?.imageUrl
    if (isEmpty) {
      console.warn(`[lessons.js] الدرس "${raw.lessonName}" ليس له محتوى قابل للعب — تم تجاهله.`)
      return
    }

    lessons.push({
      id: raw.id || `lesson-${index}`,
      lessonName: raw.lessonName.trim(),
      gameType: raw.gameType,
      category: raw.category || UNCATEGORIZED,
      data,
    })
  })

  return lessons
}
