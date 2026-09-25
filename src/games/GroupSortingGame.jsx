import { useEffect, useMemo, useState } from 'react'
import { DndContext, DragOverlay, useDraggable, useDroppable, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { CheckCircle2, RotateCcw, Inbox, Check } from 'lucide-react'
import WinModal from '../components/WinModal.jsx'
import { fireConfetti } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE, WRONG_SHAKE_ANIMATE, WRONG_SHAKE_TRANSITION, CORRECT_COLOR_TRANSITION, CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg } from '../utils/cardFeedbackColors.js'
import SmartImage from '../components/SmartImage.jsx'

// Distinct, playful background/border/text combos cycled per category, so
// each "bin" reads as visually different at a glance — not just labeled
// text boxes.
const ZONE_THEMES = [
  { bg: 'bg-pink-50 dark:bg-pink-950/30', border: 'border-pink-300 dark:border-pink-800', text: 'text-pink-600 dark:text-pink-300', overBg: 'bg-pink-100 dark:bg-pink-900/50' },
  { bg: 'bg-sky-50 dark:bg-sky-950/30', border: 'border-sky-300 dark:border-sky-800', text: 'text-sky-600 dark:text-sky-300', overBg: 'bg-sky-100 dark:bg-sky-900/50' },
  { bg: 'bg-amber-50 dark:bg-amber-950/30', border: 'border-amber-300 dark:border-amber-800', text: 'text-amber-600 dark:text-amber-300', overBg: 'bg-amber-100 dark:bg-amber-900/50' },
  { bg: 'bg-emerald-50 dark:bg-emerald-950/30', border: 'border-emerald-300 dark:border-emerald-800', text: 'text-emerald-600 dark:text-emerald-300', overBg: 'bg-emerald-100 dark:bg-emerald-900/50' },
]

// Just the item's inner visual (image or text) — shared between the
// normal in-place tile and its DragOverlay clone below, so both always
// render identically.
function ItemVisual({ item }) {
  return item.type === 'image' ? <SmartImage src={item.content} alt="" className="max-h-10 object-contain" /> : item.content
}

function DraggableItem({ item, status, disabled }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: item.id, disabled })
  const isDark = useIsDarkMode()
  return (
    <motion.div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      whileTap={!disabled ? TAP_BOUNCE : undefined}
      whileHover={!isDragging && !disabled ? HOVER_BOUNCE : undefined}
      animate={{
        x: status === 'wrong' ? WRONG_SHAKE_ANIMATE.x : 0,
        backgroundColor:
          status === 'wrong' ? cardBg('wrong', isDark) : status === 'correct' ? cardBg('correct', isDark) : cardBg('idle', isDark),
      }}
      transition={status === 'wrong' ? WRONG_SHAKE_TRANSITION : CORRECT_COLOR_TRANSITION}
      className={`relative px-4 py-3 rounded-xl border-2 shadow-md font-bold text-2xl sm:text-3xl text-gray-700 dark:text-gray-100 select-none touch-none break-words max-w-[14rem] dark:bg-gray-800 ${
        status === 'correct' || isDragging ? 'z-20' : 'z-0'
      } ${
        disabled ? '' : 'cursor-grab active:cursor-grabbing'
      } ${isDragging ? 'opacity-0' : ''} ${
        status === 'correct'
          ? 'border-green-300 dark:border-green-700'
          : status === 'wrong'
            ? 'border-red-300 dark:border-red-700'
            : 'border-gray-100 dark:border-gray-600'
      }`}
    >
      <ItemVisual item={item} />
    </motion.div>
  )
}

