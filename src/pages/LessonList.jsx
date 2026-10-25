import { useMemo } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Play, Check, ChevronLeft, ArrowRight, Sparkles } from 'lucide-react'
import Header from '../components/Header.jsx'
import CategoryHeading from '../components/CategoryHeading.jsx'
import CategoryProgress from '../components/CategoryProgress.jsx'
import CategoryPattern from '../components/CategoryPattern.jsx'
import { GAME_TYPES, getLessonSummary } from '../utils/gameTypes.js'
import { CATEGORIES } from '../utils/categories.js'
import { groupLessonsByCategory, getNextNonEmptyCategory } from '../utils/lessonOrdering.js'
import { categoryGradient } from '../utils/categoryColors.js'
import { TAP_BOUNCE, HOVER_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { toArabicDigits } from '../utils/arabicNumerals.js'

// Same row-gap/column-gap pair used by BOTH grids on this screen (the
// categories grid and, inside a category, the lesson-cards grid) — the
// vertical gap is deliberately exactly double the horizontal one on both,
// per design: rows need more breathing room than columns do.
const GRID_GAP = 'gap-x-4 gap-y-8'

function LessonCard({ lesson, number, index, onSelect, isComplete, isPerfect }) {
  const { t } = useTranslation()
  const meta = GAME_TYPES[lesson.gameType]
  const Icon = meta?.icon || BookOpen
  const done = isComplete?.(lesson.id)
  // Currently only MemoryMatch can earn this (winning in the minimum
  // possible number of moves — see useMemoryGame.js). A perfect lesson is
  // always also "done" (see useCompletedLessons.markPerfect), so this
  // REPLACES the standard checkmark badge below rather than adding a
  // second one.
  const perfect = isPerfect?.(lesson.id)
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
      {perfect ? (
        <motion.span
          initial={{ scale: 0, rotate: -30 }}
          animate={{ scale: 1, rotate: [0, -8, 8, 0] }}
          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          className="absolute -top-2 -left-2 bg-gradient-to-br from-amber-300 to-amber-500 text-amber-900 rounded-full p-1.5 shadow-lg border-2 border-white dark:border-gray-900 z-10"
          title={t('perfectScoreBadge')}
        >
          <Sparkles className="w-4 h-4" strokeWidth={3} />
        </motion.span>
      ) : (
        done && (
          <motion.span
            initial={{ scale: 0, rotate: -30 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className="absolute -top-2 -left-2 bg-yellow-400 text-yellow-900 rounded-full p-1.5 shadow-lg border-2 border-white dark:border-gray-900 z-10"
            title={t('passed')}
          >
            <Check className="w-4 h-4" strokeWidth={3} />
          </motion.span>
        )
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
              not just within this category. Kept stable regardless of
              which category screen it's shown on: it's precomputed once
              over the full lesson list (see `lessonNumbers` below), not
              re-derived from whatever subset happens to be visible now —
              so a lesson in category #2 can still read "8. ..." etc. */}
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

// Level 1 — one big tappable card per category (section), showing its
// heading + a completed/total progress readout (from useCompletedLessons,
// via the `completedCount`/`total` the caller already computed). Each
// card gets its own vivid, slowly-animated gradient (categoryColors.js) —
// a plain white/gray card here read as dull/adult, not made for kids.
function CategoryCard({ category, index, completedCount, total, gameTypesInCategory, onSelect }) {
  const isComplete = total > 0 && completedCount === total
  return (
    <motion.button
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, type: 'spring', stiffness: 300, damping: 24 }}
      whileHover={HOVER_BOUNCE}
      whileTap={TAP_BOUNCE}
      onClick={() => onSelect(category)}
      style={{ backgroundImage: categoryGradient(category, index), backgroundSize: '200% 200%' }}
      className={`relative isolate text-right rounded-3xl p-5 sm:p-6 shadow-lg text-white flex flex-col gap-3 sm:gap-4 animate-gradient-move ${
        // v1.0.1: a finished category no longer gets one shared white
        // ring — each of the 10 categories has its OWN completion shape
        // (card border-radius pattern, `cat-shape-N`) plus its own frame
        // layer (`cat-frame-N`, rendered below). See index.css.
        isComplete ? `cat-shape-${index + 1}` : ''
      }`}
    >
      {/* Animated, category-themed character grid (faded, behind content). */}
      <CategoryPattern category={category} index={index} />

      {/* Unique per-category completion frame. */}
      {isComplete && <span aria-hidden="true" className={`cat-frame cat-frame-${index + 1}`} />}

      {/* Header row: the big category number on one side, the game-type
          dots on the other. No click/navigation arrow any more — the
          whole card is already visibly tappable (shadow + hover/tap
          motion), so a chevron was redundant. Arabic-Indic numerals
          (١٢٣...) per spec, at a much larger size than before so the
          number reads as the card's primary landmark. Relies on the
          page's own RTL layout (no dir override here) to land the
          number on the physical right and the dots on the physical
          left, exactly as ordered below. */}
      <div className="flex items-center justify-between gap-3">
        <span className="font-extrabold text-white leading-none text-4xl sm:text-5xl drop-shadow-sm shrink-0">
          {toArabicDigits(index + 1)}
        </span>

        {/* Game-type indicator dots — one per DISTINCT game type this
            category contains, each colored with that exact game type's
            own fixed identity color (gameTypes.js's `hex`, the same
            color used for that type everywhere else in the app — its
            lesson-card gradient, its icon, its animated-background
            particles). Gives a quick "what kinds of games are in here"
            preview before tapping in. A white ring makes each dot
            legible against every one of the (very different) card
            background hues. Kept small and deliberately secondary to
            the number above. */}
        {gameTypesInCategory.length > 0 && (
          <div className="flex items-center gap-1 flex-wrap justify-end">
            {gameTypesInCategory.map((gt) => (
              <span
                key={gt}
                className="w-2 h-2 rounded-full ring-1 ring-white/80"
                style={{ backgroundColor: GAME_TYPES[gt]?.hex || '#ffffff' }}
                title={GAME_TYPES[gt]?.label}
              />
            ))}
          </div>
        )}
      </div>

      <CategoryHeading category={category} light />

      <CategoryProgress completedCount={completedCount} total={total} light complete={isComplete} />
    </motion.button>
  )
}

// LessonList is fully controlled from App.jsx (no internal navigation
// state of its own) so App.jsx's scroll-restoration logic — which needs
// to know exactly which of the two levels is showing, to save/restore the
// right scroll position for each — always has a single source of truth
// for "what screen is this" (see App.jsx's `view`/`activeCategory` state
// and its restore effect).
export default function LessonList({
  lessons,
  view, // 'categories' | 'category'
  activeCategory,
  onSelectCategory,
  onBackToCategories,
  onSelectLesson,
  chromeProps,
  isLessonComplete,
  isLessonPerfect,
}) {
  const { t } = useTranslation()

  const lessonsByCategory = useMemo(() => groupLessonsByCategory(lessons), [lessons])

  // Global sequential numbering: always computed over ALL categories in
  // their fixed order, so a lesson's number stays the same no matter
  // which category screen it's viewed from — e.g. lesson #8 is always #8.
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

  const activeCategoryLessons = activeCategory ? lessonsByCategory.get(activeCategory) || [] : []
  const activeCategoryCompleted = activeCategoryLessons.filter((l) => isLessonComplete?.(l.id)).length
  const nextCategory = activeCategory ? getNextNonEmptyCategory(activeCategory, lessonsByCategory) : null

  const headerTitle = view === 'category' ? activeCategory : t('chooseCategory')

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

      <Header title={headerTitle} {...chromeProps} />

      <main className="max-w-5xl mx-auto p-4 sm:p-6">
        {lessons.length === 0 ? (
          <div className="text-center text-gray-400 py-16 flex flex-col items-center gap-3">
            <BookOpen className="w-16 h-16 opacity-30" />
            <p className="text-lg max-w-sm">
              {t('noLessonsYet')} <code dir="ltr">src/data/lessons.js</code> — GUIDE.md
            </p>
          </div>
        ) : view === 'category' ? (
          // ─── Level 2: lessons within the one selected category ───────
          <div>
            <motion.button
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={HOVER_BOUNCE}
              whileTap={TAP_BOUNCE}
              onClick={onBackToCategories}
              className="mb-5 inline-flex items-center gap-2 font-bold text-gray-500 dark:text-gray-400 hover:text-candy-purple dark:hover:text-purple-300 transition-colors"
            >
              <ArrowRight className="w-5 h-5" />
              {t('back')}
            </motion.button>

            <div className="flex items-center justify-between gap-3 mb-4">
              <CategoryHeading category={activeCategory} />
              <CategoryProgress
                completedCount={activeCategoryCompleted}
                total={activeCategoryLessons.length}
                complete={activeCategoryLessons.length > 0 && activeCategoryCompleted === activeCategoryLessons.length}
              />
            </div>

            {activeCategoryLessons.length === 0 ? (
              <p className="text-gray-400 dark:text-gray-500 font-bold">{t('comingSoon')}</p>
            ) : (
              <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 ${GRID_GAP}`}>
                {activeCategoryLessons.map((lesson, i) => (
                  <LessonCard
                    key={lesson.id}
                    lesson={lesson}
                    number={lessonNumbers.get(lesson.id)}
                    index={i}
                    onSelect={onSelectLesson}
                    isComplete={isLessonComplete}
                    isPerfect={isLessonPerfect}
                  />
                ))}
              </div>
            )}

            {/* Hidden entirely once activeCategory is the last non-empty
                category — there's nothing further to advance to. */}
            {nextCategory && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={HOVER_BOUNCE}
                whileTap={TAP_BOUNCE}
                onClick={() => onSelectCategory(nextCategory)}
                className="w-full mt-8 py-4 rounded-2xl font-extrabold text-white shadow-lg flex items-center justify-center gap-2 bg-gradient-to-l from-candy-purple to-candy-blue"
              >
                {t('nextCategory')}: {nextCategory}
                <ChevronLeft className="w-5 h-5" />
              </motion.button>
            )}
          </div>
        ) : (
          // ─── Level 1: the 10 category cards ───────────────────────────
          <div className={`grid grid-cols-2 ${GRID_GAP}`}>
            {CATEGORIES.map((category, index) => {
              const categoryLessons = lessonsByCategory.get(category) || []
              const completedCount = categoryLessons.filter((l) => isLessonComplete?.(l.id)).length
              // Distinct game types present, in first-seen order — e.g.
              // 5 MemoryMatch + 1 Anagram lessons renders just 2 dots
              // (one per type), not 6.
              const gameTypesInCategory = [...new Set(categoryLessons.map((l) => l.gameType))]
              return (
                <CategoryCard
                  key={category}
                  category={category}
                  index={index}
                  completedCount={completedCount}
                  total={categoryLessons.length}
                  gameTypesInCategory={gameTypesInCategory}
                  onSelect={onSelectCategory}
                />
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
