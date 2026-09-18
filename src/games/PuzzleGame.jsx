import { useState } from 'react'
import { DndContext, useDraggable, useDroppable, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { RotateCcw, ImageOff, Check } from 'lucide-react'
import WinModal from '../components/WinModal.jsx'
import { fireConfetti } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE, CORRECT_COLOR_TRANSITION, CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'

// Free-swap puzzle: every piece is always visible (no empty slot). Drag
// any piece onto any other piece to swap their positions — no sliding
// restriction. Any shuffle is solvable by definition since any two pieces
// can be swapped at any time.

const GRID = 3
const TOTAL = GRID * GRID

function shuffledPositions() {
  // A fully random shuffle; re-roll once in the rare case it comes out
  // already solved, so there's always something to do.
  let positions = shuffle(Array.from({ length: TOTAL }, (_, i) => i))
  if (positions.every((p, i) => p === i)) {
    positions = shuffle(positions)
  }
  return positions
}

// Renders one 1/3 x 1/3 slice of the source image. Deliberately uses
// `position: absolute; inset: 0` rather than w-full/h-full — the latter
// depends on a percentage-height being resolvable through every ancestor
// in the chain (slot → draggable wrapper → this div), and if any link in
// that chain doesn't resolve to a definite height, the piece silently
// collapses to zero height and the tile renders blank. Absolute
// positioning against a `position: relative` parent (see DraggablePiece)
// sidesteps that entirely — it always fills its parent's actual box.
function Piece({ pieceIndex, imageUrl }) {
  const row = Math.floor(pieceIndex / GRID)
  const col = pieceIndex % GRID
  return (
    <div
      className="absolute inset-0 rounded-lg pointer-events-none bg-gray-200 dark:bg-gray-600"
      style={{
        backgroundImage: `url("${imageUrl}")`,
        backgroundSize: `${GRID * 100}% ${GRID * 100}%`,
        backgroundPosition: `${(col / (GRID - 1)) * 100}% ${(row / (GRID - 1)) * 100}%`,
        // Never omit this: background-image repeats by default, which at
        // a 300% background-size can visibly break the slice illusion.
        backgroundRepeat: 'no-repeat',
      }}
    />
  )
}

function DraggablePiece({ slotId, pieceIndex, imageUrl, correct, celebrating, disabled }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: slotId, disabled })
  const style = {
    zIndex: isDragging ? 999 : 1,
    // Explicit, very high z-index while dragging so the piece always
    // renders above its siblings instead of appearing to go "under" them
    // (also see DroppableSlot below — it deliberately has no
    // overflow-hidden, which was the other half of that bug: a piece
    // translated outside its own cell was getting visually cut off by
    // its parent slot before z-index even mattered).
    ...(transform && { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }),
  }

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      whileTap={!disabled ? TAP_BOUNCE : undefined}
      whileHover={!isDragging && !disabled ? HOVER_BOUNCE : undefined}
      animate={{ boxShadow: correct ? '0 0 0 4px rgb(74 222 128)' : '0 0 0 0px rgba(0,0,0,0)' }}
      transition={CORRECT_COLOR_TRANSITION}
      className={`absolute inset-0 rounded-lg touch-none transition-shadow ${
        disabled ? '' : 'cursor-grab active:cursor-grabbing'
      } ${isDragging ? 'opacity-90 shadow-2xl scale-105' : 'shadow-sm'}`}
    >
      <Piece pieceIndex={pieceIndex} imageUrl={imageUrl} />
      {correct && !celebrating && (
        <span className="absolute top-1 right-1 z-10 bg-green-400 rounded-full p-0.5">
          <Check className="w-3 h-3 text-white" />
        </span>
      )}
    </motion.div>
  )
}

function DroppableSlot({ slotId, disabled, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: slotId, disabled })
  return (
    // `relative` so the absolutely-positioned piece inside sizes against
    // THIS box. No overflow-hidden here on purpose — see the z-index
    // comment above.
    <div
      ref={setNodeRef}
      className={`relative aspect-square rounded-lg bg-gray-100 dark:bg-gray-700 transition ${
        isOver ? 'ring-4 ring-violet-400 scale-105' : ''
      }`}
    >
      {children}
    </div>
  )
}

