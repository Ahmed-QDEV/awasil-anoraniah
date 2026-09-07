import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Volume2, VolumeX } from 'lucide-react'
import { isMuted, toggleMuted, subscribeMuted, playClick } from '../utils/audioManager.js'
import { useTranslation } from '../i18n/I18nContext.jsx'

// Global mute/unmute toggle — lives in the Header so it's reachable on
// every screen (lesson list AND mid-game). Reflects audioManager's shared
// mute state (see subscribeMuted) rather than owning its own, so toggling
// it from anywhere stays in sync everywhere.
export default function MuteButton() {
  const { t } = useTranslation()
  const [muted, setMutedState] = useState(isMuted)

  useEffect(() => subscribeMuted(setMutedState), [])

  function handleClick() {
    // Toggle first so a click that's un-muting also gets to hear itself.
    const wasMuted = muted
    toggleMuted()
    if (wasMuted) playClick()
  }

  return (
    <motion.button
      whileTap={{ scale: 0.85 }}
      onClick={handleClick}
      className="p-2.5 rounded-full bg-white dark:bg-gray-800 shadow text-gray-500 dark:text-gray-300"
      title={muted ? t('unmute') : t('mute')}
      aria-label={muted ? t('unmute') : t('mute')}
    >
      {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
    </motion.button>
  )
}
