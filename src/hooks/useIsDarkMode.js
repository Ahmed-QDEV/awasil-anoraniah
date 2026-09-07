import { useEffect, useState } from 'react'

// Games need to know the CURRENT dark-mode state in plain JS (not just
// via Tailwind's `dark:` classes) whenever they animate a card's
// background color through framer-motion's `animate` prop — an inline
// style set that way always wins over a `dark:bg-*` Tailwind class, so a
// hardcoded light color there stays wrong even in dark mode. Dark mode
// itself is toggled by useTheme.js adding/removing the `dark` class on
// <html> — this hook just watches that class directly via a
// MutationObserver, so it stays in sync without needing dark-mode state
// prop-drilled all the way down into every game component.
export function useIsDarkMode() {
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'))

  useEffect(() => {
    const target = document.documentElement
    const update = () => setIsDark(target.classList.contains('dark'))
    update()
    const observer = new MutationObserver(update)
    observer.observe(target, { attributes: true, attributeFilter: ['class'] })
    return () => observer.disconnect()
  }, [])

  return isDark
}
