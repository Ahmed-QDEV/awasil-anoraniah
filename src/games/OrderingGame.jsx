import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'framer-motion'
import { GripVertical, CheckCircle2, RotateCcw, ImageOff } from 'lucide-react'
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

// Accept both 'image' and 'media' as an image type, per spec.
const IMAGE_TYPES = new Set(['image', 'media'])

function SortableItem({ item, position, status, disabled }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled,
  })
  const isDark = useIsDarkMode()
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      whileTap={disabled ? undefined : TAP_BOUNCE}
      animate={
        status === 'wrong'
          ? { ...WRONG_SHAKE_ANIMATE, backgroundColor: cardBg('wrong', isDark) }
          : { x: 0, backgroundColor: status === 'correct' ? cardBg('correct', isDark) : cardBg('idle', isDark) }
      }
      transition={status === 'wrong' ? WRONG_SHAKE_TRANSITION : CORRECT_COLOR_TRANSITION}
      className={`flex items-center gap-3 p-4 rounded-2xl shadow-md select-none touch-none cursor-grab active:cursor-grabbing border-2 dark:bg-gray-800 dark:text-gray-100 ${
        status === 'correct'
          ? 'border-green-300 dark:border-green-700'
          : status === 'wrong'
            ? 'border-red-300 dark:border-red-700'
            : 'border-gray-100 dark:border-gray-600'
      } ${isDragging ? 'opacity-0' : ''}`}
    >
      <GripVertical className="w-5 h-5 text-gray-300 shrink-0" />
      {/* Ordering's fixed game color (orange) — not tied to the theme */}
      <span className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-300 font-extrabold text-sm">
        {position}
      </span>
      <ItemContent item={item} />
    </motion.div>
  )
}

// The floating clone rendered inside <DragOverlay> — see the identical
// comment in GroupSortingGame.jsx for why this is what makes the tile
// track the mouse/finger smoothly instead of the plain relative-transform
// approach: it's a portal element dnd-kit repositions every frame,
// entirely decoupled from list layout/reflow. The real list item goes
// invisible (opacity-0, still occupying its slot) the instant the drag
// starts; this clone is the only thing that visibly moves.
function DragOverlayItem({ item, position }) {
  return (
    <div className="flex items-center gap-3 p-4 rounded-2xl shadow-xl select-none border-2 bg-white dark:bg-gray-800 dark:text-gray-100 border-gray-100 dark:border-gray-600 cursor-grabbing scale-[1.03]">
      <GripVertical className="w-5 h-5 text-gray-300 shrink-0" />
      <span className="w-7 h-7 shrink-0 flex items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/50 text-orange-600 dark:text-orange-300 font-extrabold text-sm">
        {position}
      </span>
      <ItemContent item={item} />
    </div>
  )
}

function ItemContent({ item }) {
  const [failed, setFailed] = useState(false)
  if (IMAGE_TYPES.has(item.type)) {
    return failed ? (
      <ImageOff className="w-10 h-10 text-gray-300" />
    ) : (
      <img
        src={item.content}
        alt=""
        className="max-h-16 max-w-[8rem] object-contain rounded-lg"
        onError={() => setFailed(true)}
      />
    )
  }
  return <span className="font-extrabold text-gray-800 dark:text-gray-100 text-2xl sm:text-4xl">{item.content}</span>
}

// data: array of items in CORRECT order, [{ id, type, content }] — see
// src/data/lessons.js. Shown shuffled; the child re-drags them back into
// order.
export default function OrderingGame({ data, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const correctOrder = data.map((i) => i.id)
  const [items, setItems] = useState(() => shuffle(data))
  const [checked, setChecked] = useState(false)
  // 'celebrating': all-correct but still mid-way through the gradual green
  // transition — interactions stay locked and confetti/SFX/win are held
  // until it finishes (see CORRECT_DELAY_MS).
  const [celebrating, setCelebrating] = useState(false)
  const [won, setWon] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)
  const [activeId, setActiveId] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  function handleDragStart(event) {
    setActiveId(event.active.id)
  }

  function handleDragEnd(event) {
    const { active, over } = event
    setActiveId(null)
    if (!over || active.id === over.id || celebrating) return
    setChecked(false)
    setItems((prev) => {
      const oldIndex = prev.findIndex((i) => i.id === active.id)
      const newIndex = prev.findIndex((i) => i.id === over.id)
      return arrayMove(prev, oldIndex, newIndex)
    })
  }

  function handleDragCancel() {
    setActiveId(null)
  }

  const activeIndex = activeId ? items.findIndex((i) => i.id === activeId) : -1
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null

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

  // Auto-win: evaluated on every reorder, not just when "تحقق" is pressed.
  // The button stays (kids like the explicit confirm step, and it forces
  // a check even if they're unsure), but the win itself fires the instant
  // the order becomes correct — no click required.
  useEffect(() => {
    if (won || celebrating) return
    const allCorrect = items.every((item, idx) => item.id === correctOrder[idx])
    if (allCorrect) celebrateWin()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items])

  function handleCheck() {
    if (celebrating || won) return
    playClick()
    setChecked(true)
    const allCorrect = items.every((item, idx) => item.id === correctOrder[idx])
    if (allCorrect) {
      celebrateWin()
    } else {
      playWrong()
    }
  }

  function handleRestart() {
    // Cancel any pending win-transition timer from the PREVIOUS attempt
    // FIRST — otherwise it could fire after this reset and mark the new
    // attempt "won" instantly.
    session.invalidate()
    playClick()
    pulse()
    setItems(shuffle(data))
    setChecked(false)
    setCelebrating(false)
    setWon(false)
    setModalDismissed(false)
    setActiveId(null)
  }

  return (
    <motion.div dir="rtl" animate={controls} className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col gap-4">
      <p className="text-center text-gray-500 dark:text-gray-400">{t('orderingInstruction')}</p>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-3">
            {items.map((item, idx) => (
              <SortableItem
                key={item.id}
                item={item}
                position={idx + 1}
                disabled={celebrating || won}
                status={checked ? (item.id === correctOrder[idx] ? 'correct' : 'wrong') : null}
              />
            ))}
          </div>
        </SortableContext>

        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
          {activeItem ? <DragOverlayItem item={activeItem} position={activeIndex + 1} /> : null}
        </DragOverlay>
      </DndContext>

      <div className="flex flex-col items-center gap-2.5 w-full mt-2">
        <motion.button
          whileTap={TAP_BOUNCE}
          whileHover={HOVER_BOUNCE}
          onClick={handleCheck}
          disabled={celebrating}
          className="w-full max-w-xs flex items-center justify-center gap-2 py-4 rounded-2xl bg-green-500 hover:bg-green-600 text-white font-extrabold text-lg transition-colors disabled:opacity-70"
        >
          <CheckCircle2 className="w-5 h-5" /> {t('orderingCheck')}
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
        <WinModal onRestart={handleRestart} onClose={() => setModalDismissed(true)} secondaryAction={secondaryAction} accentClass="bg-orange-500 hover:bg-orange-600" />
      )}
    </motion.div>
  )
}
