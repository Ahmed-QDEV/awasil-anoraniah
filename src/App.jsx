import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle } from 'lucide-react'
import { lessons } from './data/lessons.js'
import { useTheme } from './hooks/useTheme.js'
import { useCompletedLessons } from './hooks/useCompletedLessons.js'
import { useInstallPrompt } from './hooks/useInstallPrompt.js'
import { useEdgeSwipeOpen } from './hooks/useEdgeSwipeOpen.js'
import { useTranslation } from './i18n/I18nContext.jsx'
import { updateDocumentMeta } from './utils/documentMeta.js'
import { unlockAudio, setBgmSuspended, playClick } from './utils/audioManager.js'
import { groupLessonsByCategory, getNextAfterLesson } from './utils/lessonOrdering.js'
import { useAnimatedBackground } from './hooks/useAnimatedBackground.js'
import { useFontScale } from './hooks/useFontScale.js'
import LessonList from './pages/LessonList.jsx'
import GameContainer from './pages/GameContainer.jsx'
import Sidebar from './components/Sidebar.jsx'
import Toast from './components/Toast.jsx'
import InstallSuggestion from './components/InstallSuggestion.jsx'
import AnimatedBackground from './components/AnimatedBackground.jsx'

const INSTALL_SUGGESTION_KEY = 'installSuggestionShown'
// Kept in lockstep with the root <motion.div>'s own exit transition
// duration near the bottom of this file (currently 0.25s) plus a small
// safety margin — see the scroll-restoration effect's own comment for
// exactly why this delay has to exist and why it must be >= that value.
const RESTORE_DELAY_MS = 300

// Short share links: the URL carries the lesson's `id` (e.g. "l3-huroof-
// muqattaa"), not its (often long, Arabic, percent-encoded) display name.
function getLessonIdFromURL() {
  return new URLSearchParams(window.location.search).get('lesson')
}

// The category (section) currently being browsed — Level 2 of the home
// screen's two-level nav (see LessonList.jsx). Also carried alongside
// `lesson` on a game URL, so a deep-linked/shared lesson link still knows
// which category screen to return to on "Home" (see exitGame() below).
function getCategoryFromURL() {
  return new URLSearchParams(window.location.search).get('category')
}

