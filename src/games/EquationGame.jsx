import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, useDraggable, useDroppable, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { RotateCcw, ImageOff } from 'lucide-react'
import WinModal from '../components/WinModal.jsx'
import AudioButton from '../components/AudioButton.jsx'
import { fireConfetti, miniConfettiBurst } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import {
  TAP_BOUNCE,
  HOVER_BOUNCE,
  WRONG_SHAKE_ANIMATE,
  WRONG_SHAKE_TRANSITION,
  CORRECT_COLOR_TRANSITION,
  CORRECT_DELAY_MS,
} from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playWrong, playCustomAudio } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useIsDarkMode } from '../hooks/useIsDarkMode.js'
import { cardBg } from '../utils/cardFeedbackColors.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import SmartImage from '../components/SmartImage.jsx'

const SLOT_IDS = ['part1', 'part2', 'result']

function buildTiles(equation) {
  return shuffle(SLOT_IDS.map((slotId) => ({ id: slotId, correctSlot: slotId, ...equation[slotId] })))
}

function AtomContent({ atom }) {
  const [failed, setFailed] = useState(false)
  if (atom.type === 'audio') {
    return <AudioButton src={atom.content} size="sm" />
  }
  if (atom.type === 'image') {
    return failed ? (
      <ImageOff className="w-5 h-5 sm:w-6 sm:h-6 text-gray-300" />
    ) : (
      <SmartImage
        src={atom.content}
        alt=""
        className="max-h-10 sm:max-h-14 max-w-[3.5rem] sm:max-w-[5rem] object-contain"
        onFailed={() => setFailed(true)}
      />
    )
  }
  return (
    <span className="font-extrabold text-gray-800 dark:text-gray-100 text-3xl sm:text-5xl">{atom.content}</span>
  )
}

// Tiles are both draggable AND clickable — clicking moves it to the first
// empty slot (or back to the pool if it's already placed); dragging works
// the same as before. Both paths go through the same onActivate handler.
function Tile({ tile, wrongFlash, celebrating, disabled, onActivate }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: tile.id, disabled })
  const isDark = useIsDarkMode()

  return (
    <motion.div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        // A drag that ends up being just a tap fires both a pointerup and
        // a click — dnd-kit's activation distance already filters out
        // real drags, so a click here always means "tap to move".
        e.stopPropagation()
        if (!disabled) onActivate(tile.id)
      }}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled) {
          e.preventDefault()
          onActivate(tile.id)
        }
      }}
      whileTap={!disabled ? TAP_BOUNCE : undefined}
      whileHover={!isDragging && !disabled ? HOVER_BOUNCE : undefined}
      animate={{
        x: wrongFlash ? WRONG_SHAKE_ANIMATE.x : 0,
        backgroundColor: wrongFlash ? cardBg('wrong', isDark) : celebrating ? cardBg('correct', isDark) : cardBg('idle', isDark),
      }}
      transition={wrongFlash ? WRONG_SHAKE_TRANSITION : CORRECT_COLOR_TRANSITION}
      className={`min-w-[4.5rem] sm:min-w-[6.5rem] h-20 sm:h-28 px-2 sm:px-3 rounded-2xl shadow-md flex items-center justify-center touch-none border-2 shrink-0 dark:bg-gray-800 ${
        disabled ? '' : 'cursor-pointer'
      } ${isDragging ? 'opacity-0' : ''} ${
        wrongFlash
          ? 'border-red-300 dark:border-red-700'
          : celebrating
            ? 'border-green-300 dark:border-green-700'
            : 'border-gray-200 dark:border-gray-600'
      }`}
    >
      <AtomContent atom={tile} />
    </motion.div>
  )
}

// The floating clone rendered inside <DragOverlay> — see the identical
// comment in GroupSortingGame.jsx/OrderingGame.jsx: a portal element
// dnd-kit repositions every frame, fully decoupled from the equation's
// own flex layout, which is what makes it track the mouse/finger smoothly
// instead of jittering as slots/pool reflow around the original tile.
function DragOverlayTile({ tile }) {
  return (
    <div className="min-w-[4.5rem] sm:min-w-[6.5rem] h-20 sm:h-28 px-2 sm:px-3 rounded-2xl shadow-xl flex items-center justify-center border-2 shrink-0 bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 cursor-grabbing scale-105">
      <AtomContent atom={tile} />
    </div>
  )
}

function EquationSlot({ slotId, tile, solved, wrongFlash, celebrating, disabled, onActivate }) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId, disabled })
  return (
    <div
      ref={setNodeRef}
      className={`min-w-[4.5rem] sm:min-w-[6.5rem] h-20 sm:h-28 px-2 sm:px-3 rounded-2xl border-4 border-dashed flex items-center justify-center transition-all shrink-0 ${
        solved
          ? 'border-green-400 bg-green-50 dark:bg-green-950/40 border-solid'
          : wrongFlash
            ? 'border-red-400 bg-red-50 dark:bg-red-950/40'
            : isOver
              ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-950/40'
              : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50'
      }`}
    >
      {tile ? (
        <Tile tile={tile} wrongFlash={wrongFlash} celebrating={celebrating} disabled={disabled} onActivate={onActivate} />
      ) : (
        <span className="text-gray-300 dark:text-gray-600 text-3xl sm:text-5xl">؟</span>
      )}
    </div>
  )
}