// The floating clone rendered inside <DragOverlay> — a fixed-position
// portal element dnd-kit repositions on every pointer/touch move via a
// single transform, completely decoupled from page layout/reflow. This is
// what makes the tile track the mouse/finger perfectly smoothly on both
// desktop and touch: the ORIGINAL tile (above) just goes invisible
// (opacity-0, still occupying its slot) the instant a drag starts, and
// this overlay clone is the only thing the player actually sees moving.
function DragOverlayItem({ item }) {
  return (
    <div className="relative px-4 py-3 rounded-xl border-2 shadow-xl font-bold text-2xl sm:text-3xl text-gray-700 dark:text-gray-100 dark:bg-gray-800 bg-white break-words max-w-[14rem] border-gray-100 dark:border-gray-600 cursor-grabbing scale-105">
      <ItemVisual item={item} />
    </div>
  )
}

// correctCount/total drive a LIVE progress indicator — updates the moment
// an item is dropped, no need to wait for the "تحقق" button: the border
// thickens and glows, and the badge turns into a checkmark once every
// item that belongs here has actually been placed here.
function DroppableZone({ id, name, theme, correctCount, total, disabled, children }) {
  const { setNodeRef, isOver } = useDroppable({ id, disabled })
  const isComplete = total > 0 && correctCount === total

  return (
    <motion.div
      ref={setNodeRef}
      animate={isComplete ? { scale: [1, 1.05, 1] } : { scale: isOver ? 1.03 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      className={`min-h-[150px] rounded-3xl p-4 transition-all duration-300 ${
        isComplete
          ? `${theme.overBg} ${theme.border} border-[6px] shadow-lg`
          : isOver
            ? `${theme.overBg} ${theme.border} border-4 border-dashed shadow-lg`
            : `${theme.bg} ${theme.border} border-4 border-dashed`
      }`}
    >
      <div className="flex items-center justify-center gap-2 mb-3">
        <h3 className={`font-extrabold ${theme.text}`}>{name}</h3>
        {total > 0 && (
          <motion.span
            key={isComplete ? 'done' : correctCount}
            initial={{ scale: 0.6 }}
            animate={{ scale: 1 }}
            transition={{ type: 'spring', stiffness: 500, damping: 15 }}
            className={`flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${
              isComplete ? 'bg-green-400 text-white' : `bg-white/70 dark:bg-black/20 ${theme.text}`
            }`}
          >
            {isComplete ? <Check className="w-3 h-3" /> : `${correctCount}/${total}`}
          </motion.span>
        )}
      </div>
      <div className="flex flex-wrap gap-2 justify-center min-h-[3rem]">{children}</div>
    </motion.div>
  )
}

// data: array of categories [{ id, name, items: [{id, categoryId, type, content}] }]
// — see src/data/lessons.js
export default function GroupSortingGame({ data: categories, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const allItems = useMemo(() => shuffle(categories.flatMap((c) => c.items)), [categories])
  const [placement, setPlacement] = useState({}) // itemId -> zoneId ('pool' or a categoryId)
  const [checked, setChecked] = useState(false)
  // Mid-way through the gradual green transition after everything landed
  // correctly — locked, SFX/confetti/win held until it finishes.
  const [celebrating, setCelebrating] = useState(false)
  const [won, setWon] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)
  const [lastWasWrong, setLastWasWrong] = useState(false)
  const [activeId, setActiveId] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  function zoneItems(zoneId) {
    return allItems.filter((item) => (placement[item.id] || 'pool') === zoneId)
  }

  function handleDragStart(event) {
    setActiveId(event.active.id)
  }

  function handleDragEnd(event) {
    const { active, over } = event
    setActiveId(null)
    if (!over || celebrating) return
    setChecked(false)
    setLastWasWrong(false)
    setPlacement((prev) => ({ ...prev, [active.id]: over.id }))
  }

  function handleDragCancel() {
    setActiveId(null)
  }

  const activeItem = activeId ? allItems.find((item) => item.id === activeId) : null

  function celebrateWin() {
    setChecked(true)
    setCelebrating(true)
    session.setTimeoutSafe(() => {
      setCelebrating(false)
      setWon(true)
      onComplete?.()
      playCorrect()
      fireConfetti()
    }, CORRECT_DELAY_MS)
  }

  // Auto-win: evaluated on every placement change, not just when "تحقق"
  // is pressed. The button stays (kids like the explicit confirm step),
  // but the win itself fires the instant every item lands in its correct
  // category — no click required.
  useEffect(() => {
    if (won || celebrating || allItems.length === 0) return
    const allCorrect = allItems.every((item) => placement[item.id] === item.categoryId)
    if (allCorrect) celebrateWin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placement])

  function handleCheck() {
    if (celebrating) return
    playClick()
    setChecked(true)
    const allCorrect = allItems.every((item) => placement[item.id] === item.categoryId)
    if (allCorrect) {
      celebrateWin()
    } else {
      playWrong()
      setLastWasWrong(true)
    }
  }

  function handleRestart() {
    // Cancel any pending win-transition timer from the PREVIOUS attempt
    // FIRST — see OrderingGame.jsx for the exact same pattern/rationale.
    session.invalidate()
    playClick()
    pulse()
    setPlacement({})
    setChecked(false)
    setCelebrating(false)
    setWon(false)
    setModalDismissed(false)
    setLastWasWrong(false)
    setActiveId(null)
  }

  return (
    <motion.div dir="rtl" animate={controls} className="max-w-3xl mx-auto p-4 sm:p-6 flex flex-col gap-4">
      <p className="text-center text-gray-500 dark:text-gray-400">{t('groupSortingInstruction')}</p>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={handleDragCancel}>
        {/* Pool zone deliberately neutral/gray — reads as "not yet sorted",
            distinct from the colorful category bins below. */}
        <div className="min-h-[110px] rounded-3xl p-4 border-4 border-dashed border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 transition">
          <h3 className="flex items-center justify-center gap-1.5 font-extrabold text-gray-500 dark:text-gray-400 mb-3">
            <Inbox className="w-4 h-4" /> {t('groupSortingItems')}
          </h3>
          <div className="flex flex-wrap gap-2 justify-center min-h-[3rem]">
            {zoneItems('pool').map((item) => (
              <DraggableItem key={item.id} item={item} disabled={celebrating} />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {categories.map((cat, i) => {
            const theme = ZONE_THEMES[i % ZONE_THEMES.length]
            const items = zoneItems(cat.id)
            const correctCount = items.filter((item) => item.categoryId === cat.id).length
            return (
              <DroppableZone
                key={cat.id}
                id={cat.id}
                name={cat.name}
                theme={theme}
                correctCount={correctCount}
                total={cat.items.length}
                disabled={celebrating}
              >
                {items.map((item) => (
                  <DraggableItem
                    key={item.id}
                    item={item}
                    disabled={celebrating}
                    status={
                      celebrating
                        ? 'correct'
                        : checked
                          ? item.categoryId === cat.id
                            ? 'correct'
                            : lastWasWrong
                              ? 'wrong'
                              : null
                          : null
                    }
                  />
                ))}
              </DroppableZone>
            )
          })}
        </div>

        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
          {activeItem ? <DragOverlayItem item={activeItem} /> : null}
        </DragOverlay>
      </DndContext>

      <div className="flex flex-col items-center gap-2.5 w-full">
        <motion.button
          whileTap={TAP_BOUNCE}
          whileHover={HOVER_BOUNCE}
          onClick={handleCheck}
          disabled={celebrating}
          className="w-full max-w-xs flex items-center justify-center gap-2 py-4 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-extrabold text-lg transition-colors disabled:opacity-70"
        >
          <CheckCircle2 className="w-5 h-5" /> {t('check')}
        </motion.button>
        <motion.button
          whileTap={TAP_BOUNCE}
          whileHover={HOVER_BOUNCE}
          onClick={handleRestart}
          className="flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> {t('restart')}
        </motion.button>
      </div>

      {won && !modalDismissed && (
        <WinModal onRestart={handleRestart} onClose={() => setModalDismissed(true)} secondaryAction={secondaryAction} accentClass="bg-sky-500 hover:bg-sky-600" />
      )}
    </motion.div>
  )
}
