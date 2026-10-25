import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PartyPopper, RotateCcw, ArrowLeft } from 'lucide-react'
import AudioButton from '../components/AudioButton.jsx'
import { fireConfetti } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong, playCustomAudio } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg } from '../utils/cardFeedbackColors.js'
import SmartImage from '../components/SmartImage.jsx'
import { pickRetryPhrase, pickCompletionPhrase } from '../utils/motivationalPhrases.js'

const QUESTION_DURATION_MS = 10000 // strict 10s once the options are showing
// How long the clicked option stays highlighted (green on correct, red on
// wrong) before advancing — short, not the longer ~1.7s used elsewhere in
// the app, since a quick-fire test shouldn't stall on every answer.
const ANSWER_HOLD_MS = 500
const PROMPT_SPRING = { type: 'spring', stiffness: 300, damping: 30 }

// Builds the choice grid for question `index`: the correct answer plus up
// to 3 distractors — same manual-first-then-auto-fallback logic as
// FindMatchGame.jsx (see the comment there for the full rationale): if the
// question has manually authored `wrongOptions`, those are used as-is;
// otherwise distractors are pulled from other questions' answers in the
// same lesson, exactly as before.
function buildChoices(questions, index) {
  const current = questions[index]
  const manualWrong = current.wrongOptions || []

  let distractors
  if (manualWrong.length > 0) {
    distractors = shuffle(manualWrong).slice(0, 3)
  } else {
    const otherAnswers = questions.filter((_, i) => i !== index).map((q) => q.answer)
    distractors = shuffle(otherAnswers).slice(0, Math.min(3, otherAnswers.length))
  }

  return shuffle([current.answer, ...distractors]).map((a, i) => ({
    ...a,
    _choiceId: `${index}-${i}-${a.content}`,
  }))
}

