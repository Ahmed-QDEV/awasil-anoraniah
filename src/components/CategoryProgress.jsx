// Compact "completed / total" indicator shown beside each category
// heading on the Home screen. Reads from whatever completed-count the
// caller computed (LessonList derives it from useCompletedLessons' single
// source of truth — see App.jsx/LessonList.jsx), so it updates the
// instant a lesson is marked complete, with no separate state of its own.
//
// Safe with total === 0 (an empty/not-yet-populated category): renders a
// dim, empty-looking bar and "0 / 0" rather than dividing by zero.
export default function CategoryProgress({ completedCount, total }) {
  const safeTotal = total > 0 ? total : 0
  const pct = safeTotal > 0 ? Math.min(100, Math.round((completedCount / safeTotal) * 100)) : 0

  return (
    <div
      className={`flex items-center gap-2 shrink-0 ${safeTotal === 0 ? 'opacity-40' : ''}`}
      // The bar's fill direction is a numeric/visual convention (progress
      // grows left-to-right), not language text — kept LTR always so it
      // doesn't flip and read as "draining" under an RTL UI language.
      dir="ltr"
    >
      <div className="w-14 sm:w-20 h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        {pct > 0 && (
          // Success green, always — never red/orange/amber, regardless of
          // theme or how close to "done" the category is.
          <div
            className="h-full rounded-full bg-green-500 transition-all duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
      <span className="text-xs font-bold text-gray-400 dark:text-gray-500 tabular-nums whitespace-nowrap">
        {completedCount} / {safeTotal}
      </span>
    </div>
  )
}
