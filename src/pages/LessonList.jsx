import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Play, Check } from 'lucide-react'
import Header from '../components/Header.jsx'
import Select from '../components/Select.jsx'
import CategoryHeading from '../components/CategoryHeading.jsx'
import CategoryProgress from '../components/CategoryProgress.jsx'
import { GAME_TYPES, getLessonSummary } from '../utils/gameTypes.js'
import { CATEGORIES } from '../utils/categories.js'
import { TAP_BOUNCE, HOVER_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick } from '../utils/audioManager.js'

// QuickTest lessons always render last within their category, regardless
// of their position in lessons.js — a lightweight, purely presentational
// sort (doesn't mutate the shared `lessons` array).
function sortWithQuickTestLast(lessonList) {
  return [...lessonList].sort((a, b) => {
    const aLast = a.gameType === 'QuickTest' ? 1 : 0
    const bLast = b.gameType === 'QuickTest' ? 1 : 0
    return aLast - bLast
  })
}

function LessonCard({ lesson, number, index, onSelect, isComplete }) {
  const { t } = useTranslation()
  const meta = GAME_TYPES[lesson.gameType]
  const Icon = meta?.icon || BookOpen
  const done = isComplete?.(lesson.id)
  // Per-game-type text color (mostly white, but e.g. Anagram's light
  // amber gradient needs dark text) — hardcoding text-white regardless of
  // the card's own background was exactly what made some cards wash out.
  const textClass = meta?.text || 'text-white'
  const isLightText = textClass === 'text-white'

  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, type: 'spring', stiffness: 300, damping: 24 }}
      whileHover={HOVER_BOUNCE}
      whileTap={TAP_BOUNCE}
      onClick={() => onSelect(lesson.id)}
      className={`relative text-right rounded-3xl p-5 shadow-lg bg-gradient-to-br ${
        meta?.gradient || 'from-gray-400 to-gray-600'
      } ${textClass} flex flex-col gap-2.5`}
    >
      {done && (
        <motion.span
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          className="absolute -top-2 -left-2 bg-yellow-400 text-yellow-900 rounded-full p-1.5 shadow-lg border-2 border-white dark:border-gray-900 z-10"
          title={t('passed')}
        >
          <Check className="w-4 h-4" strokeWidth={3} />
        </motion.span>
      )}

      {/* Icon + title together in one row (no separate top label anymore) */}
      <div className="flex items-center gap-2.5">
        <span
          className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
            isLightText ? 'bg-white/25' : 'bg-black/15'
          }`}
        >
          <Icon className="w-6 h-6" />
        </span>
        <h3 className="text-lg font-extrabold line-clamp-2 leading-snug">
          {/* Global sequential number — position across the ENTIRE
              catalog (all categories, in their fixed CATEGORIES order),
              not just within this category or the current filter. Kept
              stable regardless of the category filter dropdown: it's
              precomputed once over the full unfiltered list (see
              `lessonNumbers` below), not re-derived from whatever subset
              happens to be visible right now. */}
          {number}. {lesson.lessonName}
        </h3>
      </div>

      <p className={`text-sm ${isLightText ? 'text-white/80' : 'text-gray-800/70'}`}>
        {getLessonSummary(lesson, t)}
      </p>

      {/* The "Play [Game]" pill button always uses the same light,
          high-contrast bg/text combo regardless of the card's own text
          color — Anagram's light-amber card previously reused the "dark
          text" branch here too, which produced a near-invisible black/10
          button on an already-light background. A single consistent
          style reads correctly against every game's gradient. */}
      <span className="flex items-center justify-center gap-2 font-bold py-2.5 rounded-xl mt-1 bg-white/90 text-gray-800">
        <Play className="w-5 h-5" />
        {t('play')}
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-extrabold ${meta?.pill || 'bg-gray-200 text-gray-800'}`}>
          {meta ? t(meta.labelKey) : lesson.gameType}
        </span>
      </span>
    </motion.button>
  )
}

export default function LessonList({ lessons, onSelectLesson, chromeProps, isLessonComplete }) {
  const { t } = useTranslation()
  const [categoryFilter, setCategoryFilter] = useState('all')

  const lessonsByCategory = useMemo(() => {
    const map = new Map()
    CATEGORIES.forEach((cat) => map.set(cat, []))
    lessons.forEach((lesson) => {
      const cat = CATEGORIES.includes(lesson.category) ? lesson.category : CATEGORIES[0]
      map.get(cat).push(lesson)
    })
    map.forEach((list, key) => map.set(key, sortWithQuickTestLast(list)))
    return map
  }, [lessons])

  const visibleCategories = categoryFilter === 'all' ? CATEGORIES : [categoryFilter]

  // Global sequential numbering: always computed over ALL categories in
  // their fixed order (never just `visibleCategories`), so a lesson's
  // number stays the same no matter what the category filter is set to —
  // e.g. lesson #7 is always #7, whether you're viewing "all" or just its
  // own category filtered down to it.
  const lessonNumbers = useMemo(() => {
    const map = new Map()
    let n = 1
    CATEGORIES.forEach((cat) => {
      ;(lessonsByCategory.get(cat) || []).forEach((lesson) => {
        map.set(lesson.id, n)
        n += 1
      })
    })
    return map
  }, [lessonsByCategory])

  return (
    <div className="relative">
      {/* Soft branding watermark behind the whole home screen — large,
          very low opacity, fixed so it doesn't scroll away, and hidden
          from assistive tech since it's purely decorative. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 flex items-center justify-center overflow-hidden opacity-[0.06] dark:opacity-[0.08]"
      >
        <img src="/brand.jpg" alt="" className="w-[140vw] max-w-none sm:w-[70vw] rounded-full blur-sm" />
      </div>

      <Header title={t('chooseLesson')} {...chromeProps} />

      <main className="max-w-5xl mx-auto p-4 sm:p-6">
        {/* Category filter — custom accessible selector (see
            Select.jsx), replacing the native <select>. */}
        <div className="mb-6 flex items-center gap-2 justify-center sm:justify-start">
          <label className="text-sm font-bold text-gray-500 dark:text-gray-400 shrink-0">
            {t('filterByCategory')}
          </label>
          <Select
            idPrefix="category-select"
            value={categoryFilter}
            onChange={setCategoryFilter}
            items={[{ value: 'all', label: t('allCategories') }, ...CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
        </div>

        {lessons.length === 0 ? (
          <div className="text-center text-gray-400 py-16 flex flex-col items-center gap-3">
            <BookOpen className="w-16 h-16 opacity-30" />
            <p className="text-lg max-w-sm">
              {t('noLessonsYet')} <code dir="ltr">src/data/lessons.js</code> — GUIDE.md
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-10">
            {visibleCategories.map((category) => {
              const categoryLessons = lessonsByCategory.get(category) || []
              const completedCount = categoryLessons.filter((l) => isLessonComplete?.(l.id)).length
              return (
                <section key={category}>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <CategoryHeading category={category} />
                    <CategoryProgress completedCount={completedCount} total={categoryLessons.length} />
                  </div>
                  {categoryLessons.length === 0 ? (
                    <p className="text-gray-400 dark:text-gray-500 font-bold">{t('comingSoon')}</p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {categoryLessons.map((lesson, i) => (
                        <LessonCard
                          key={lesson.id}
                          lesson={lesson}
                          number={lessonNumbers.get(lesson.id)}
                          index={i}
                          onSelect={onSelectLesson}
                          isComplete={isLessonComplete}
                        />
                      ))}
                    </div>
                  )}
                </section>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