// data: array of { id, prompt: atom, answer: atom, wrongOptions? } — same
// shape as FindMatch (see src/data/lessons.js), including the optional
// hand-authored `wrongOptions` distractors used by buildChoices() above.
//
// FLOW (per question):
//   1. The game opens straight on question 1 — no "جاهز" gate anymore.
//   2. The prompt (almost always an audio question: tap-to-listen) fills
//      the whole available area; the answer grid is completely hidden
//      and the countdown hasn't started.
//   3. The moment that audio genuinely starts playing — AudioButton's
//      `onPlaying`, fired by a manual tap OR by its own autoplay attempt
//      (see the `autoPlay` prop below) — the prompt smoothly shrinks to
//      a compact bar at the top and the answer grid appears instantly,
//      starting a strict 7s countdown at that exact moment.
//   4. The SAME audio button stays tappable afterwards purely to replay
//      the clip; replaying never re-triggers the shrink or restarts the
//      timer (see revealAndStartTimer()'s guard).
//   5. Correct → the tapped option flashes green for ANSWER_HOLD_MS, then
//      auto-advance. Wrong → the tapped option flashes RED for the same
//      ANSWER_HOLD_MS, then auto-advance — the correct answer itself is
//      still never revealed. Timeout → advance INSTANTLY with no
//      highlight at all (there's no tapped option to highlight, and a
//      strict timed test shouldn't pause to show anything once time's up).
//   6. Advancing to the next question resets to step 2 and attempts to
//      autoplay its clip immediately — which the browser will normally
//      allow by then, since the player already interacted with question
//      1's button (a real gesture unlocks autoplay for the rest of the
//      page, not just that one call). If the very first question's OWN
//      autoplay attempt is blocked (nothing has unlocked audio yet at
//      that point), it simply stays full-screen, waiting for a tap.
//   A non-audio prompt (image/text) has no button to tap at all, so it
//   skips straight to "revealed" the instant it appears.
export default function QuickTestGame({ data: questions, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const isDark = useIsDarkMode()

  const [index, setIndex] = useState(0)
  const [choices, setChoices] = useState(() => buildChoices(questions, 0))
  const [selectedId, setSelectedId] = useState(null)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(QUESTION_DURATION_MS)
  const [finished, setFinished] = useState(false)
  // Picked once, the instant the quiz ends with LESS than a perfect
  // score (see goNext() below) — not re-rolled on every re-render while
  // the results screen stays up.
  const [retryPhrase, setRetryPhrase] = useState('')
  // Picked once, the instant the quiz ends WITH a perfect score — mirrors
  // WinModal's own one-phrase-per-completion behavior for every other
  // game (this game has its own inline results screen instead of using
  // WinModal, so it needs its own copy of this).
  const [completionPhrase, setCompletionPhrase] = useState('')
  // false = the big, full-space "tap to listen" prompt, grid hidden, timer
  // paused. true = shrunk prompt, grid showing, timer running. Flips to
  // true exactly once per question (see revealAndStartTimer).
  const [revealed, setRevealed] = useState(false)

  const containerRef = useRef(null)
  const tickIdRef = useRef(null)
  const startRef = useRef(Date.now())
  const scoreRef = useRef(0) // mirrors `score` for reading inside the end-of-quiz check below
  // Reset to false at the start of every question (beginQuestion) and
  // flipped true the first time it's actually answered/times out — a
  // second near-simultaneous click, or a click racing the timeout tick,
  // can then never both act on the same question.
  const questionLockRef = useRef(false)

  const current = questions[index]

  // Starts (or restarts) the per-question 7s countdown. Called explicitly
  // from beginQuestion() rather than via a [index]-keyed useEffect — that
  // matters specifically for restarting FROM question 1: handleRestart()
  // also does setIndex(0), and if `index` was already 0, an index-keyed
  // effect simply wouldn't re-run (React bails out on an unchanged
  // dependency), leaving NO active countdown at all after such a restart.
  function startQuestionTimer() {
    startRef.current = Date.now()
    setTimeLeft(QUESTION_DURATION_MS)
    tickIdRef.current = session.setIntervalSafe(() => {
      const remaining = Math.max(0, QUESTION_DURATION_MS - (Date.now() - startRef.current))
      setTimeLeft(remaining)
      if (remaining <= 0) {
        session.clearIntervalSafe(tickIdRef.current)
        handleTimeout()
      }
    }, 100)
  }

  // The single place that flips from "big prompt, hidden grid, no timer"
  // to "shrunk prompt, visible grid, running timer". Idempotent per
  // question via the `revealed` check: AudioButton's `onPlaying` also
  // fires on every REPLAY tap after the first, and a replay must only
  // restart the clip, never the countdown.
  function revealAndStartTimer() {
    if (revealed) return
    setRevealed(true)
    startQuestionTimer()
  }

  // Resets all per-question state and decides how this question begins:
  // a non-audio prompt has no button to wait on, so it reveals+starts
  // immediately; an audio prompt waits for revealAndStartTimer() to be
  // triggered by AudioButton (a real tap, or its own autoplay attempt).
  // Called explicitly on mount, from goNext(), and from handleRestart() —
  // never from an [index]-keyed effect, for the same "restart onto the
  // same index" reason startQuestionTimer's comment explains above.
  function beginQuestion(question) {
    questionLockRef.current = false
    setSelectedId(null)
    setRevealed(false)
    if (question.prompt.type !== 'audio') {
      revealAndStartTimer()
    }
  }

  // Runs exactly once, on mount — the game must open straight on
  // question 1 with no separate "ready" screen/click first. A plain
  // mount effect (not a render-phase call) because beginQuestion() has
  // real side effects (it can start the countdown interval for a
  // non-audio first question), which must never run during render
  // itself.
  useEffect(() => {
    beginQuestion(questions[0])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function goNext(finalScore) {
    if (index + 1 >= questions.length) {
      setFinished(true)
      const isPerfect = finalScore === questions.length
      if (isPerfect) {
        // Completion (saved progress + category checkmark) ONLY happens
        // on a perfect score — see App.jsx's handleLessonComplete, which
        // is what onComplete() ultimately reaches.
        setCompletionPhrase(pickCompletionPhrase())
        fireConfetti()
        onComplete?.()
      } else {
        setRetryPhrase(pickRetryPhrase())
      }
    } else {
      const next = index + 1
      setIndex(next)
      setChoices(buildChoices(questions, next))
      beginQuestion(questions[next])
    }
  }

  // Bug fix: leaving mid-question (tapping Home, or any other way this
  // component unmounts) used to leave the prompt's <audio> element (owned
  // by the AudioButton child — see AudioButton.jsx) playing in the
  // background, since removing a component doesn't automatically pause
  // media inside it quite as reliably as you'd expect in every browser —
  // and whatever was about to auto-advance (the ANSWER_HOLD_MS timeout,
  // or the countdown's own handleTimeout) kept running with it.
  // useTimerSession already clears every pending timeout/interval
  // scheduled through it on unmount (see its own `useEffect(() =>
  // invalidate, ...)`), so nothing here duplicates that — this adds the
  // other missing half: forcibly pausing any <audio> element still
  // live anywhere in this game's own DOM subtree the instant it unmounts.
  useEffect(() => {
    return () => {
      containerRef.current?.querySelectorAll('audio').forEach((el) => el.pause())
    }
  }, [])

  // This game has its own inline results screen instead of the shared
  // <WinModal> (see WinModal.jsx, which does the equivalent scroll reset
  // for every OTHER game) — same fix, same reason: force the viewport
  // back to the very top the instant it appears, so it can never render
  // partway down a page that was scrolled while the quiz was in progress.
  useEffect(() => {
    if (finished) window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [finished])

  // Strict-test timeout: the clock ran out, so this question is simply
  // over — advance IMMEDIATELY, with no green/red reveal of which answer
  // was correct (this is a timed test, not a practice round: showing the
  // answer after a timeout would let the child learn it "for free").
  function handleTimeout() {
    if (questionLockRef.current) return
    questionLockRef.current = true
    goNext(scoreRef.current)
  }

  function handleChoose(choice) {
    if (!revealed || questionLockRef.current) return
    questionLockRef.current = true
    session.clearIntervalSafe(tickIdRef.current)
    const correct = choice.content === current.answer.content
    // Both branches highlight the TAPPED option only (never the correct
    // one, when wrong) for the same ANSWER_HOLD_MS, then advance — the
    // only difference is the color (cardBg('correct'|'wrong', isDark),
    // see the render below) and whether the score increments.
    setSelectedId(choice._choiceId)
    if (correct) {
      const nextScore = scoreRef.current + 1
      scoreRef.current = nextScore
      setScore(nextScore)
      session.setTimeoutSafe(() => {
        playCorrect()
        playCustomAudio(current.successAudio)
        goNext(nextScore)
      }, ANSWER_HOLD_MS)
    } else {
      // Wrong: brief RED flash on the tapped option — the correct answer
      // itself is still never revealed (strict test environment).
      // scoreRef is unchanged.
      session.setTimeoutSafe(() => {
        playWrong()
        goNext(scoreRef.current)
      }, ANSWER_HOLD_MS)
    }
  }

  function handleRestart() {
    // Cancel the active countdown interval AND any pending
    // correct-transition timeout from the PREVIOUS attempt FIRST —
    // otherwise either could fire after this reset and show a stale
    // result, advance past the freshly-reset first question, or leave
    // two countdowns running at once.
    session.invalidate()
    playClick()
    pulse()
    scoreRef.current = 0
    setIndex(0)
    setChoices(buildChoices(questions, 0))
    setScore(0)
    setFinished(false)
    beginQuestion(questions[0])
  }

  // Strict: only a perfect score counts as "passed" now — completion
  // itself already requires this (see goNext()); this just drives the
  // end screen's own visuals to match.
  const passed = finished && score === questions.length
  const progressPct = (timeLeft / QUESTION_DURATION_MS) * 100

  // Single persistent wrapper (both the "finished" results screen and the
  // in-progress quiz share it) so useRestartPulse's `controls` always has
  // a mounted element to animate — restarting from the results screen
  // immediately swaps `finished` back to false, and if the pulse were
  // only wired to one of two separately-returned root elements, calling
  // pulse() the instant before that swap would target a component that
  // hasn't mounted yet and silently do nothing.
  return (
    <motion.div ref={containerRef} animate={controls}>
      {finished ? (
        <div className="max-w-md mx-auto p-6 flex flex-col items-center gap-4 text-center">
          {passed && (
            <span className="px-4 py-1.5 rounded-full bg-green-500 text-white font-extrabold text-sm">
              {t('passed')}
            </span>
          )}
          {/* Celebration ring — same rotating/floating dashed circle
              WinModal.jsx uses behind its own icon, kept visually
              consistent across every game's celebration moment. */}
          <div className="relative w-20 h-20">
            <motion.div
              aria-hidden="true"
              animate={{ rotate: 360, y: [0, -5, 0] }}
              transition={{
                rotate: { repeat: Infinity, duration: 9, ease: 'linear' },
                y: { repeat: Infinity, duration: 2.4, ease: 'easeInOut' },
              }}
              className="absolute inset-0 rounded-full border-4 border-dashed border-teal-300 dark:border-teal-700"
            />
            <div className="absolute inset-0 flex items-center justify-center">
              <PartyPopper className="w-11 h-11 text-amber-400" />
            </div>
          </div>
          <p className="text-lg font-extrabold text-gray-800 dark:text-gray-100">
            {t('quickTestResult')}: {score} / {questions.length}
          </p>
          {passed ? (
            <p className="text-teal-600 dark:text-teal-300 font-bold">{completionPhrase}</p>
          ) : (
            <p className="text-gray-500 dark:text-gray-400 text-sm font-bold">{retryPhrase}</p>
          )}
          <div className="flex flex-col gap-2 w-full">
            <motion.button
              whileTap={TAP_BOUNCE}
              whileHover={HOVER_BOUNCE}
              onClick={handleRestart}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-extrabold"
            >
              <RotateCcw className="w-4 h-4" /> {t('playAgain')}
            </motion.button>
            {/* "الدرس التالي" — lets the player move on without being
                forced to retry for a perfect score first. Same
                { label, onClick } shape WinModal's secondaryAction uses
                (see GameContainer.jsx), omitted entirely once there's
                truly nothing left to advance to. */}
            {secondaryAction && (
              <motion.button
                whileTap={TAP_BOUNCE}
                whileHover={HOVER_BOUNCE}
                onClick={secondaryAction.onClick}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-extrabold"
              >
                <ArrowLeft className="w-4 h-4" /> {secondaryAction.label}
              </motion.button>
            )}
          </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col items-center gap-4">
          <p className="text-gray-400 dark:text-gray-500 font-bold">
            {t('question')} {index + 1} {t('of')} {questions.length}
          </p>

          {/* The countdown only exists once the grid is showing — before
              that, the timer genuinely hasn't started, so no bar/
              placeholder is shown at all: the prompt below gets the full
              available space instead (req. #2). */}
          {revealed && (
            <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
              <motion.div
                className="h-full bg-teal-500"
                animate={{ width: `${progressPct}%` }}
                transition={{ ease: 'linear', duration: 0.1 }}
              />
            </div>
          )}

          {/* The expanding/shrinking prompt area. `layout` lets
              framer-motion smoothly animate the height/position change
              between the two className states below, rather than an
              abrupt jump. */}
          <motion.div
            layout
            transition={PROMPT_SPRING}
            className={`bg-white dark:bg-gray-800 rounded-3xl shadow-md border-4 border-teal-200 dark:border-teal-900 w-full flex flex-col items-center justify-center gap-4 text-center ${
              revealed ? 'min-h-[7rem] p-6' : 'min-h-[65vh] p-8'
            }`}
          >
            {current.prompt.type === 'image' ? (
              <SmartImage src={current.prompt.content} alt="" className="max-h-40 mx-auto object-contain" />
            ) : current.prompt.type === 'audio' ? (
              <>
                {/* key={index}: a fresh AudioButton instance per question,
                    so its internal state (resolved src, play status, the
                    "have I auto-played yet" guard) always starts clean —
                    no manual reset/cancel bookkeeping needed here. */}
                <AudioButton
                  key={index}
                  src={current.prompt.content}
                  size="lg"
                  // Only questions AFTER the first attempt to auto-play.
                  // The very first question always waits for a manual tap
                  // — there's no prior user gesture yet to make the
                  // browser's autoplay policy allow it anyway, so trying
                  // would just silently fail; being explicit about it
                  // here also means the player's first-ever interaction
                  // with this game is always a deliberate tap, never a
                  // surprise sound.
                  autoPlay={index > 0}
                  autoPlayToken={index}
                  onPlaying={revealAndStartTimer}
                />
                {!revealed && (
                  <p className="text-teal-500 dark:text-teal-300 font-bold text-sm animate-pulse">
                    {t('quickTestListening')}
                  </p>
                )}
              </>
            ) : (
              <span className="text-4xl sm:text-5xl font-extrabold text-gray-800 dark:text-gray-100">{current.prompt.content}</span>
            )}
          </motion.div>

          {/* Completely absent from the DOM until revealed — an instant
              appearance with no fade, per req. #2/#3. */}
          {revealed && (
            <div className="grid grid-cols-2 gap-3 w-full">
              {choices.map((choice) => {
                const isSelected = selectedId === choice._choiceId
                const isCorrectChoice = choice.content === current.answer.content
                const showAsCorrect = isSelected && isCorrectChoice
                const showAsWrong = isSelected && !isCorrectChoice
                return (
                  <motion.div
                    key={choice._choiceId}
                    role="button"
                    tabIndex={0}
                    whileTap={!selectedId ? TAP_BOUNCE : undefined}
                    whileHover={!selectedId ? HOVER_BOUNCE : undefined}
                    animate={{
                      // Dark-mode-aware — a hardcoded plain white here would
                      // silently override the `dark:bg-gray-800` class below
                      // (an inline `animate` style always wins over a
                      // Tailwind class on the same element), leaving light
                      // text on a white card in dark mode.
                      backgroundColor: showAsCorrect
                        ? cardBg('correct', isDark)
                        : showAsWrong
                          ? cardBg('wrong', isDark)
                          : cardBg('idle', isDark),
                    }}
                    transition={{ duration: ANSWER_HOLD_MS / 1000, ease: 'easeInOut' }}
                    onClick={() => handleChoose(choice)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleChoose(choice)
                      }
                    }}
                    className={`relative p-4 rounded-2xl shadow font-bold text-2xl sm:text-4xl text-gray-800 dark:text-gray-100 min-h-[6rem] flex items-center justify-center cursor-pointer border-2 dark:bg-gray-800 ${
                      isSelected ? 'z-20' : 'z-0'
                    } ${
                      showAsCorrect
                        ? 'border-green-300 dark:border-green-700'
                        : showAsWrong
                          ? 'border-red-300 dark:border-red-700'
                          : 'border-gray-100 dark:border-gray-600'
                    }`}
                  >
                    {choice.type === 'image' ? (
                      <SmartImage src={choice.content} alt="" className="max-h-20 mx-auto object-contain" />
                    ) : choice.type === 'audio' ? (
                      <AudioButton src={choice.content} />
                    ) : (
                      choice.content
                    )}
                  </motion.div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </motion.div>
  )
}
