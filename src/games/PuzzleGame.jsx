import { useEffect, useState } from 'react'
import { DndContext, DragOverlay, useDraggable, useDroppable, PointerSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core'
import { motion } from 'framer-motion'
import { RotateCcw, ImageOff, Check, Loader2 } from 'lucide-react'
import WinModal from '../components/WinModal.jsx'
import { fireConfetti } from '../utils/confettiBurst.js'
import { shuffle } from '../utils/gameLogic.js'
import { TAP_BOUNCE, HOVER_BOUNCE, CORRECT_COLOR_TRANSITION, CORRECT_DELAY_MS } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, playCorrect, playCustomAudio } from '../utils/audioManager.js'
import { useRestartPulse } from '../hooks/useRestartPulse.js'
import { useTimerSession } from '../hooks/useTimerSession.js'
import { probeImage } from '../utils/media.js'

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
//
// The whole board is a SQUARE, and the picture is "cover"-fitted into it
// (centered, overflow cropped) — so a non-square photo is never stretched.
// Math, in units of ONE tile (T = board / GRID), for an image of ratio
// r = width/height:
//   displayed width  = GRID * max(1, r)   tiles
//   displayed height = GRID * max(1, 1/r) tiles
//   image offset inside the board (centered) = (GRID - displayed) / 2
// CSS background-position percentages are relative to (tile - image), so
// for the tile at (row, col):  p = offset_in_this_tile / (1 - displayed).
// For a square image this reduces to the familiar 0% / 50% / 100%.
function pieceBackground({ url, width, height }, row, col) {
  const ratio = width / height
  const dispW = GRID * Math.max(1, ratio)
  const dispH = GRID * Math.max(1, 1 / ratio)
  const offX = (GRID - dispW) / 2 - col
  const offY = (GRID - dispH) / 2 - row
  return {
    // JSON.stringify gives a correctly quoted/escaped CSS string, so file
    // names containing quotes, parentheses or spaces can't break out of url().
    backgroundImage: `url(${JSON.stringify(url)})`,
    backgroundSize: `${dispW * 100}% ${dispH * 100}%`,
    backgroundPosition: `${(offX / (1 - dispW)) * 100}% ${(offY / (1 - dispH)) * 100}%`,
    // Never omit this: background-image repeats by default, which at
    // a 300% background-size can visibly break the slice illusion.
    backgroundRepeat: 'no-repeat',
  }
}

function Piece({ pieceIndex, image }) {
  const row = Math.floor(pieceIndex / GRID)
  const col = pieceIndex % GRID
  return (
    <div
      className="absolute inset-0 rounded-lg pointer-events-none bg-gray-200 dark:bg-gray-600"
      style={pieceBackground(image, row, col)}
    />
  )
}

// The original tile, still sitting in its grid slot. While it's the one
// being dragged it just goes invisible (opacity-0, but still occupying
// its slot so the grid doesn't reflow) — the floating clone rendered in
// <DragOverlay> (see PuzzleDragOverlayPiece below) is what the player
// actually sees track the pointer/finger. This split is what makes the
// drag look smooth: a piece following its own `transform` here would be
// laid out inside `overflow: hidden`-free but still grid-constrained
// siblings and tended to visually "snap"/flash mid-drag instead of
// gliding — dnd-kit's overlay is a single portal element repositioned by
// one transform per frame, fully decoupled from the grid's own layout.
function DraggablePiece({ slotId, pieceIndex, image, correct, celebrating, disabled }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: slotId, disabled })

  return (
    <motion.div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      whileTap={!disabled ? TAP_BOUNCE : undefined}
      whileHover={!isDragging && !disabled ? HOVER_BOUNCE : undefined}
      animate={{ boxShadow: correct ? '0 0 0 4px rgb(74 222 128)' : '0 0 0 0px rgba(0,0,0,0)' }}
      transition={CORRECT_COLOR_TRANSITION}
      className={`absolute inset-0 rounded-lg touch-none shadow-sm transition-shadow ${
        disabled ? '' : 'cursor-grab active:cursor-grabbing'
      } ${isDragging ? 'opacity-0' : ''}`}
    >
      <Piece pieceIndex={pieceIndex} image={image} />
      {correct && !celebrating && (
        <span className="absolute top-1 right-1 z-10 bg-green-400 rounded-full p-0.5">
          <Check className="w-3 h-3 text-white" />
        </span>
      )}
    </motion.div>
  )
}

