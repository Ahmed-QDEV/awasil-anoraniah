import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronDown } from 'lucide-react'
import { playClick } from '../utils/audioManager.js'

// A themed, accessible, GENERIC replacement for a native <select> — used
// for both the category filter (LessonList.jsx) and the language picker
// (Sidebar.jsx) so both share one implementation rather than duplicating
// this logic. The browser's own square/native dropdown couldn't be
// reliably re-skinned to match the app's rounded, playful design (and
// looks completely different across browsers/OSes). Implements the
// WAI-ARIA "listbox" pattern by hand: a combobox-role trigger button + a
// listbox popup, full keyboard support (Arrow Up/Down, Home/End,
// Enter/Space, Escape), and click-outside to close. Works identically
// under RTL and LTR since it's built from plain flexbox with no
// hardcoded left/right — the browser mirrors it via <html dir>, same as
// the rest of the app.
//
// items: array of { value, label } — the caller builds this (e.g.
// LessonList prepends an "all categories" entry; Sidebar passes the 5
// language entries directly). This component never alters the values,
// only displays the labels, optionally via `renderLabel`.
// idPrefix: must be unique per Select instance rendered on the same page
// at once, so their generated element ids (for aria-controls etc.) don't collide.
export default function Select({ value, onChange, items, renderLabel, idPrefix = 'select' }) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const containerRef = useRef(null)
  const listRef = useRef(null)
  const triggerRef = useRef(null)

  const selectedIndex = Math.max(0, items.findIndex((i) => i.value === value))

  // Re-sync the keyboard-active option to whatever is actually selected
  // every time the popup opens, so Arrow keys pick up from the current
  // selection rather than always starting at the top.
  useEffect(() => {
    if (open) {
      setActiveIndex(selectedIndex)
      // Focus the listbox itself (not an individual option) — matches
      // the standard combobox/listbox keyboard pattern, where arrow keys
      // move a visual "active" highlight while focus stays on the list.
      requestAnimationFrame(() => listRef.current?.focus())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    function handlePointerDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
    }
  }, [])

  function commit(index) {
    const item = items[index]
    if (!item) return
    if (item.value !== value) {
      playClick()
      onChange(item.value)
    }
    setOpen(false)
    triggerRef.current?.focus()
  }

  function handleTriggerKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setOpen(true)
    }
  }

  function handleListKeyDown(e) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((i) => Math.min(items.length - 1, i + 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((i) => Math.max(0, i - 1))
        break
      case 'Home':
        e.preventDefault()
        setActiveIndex(0)
        break
      case 'End':
        e.preventDefault()
        setActiveIndex(items.length - 1)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        commit(activeIndex)
        break
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        break
    }
  }

  const selectedLabel = items[selectedIndex]?.label

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${idPrefix}-listbox`}
        onClick={() => {
          playClick()
          setOpen((o) => !o)
        }}
        onKeyDown={handleTriggerKeyDown}
        className="flex items-center gap-2 pl-3.5 pr-4 py-2.5 rounded-xl border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-100 font-bold text-sm outline-none focus-visible:border-candy-purple transition min-w-[11rem] justify-between shadow-sm"
      >
        <ChevronDown className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
        <span className="truncate">{selectedLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={`${idPrefix}-listbox`}
            ref={listRef}
            role="listbox"
            tabIndex={-1}
            aria-activedescendant={items[activeIndex] ? `${idPrefix}-option-${activeIndex}` : undefined}
            onKeyDown={handleListKeyDown}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute z-30 mt-2 max-h-72 w-max min-w-full overflow-y-auto rounded-2xl border-2 border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 shadow-xl p-1.5 outline-none"
          >
            {items.map((item, i) => {
              const selected = item.value === value
              const active = i === activeIndex
              return (
                <li
                  key={item.value}
                  id={`${idPrefix}-option-${i}`}
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(i)}
                  onClick={() => commit(i)}
                  className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer font-bold text-sm transition whitespace-nowrap ${
                    active
                      ? 'bg-candy-purple/10 text-candy-purple dark:text-purple-300'
                      : 'text-gray-600 dark:text-gray-300'
                  }`}
                >
                  <span className="truncate">{renderLabel ? renderLabel(item.value, item.label) : item.label}</span>
                  {selected && <Check className="w-4 h-4 shrink-0 text-candy-purple dark:text-purple-300" />}
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
