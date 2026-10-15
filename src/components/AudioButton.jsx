import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Play, Square, Loader2, VolumeX } from 'lucide-react'
import { TAP_BOUNCE } from '../utils/motionPresets.js'
import { resolveAudioSrc } from '../utils/media.js'
import { isMuted, trackExternalAudio } from '../utils/audioManager.js'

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
// THREE VISUAL STATES (`status`), always exactly one of:
//   'idle'    — nothing happening yet, or a clip just finished/was
//               paused: a solid Play triangle, ready to be (re)tapped.
//   'loading' — play() was requested (by a click, or by `autoPlay` below)
//               but the browser hasn't actually started producing audio
//               yet: still resolving the real file path, still buffering,
//               or stalled mid-playback ('waiting'). A spinner.
//   'playing' — audio is genuinely, audibly playing right now (the
//               native 'playing' event — NOT just 'play', which some
//               browsers fire optimistically before there's enough data
//               buffered to actually be audible yet). A filled square,
//               so the icon change reads as "something is active" at a
//               glance without implying a pause control exists — tapping
//               the button at any time (including mid-playback) always
//               RESTARTS the clip from 0, it never pauses it.
// `failed` (separate from `status`) permanently overrides the icon with
// a muted "no audio" glyph once resolveAudioSrc has tried every
// candidate extension and found nothing playable.
//
// HOW THE FILE IS FOUND: before anything is played, `resolveAudioSrc`
// (utils/media.js) checks what the server REALLY returns for the path —
// and, if it isn't a real audio file, tries the same name with the other
// common audio extensions (.mp3/.opus/.ogg/.m4a/.wav/...). This matters
// because a missing file is NOT a 404 here: the dev server and Cloudflare
// Pages both answer with index.html + status 200, which the <audio>
// element can only report as an undecodable file.
//
// AUTOPLAY (optional — used by QuickTestGame to auto-advance between
// questions): pass `autoPlay` + a `autoPlayToken` that changes once per
// question. The very first time (per token) the real audio file finishes
// resolving, an attempt to play it is made automatically. If the browser
// blocks it (no qualifying user gesture yet — always true before the
// very first tap anywhere in the quiz), the attempt fails silently and
// the button just sits there in 'idle', waiting for a manual tap, exactly
// as if `autoPlay` had never been set.
//
// `onPlaying` (optional) fires exactly once per successful play, at the
// moment the 'playing' event confirms audio is genuinely audible — not
// on click, and not on the earlier, less reliable 'play' event.
//
// No `type` attribute is set on purpose: the browser sniffs the real
// container itself, which avoids the false "not supported" rejections a
// wrong hint (especially for .opus) can cause.
export default function AudioButton({ src, size = 'md', className = '', autoPlay = false, autoPlayToken, onPlaying }) {
  const audioRef = useRef(null)
  const [status, setStatus] = useState('idle') // 'idle' | 'loading' | 'playing'
  const [failed, setFailed] = useState(false)
  // undefined = still resolving; string = the URL actually found; null = confirmed not found.
  const [resolvedSrc, setResolvedSrc] = useState(undefined)
  // If a click (or an autoplay attempt) comes in before resolveAudioSrc
  // has finished for the CURRENT src, this remembers to actually start
  // playback the moment it does resolve, instead of the tap silently
  // doing nothing.
  const pendingPlayRef = useRef(false)
  // Which autoPlayToken has already gotten its one automatic attempt —
  // guards against re-attempting on every re-render/resolve-retry for
  // the same question, while still allowing exactly one fresh attempt
  // whenever the token (i.e. the question) actually changes.
  const autoPlayedForRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    setStatus('idle')
    setResolvedSrc(undefined)
    pendingPlayRef.current = false
    resolveAudioSrc(src).then((url) => {
      if (cancelled) return
      if (url) {
        setResolvedSrc(url)
      } else {
        setResolvedSrc(null)
        setFailed(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [src])

  function attemptPlay() {
    if (failed) return
    // Master Sound governs every educational-content clip this button
    // can play — a hard no-op while it's off, same as every other sound
    // in the app (see audioManager.js's own comment on setMuted()).
    // Checked before even touching `status`/the pending-play bookkeeping
    // below: nothing is "waiting to play" if sound is off, so there's
    // nothing to resolve back to idle later either.
    if (isMuted()) return
    const audio = audioRef.current
    if (!audio || resolvedSrc === undefined) {
      // Still resolving which file to use — remember to play once it's
      // ready (see the effect below) instead of dropping this request.
      pendingPlayRef.current = true
      setStatus('loading')
      return
    }
    if (!resolvedSrc) return // already confirmed missing
    setStatus('loading') // flips to 'playing' on the real 'playing' event below
    audio.currentTime = 0
    audio.play().catch(() => {
      // Blocked (no user-gesture yet, for an autoplay attempt) or the
      // file turned out to be unplayable — either way, back to idle
      // rather than stuck showing a spinner forever.
      setStatus('idle')
    })
    // Lets audioManager.js's setMuted() reach back and pause this exact
    // element immediately if Master Sound is switched off while it's
    // mid-playback — the element's own 'pause' event then flows through
    // the existing onPause handler below, which already flips `status`
    // back to 'idle' correctly; nothing else needs to change for that.
    trackExternalAudio(audio)
  }

  function handleClick(e) {
    e.stopPropagation()
    attemptPlay()
  }

  // Fires the pending play the moment the real file finishes resolving —
  // covers a tap (or an autoplay attempt further below) that arrived
  // while resolveAudioSrc was still in flight.
  useEffect(() => {
    if (pendingPlayRef.current && resolvedSrc !== undefined) {
      pendingPlayRef.current = false
      if (resolvedSrc) attemptPlay()
      else setStatus('idle')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSrc])

  // Exactly one automatic play attempt per `autoPlayToken` value, fired
  // as soon as the real file is known (immediately if already resolved,
  // or once resolution finishes otherwise).
  useEffect(() => {
    if (!autoPlay || autoPlayToken === undefined) return
    if (autoPlayedForRef.current === autoPlayToken) return
    if (resolvedSrc === undefined) return // wait for resolution; this effect re-fires once it's set
    autoPlayedForRef.current = autoPlayToken
    if (resolvedSrc) attemptPlay()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlay, autoPlayToken, resolvedSrc])

  function handleError() {
    // eslint-disable-next-line no-console
    console.warn(`[AudioButton] "${resolvedSrc}" (from "${src}") could not be played: ${describeMediaError(audioRef.current?.error)}`)
    setFailed(true)
    setStatus('idle')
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
        ) : status === 'loading' ? (
          <Loader2 className={`${iconClass} animate-spin`} />
        ) : status === 'playing' ? (
          <Square className={`${iconClass} fill-current`} />
        ) : (
          <Play className={`${iconClass} fill-current`} />
        )}
      </motion.button>
      {resolvedSrc && (
        <audio
          ref={audioRef}
          src={resolvedSrc}
          preload="auto"
          onPlaying={() => {
            setStatus('playing')
            onPlaying?.()
          }}
          onWaiting={() => setStatus('loading')}
          onEnded={() => setStatus('idle')}
          onPause={() => setStatus((s) => (s === 'playing' ? 'idle' : s))}
          onError={handleError}
        />
      )}
    </>
  )
}
