import { useCallback, useState } from 'react'

const STORAGE_KEY = 'completedLessons'
const PERFECT_STORAGE_KEY = 'perfectLessons'

function readSet(key) {
  try {
    const raw = localStorage.getItem(key)
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr : [])
  } catch {
    return new Set()
  }
}

function persist(key, set) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]))
  } catch {
    /* non-fatal — worst case it just won't persist across reloads */
  }
}

// Tracks which lessons (by id) the player has successfully finished, kept
// in localStorage as `completedLessons`. Used by GameContainer (to mark a
// lesson complete when its WinModal fires) and LessonList (to show a
// checkmark + highlighted border on completed lesson cards).
//
// ALSO tracks a separate, stricter "perfect" set (`perfectLessons`) —
// currently only MemoryMatch can earn this, by winning in the minimum
// possible number of moves (every guess a first-try match; see
// useMemoryGame.js's own isPerfectWin). A perfect lesson is always ALSO
// in `completed` (markPerfect always implies markComplete), but not every
// completed lesson is perfect — LessonList uses isPerfect() to swap the
// standard checkmark badge for the special excellence badge.
export function useCompletedLessons() {
  const [completed, setCompleted] = useState(() => readSet(STORAGE_KEY))
  const [perfect, setPerfect] = useState(() => readSet(PERFECT_STORAGE_KEY))

  const markComplete = useCallback((lessonId) => {
    if (!lessonId) return
    setCompleted((prev) => {
      if (prev.has(lessonId)) return prev // already recorded — no-op
      const next = new Set(prev)
      next.add(lessonId)
      persist(STORAGE_KEY, next)
      return next
    })
  }, [])

  const markPerfect = useCallback(
    (lessonId) => {
      if (!lessonId) return
      markComplete(lessonId) // perfect always implies complete
      setPerfect((prev) => {
        if (prev.has(lessonId)) return prev
        const next = new Set(prev)
        next.add(lessonId)
        persist(PERFECT_STORAGE_KEY, next)
        return next
      })
    },
    [markComplete]
  )

  const isComplete = useCallback((lessonId) => completed.has(lessonId), [completed])
  const isPerfect = useCallback((lessonId) => perfect.has(lessonId), [perfect])

  return { completed, markComplete, isComplete, perfect, markPerfect, isPerfect }
}
