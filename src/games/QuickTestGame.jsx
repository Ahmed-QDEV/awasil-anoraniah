import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PartyPopper, RotateCcw } from 'lucide-react'
import AudioButton from '../components/AudioButton.jsx'
import { fireConfetti } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE, WRONG_SHAKE_ANIMATE, WRONG_SHAKE_TRANSITION, CORRECT_COLOR_TRANSITION, CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg } from '../utils/cardFeedbackColors.js'

const QUESTION_DURATION_MS = 4000
const PASS_THRESHOLD = 0.7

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
// Every question gets a strict 4s timer: answer right or wrong, or let it
// time out — either way the game advances automatically. Ends with a
// simple X/Y score and a pass ribbon.
export default function QuickTestGame({ data: questions, onComplete }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const isDark = useIsDarkMode()
  // Gates the very first question: the countdown (and the question
  // itself) must NOT start the instant this component mounts — the child
  // needs a moment to look at the screen and tap "جاهز" first. Restarting
  // via "العب مرة أخرى" after finishing skips straight back into question
  // 1, though — the player already just demonstrated they're ready by
  // tapping that button, so a second ready screen would be redundant.
  const [started, setStarted] = useState(false)
  const [index, setIndex] = useState(0)
  const [choices, setChoices] = useState(() => buildChoices(questions, 0))
  const [selectedId, setSelectedId] = useState(null)
  const [wasCorrect, setWasCorrect] = useState(null)
  const [revealCorrect, setRevealCorrect] = useState(false)
  const [score, setScore] = useState(0)
  const [timeLeft, setTimeLeft] = useState(QUESTION_DURATION_MS)
  const [finished, setFinished] = useState(false)

  const tickIdRef = useRef(null)
  const startRef = useRef(Date.now())
  const scoreRef = useRef(0) // mirrors `score` for reading inside the end-of-quiz check below

  const current = questions[index]

  // Starts (or restarts) the per-question 4s countdown. Called explicitly
  // at every point a "new question begins" — initial mount, advancing via
  // goNext(), and handleRestart() — rather than via a [index]-keyed
  // useEffect. That matters specifically for restarting FROM question 1:
  // handleRestart() also does setIndex(0), and if `index` was already 0,
  // an index-keyed effect simply wouldn't re-run (React bails out on an
  // unchanged dependency), leaving NO active countdown at all after such
  // a restart. Calling this explicitly avoids that gap entirely.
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

  useEffect(() => {
    if (started) startQuestionTimer()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]) // fires once, the moment the player taps "جاهز" — every later question is started explicitly by goNext()

  function handleStart() {
    playClick()
    setStarted(true)
  }

  function goNext(finalScore) {
    if (index + 1 >= questions.length) {
      setFinished(true)
      if (finalScore / questions.length >= PASS_THRESHOLD) fireConfetti()
      onComplete?.()
    } else {
      const next = index + 1
      setIndex(next)
      setChoices(buildChoices(questions, next))
      setSelectedId(null)
      setWasCorrect(null)
      setRevealCorrect(false)
      startQuestionTimer()
    }
  }

  function handleTimeout() {
    playWrong()
    setRevealCorrect(true)
    // The correct answer gradually fades to green so the child can still
    // register it, then the quiz auto-advances — held for the same
    // CORRECT_DELAY_MS window used everywhere else in the app. Scheduled
    // through useTimerSession so a Restart pressed during this window
    // cancels it outright.
    session.setTimeoutSafe(() => goNext(scoreRef.current), CORRECT_DELAY_MS)
  }

  function handleChoose(choice) {
    if (selectedId || revealCorrect) return
    session.clearIntervalSafe(tickIdRef.current)
    const correct = choice.content === current.answer.content
    setSelectedId(choice._choiceId)
    const nextScore = correct ? scoreRef.current + 1 : scoreRef.current
    scoreRef.current = nextScore
    setScore(nextScore)
    setWasCorrect(correct)
    if (correct) {
      // Correct: hold the gradual green fade for CORRECT_DELAY_MS before
      // the SFX + advance — visual finishes first.
      session.setTimeoutSafe(() => {
        playCorrect()
        goNext(nextScore)
      }, CORRECT_DELAY_MS)
    } else {
      playWrong()
      setRevealCorrect(true)
      session.setTimeoutSafe(() => goNext(nextScore), CORRECT_DELAY_MS)
    }
  }

  function handleRestart() {
    // Cancel the active countdown interval AND any pending
    // correct/wrong-transition timeout from the PREVIOUS attempt FIRST —
    // otherwise either could fire after this reset and show a stale
    // result, advance past the freshly-reset first question, or leave
    // two countdowns running at once.
    session.invalidate()
    playClick()
    pulse()
    scoreRef.current = 0
    setIndex(0)
    setChoices(buildChoices(questions, 0))
    setSelectedId(null)
    setWasCorrect(null)
    setRevealCorrect(false)
    setScore(0)
    setFinished(false)
    startQuestionTimer()
  }

  const passed = finished ? score / questions.length >= PASS_THRESHOLD : false
  const progressPct = (timeLeft / QUESTION_DURATION_MS) * 100

  // Single persistent wrapper (both the "finished" results screen and the
  // in-progress quiz share it) so useRestartPulse's `controls` always has
  // a mounted element to animate — restarting from the results screen
  // immediately swaps `finished` back to false, and if the pulse were
  // only wired to one of two separately-returned root elements, calling
  // pulse() the instant before that swap would target a component that
  // hasn't mounted yet and silently do nothing.
  return (
    <motion.div animate={controls}>
      {!started ? (
        <div className="max-w-md mx-auto p-6 flex flex-col items-center gap-5 text-center">
          <PartyPopper className="w-14 h-14 text-teal-400" />
          <p className="text-lg font-extrabold text-gray-800 dark:text-gray-100">{t('quickTestReadyPrompt')}</p>
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            {t('question')} 1 {t('of')} {questions.length}
          </p>
          <motion.button
            whileTap={TAP_BOUNCE}
            whileHover={HOVER_BOUNCE}
            onClick={handleStart}
            className="px-10 py-4 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-extrabold text-xl"
          >
            {t('ready')}
          </motion.button>
        </div>
      ) : finished ? (
        <div className="max-w-md mx-auto p-6 flex flex-col items-center gap-4 text-center">
          {passed && (
            <span className="px-4 py-1.5 rounded-full bg-green-500 text-white font-extrabold text-sm">
              {t('passed')}
            </span>
          )}
          <PartyPopper className="w-14 h-14 text-amber-400" />
          <p className="text-lg font-extrabold text-gray-800 dark:text-gray-100">
            {t('quickTestResult')}: {score} / {questions.length}
          </p>
          {!passed && <p className="text-gray-500 dark:text-gray-400 text-sm">{t('tryAgain')}</p>}
          <motion.button
            whileTap={TAP_BOUNCE}
            whileHover={HOVER_BOUNCE}
            onClick={handleRestart}
            className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-teal-500 hover:bg-teal-600 text-white font-extrabold"
          >
            <RotateCcw className="w-4 h-4" /> {t('playAgain')}
          </motion.button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col items-center gap-5">
          <p className="text-gray-400 dark:text-gray-500 font-bold">
            {t('question')} {index + 1} {t('of')} {questions.length}
          </p>

          <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-gray-800 overflow-hidden">
            <motion.div
              className="h-full bg-teal-500"
              animate={{ width: `${progressPct}%` }}
              transition={{ ease: 'linear', duration: 0.1 }}
            />
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-md border-4 border-teal-200 dark:border-teal-900 p-6 w-full text-center min-h-[7rem] flex items-center justify-center">
            {current.prompt.type === 'image' ? (
              <img src={current.prompt.content} alt="" className="max-h-40 mx-auto object-contain" />
            ) : current.prompt.type === 'audio' ? (
              <AudioButton src={current.prompt.content} size="lg" />
            ) : (
              <span className="text-4xl sm:text-5xl font-extrabold text-gray-800 dark:text-gray-100">{current.prompt.content}</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            {choices.map((choice) => {
              const isSelected = selectedId === choice._choiceId
              const isCorrectChoice = choice.content === current.answer.content
              const showAsCorrect = (revealCorrect || isSelected) && isCorrectChoice
              const showAsWrong = isSelected && !isCorrectChoice
              return (
                <motion.div
                  key={choice._choiceId}
                  role="button"
                  tabIndex={0}
                  whileTap={!selectedId && !revealCorrect ? TAP_BOUNCE : undefined}
                  whileHover={!selectedId && !revealCorrect ? HOVER_BOUNCE : undefined}
                  animate={{
                    x: showAsWrong ? WRONG_SHAKE_ANIMATE.x : 0,
                    // Dark-mode-aware — a hardcoded plain white here would
                    // silently override the `dark:bg-gray-800` class below
                    // (an inline `animate` style always wins over a
                    // Tailwind class on the same element), leaving light
                    // text on a white card in dark mode.
                    backgroundColor: showAsWrong ? cardBg('wrong', isDark) : showAsCorrect ? cardBg('correct', isDark) : cardBg('idle', isDark),
                  }}
                  transition={showAsWrong ? WRONG_SHAKE_TRANSITION : CORRECT_COLOR_TRANSITION}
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
                    showAsWrong
                      ? 'border-red-300 dark:border-red-700'
                      : showAsCorrect
                        ? 'border-green-300 dark:border-green-700'
                        : 'border-gray-100 dark:border-gray-600'
                  }`}
                >
                  {choice.type === 'image' ? (
                    <img src={choice.content} alt="" className="max-h-20 mx-auto object-contain" />
                  ) : choice.type === 'audio' ? (
                    <AudioButton src={choice.content} />
                  ) : (
                    choice.content
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      )}
    </motion.div>
  )
}
