import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Volume2, Loader2, VolumeX } from 'lucide-react'
import { TAP_BOUNCE } from '../utils/motionPresets.js'
import { resolveAudioSrc } from '../utils/media.js'

// Human-readable form of the native MediaError codes, purely for the
// console diagnostics below.
function describeMediaError(mediaError) {
  if (!mediaError) return 'unknown (no MediaError object)'
  switch (mediaError.code) {
    case 1:
      return 'MEDIA_ERR_ABORTED — loading was aborted'
    case 2:
      return 'MEDIA_ERR_NETWORK — a network error occurred while fetching the file'
    case 3:
      return 'MEDIA_ERR_DECODE — the file was fetched but could not be decoded (corrupt, or not really audio)'
    case 4:
      return 'MEDIA_ERR_SRC_NOT_SUPPORTED — the browser does not support this format, or the server did not return an audio file'
    default:
      return `unrecognized code ${mediaError.code}`
  }
}

// A simple round "play" button that plays `src` on click — replaces the
// native <audio controls> player everywhere (scrubber/timestamp UI isn't
// useful for short sound-effect-length clips in a kids' game, and doesn't
// match the app's visual style or RTL layout).
//
// HOW THE FILE IS FOUND: before anything is played, `resolveAudioSrc`
// (utils/media.js) checks what the server REALLY returns for the path —
// and, if it isn't a real audio file, tries the same name with the other
// common audio extensions (.mp3/.opus/.ogg/.m4a/.wav/...). This matters
// because a missing file is NOT a 404 here: the dev server and Cloudflare
// Pages both answer with index.html + status 200, which the <audio>
// element can only report as an undecodable file. Resolving happens on
// mount (not on click) so play() still runs synchronously inside the
// click's user gesture — mobile Safari refuses play() after an `await`.
//
// No `type` attribute is set on purpose: the browser sniffs the real
// container itself, which avoids the false "not supported" rejections a
// wrong hint (especially for .opus) can cause.
export default function AudioButton({ src, size = 'md', className = '' }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  // undefined = still resolving; string = the URL actually found.
  const [resolvedSrc, setResolvedSrc] = useState(undefined)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setPlaying(false)
    setResolvedSrc(undefined)
    resolveAudioSrc(src).then((url) => {
      if (cancelled) return
      if (url) {
        setResolvedSrc(url)
      } else {
        setFailed(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [src])

  function handleClick(e) {
    e.stopPropagation()
    if (failed) return
    const audio = audioRef.current
    if (!audio || !resolvedSrc) return
    audio.currentTime = 0
    audio.play().catch(() => {
      /* Autoplay can be blocked before first user gesture — safe to ignore,
         this IS a user gesture (a click) so it should normally succeed. */
    })
  }

  function handleError() {
    // eslint-disable-next-line no-console
    console.warn(`[AudioButton] "${resolvedSrc}" (from "${src}") could not be played: ${describeMediaError(audioRef.current?.error)}`)
    setFailed(true)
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
        title={failed ? 'تعذّر العثور على هذا الملف الصوتي — افتح Console للتفاصيل' : undefined}
      >
        {failed ? (
          <VolumeX className={iconClass} />
        ) : playing ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : (
          <Volume2 className={iconClass} />
        )}
      </motion.button>
      {resolvedSrc && (
        <audio
          ref={audioRef}
          src={resolvedSrc}
          preload="auto"
          onPlay={() => setPlaying(true)}
          onEnded={() => setPlaying(false)}
          onPause={() => setPlaying(false)}
          onError={handleError}
        />
      )}
    </>
  )
}