export default function App() {
  const [currentLessonId, setCurrentLessonId] = useState(getLessonIdFromURL)
  const [currentCategory, setCurrentCategory] = useState(getCategoryFromURL)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const [installSuggestionOpen, setInstallSuggestionOpen] = useState(false)
  const theme = useTheme()
  const { t } = useTranslation()
  const { completed, markComplete, isComplete } = useCompletedLessons()
  const { canInstall, install } = useInstallPrompt()
  const { background, setBackground } = useAnimatedBackground()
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

  // Support browser back/forward across all three screens (categories,
  // a category's lessons, and a game).
  useEffect(() => {
    function handlePopState() {
      setCurrentLessonId(getLessonIdFromURL())
      setCurrentCategory(getCategoryFromURL())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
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
    let timeoutId = null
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

    // THE SCROLL GLITCH, part 2: the outer <AnimatePresence> below (no
    // mode="wait" — see its own comment for why) keeps the OUTGOING
    // screen mounted, fully in normal document flow, for the whole
    // RESTORE_DELAY_MS exit transition, stacked right above/below this
    // incoming one. Starting the restore attempt immediately would
    // measure `document.documentElement.scrollHeight` while BOTH screens
    // still exist at once — an inflated, temporary number an early
    // attempt could satisfy "closeEnough" against, only for that target
    // to be wrong the instant the outgoing screen's height disappears a
    // moment later (nothing here re-corrects it once the loop above has
    // already stopped). Waiting out the transition first — matching
    // GameContainer.jsx's own unmount-triggered reset for the reverse
    // direction — guarantees the very first measurement already reflects
    // the DOM's real, settled height.
    timeoutId = setTimeout(() => {
      frame = requestAnimationFrame(tryRestore)
    }, RESTORE_DELAY_MS)

    updateDocumentMeta({
      title: t('appName'),
      description: t('appName'),
      image: `${window.location.origin}/icon-512.png`,
    })

    return () => {
      if (timeoutId) clearTimeout(timeoutId)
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

  const lessonsById = useMemo(() => {
    const map = new Map()
    lessons.forEach((lesson) => map.set(lesson.id, lesson))
    return map
  }, [])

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
    // lets exitGame() below return to the right Level-2 screen, and lets
    // a shared/deep-linked lesson URL still resolve a category on load.
    const lessonCategory = lessonsById.get(id)?.category || currentCategory || null
    const url = new URL(window.location.href)
    url.searchParams.set('lesson', id)
    if (lessonCategory) url.searchParams.set('category', lessonCategory)
    else url.searchParams.delete('category')
    window.history.pushState({}, '', url)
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
    const url = new URL(window.location.href)
    url.searchParams.set('category', category)
    url.searchParams.delete('lesson')
    window.history.pushState({}, '', url)
    setCurrentCategory(category)
    setCurrentLessonId(null)
  }

  // Level 2 -> Level 1: the explicit "Back to Categories" button. Always
  // lands on the categories grid regardless of where the category screen
  // itself was scrolled to — that scroll position is preserved separately
  // (see savedCategoryScrollRef) for if the player comes back into this
  // same category later, but "back to categories" itself is a fresh trip
  // to Level 1, restoring Level 1's OWN last-left scroll position instead.
  function backToCategories() {
    playClick()
    const url = new URL(window.location.href)
    url.searchParams.delete('category')
    url.searchParams.delete('lesson')
    window.history.pushState({}, '', url)
    setCurrentCategory(null)
    setCurrentLessonId(null)
  }

  // In-game "Home" button: returns to whichever home-screen level the
  // player actually launched this lesson from — Level 2 (that lesson's
  // own category, scrolled back to exactly where it was) if it has one,
  // Level 1 otherwise — rather than always hard-resetting to Level 1.
  // This is what makes "leave a lesson" and "come back to browsing" feel
  // like a single continuous list, matching the scroll-restoration
  // behavior above, instead of bouncing every exit all the way home.
  function exitGame() {
    playClick()
    const url = new URL(window.location.href)
    url.searchParams.delete('lesson')
    // `category` deliberately left untouched on the URL — see above.
    window.history.pushState({}, '', url)
    setCurrentLessonId(null)
  }

  // The Home button gets its OWN, stricter navigation: force the URL back
  // to the literal site root (dropping any query string AND any stray
  // path) and reset state directly, rather than relatively patching the
  // current URL. This is deliberately more forceful than the other
  // navigation helpers above, so it always means exactly the same landing
  // state (Level 1, top of the categories grid) no matter how the URL got
  // into a strange shape beforehand — used only for the "lesson not
  // found" recovery screen, where a full reset is the safest bet.
  function goHome() {
    playClick()
    window.history.pushState({}, '', '/')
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
          onHome={exitGame}
          onLessonComplete={markComplete}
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
        onBackToCategories={backToCategories}
        onSelectLesson={navigateToLesson}
        chromeProps={chromeProps}
        isLessonComplete={isComplete}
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
      <AnimatedBackground type={currentLessonId ? 'none' : background} />

      {/* relative z-10: makes the stacking order explicit rather than
          relying on the background layer's z-index alone (see the
          .bg-anim-layer comment in index.css) — all real app content
          sits in its own stacking context guaranteed to render above the
          background layer regardless of any ancestor quirks. */}
      <div className="relative z-10">
        {/* mode="wait" (sequential exit-then-enter) was removed here: it
            held the OLD screen on-screen, fully opaque-to-transparent
            mid-fade, for the whole exit duration BEFORE the new screen
            was even mounted — if that exit ever stalled for any reason
            (a scheduled callback still touching state on the exiting
            tree, a slow device dropping the animation's last few
            frames), the incoming screen simply never appeared, reading
            to the player as a blank/frozen screen with no way forward
            except reloading. The default (overlapping) mode mounts the
            next screen immediately, so there is never a window where
            neither screen is actually on-screen — even a broken exit
            animation on the old tree can no longer block navigation. */}
        <AnimatePresence>
          <motion.div
            key={currentLessonId || 'home'}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            {content}
          </motion.div>
        </AnimatePresence>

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
      </div>
    </>
  )
}
