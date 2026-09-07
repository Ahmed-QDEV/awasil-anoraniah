// Small, purpose-built visual marks for the animated-background picker in
// Sidebar.jsx (item B.5 / the "positive icons only" follow-up) — each
// accepts the same `className` prop a lucide-react icon would (e.g.
// "w-4 h-4"), so they drop into the same `<OptIcon className="w-4 h-4" />`
// call site as a real icon component, with no special-casing needed at
// the call site.

// "Particles" option — several outlined bubbles/circles of different
// sizes. No "bubbles" icon exists in the installed lucide-react version,
// so this is a small local SVG built to the same spec instead of gambling
// on an icon name that may not exist.
export function BubblesIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="14" r="5.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="16.5" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17" cy="17" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

// "Geometric Shapes" option — a neutral circle/triangle/square combo, so
// the icon itself communicates "shapes" generically rather than picking
// just one shape.
export function ShapesComboIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="7" cy="7.5" r="3.4" stroke="currentColor" strokeWidth="1.6" />
      <rect x="13" y="4" width="7" height="7" rx="1.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 20L4 12.5h9L8.5 20z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="17" cy="17" r="3.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  )
}

// "Floating Arabic Letters" option — the Arabic letter ع itself, rendered
// directly rather than via any library icon, exactly as requested.
export function ArabicLetterMark({ className }) {
  return (
    <span className={`${className || ''} flex items-center justify-center font-noto-naskh font-black leading-none`}>
      <span style={{ fontSize: '1.35em' }}>ع</span>
    </span>
  )
}
