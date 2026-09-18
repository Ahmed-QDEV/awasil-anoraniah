// Compact "completed / total" indicator shown beside each category
// heading on the Home screen. Reads from whatever completed-count the
// caller computed (LessonList derives it from useCompletedLessons' single
// source of truth — see App.jsx/LessonList.jsx), so it updates the
// instant a lesson is marked complete, with no separate state of its own.
//
// Safe with total === 0 (an empty/not-yet-populated category): renders a
// dim, empty-looking bar and "0 / 0" rather than dividing by zero.
//
// `complete`: true once completedCount === total (and total > 0) — forces
// the fill to green regardless of `light`, since "100% done" is its own
// distinct state worth calling out consistently everywhere, not just
// "however this card's own background happens to make progress look".
export default function CategoryProgress({ completedCount, total, light = false, complete = false }) {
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
      <div className={`w-14 sm:w-20 h-2 rounded-full overflow-hidden ${light ? 'bg-white/30' : 'bg-gray-200 dark:bg-gray-700'}`}>
        {pct > 0 && (
          <div
            className={`h-full rounded-full transition-all duration-500 ease-out ${
              complete
                ? 'bg-green-500'
                : light
                  ? // Not yet complete — a light card already reads as
                    // "positive/celebratory" on its own vivid gradient, so
                    // it uses a bright white fill (max contrast on any
                    // hue) instead of the green reserved for 100%/neutral
                    // white-gray backgrounds.
                    'bg-white'
                  : 'bg-green-500'
            }`}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
      <span className={`text-xs font-bold tabular-nums whitespace-nowrap ${light ? 'text-white/90' : 'text-gray-400 dark:text-gray-500'}`}>
        {completedCount} / {safeTotal}
      </span>
    </div>
  )
}
