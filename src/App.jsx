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
import { unlockAudio, playBgm, playClick } from './utils/audioManager.js'
import { useAnimatedBackground } from './hooks/useAnimatedBackground.js'
import { useFontScale } from './hooks/useFontScale.js'
import LessonList from './pages/LessonList.jsx'
import GameContainer from './pages/GameContainer.jsx'
import Sidebar from './components/Sidebar.jsx'
import Toast from './components/Toast.jsx'
import InstallSuggestion from './components/InstallSuggestion.jsx'
import AnimatedBackground from './components/AnimatedBackground.jsx'

const INSTALL_SUGGESTION_KEY = 'installSuggestionShown'

// Short share links: the URL carries the lesson's `id` (e.g. "l3-huroof-
// muqattaa"), not its (often long, Arabic, percent-encoded) display name.
function getLessonIdFromURL() {
  return new URLSearchParams(window.location.search).get('lesson')
}

export default function App() {
  const [currentLessonId, setCurrentLessonId] = useState(getLessonIdFromURL)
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

  // BGM: light/dark ambience loop on the lesson list (whichever matches
  // the current color MODE), stopped ENTIRELY the instant a lesson is
  // opened (no third "lesson" track — silence, to avoid distracting the
  // child mid-activity) — resumes automatically, in whichever mode is
  // currently selected, the moment they return to the list. See
  // audioManager.playBgm(key): key is 'light' | 'dark' | null.
  useEffect(() => {
    playBgm(currentLessonId ? null : theme.darkMode ? 'dark' : 'light')
  }, [currentLessonId, theme.darkMode])

  // Scroll preservation: LessonList is usually much taller than a game
  // screen. Without this, leaving LessonList scrolled down and landing on
  // a short game page clamps the document's scroll position down (there's
  // nothing to scroll on a short page) — so by the time the player comes
  // back, that position is already lost. Saved right before leaving the
  // list, restored right after it's back.
  //
  // Kept in a ref (survives re-renders without re-triggering effects) AND
  // mirrored into sessionStorage, so the position also survives a hard
  // reload or the mobile browser discarding/recreating the page (e.g. tab
  // switches, iOS Safari's aggressive background-tab reloads) while the
  // player is mid-game — a plain in-memory ref alone doesn't survive that.
  const SCROLL_KEY = 'lessonListScrollY'
  const savedScrollRef = useRef(null)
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

  // Support browser back/forward between the lesson list and a game.
  useEffect(() => {
    function handlePopState() {
      setCurrentLessonId(getLessonIdFromURL())
    }
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  // Restore the saved scroll position once we're back on the lesson list,
  // and reset the document title/meta back to the app defaults.
  //
  // A single requestAnimationFrame isn't reliable enough on its own: the
  // list's real height (images, staggered card entrance animations, web
  // fonts) can still be settling for a few frames after mount, especially
  // on slower mobile devices — scrolling too early clamps to whatever
  // (still-short) height existed at that instant, silently failing. This
  // instead retries across several animation frames, re-applying the
  // target scroll position each time until the document is tall enough to
  // actually reach it (or a small frame budget runs out, as a safety net
  // so it can never spin forever).
  useEffect(() => {
    if (currentLessonId) {
      updateDocumentMeta({
        title: t('appName'),
        description: t('appName'),
        image: `${window.location.origin}/icon-512.png`,
      })
      return
    }

    const target = savedScrollRef.current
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
  }, [currentLessonId])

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

  function navigateToLesson(id) {
    playClick()
    if (id) {
      // Leaving the list to play something — remember where we were, in
      // both the ref (fast path, same session) and sessionStorage (so it
      // survives a reload/backgrounded-tab reload while a game is open —
      // see the scroll-restoration effect above for why that matters).
      savedScrollRef.current = window.scrollY
      try {
        sessionStorage.setItem(SCROLL_KEY, String(window.scrollY))
      } catch {
        /* non-fatal */
      }
    }
    const url = new URL(window.location.href)
    if (id) url.searchParams.set('lesson', id)
    else url.searchParams.delete('lesson')
    window.history.pushState({}, '', url)
    setCurrentLessonId(id)
  }

  // The Home button gets its OWN, stricter navigation: force the URL back
  // to the literal site root (dropping any query string AND any stray
  // path) and reset state directly, rather than relatively patching the
  // current URL. This is deliberately more forceful than navigateToLesson
  // (used for normal lesson-to-lesson navigation) so "Home" always means
  // exactly the same landing state no matter how the URL got into a
  // strange shape beforehand.
  function goHome() {
    playClick()
    window.history.pushState({}, '', '/')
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
    darkMode: theme.darkMode,
    onToggleDark: theme.toggleDarkMode,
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
      content = <GameContainer lesson={lesson} onHome={goHome} onLessonComplete={markComplete} />
    }
  } else {
    content = (
      <LessonList
        lessons={lessons}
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
        <AnimatePresence mode="wait">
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
