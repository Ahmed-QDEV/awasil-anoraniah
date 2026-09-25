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

// `introAudio` / `successAudio` — optional per-item audio cues (see
// GUIDE.md): a plain file path string, played automatically (not tied to
// any AudioButton/click) as an item/question appears on screen, and right
// after the player solves it, respectively. Trimmed to a usable path or
// null — never an empty string, so call sites can do a simple truthiness
// check (`if (item.introAudio) ...`) without also checking for `''`.
function normalizeAudioTrigger(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

// --- 1. MemoryMatch — data: [{ card1: atom, card2: atom, successAudio? }] -
// `introAudio` is NOT supported here: every pair is visible on the board
// at once from the very start (there's no single moment "this ONE pair
// just appeared for solving" the way there is in the sequential games
// below), so there's no sensible single moment to play it. `successAudio`
// still applies per pair — played the instant THAT pair is matched.
function normalizeMemoryMatchData(pairs = []) {
  return pairs
    .map((p, i) => {
      const card1 = normalizeAtom(p?.card1)
      const card2 = normalizeAtom(p?.card2)
      if (!card1 || !card2) return null
      return { id: p.id || `pair-${i}`, card1, card2, successAudio: normalizeAudioTrigger(p?.successAudio) }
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

// --- 3. Puzzle — data: { imageUrl, introAudio?, successAudio? } --------
// A Puzzle lesson has exactly one "item" (the puzzle itself) — introAudio
// plays once on mount, successAudio once when it's solved.
function normalizePuzzleData(data = {}) {
  return {
    imageUrl: (data.imageUrl || '').trim(),
    introAudio: normalizeAudioTrigger(data.introAudio),
    successAudio: normalizeAudioTrigger(data.successAudio),
  }
}

// --- 4. Anagram — data: [{ blocks: string[], image? }, ...] ------------
// `blocks` is hand-authored: each array element is exactly ONE draggable
// tile (typically a base letter plus whatever diacritic(s) ride on it,
// e.g. `['رَ', 'بَّ', 'كَ']` for "رَبَّكَ") and is used EXACTLY as given —
// the game itself no longer splits or scrambles a raw word string, only
// the pre-defined blocks. This hands full authoring control over exactly
// how each word breaks into tiles to whoever writes the lesson.
//
// Legacy fallback ONLY: an entry can still be a plain string, or an
// object with `word` instead of `blocks` — in that case blocks are
// derived once, here, via the same "diacritic rides with its preceding
// base letter" rule used previously, purely so nothing written the old
// way silently breaks. New/edited lessons should always use `blocks`
// directly instead of relying on this.
const ARABIC_DIACRITIC_RE = /[\u064B-\u0652\u0670]/
function autoSplitIntoBlocks(word) {
  const blocks = []
  for (const ch of Array.from(word)) {
    if (ARABIC_DIACRITIC_RE.test(ch) && blocks.length > 0) {
      blocks[blocks.length - 1] += ch
    } else {
      blocks.push(ch)
    }
  }
  return blocks
}

function normalizeAnagramData(entries = []) {
  return entries
    .map((entry) => {
      if (typeof entry === 'string') {
        const word = entry.trim()
        if (!word) return null
        return { blocks: autoSplitIntoBlocks(word), word, image: null, introAudio: null, successAudio: null }
      }
      if (entry && typeof entry === 'object') {
        const introAudio = normalizeAudioTrigger(entry.introAudio)
        const successAudio = normalizeAudioTrigger(entry.successAudio)
        if (Array.isArray(entry.blocks)) {
          const blocks = entry.blocks.map((b) => String(b).trim()).filter(Boolean)
          if (!blocks.length) return null
          return { blocks, word: blocks.join(''), image: entry.image ? entry.image.trim() : null, introAudio, successAudio }
        }
        if (typeof entry.word === 'string' && entry.word.trim()) {
          const word = entry.word.trim()
          return { blocks: autoSplitIntoBlocks(word), word, image: entry.image ? entry.image.trim() : null, introAudio, successAudio }
        }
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

// --- 6. FindMatch — data: [{ prompt: atom, answer: atom, wrongOptions? }] -
// `wrongOptions` is optional — an author can hand-pick the distractors
// shown alongside the correct answer for THIS question (an array of atoms,
// or bare strings which become text atoms). When omitted (or it normalizes
// to nothing usable), the game falls back to auto-generating distractors
// from other questions' answers in the same lesson, exactly as before.
function normalizeWrongOptions(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((opt) => (typeof opt === 'string' ? normalizeAtom({ content: opt }) : normalizeAtom(opt)))
    .filter(Boolean)
}

function normalizeFindMatchData(questions = []) {
  return questions
    .map((q, i) => {
      const prompt = normalizeAtom(q?.prompt)
      const answer = normalizeAtom(q?.answer)
      if (!prompt || !answer) return null
      const wrongOptions = normalizeWrongOptions(q?.wrongOptions)
      return {
        id: q.id || `q-${i}`,
        prompt,
        answer,
        wrongOptions,
        introAudio: normalizeAudioTrigger(q?.introAudio),
        successAudio: normalizeAudioTrigger(q?.successAudio),
      }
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
      return {
        id: eq?.id || `eq-${i}`,
        part1,
        part2,
        result,
        introAudio: normalizeAudioTrigger(eq?.introAudio),
        successAudio: normalizeAudioTrigger(eq?.successAudio),
      }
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
