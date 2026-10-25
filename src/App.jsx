import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { lessons } from './data/lessons.js'
import { useTheme } from './hooks/useTheme.js'
import { useCompletedLessons } from './hooks/useCompletedLessons.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { useEdgeSwipeOpen } from './hooks/useEdgeSwipeOpen.js'
import { useTranslation } from './i18n/I18nContext.jsx'
import { updateDocumentMeta } from './utils/documentMeta.js'
import { unlockAudio, setBgmSuspended, setBgmChoice, hasEverEnabledBgm, playClick } from './utils/audioManager.js'
import { groupLessonsByCategory, getNextAfterLesson } from './utils/lessonOrdering.js'
import { useAnimatedBackground } from './hooks/useAnimatedBackground.js'
import { useLowPerformanceMode } from './utils/performanceMonitor.js'
import { useFontScale } from './hooks/useFontScale.js'
import LessonList from './pages/LessonList.jsx'
import GameContainer from './pages/GameContainer.jsx'
import Sidebar from './components/Sidebar.jsx'
import Toast from './components/Toast.jsx'
import InstallSuggestion from './components/InstallSuggestion.jsx'
import ShareMilestoneModal from './components/ShareMilestoneModal.jsx'
import AnimatedBackground from './components/AnimatedBackground.jsx'
import GameAtmosphere from './components/GameAtmosphere.jsx'

const INSTALL_SUGGESTION_KEY = 'installSuggestionShown'
// v1.0.1 — smart sound suggestion: shown at most once, after the player
// finishes this many lessons without ever having turned nature sounds on.
const SOUND_SUGGESTION_KEY = 'soundSuggestionShown'
const SOUND_SUGGESTION_AFTER_LESSONS = 6

// Short share links: the URL carries the lesson's `id` (e.g. "l3-huroof-
// muqattaa"), not its (often long, Arabic, percent-encoded) display name.
function getLessonIdFromURL() {
  return new URLSearchParams(window.location.search).get('lesson')
}

// The category (section) currently being browsed — Level 2 of the home
// screen's two-level nav (see LessonList.jsx). Also carried alongside
// `lesson` on a game URL, so a deep-linked/shared lesson link still knows
// which category screen "Back" returns to (see goBack() below).
function getCategoryFromURL() {
  return new URLSearchParams(window.location.search).get('category')
}