// data: { imageUrl } — see src/data/lessons.js
export default function PuzzleGame({ data, onComplete, secondaryAction }) {
  const { t } = useTranslation()
  const { controls, pulse } = useRestartPulse()
  const session = useTimerSession()
  const imageUrl = data?.imageUrl
  const [positions, setPositions] = useState(shuffledPositions) // positions[slot] = pieceIndex
  // 'celebrating': the puzzle was just fully solved and is mid-way through
  // the gradual green highlight on every piece — SFX/confetti/WinModal are
  // held until that finishes (see CORRECT_DELAY_MS).
  const [celebrating, setCelebrating] = useState(false)
  const [won, setWon] = useState(false)
  const [imgError, setImgError] = useState(false)
  const [modalDismissed, setModalDismissed] = useState(false)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id || won || celebrating) return
    const fromSlot = Number(active.id)
    const toSlot = Number(over.id)
    setPositions((prev) => {
      const next = [...prev]
      ;[next[fromSlot], next[toSlot]] = [next[toSlot], next[fromSlot]]
      if (next.every((p, i) => p === i)) {
        // Solved: gradual green highlight on every piece FIRST, held for
        // CORRECT_DELAY_MS, then the SFX + confetti + win modal.
        setCelebrating(true)
        session.setTimeoutSafe(() => {
          setCelebrating(false)
          setWon(true)
          onComplete?.()
          playCorrect()
          fireConfetti()
        }, CORRECT_DELAY_MS)
      }
      return next
    })
  }

  function handleRestart() {
    // Cancel any pending win-transition timer from the PREVIOUS attempt
    // FIRST — otherwise it could fire after this reset and mark the new
    // shuffle "won" instantly.
    session.invalidate()
    playClick()
    pulse()
    setPositions(shuffledPositions())
    setWon(false)
    setCelebrating(false)
    setModalDismissed(false)
  }

  if (!imageUrl) {
    return <p className="text-center text-gray-400 py-16">{t('puzzleNoImage')}</p>
  }

  const interactionsDisabled = won || celebrating

  return (
    <motion.div animate={controls} className="max-w-md mx-auto p-4 sm:p-6 flex flex-col items-center gap-4">
      <p className="text-center text-gray-500 dark:text-gray-400">{t('puzzleInstruction')}</p>

      {imgError ? (
        <div className="w-full aspect-square rounded-2xl bg-red-50 dark:bg-red-950/30 flex flex-col items-center justify-center gap-2 text-red-400">
          <ImageOff className="w-12 h-12" />
          <p className="font-bold">{t('puzzleLoadError')}</p>
        </div>
      ) : (
        <>
          {/* Hidden probe image so we can detect a broken URL up front —
              a real <img> tag fires onError reliably; CSS background-image
              has no equivalent, so we can't detect a bad URL from the
              tiles' own backgrounds alone. */}
          <img src={imageUrl} alt="" className="hidden" onError={() => setImgError(true)} />
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            {/* dir="ltr" is forced here regardless of the page's overall
                RTL layout — otherwise CSS Grid's auto-placement starts
                from the inline-start side (the right, under RTL), which
                visually mirrors the puzzle's columns and makes swaps look
                like they land in the wrong spot. The puzzle image itself
                has no notion of "reading direction", so it must always
                lay out strictly left-to-right. */}
            <div
              dir="ltr"
              className="grid grid-cols-3 gap-1.5 bg-gray-200 dark:bg-gray-900 p-1.5 rounded-2xl shadow-md aspect-square w-full"
            >
              {positions.map((pieceIndex, slot) => (
                <DroppableSlot key={slot} slotId={String(slot)} disabled={interactionsDisabled}>
                  <DraggablePiece
                    slotId={String(slot)}
                    pieceIndex={pieceIndex}
                    imageUrl={imageUrl}
                    correct={won || celebrating || pieceIndex === slot}
                    celebrating={celebrating}
                    disabled={interactionsDisabled}
                  />
                </DroppableSlot>
              ))}
            </div>
          </DndContext>
        </>
      )}

      <motion.button
        whileTap={TAP_BOUNCE}
        whileHover={HOVER_BOUNCE}
        onClick={handleRestart}
        className="flex items-center gap-2 px-6 py-3 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-200 font-bold hover:bg-gray-200 dark:hover:bg-gray-700 transition"
      >
        <RotateCcw className="w-4 h-4" /> {t('puzzleReshuffle')}
      </motion.button>

      {won && !modalDismissed && (
        <WinModal onRestart={handleRestart} onClose={() => setModalDismissed(true)} secondaryAction={secondaryAction} accentClass="bg-violet-500 hover:bg-violet-600" />
      )}
    </motion.div>
  )
}
