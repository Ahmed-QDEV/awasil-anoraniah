import { useCallback, useState } from 'react'

const STORAGE_KEY = 'completedLessons'

function readCompleted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr : [])
  } catch {
    return new Set()
  }
}

function persist(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...set]))
  } catch {
    /* non-fatal — worst case it just won't persist across reloads */
  }
}

// Tracks which lessons (by id) the player has successfully finished, kept
// in localStorage as `completedLessons`. Used by GameContainer (to mark a
// lesson complete when its WinModal fires) and LessonList (to show a
// checkmark + highlighted border on completed lesson cards).
export function useCompletedLessons() {
  const [completed, setCompleted] = useState(readCompleted)

  const markComplete = useCallback((lessonId) => {
    if (!lessonId) return
    setCompleted((prev) => {
      if (prev.has(lessonId)) return prev // already recorded — no-op
      const next = new Set(prev)
      next.add(lessonId)
      persist(next)
      return next
    })
  }, [])

  const isComplete = useCallback((lessonId) => completed.has(lessonId), [completed])

  return { completed, markComplete, isComplete }
}