export default function App() {
  const [currentLessonId, setCurrentLessonId] = useState(getLessonIdFromURL)
  const [currentCategory, setCurrentCategory] = useState(getCategoryFromURL)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [installSuggestionOpen, setInstallSuggestionOpen] = useState(false)
  // true once the 6th-lesson condition was met but the toast hasn't been
  // shown yet (it waits until the player is out of a game — see below).
  const [soundSuggestionPending, setSoundSuggestionPending] = useState(false)
  const theme = useTheme()
  const { t } = useTranslation()
  const { completed, markComplete, isComplete, markPerfect, isPerfect } = useCompletedLessons()
  const [shareMilestoneOpen, setShareMilestoneOpen] = useState(false)

  // Engagement milestone: once the player has 12 completed lessons
  // overall (any game type), gently prompt them to share the app with
  // someone else — exactly once, ever, guarded by its own localStorage
  // flag so neither completing more lessons nor reloading can re-show it.
  // `>= 12` rather than `=== 12` on purpose: someone who already had 12+
  // completed lessons saved from BEFORE this feature shipped should still
  // see it once, not be silently skipped forever because their count
  // never lands exactly on 12 again.
  useEffect(() => {
    if (completed.size < 12) return
    try {
      if (localStorage.getItem('shareMilestoneShown')) return
      localStorage.setItem('shareMilestoneShown', '1')
    } catch {
      /* non-fatal — storage unavailable just means this can't remember
         not to ask again; still fine to show it this once. */
    }
    setShareMilestoneOpen(true)
  }, [completed.size])

  // A game reports completion via onComplete(meta) — meta is currently
  // either omitted (a normal win) or { perfect: true } (MemoryMatch's
  // minimum-possible-moves win, see useMemoryGame.js). Perfect always
  // implies complete (see useCompletedLessons.markPerfect).
  function handleLessonComplete(lessonId, meta) {
    if (meta?.perfect) markPerfect(lessonId)
    else markComplete(lessonId)
  }
  const { canInstall, install } = useInstallPrompt()
  const { background, setBackground } = useAnimatedBackground()
  // Auto-degradation: if the device is visibly struggling to keep up
  // (see utils/performanceMonitor.js), the particles are the first thing
  // to go — this ONLY affects what's actually rendered right now, never
  // the player's own stored preference (`background` itself, and the
  // picker in Sidebar.jsx, are untouched), so it reverts on its own the
  // moment performance recovers.
  const lowPerformance = useLowPerformanceMode()
  const fontScale = useFontScale()

  // Swipe-to-open the sidebar from its screen edge, only while it's closed.
  useEdgeSwipeOpen(() => setSidebarOpen(true), !sidebarOpen)

  // Autoplay policies block ALL audio (SFX and BGM alike) until the user
  // has interacted with the page at least once — unlock on the very first
  // gesture, anywhere in the app, then let it go.
  useEffect(() => {
    function handleFirstGesture() {
      unlockAudio()
      window.removeEventListener('pointerdown', handleFirstGesture)
      window.removeEventListener('keydown', handleFirstGesture)
    }
    window.addEventListener('pointerdown', handleFirstGesture)
    window.addEventListener('keydown', handleFirstGesture)
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture)
      window.removeEventListener('keydown', handleFirstGesture)
    }
  }, [])

  // Background music is chosen by the player in the sidebar (default: none
  // — see BackgroundMusicPicker / data/backgroundSounds.js). Here we only
  // pause it while a lesson is open (silence, to avoid distracting the
  // child mid-activity); it resumes by itself on the lists.
  useEffect(() => {
    setBgmSuspended(!!currentLessonId)
  }, [currentLessonId])

  // Scroll preservation: the home screen (both its levels — categories,
  // and a single category's lesson grid) is usually much taller than a
  // game screen. Without this, leaving it scrolled down and landing on a
  // short game page clamps the document's scroll position down (there's
  // nothing to scroll on a short page) — so by the time the player comes
  // back, that position is already lost. Saved right before leaving,
  // restored right after coming back to the SAME screen.
  //
  // Two independent slots, one per level, since they're different
  // screens with different content/heights:
  //   - savedScrollRef        — Level 1, the categories grid.
  //   - savedCategoryScrollRef — Level 2, tagged with WHICH category it
  //     belongs to (`{ category, y }`), so switching to a *different*
  //     category never inherits a stale scroll position left over from
  //     browsing a different one earlier in the session.
  //
  // Both kept in refs (survive re-renders without re-triggering effects)
  // AND mirrored into sessionStorage, so the position also survives a
  // hard reload or the mobile browser discarding/recreating the page
  // (e.g. tab switches, iOS Safari's aggressive background-tab reloads)
  // while the player is mid-game — a plain in-memory ref alone doesn't
  // survive that.
  const SCROLL_KEY = 'lessonListScrollY'
  const CATEGORY_SCROLL_KEY = 'categoryListScroll'
  const savedScrollRef = useRef(null)
  const savedCategoryScrollRef = useRef(null)
  // Lazy, one-time-only init (guarded by the null sentinel) — useRef's
  // own initial-value argument re-evaluates on every render even though
  // only the very first evaluation is actually kept, so without this
  // guard every re-render would re-read sessionStorage for no reason.
  if (savedScrollRef.current === null) {
    savedScrollRef.current = 0
    try {
      const stored = sessionStorage.getItem(SCROLL_KEY)
      if (stored) savedScrollRef.current = Number(stored) || 0
    } catch {
      /* non-fatal — sessionStorage may be unavailable (private mode, etc.) */
    }
  }
  if (savedCategoryScrollRef.current === null) {
    savedCategoryScrollRef.current = { category: null, y: 0 }
    try {
      const stored = sessionStorage.getItem(CATEGORY_SCROLL_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed && typeof parsed.y === 'number') savedCategoryScrollRef.current = parsed
      }
    } catch {
      /* non-fatal */
    }
  }

  // The browser's OWN native scroll restoration (on back/forward) actively
  // fights with the manual restore below on some mobile browsers — it can
  // jump the page AFTER our effect already ran, undoing it. Disabling it
  // once, for the life of the app, hands scroll position entirely over to
  // the logic here.
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      const previous = window.history.scrollRestoration
      window.history.scrollRestoration = 'manual'
      return () => {
        window.history.scrollRestoration = previous
      }
    }
  }, [])

  // ───────────────────────────────────────────────────────────────────
  // STRICT HIERARCHICAL "BACK" (v1.0.1)
  //
  // The app has exactly three levels:
  //     0  categories grid  →  1  a category's lesson list  →  2  a game
  // "Back" always means "up ONE level" — game → its category's lesson
  // list, lesson list → categories grid — never "wherever I happened to
  // come from" (the old browser-history breadcrumb trail, which sent a
  // player who jumped around via the Win Modal / shared links to
  // surprising places). This applies identically to the in-app Back
  // buttons AND to the browser/Android back gesture.
  //
  // How the browser's history is kept consistent with that:
  //   • Below the grid there is nothing to trap: back leaves the app.
  //   • Whenever the player is deeper than the grid, the history holds
  //     exactly ONE extra "trap" entry above the base entry
  //     (history.state = { nrTrap: true }). Moving deeper from the grid
  //     pushes that entry; moving between deeper levels only REPLACES it
  //     (so history never grows into a breadcrumb trail).
  //   • A browser back press pops the trap; handlePopState() below then
  //     applies "up one level" from the in-memory level (not from
  //     wherever the history entry used to point) and, if we're still
  //     deeper than the grid, pushes a fresh trap.
  //   • In-app Back to the grid calls history.back() to consume the trap
  //     (skipPopRef tells handlePopState that this pop is ours); other
  //     in-app Back moves just replace the trap's URL.
  //   • A deep link / reload that lands on a level > 0 with no trap yet
  //     gets one installed on mount (base entry rewritten to the grid).
  const lessonsById = useMemo(() => {
    const map = new Map()
    lessons.forEach((lesson) => map.set(lesson.id, lesson))
    return map
  }, [])

  const levelRef = useRef(0)
  levelRef.current = currentLessonId ? 2 : currentCategory ? 1 : 0
  const lessonIdRef = useRef(currentLessonId)
  lessonIdRef.current = currentLessonId
  const categoryRef = useRef(currentCategory)
  categoryRef.current = currentCategory
  const skipPopRef = useRef(false)

  function gridUrl() {
    const url = new URL(window.location.href)
    url.searchParams.delete('lesson')
    url.searchParams.delete('category')
    return url
  }

  function categoryUrl(category) {
    const url = new URL(window.location.href)
    url.searchParams.delete('lesson')
    url.searchParams.set('category', category)
    return url
  }

  // Writes `url` as the current history position for a screen at
  // `nextLevel` (> 0), keeping the "one trap entry" invariant above.
  function writeDeeperHistory(url, nextLevel) {
    const state = { nrTrap: true }
    if (levelRef.current === 0 && nextLevel > 0) window.history.pushState(state, '', url)
    else window.history.replaceState(state, '', url)
  }

  // Moves history to the grid: consumes our trap entry when there is one,
  // otherwise just rewrites the current entry's URL.
  function writeGridHistory() {
    if (window.history.state?.nrTrap) {
      skipPopRef.current = true
      setTimeout(() => {
        skipPopRef.current = false
      }, 600) // safety net — never leave the flag stuck on
      window.history.back()
    } else {
      window.history.replaceState({}, '', gridUrl())
    }
  }

  // The category a lesson belongs to — what "up one level" from a game
  // resolves to, even for a deep-linked lesson URL with no `category`.
  function parentCategoryOf(lessonId) {
    return lessonsById.get(lessonId)?.category || categoryRef.current || null
  }

  // Install the trap for a deep link / reload straight onto a level > 0.
  useEffect(() => {
    if (levelRef.current > 0 && !window.history.state?.nrTrap) {
      const here = window.location.href
      window.history.replaceState({}, '', gridUrl())
      window.history.pushState({ nrTrap: true }, '', here)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    function handlePopState() {
      if (skipPopRef.current) {
        skipPopRef.current = false
        return
      }
      const level = levelRef.current
      if (level === 2) {
        // Game → its category's lesson list.
        const parent = parentCategoryOf(lessonIdRef.current)
        setCurrentLessonId(null)
        setCurrentCategory(parent)
        if (parent) window.history.pushState({ nrTrap: true }, '', categoryUrl(parent))
      } else if (level === 1) {
        // Lesson list → categories grid (we're already on the base entry).
        setCurrentCategory(null)
        setCurrentLessonId(null)
      } else {
        // Already at the grid: a foreign navigation (e.g. forward) — just
        // mirror the URL, as before.
        setCurrentLessonId(getLessonIdFromURL())
        setCurrentCategory(getCategoryFromURL())
      }
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Restore the saved scroll position once we're back on a home-screen
  // level, and reset the document title/meta back to the app defaults.
  //
  // A single requestAnimationFrame isn't reliable enough on its own: the
  // real height (images, staggered card entrance animations, web fonts)
  // can still be settling for a few frames after mount, especially on
  // slower mobile devices — scrolling too early clamps to whatever
  // (still-short) height existed at that instant, silently failing. This
  // instead retries across several animation frames, re-applying the
  // target scroll position each time until the document is tall enough to
  // actually reach it (or a small frame budget runs out, as a safety net
  // so it can never spin forever).
  useEffect(() => {
    if (currentLessonId) {
      // Entering a game screen (including "المرحلة التالية"/"الدرس
      // التالي" advancing straight into another lesson) — always jump to
      // the very top, never inherit whatever scroll position the
      // PREVIOUS screen happened to be left at.
      //
      // This branch used to do nothing but update the document meta and
      // return — meaning if the player had scrolled down on the previous
      // screen (the lesson list, or a tall game board whose Win Modal
      // appeared further down the page) before navigating, the browser
      // simply kept that same scrollY. The new game's content always
      // starts at the top of the page, so the viewport ended up pointed
      // at empty space below/above the actual content — precisely the
      // reported "blank screen on transition" bug. It was never the
      // AnimatePresence transition itself; restoring/preserving scroll
      // position is only ever correct for the two Lessons List levels
      // below, never for entering a game.
      window.scrollTo(0, 0)
      updateDocumentMeta({
        title: t('appName'),
        description: t('appName'),
        image: `${window.location.origin}/icon-512.png`,
      })
      return
    }

    // Which of the two home-screen levels is showing right now decides
    // which saved scroll slot applies. Landing on a category for the
    // FIRST time this session (no matching saved position for exactly
    // this category) starts at the top, same as any fresh screen would —
    // only a return visit to a category already left mid-scroll restores
    // anything.
    const target = currentCategory
      ? savedCategoryScrollRef.current.category === currentCategory
        ? savedCategoryScrollRef.current.y
        : 0
      : savedScrollRef.current

    let frame = null
    let attempts = 0
    const MAX_ATTEMPTS = 30 // ~0.5s at 60fps — comfortably covers layout settling

    function tryRestore() {
      attempts += 1
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      window.scrollTo(0, Math.min(target, Math.max(maxScroll, 0)))
      const closeEnough = Math.abs(window.scrollY - Math.min(target, Math.max(maxScroll, 0))) < 2
      if (!closeEnough && attempts < MAX_ATTEMPTS) {
        frame = requestAnimationFrame(tryRestore)
      }
    }

    // Screens now swap instantly (no AnimatePresence exit transition — see
    // the render below), so there is no longer an overlapping-DOM window
    // where this would measure a temporarily-inflated document height.
    // The retry loop itself still earns its keep for a separate reason:
    // images, web fonts, and staggered card entrance animations can keep
    // growing the real layout for a few more frames after mount even on
    // an otherwise-instant screen swap.
    frame = requestAnimationFrame(tryRestore)

    updateDocumentMeta({
      title: t('appName'),
      description: t('appName'),
      image: `${window.location.origin}/icon-512.png`,
    })

    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentLessonId, currentCategory])

  // Smart install prompt: once the player has finished 2 lessons AND the
  // browser has actually offered an install prompt, nudge them once. Never
  // shown again after being dismissed (or after installing), tracked in
  // localStorage so it survives reloads.
  useEffect(() => {
    if (completed.size < 2 || !canInstall) return
    let alreadyShown = false
    try {
      alreadyShown = localStorage.getItem(INSTALL_SUGGESTION_KEY) === 'true'
    } catch {
      /* non-fatal */
    }
    if (!alreadyShown) setInstallSuggestionOpen(true)
  }, [completed.size, canInstall])

  // Smart sound suggestion (v1.0.1): the moment the player's completed-
  // lesson count REACHES 6 (an increase, not merely "is already ≥ 6" at
  // load) — and they have never once turned nature sounds on, and it has
  // never been suggested before — queue a friendly one-time toast
  // recommending "صوت الصباح". Shown only once they're out of a game, so
  // it never covers the Win Modal.
  const prevCompletedCountRef = useRef(completed.size)
  useEffect(() => {
    const prev = prevCompletedCountRef.current
    prevCompletedCountRef.current = completed.size
    if (completed.size <= prev || completed.size < SOUND_SUGGESTION_AFTER_LESSONS) return
    if (hasEverEnabledBgm()) return
    let alreadyShown = false
    try {
      alreadyShown = localStorage.getItem(SOUND_SUGGESTION_KEY) === 'true'
    } catch {
      /* non-fatal */
    }
    if (!alreadyShown) setSoundSuggestionPending(true)
  }, [completed.size])

  useEffect(() => {
    if (!soundSuggestionPending || currentLessonId) return
    setSoundSuggestionPending(false)
    try {
      localStorage.setItem(SOUND_SUGGESTION_KEY, 'true')
    } catch {
      /* non-fatal */
    }
    // Re-check at the moment of showing: they may have turned it on meanwhile.
    if (hasEverEnabledBgm()) return
    setToast({
      type: 'info',
      message: t('soundSuggestion'),
      action: { label: t('soundSuggestionAction'), onClick: () => setBgmChoice('morning') },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soundSuggestionPending, currentLessonId])

  function dismissInstallSuggestion() {
    setInstallSuggestionOpen(false)
    try {
      localStorage.setItem(INSTALL_SUGGESTION_KEY, 'true')
    } catch {
      /* non-fatal */
    }
  }

  async function handleInstallFromSuggestion() {
    await install()
    dismissInstallSuggestion()
  }

  // Same per-category grouping/ordering LessonList.jsx displays (see
  // lessonOrdering.js) — needed here so "what's the next lesson/category
  // after this one" (Win Modal button, see below) always agrees with what
  // the player actually sees in the list, never a different silent order.
  const lessonsByCategory = useMemo(() => groupLessonsByCategory(lessons), [])

  // What the Win Modal's "next" button should do once the current lesson
  // is completed — null once there's truly nothing left (the very last
  // lesson of the very last category), in which case GameContainer omits
  // the button entirely instead of rendering a dead end.
  const nextAfterCurrent = currentLessonId ? getNextAfterLesson(currentLessonId, lessonsByCategory) : null
  const nextLabel = !nextAfterCurrent
    ? null
    : nextAfterCurrent.type === 'lesson'
      ? t('nextStage')
      : `${t('nextLessonCategoryPrefix')} - ${nextAfterCurrent.category}`

  function goToNextAfterCurrent() {
    if (!nextAfterCurrent) return
    if (nextAfterCurrent.type === 'lesson') navigateToLesson(nextAfterCurrent.id)
    else navigateToCategory(nextAfterCurrent.category)
  }

  function navigateToLesson(id) {
    playClick()
    // Leaving whichever home-screen level is currently active — remember
    // where we were on it, in both the ref (fast path, same session) and
    // sessionStorage (so it survives a reload/backgrounded-tab reload
    // while a game is open — see the scroll-restoration effect above for
    // why that matters). Saved into the slot for the level we're
    // actually leaving, not always the categories one.
    if (currentCategory) {
      savedCategoryScrollRef.current = { category: currentCategory, y: window.scrollY }
      try {
        sessionStorage.setItem(CATEGORY_SCROLL_KEY, JSON.stringify(savedCategoryScrollRef.current))
      } catch {
        /* non-fatal */
      }
    } else {
      savedScrollRef.current = window.scrollY
      try {
        sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
      } catch {
        /* non-fatal */
      }
    }

    // Always carry the lesson's OWN category on the URL (even if it
    // differs from whatever category screen we launched it from, or if
    // we launched it with no category context at all) — this is what
    // lets goBack() below return to the right Level-2 screen, and lets
    // a shared/deep-linked lesson URL still resolve a category on load.
    const lessonCategory = lessonsById.get(id)?.category || currentCategory || null
    const url = new URL(window.location.href)
    url.searchParams.set('lesson', id)
    if (lessonCategory) url.searchParams.set('category', lessonCategory)
    else url.searchParams.delete('category')
    writeDeeperHistory(url, 2)
    setCurrentLessonId(id)
    setCurrentCategory(lessonCategory)
  }

  // Level 1 -> Level 2: open a single category's lesson grid.
  function navigateToCategory(category) {
    playClick()
    // Leaving the categories grid — remember where we were on it.
    savedScrollRef.current = window.scrollY
    try {
      sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
    } catch {
      /* non-fatal */
    }
    writeDeeperHistory(categoryUrl(category), 1)
    setCurrentCategory(category)
    setCurrentLessonId(null)
  }

  // The ONE Back action (v1.0.1), used by both the in-game Back button and
  // the lesson list's Back button: strictly "up one level".
  //   game (level 2)         → that lesson's category lesson list
  //   lesson list (level 1)  → the categories grid
  // Never consults history order. Each level's own scroll position is
  // still restored by the scroll effect above.
  function goBack() {
    playClick()
    if (levelRef.current === 2) {
      const parent = parentCategoryOf(lessonIdRef.current)
      if (parent) {
        writeDeeperHistory(categoryUrl(parent), 1)
        setCurrentLessonId(null)
        setCurrentCategory(parent)
        return
      }
    }
    writeGridHistory()
    setCurrentCategory(null)
    setCurrentLessonId(null)
  }

  // Hard reset to the categories grid — used only by the "lesson not
  // found" recovery screen.
  function goHome() {
    playClick()
    writeGridHistory()
    setCurrentCategory(null)
    setCurrentLessonId(null)
  }

  // Shared header controls passed down to LessonList (the game screen
  // uses a deliberately "minimal" Header without these — see
  // GameContainer.jsx / Header.jsx).
  const chromeProps = {
    onOpenMenu: () => {
      playClick()
      setSidebarOpen(true)
    },
  }

  let content
  if (currentLessonId) {
    const lesson = lessonsById.get(currentLessonId)
    if (!lesson) {
      content = (
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="max-w-md text-center bg-orange-50 dark:bg-orange-950/40 rounded-3xl p-8 flex flex-col items-center gap-4">
            <AlertTriangle className="w-12 h-12 text-orange-400" />
            <p className="text-orange-600 dark:text-orange-300 font-bold">{t('lessonNotFound')}</p>
            <button
              onClick={goHome}
              className="px-6 py-3 rounded-xl bg-orange-500 text-white font-bold hover:bg-orange-600 transition"
            >
              {t('goToLessons')}
            </button>
          </div>
        </div>
      )
    } else {
      content = (
        <GameContainer
          lesson={lesson}
          onBack={goBack}
          onLessonComplete={handleLessonComplete}
          nextLabel={nextLabel}
          onNext={goToNextAfterCurrent}
        />
      )
    }
  } else {
    content = (
      <LessonList
        lessons={lessons}
        view={currentCategory ? 'category' : 'categories'}
        activeCategory={currentCategory}
        onSelectCategory={navigateToCategory}
        onBackToCategories={goBack}
        onSelectLesson={navigateToLesson}
        chromeProps={chromeProps}
        isLessonComplete={isComplete}
        isLessonPerfect={isPerfect}
      />
    )
  }

  return (
    <>
      {/* The animated background is hidden entirely on any lesson route
          (not just paused/dimmed) — see the "lesson route" behavior
          described above the BGM effect. It comes back automatically,
          showing whichever variant the player selected, the instant they
          return to the lesson list. */}
      <AnimatedBackground type={currentLessonId || lowPerformance ? 'none' : background} />

      {/* relative z-10: makes the stacking order explicit rather than
          relying on the background layer's z-index alone (see the
          .bg-anim-layer comment in index.css) — all real app content
          sits in its own stacking context guaranteed to render above the
          background layer regardless of any ancestor quirks. */}
      <div className="relative z-10">
        {/* No page-transition animation on purpose: an AnimatePresence
            fade here (even the brief ~0.25s one this used to be) kept
            the OUTGOING screen mounted, in normal document flow, for the
            whole transition — stacked right alongside the incoming
            screen for that entire window. That overlap was the real
            root cause of a scroll/layout glitch (header jumping,
            measuring an inflated document height mid-transition — see
            GameContainer.jsx's unmount effect and the scroll-restoration
            effect above for what's still needed independent of this).
            Plain conditional rendering swaps screens in the same React
            commit: the old one is actually gone before the new one ever
            paints, with no in-between frame where both exist at once.
            `key` still forces a full remount on every screen change. */}
        <div key={currentLessonId || 'home'}>{content}</div>

        {/* v1.0.1 — bottom light + drifting dust, lesson/game screens only. */}
        {currentLessonId && lessonsById.has(currentLessonId) && <GameAtmosphere key={`atmosphere-${currentLessonId}`} />}

        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          colorTheme={theme.colorTheme}
          onSetColorTheme={theme.setColorTheme}
          animatedBackground={background}
          onSetAnimatedBackground={setBackground}
          fontScale={fontScale}
          darkMode={theme.darkMode}
          onToggleDark={theme.toggleDarkMode}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        <InstallSuggestion
          open={installSuggestionOpen}
          onInstall={handleInstallFromSuggestion}
          onDismiss={dismissInstallSuggestion}
        />
        {shareMilestoneOpen && <ShareMilestoneModal onClose={() => setShareMilestoneOpen(false)} />}
      </div>
    </>
  )
}
