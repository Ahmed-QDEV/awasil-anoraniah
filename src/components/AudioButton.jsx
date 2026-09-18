import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Volume2, Loader2, VolumeX } from 'lucide-react'
import { TAP_BOUNCE } from '../utils/motionPresets.js'

// Maps a file extension to an explicit MIME type for the <source> tag
// below. Without this, the browser has to guess the type from the URL
// alone (or a server-sent Content-Type header, which a static host may
// get wrong) — for most common formats guessing works fine, but Opus is
// exactly the case where it doesn't: a bare `.opus` file is Ogg-Opus
// audio, and some browsers only recognize it reliably when the container
// is spelled out explicitly (`audio/ogg; codecs=opus`) rather than left
// to be inferred from the extension.
function guessAudioType(src) {
  const ext = src.split('?')[0].split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'mp3':
      return 'audio/mpeg'
    case 'wav':
      return 'audio/wav'
    case 'ogg':
      return 'audio/ogg'
    case 'opus':
      return 'audio/ogg; codecs=opus'
    case 'm4a':
      return 'audio/mp4'
    default:
      return undefined
  }
}

// A simple round "play" button that plays `src` on click — replaces the
// native <audio controls> player everywhere (scrubber/timestamp UI isn't
// useful for short sound-effect-length clips in a kids' game, and doesn't
// match the app's visual style or RTL layout).
export default function AudioButton({ src, size = 'md', className = '' }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)

  function handleClick(e) {
    e.stopPropagation()
    if (failed) return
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
        whileTap={!failed ? TAP_BOUNCE : undefined}
        onClick={handleClick}
        disabled={failed}
        className={`${sizeClass} rounded-full text-white flex items-center justify-center shadow-md transition-colors shrink-0 ${
          failed ? 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed' : 'bg-orange-500 hover:bg-orange-600'
        } ${className}`}
        aria-label="تشغيل الصوت"
        title={failed ? 'تعذّر تشغيل هذا الملف الصوتي' : undefined}
      >
        {failed ? (
          <VolumeX className={iconClass} />
        ) : playing ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <Volume2 className={iconClass} />
        )}
      </motion.button>
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
      >
        {/* An explicit <source type="..."> (built from the file
            extension — see guessAudioType above) rather than a bare
            `src` attribute directly on <audio>: this is what makes
            .opus files load reliably everywhere instead of depending on
            the browser correctly inferring the container/codec on its
            own from the URL. */}
        <source src={src} type={guessAudioType(src)} />
      </audio>
    </>
  )
}