// The floating clone rendered inside <DragOverlay> — see the big comment
// on DraggablePiece above for why this is what actually visually follows
// the cursor/finger. `size` (measured from the real tile at drag-start,
// see handleDragStart) gives it the exact same pixel dimensions as the
// slot it came from, since DragOverlay renders in a portal outside the
// grid and has no `aspect-square`/grid-cell sizing of its own to inherit.
function PuzzleDragOverlayPiece({ pieceIndex, image, size }) {
  return (
    <div
      className="relative rounded-lg shadow-2xl ring-2 ring-white/80 scale-105 cursor-grabbing"
      style={{ width: size?.width, height: size?.height }}
    >
      <Piece pieceIndex={pieceIndex} image={image} />
    </div>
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
  // The picture is located BEFORE the board is drawn: probeImage() tries the
  // path exactly as written in lessons.js, then the same name with other
  // common extensions (.png/.jpg/.jpeg/.webp/... in both cases) — and never
  // accepts the HTML page a dev server/host returns for a missing file.
  // { status: 'loading' } | { status: 'ok', url, width, height } | { status: 'error', tried }
  const [image, setImage] = useState({ status: 'loading' })
  const [modalDismissed, setModalDismissed] = useState(false)
  // Which piece is currently being dragged, and its on-screen size at the
  // moment the drag started (dnd-kit's DragOverlay renders in a portal
  // outside the grid, so it needs to be told its size explicitly — see
  // PuzzleDragOverlayPiece above). null when nothing is being dragged.
  const [activePieceIndex, setActivePieceIndex] = useState(null)
  const [activeSize, setActiveSize] = useState(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  )

  // A Puzzle lesson has exactly one "item" (the puzzle itself), so its
  // own `introAudio` (if any — GUIDE.md) plays once, on mount.
  useEffect(() => {
    playCustomAudio(data?.introAudio)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!imageUrl) return undefined
    let cancelled = false
    setImage({ status: 'loading' })
    probeImage(imageUrl).then((result) => {
      if (cancelled) return
      if (result.ok) {
        setImage({ status: 'ok', url: result.url, width: result.width, height: result.height })
      } else {
        // eslint-disable-next-line no-console
        console.warn(`[PuzzleGame] No image found for "${imageUrl}". Tried: ${result.tried.join(', ')}`)
        setImage({ status: 'error', tried: result.tried })
      }
    })
    return () => {
      cancelled = true
    }
  }, [imageUrl])

  // Captures which piece is being dragged and its current rendered size,
  // so <DragOverlay>'s clone (PuzzleDragOverlayPiece) can be shown at the
  // exact same dimensions as the tile it was picked up from.
  function handleDragStart(event) {
    const slot = Number(event.active.id)
    setActivePieceIndex(positions[slot])
    const rect = event.active.rect.current.initial
    if (rect) setActiveSize({ width: rect.width, height: rect.height })
  }

  function clearActiveDrag() {
    setActivePieceIndex(null)
    setActiveSize(null)
  }

  function handleDragEnd(event) {
    clearActiveDrag()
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
          playCustomAudio(data?.successAudio)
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
    clearActiveDrag()
    playClick()
    pulse()
    setPositions(shuffledPositions())
    setWon(false)
    setCelebrating(false)
    setModalDismissed(false)
    playCustomAudio(data?.introAudio)
  }

  if (!imageUrl) {
    return <p className="text-center text-gray-400 py-16">{t('puzzleNoImage')}</p>
  }

  const interactionsDisabled = won || celebrating

  return (
    <motion.div animate={controls} className="max-w-md mx-auto p-4 sm:p-6 flex flex-col items-center gap-4">
      <p className="text-center text-gray-500 dark:text-gray-400">{t('puzzleInstruction')}</p>

      {image.status === 'loading' ? (
        <div className="w-full aspect-square rounded-2xl bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400">
          <Loader2 className="w-10 h-10 animate-spin" />
        </div>
      ) : image.status === 'error' ? (
        <div className="w-full aspect-square rounded-2xl bg-red-50 dark:bg-red-950/30 flex flex-col items-center justify-center gap-2 text-red-400 p-4">
          <ImageOff className="w-12 h-12" />
          <p className="font-bold text-center">{t('puzzleLoadError')}</p>
          {/* The path exactly as written in lessons.js — makes a typo or
              a file in the wrong folder obvious at a glance. */}
          <p dir="ltr" className="text-xs text-red-300 break-all text-center">{imageUrl}</p>
        </div>
      ) : (
        <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd} onDragCancel={clearActiveDrag}>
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
                  image={image}
                  correct={won || celebrating || pieceIndex === slot}
                  celebrating={celebrating}
                  disabled={interactionsDisabled}
                />
              </DroppableSlot>
            ))}
          </div>

          <DragOverlay dropAnimation={{ duration: 150, easing: 'ease-out' }}>
            {activePieceIndex !== null ? (
              <PuzzleDragOverlayPiece pieceIndex={activePieceIndex} image={image} size={activeSize} />
            ) : null}
          </DragOverlay>
        </DndContext>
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