function PoolZone({ tiles, wrongFlash, celebrating, disabled, onActivate }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'pool', disabled })
  return (
    <div
      ref={setNodeRef}
      className={`min-h-[5.5rem] w-full rounded-3xl p-4 border-4 border-dashed transition ${
        isOver ? 'border-indigo-300 bg-indigo-50 dark:bg-indigo-950/30' : 'border-gray-100 dark:border-gray-800'
      }`}
    >
      <div className="flex flex-wrap gap-3 justify-center">
        {tiles.map((tile) => (
          <Tile key={tile.id} tile={tile} wrongFlash={wrongFlash} celebrating={celebrating} disabled={disabled} onActivate={onActivate} />
        ))}
      </div>
    </div>
  )
}

// data: array of { id, part1: atom, part2: atom, result: atom } — see
// src/data/lessons.js. Played one equation at a time: move the 3 shuffled
// tiles (part1/part2/result) into their matching slots — by tap OR drag —
// to complete it.
export default function EquationGame({ data: equations, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const [index, setIndex] = useState(0)
  const [tiles, setTiles] = useState(() => buildTiles(equations[0]))
  const [placement, setPlacement] = useState({}) // tileId -> slotId (absent = still in pool)
  const [solved, setSolved] = useState(false)
  const [wrongFlash, setWrongFlash] = useState(false)
  // Mid-way through the gradual green transition after a correct
  // placement — locked, SFX/confetti/next question held until it ends.
  const [celebrating, setCelebrating] = useState(false)
  const [finished, setFinished] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)
  const [activeId, setActiveId] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  // Equation 1's own `introAudio` (if any — GUIDE.md), on first mount
  // only. Every later equation (goNext(), and a restart back to
  // equation 1 in handleRestart()) plays its own introAudio via an
  // explicit call right there instead of an [index]-keyed effect — an
  // effect wouldn't re-fire on a restart landing back on the SAME index
  // (0), since React skips effects whose dependency didn't actually
  // change between renders.
  useEffect(() => {
    playCustomAudio(equations[0]?.introAudio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function tileInSlot(slotId) {
    const tileId = Object.keys(placement).find((id) => placement[id] === slotId)
    return tiles.find((t) => t.id === tileId) || null
  }

  function poolTiles() {
    return tiles.filter((t) => !SLOT_IDS.includes(placement[t.id]))
  }

  function goNext() {
    if (index + 1 >= equations.length) {
      setFinished(true)
      fireConfetti()
      onComplete?.()
    } else {
      const next = index + 1
      setIndex(next)
      setTiles(buildTiles(equations[next]))
      setPlacement({})
      setSolved(false)
      setWrongFlash(false)
      setCelebrating(false)
      playCustomAudio(equations[next].introAudio)
    }
  }

  // The single source of truth for "did placing/moving a tile just solve
  // it?" — called after every move, whether by drag or by tap. Auto-wins
  // the INSTANT all 3 slots are correctly filled (no need to press
  // "تحقق"); the button below re-runs this same check on demand for kids
  // who prefer an explicit confirm step.
  function evaluate(placementMap) {
    const filledCount = Object.values(placementMap).filter((v) => SLOT_IDS.includes(v)).length
    if (filledCount < SLOT_IDS.length) return // not all 3 slots occupied yet

    const allCorrect = tiles.every((t) => placementMap[t.id] === t.correctSlot)
    if (allCorrect) {
      // Correct: gradual green transition FIRST, held for CORRECT_DELAY_MS,
      // and only then the SFX + confetti + advance.
      setSolved(true)
      setCelebrating(true)
      session.setTimeoutSafe(() => {
        playCorrect()
        playCustomAudio(equations[index]?.successAudio)
        miniConfettiBurst()
        goNext()
      }, CORRECT_DELAY_MS)
    } else {
      // Auto-return on wrong: flash red + shake + SFX immediately, then
      // bounce every placed tile back to the pool so the child can retry.
      playWrong()
      setWrongFlash(true)
      session.setTimeoutSafe(() => {
        setPlacement({})
        setWrongFlash(false)
      }, 800)
    }
  }

  // Shared by both drag-end and tap-to-move — moving tile `tileId` into
  // `targetSlotId`. No-stacking: if another tile already occupies that
  // slot, it's evicted back to the pool first.
  function movePiece(tileId, targetSlotId) {
    if (solved || wrongFlash || celebrating) return
    setPlacement((prev) => {
      const next = { ...prev }
      if (SLOT_IDS.includes(targetSlotId)) {
        const occupantId = Object.keys(next).find((id) => next[id] === targetSlotId && id !== tileId)
        if (occupantId) delete next[occupantId]
      }
      next[tileId] = targetSlotId
      evaluate(next)
      return next
    })
  }

  function handleDragStart(event) {
    setActiveId(event.active.id)
  }

  function handleDragEnd(event) {
    const { active, over } = event
    setActiveId(null)
    if (!over) return
    movePiece(active.id, over.id)
  }

  function handleDragCancel() {
    setActiveId(null)
  }

  const activeTile = activeId ? tiles.find((t) => t.id === activeId) : null

  // Click-to-move: tapping a pool tile sends it to the first empty slot;
  // tapping a tile that's already in a slot sends it back to the pool.
  function handleTileActivate(tileId) {
    if (solved || wrongFlash || celebrating) return
    playClick()
    const currentSlot = placement[tileId]
    if (SLOT_IDS.includes(currentSlot)) {
      movePiece(tileId, 'pool')
      return
    }
    const emptySlot = SLOT_IDS.find((slotId) => !tileInSlot(slotId))
    if (emptySlot) movePiece(tileId, emptySlot)
  }

  function handleRestart() {
    // Cancel any pending correct/wrong-transition timer from the
    // PREVIOUS attempt FIRST — otherwise a stale callback could fire
    // after this reset and advance/replay the win effect incorrectly.
    session.invalidate()
    playClick()
    pulse()
    setIndex(0)
    setTiles(buildTiles(equations[0]))
    setPlacement({})
    setSolved(false)
    setWrongFlash(false)
    setCelebrating(false)
    setFinished(false)
    setModalDismissed(false)
    setActiveId(null)
    playCustomAudio(equations[0]?.introAudio)
  }

  const interactionsDisabled = solved || wrongFlash || celebrating

  return (
    // overflow-visible + no max-h anywhere: the game must be free to grow
    // vertically as the equation/tiles need — no scroll container clipping.
    <motion.div
      dir="rtl"
      animate={controls}
      className="max-w-2xl mx-auto p-4 sm:p-6 flex flex-col items-center gap-6 overflow-visible"
    >
      <p className="text-gray-400 dark:text-gray-500 text-sm font-bold">{t('equationInstruction')}</p>
      <p className="text-gray-400 dark:text-gray-500 font-bold">
        {t('question')} {index + 1} {t('of')} {equations.length}
      </p>

      <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={handleDragCancel}>
        {/* flex-nowrap + overflow-x-auto: the equation must always stay on
            one line, never wrap — tiles/slots shrink at the sm: breakpoint
            instead, with horizontal scroll as a last-resort safety net on
            extremely narrow screens. */}
        <div className="w-full overflow-x-auto">
          <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:gap-3 min-w-min mx-auto">
            <EquationSlot slotId="part1" tile={tileInSlot('part1')} solved={solved} wrongFlash={wrongFlash} celebrating={celebrating} disabled={interactionsDisabled} onActivate={handleTileActivate} />
            <span className="text-4xl sm:text-6xl font-black text-gray-300 dark:text-gray-600 shrink-0">+</span>
            <EquationSlot slotId="part2" tile={tileInSlot('part2')} solved={solved} wrongFlash={wrongFlash} celebrating={celebrating} disabled={interactionsDisabled} onActivate={handleTileActivate} />
            <span className="text-4xl sm:text-6xl font-black text-gray-300 dark:text-gray-600 shrink-0">=</span>
            <EquationSlot slotId="result" tile={tileInSlot('result')} solved={solved} wrongFlash={wrongFlash} celebrating={celebrating} disabled={interactionsDisabled} onActivate={handleTileActivate} />
          </div>
        </div>

        {/* Pool of tiles not yet placed — droppable too, so a wrongly
            placed tile can be dragged back out (or tapped back out). */}
        <PoolZone tiles={poolTiles()} wrongFlash={wrongFlash} celebrating={celebrating} disabled={interactionsDisabled} onActivate={handleTileActivate} />

        <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
          {activeTile ? <DragOverlayTile tile={activeTile} /> : null}
        </DragOverlay>
      </DndContext>

      {/* The Check button was deliberately removed (item D.9) — this
          game already fully auto-validates the instant all 3 slots are
          filled (see evaluate(), called from movePiece on every drag AND
          every tap), so a manual "تحقق" press added no value here, unlike
          Ordering/GroupSorting where it stays. Restart is the only
          control left. */}
      <motion.button
        whileTap={TAP_BOUNCE}
        whileHover={HOVER_BOUNCE}
        onClick={handleRestart}
        className="flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" /> {t('restart')}
      </motion.button>

      {finished && !modalDismissed && (
        <WinModal
          subtitle={t('equationWinSubtitle', { count: equations.length })}
          onRestart={handleRestart}
          onClose={() => setModalDismissed(true)}
          secondaryAction={secondaryAction}
          accentClass="bg-indigo-500 hover:bg-indigo-600"
        />
      )}
    </motion.div>
  )
}
