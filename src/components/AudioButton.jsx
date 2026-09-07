import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Volume2, Loader2 } from 'lucide-react'
import { TAP_BOUNCE } from '../utils/motionPresets.js'

// A simple round "play" button that plays `src` on click — replaces the
// native <audio controls> player everywhere (scrubber/timestamp UI isn't
// useful for short sound-effect-length clips in a kids' game, and doesn't
// match the app's visual style or RTL layout).
export default function AudioButton({ src, size = 'md', className = '' }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  function handleClick(e) {
    e.stopPropagation()
    const audio = audioRef.current
    if (!audio) return
    audio.currentTime = 0
    audio.play().catch(() => {
      /* Autoplay can be blocked before first user gesture — safe to ignore,
         this IS a user gesture (a click) so it should normally succeed. */
    })
  }

  const sizeClass = size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-10 h-10' : 'w-12 h-12'
  const iconClass = size === 'lg' ? 'w-7 h-7' : size === 'sm' ? 'w-4 h-4' : 'w-5 h-5'

  return (
    <>
      <motion.button
        type="button"
        whileTap={TAP_BOUNCE}
        onClick={handleClick}
        className={`${sizeClass} rounded-full bg-orange-500 hover:bg-orange-600 text-white flex items-center justify-center shadow-md transition-colors shrink-0 ${className}`}
        aria-label="تشغيل الصوت"
      >
        {playing ? <Loader2 className={`${iconClass} animate-spin`} /> : <Volume2 className={iconClass} />}
      </motion.button>
      <audio
        ref={audioRef}
        src={src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
      />
    </>
  )
}
