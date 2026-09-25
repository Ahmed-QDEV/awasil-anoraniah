import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import WinModal from '../components/WinModal.jsx'
import AudioButton from '../components/AudioButton.jsx'
import { fireConfetti, miniConfettiBurst } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE, WRONG_SHAKE_ANIMATE, WRONG_SHAKE_TRANSITION, CORRECT_COLOR_TRANSITION, CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong, playCustomAudio } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg, cardFg } from '../utils/cardFeedbackColors.js'
import SmartImage from '../components/SmartImage.jsx'

// Builds the choice grid for question `index`: the correct answer plus up
// to 3 distractors.
//
// Distractors come from one of two sources:
//   1. Manually authored `wrongOptions` on the question itself (see
//      lessons.js / GUIDE.md) — used as-is whenever at least one is
//      provided, so an author can hand-pick exactly which wrong answers
//      appear for a tricky question (e.g. visually/phonetically similar
//      letters) instead of leaving it to chance.
//   2. The old auto-generation fallback — pulled from OTHER questions'
//      answers in the same lesson — used only when a question has no
//      (usable) manual `wrongOptions`, so existing lessons keep working
//      unchanged.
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

// data: array of { id, prompt: {type, content}, answer: {type, content} }
// — see src/data/lessons.js
export default function FindMatchGame({ data: questions, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const isDark = useIsDarkMode()
  const [index, setIndex] = useState(0)
  const [choices, setChoices] = useState(() => buildChoices(questions, 0))
  const [selectedId, setSelectedId] = useState(null)
  const [wasCorrect, setWasCorrect] = useState(null)
  // Mid-way through the gradual green transition on a correct pick —
  // locked, SFX/confetti/next question held until it finishes.
  const [celebrating, setCelebrating] = useState(false)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)

  // Restart/unmount safety is now handled by useTimerSession (`session`
  // above) instead of a manual mountedRef flag — see useTimerSession.js.

  const current = questions[index]

  // Plays the question's own `introAudio` (if any — see GUIDE.md) the
  // moment it appears on screen: every time `index` changes, including
  // question 1 on mount and after Restart resets back to it.
  useEffect(() => {
    playCustomAudio(current.introAudio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  function handleChoose(choice) {
    if (selectedId || celebrating) return
    const correct = choice.content === current.answer.content
    setSelectedId(choice._choiceId)
    setWasCorrect(correct)
    if (correct) {
      setScore((s) => s + 1)
      // Correct: hold the gradual green fade for the full CORRECT_DELAY_MS
      // BEFORE the SFX/confetti/next question — visual finishes first.
      setCelebrating(true)
      session.setTimeoutSafe(() => {
        playCorrect()
        playCustomAudio(current.successAudio)
        miniConfettiBurst()
        goNext()
      }, CORRECT_DELAY_MS)
    } else {
      playWrong()
      session.setTimeoutSafe(() => {
        setSelectedId(null)
        setWasCorrect(null)
      }, 700)
    }
  }

  function goNext() {
    if (index + 1 >= questions.length) {
      setFinished(true)
      onComplete?.()
      fireConfetti()
    } else {
      const next = index + 1
      setIndex(next)
      setChoices(buildChoices(questions, next))
      setSelectedId(null)
      setWasCorrect(null)
      setCelebrating(false)
    }
  }

  function handleRestart() {
    // Cancel any pending correct/wrong-transition timer from the
    // PREVIOUS attempt FIRST — otherwise it could fire after this reset
    // and advance/replay the win effect for an attempt the player
    // already abandoned.
    session.invalidate()
    playClick()
    pulse()
    setIndex(0)
    setChoices(buildChoices(questions, 0))
    setSelectedId(null)
    setWasCorrect(null)
    setCelebrating(false)
    setScore(0)
    setFinished(false)
    setModalDismissed(false)
  }

  return (
    <motion.div animate={controls} className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col items-center gap-6">
      <p className="text-gray-400 dark:text-gray-500 text-sm font-bold">{t('findMatchInstruction')}</p>
      <p className="text-gray-400 dark:text-gray-500 font-bold -mt-2">
        {t('question')} {index + 1} {t('of')} {questions.length}
      </p>

      <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-md border-4 border-rose-200 dark:border-rose-900 p-6 w-full text-center min-h-[7rem] flex items-center justify-center">
        {current.prompt.type === 'image' ? (
          <SmartImage src={current.prompt.content} alt="" className="max-h-40 mx-auto object-contain" />
        ) : current.prompt.type === 'audio' ? (
          <AudioButton src={current.prompt.content} size="lg" />
        ) : (
          <span className="text-4xl sm:text-5xl font-extrabold text-gray-800 dark:text-gray-100">{current.prompt.content}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 w-full">
        {choices.map((choice) => {
          const isSelected = selectedId === choice._choiceId
          const isCelebratingThis = isSelected && wasCorrect && celebrating
          return (
            <motion.div
              key={choice._choiceId}
              role="button"
              tabIndex={0}
              whileTap={!selectedId ? TAP_BOUNCE : undefined}
              whileHover={!isSelected ? HOVER_BOUNCE : undefined}
              animate={{
                x: isSelected && wasCorrect === false ? WRONG_SHAKE_ANIMATE.x : 0,
                backgroundColor:
                  isSelected && wasCorrect === false
                    ? cardBg('wrong', isDark)
                    : isCelebratingThis
                      ? cardBg('correct', isDark)
                      : cardBg('idle', isDark),
                color: isSelected && wasCorrect === false ? cardFg('wrong', isDark) : isCelebratingThis ? cardFg('correct', isDark) : cardFg('idle', isDark),
                scale: isSelected && wasCorrect ? [1, 1.1, 1] : 1,
              }}
              transition={
                isSelected && wasCorrect === false
                  ? WRONG_SHAKE_TRANSITION
                  : isCelebratingThis
                    ? CORRECT_COLOR_TRANSITION
                    : { duration: 0.3 }
              }
              onClick={() => handleChoose(choice)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleChoose(choice)
                }
              }}
              className={`relative p-4 rounded-2xl shadow font-bold text-2xl sm:text-4xl text-gray-800 dark:text-gray-100 min-h-[6rem] flex items-center justify-center overflow-hidden cursor-pointer border-2 dark:bg-gray-800 ${
                isSelected ? 'z-20' : 'z-0'
              } ${
                isSelected && wasCorrect === false
                  ? 'border-red-300 dark:border-red-700'
                  : isCelebratingThis
                    ? 'border-green-300 dark:border-green-700'
                    : 'border-gray-100 dark:border-gray-600'
              }`}
            >
              <span className="relative z-10 flex items-center justify-center">
                {choice.type === 'image' ? (
                  <SmartImage src={choice.content} alt="" className="max-h-20 mx-auto object-contain" />
                ) : choice.type === 'audio' ? (
                  <AudioButton src={choice.content} />
                ) : (
                  choice.content
                )}
              </span>
            </motion.div>
          )
        })}
      </div>

      {finished && !modalDismissed && (
        <WinModal
          subtitle={t('findMatchWinSubtitle', { score, count: questions.length })}
          onRestart={handleRestart}
          onClose={() => setModalDismissed(true)}
          secondaryAction={secondaryAction}
          accentClass="bg-rose-500 hover:bg-rose-600"
        />
      )}
    </motion.div>
  )
}
