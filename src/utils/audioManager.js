// ---------------------------------------------------------------------------
// audioManager.js — a single, app-wide source of truth for every sound the
// app plays: short UI/feedback SFX (click / correct / wrong) and the
// optional looping BACKGROUND MUSIC the player picks in the sidebar.
//
// BACKGROUND MUSIC (changed): nothing plays by default. The available
// tracks are listed in src/data/backgroundSounds.js; the player's choice
// ('off' or a track id) is stored in localStorage and switched with
// setBgmChoice(). The old automatic light/dark tracks and their
// synthesized Web Audio "ambience pad" fallback have been REMOVED — if a
// chosen track's file is missing the app stays silent (and the picker
// marks it) instead of inventing a sound. Music is suspended while a
// lesson is open — see App.jsx → setBgmSuspended().
//
// Deliberately plain JS (no React) so it can be called from anywhere —
// event handlers, game logic, hooks. React components that need to
// reflect state subscribe via `subscribeBgm`.
//
// Autoplay policy: browsers block audio until the user has interacted with
// the page at least once. `unlockAudio()` is called on the very first
// pointerdown/keydown anywhere in the app (wired up in App.jsx). All play()
// calls are wrapped in .catch(() => {}) — a blocked/missing-file playback
// attempt should never break the game.
//
// FINDING FILES: every path goes through utils/media.js, which never trusts
// a 200 status alone (a missing file is answered with index.html + 200 by
// both the Vite dev server and Cloudflare Pages) and also tries the other
// common audio extensions — so `click.mp3` is found even if the file is
// really `click.opus`.
//
// SFX FALLBACK TONES: click/correct/wrong still have a tiny synthesized
// Web Audio fallback (a tick, a two-note ding, a soft descending pair) used
// only when NO real file for that key can be found.
// ---------------------------------------------------------------------------

import { BACKGROUND_SOUNDS } from '../data/backgroundSounds.js'
import { resolveAudioSrc, peekResolvedAudio } from './media.js'

const SFX_SOURCES = {
  click: '/media/click.mp3',
  correct: '/media/correct.mp3',
  wrong: '/media/wrong.mp3',
}

// Legacy key of the removed "الصوت" (Master Sound) toggle — only ever
// read/removed by dropLegacyMuteFlag() below, never written any more.
const LEGACY_MUTE_STORAGE_KEY = 'app-muted'
const BGM_CHOICE_KEY = 'app-bgm-choice'
// v1.0.1 — remembers that the player has, at any point, picked an actual
// nature-sound track. Drives the one-time smart suggestion in App.jsx
// (6 lessons completed while this has never happened).
const BGM_EVER_ENABLED_KEY = 'app-bgm-ever-enabled'
const BGM_OFF = 'off'
const BGM_VOLUME = 0.35
const CROSSFADE_MS = 700
const FADE_STEP_MS = 40
// How long to wait for a real SFX file to start loading before assuming
// it's missing/broken and switching that key to its synthesized fallback.
const LOAD_DETECTION_TIMEOUT_MS = 1200
// playCustomAudio()'s own last-resort safety net (independent of any
// particular caller's logic): once playback genuinely starts, release a
// caller waiting on `onEnded` this many ms after the clip's own reported
// duration — comfortably past normal playback jitter, but never forever.
const FALLBACK_AUDIO_MARGIN_MS = 1500
// Used instead of the above only when the browser can't report a finite
// duration for this clip at all (rare, some streamed/odd files).
const MAX_CUSTOM_AUDIO_WAIT_MS = 15000

// ONE-TIME MIGRATION (kept from earlier builds): forces the stored
// background-sound choice back to 'off' exactly once, guarded by its own
// flag so it never re-fires over a later deliberate choice.
const AUDIO_DEFAULTS_MIGRATION_KEY = 'audio-defaults-migrated-v1'
function migrateAudioDefaultsOnce() {
  try {
    if (localStorage.getItem(AUDIO_DEFAULTS_MIGRATION_KEY)) return
    localStorage.setItem(BGM_CHOICE_KEY, BGM_OFF)
    localStorage.setItem(AUDIO_DEFAULTS_MIGRATION_KEY, '1')
  } catch {
    /* Storage unavailable — the built-in default ('off') already applies. */
  }
}
migrateAudioDefaultsOnce()

// v1.0.1: the Master Sound ("الصوت") toggle was removed — "أصوات الطبيعة"
// is now the app's only audio setting. A device that had once saved
// app-muted=true would otherwise carry a dead flag forever, so the key is
// simply deleted. UI feedback sounds (click/correct/wrong, lesson clips)
// are now always on.
function dropLegacyMuteFlag() {
  try {
    localStorage.removeItem(LEGACY_MUTE_STORAGE_KEY)
  } catch {
    /* non-fatal */
  }
}
dropLegacyMuteFlag()

function readStoredBgmChoice() {
  try {
    const stored = localStorage.getItem(BGM_CHOICE_KEY)
    if (stored && BACKGROUND_SOUNDS.some((sound) => sound.id === stored)) return stored
  } catch {
    /* non-fatal */
  }
  return BGM_OFF // default: no background music
}

// <audio> elements owned by OTHER components (AudioButton.jsx's prompt/
// choice clips, GameCard.jsx's memory-match audio cards — i.e. the
// educational content audio: introAudio/successAudio/QuickTest prompts
// etc.) register themselves here via playGuarded() below, so that
// backgrounding the app (see handleVisibilityChange) can silence
// something already mid-playback that this file didn't itself start.
const activeExternalEls = new Set()

let unlocked = false
let bgmChoice = readStoredBgmChoice() // 'off' | a track id from backgroundSounds.js
let bgmSuspended = false // true while a lesson is open — see setBgmSuspended()
let bgmRequest = 0 // bumped on every sync so a slow async start can't override a newer choice
const bgmListeners = new Set()

// Lazily-created <audio> elements — created on first use so nothing tries
// to fetch a file before it's actually needed. SFX keyed by 'click' etc.,
// BGM keyed by track id.
const sfxEls = {}
const bgmEls = {}
// Per-track fade interval handles, so a rapid switch cancels any fade
// already in flight instead of fighting it.
const fadeIntervals = {}

// Per-key SFX fallback state. `useFallback[key]` is only ever set to true
// (once decided, real files never "come back" mid-session without a
// reload, which is fine since a reload is exactly when detection reruns).
const useFallback = { click: false, correct: false, wrong: false }
const fallbackDecided = { click: false, correct: false, wrong: false }

function markFailed(key) {
  if (fallbackDecided[key]) return
  fallbackDecided[key] = true
  useFallback[key] = true
}

function markLoaded(key) {
  fallbackDecided[key] = true // real file confirmed present — useFallback[key] stays false
}

function attachLoadDetection(el, key) {
  el.addEventListener('error', () => markFailed(key))
  el.addEventListener('canplaythrough', () => markLoaded(key), { once: true })
  el.addEventListener('loadeddata', () => markLoaded(key), { once: true })
  setTimeout(() => {
    if (!fallbackDecided[key]) markFailed(key)
  }, LOAD_DETECTION_TIMEOUT_MS)
}

function getSfxEl(key) {
  if (!sfxEls[key]) {
    // Prefer the already-resolved URL (right extension, real audio) when
    // the start-up lookup below has finished; otherwise the path as written.
    const el = new Audio(peekResolvedAudio(SFX_SOURCES[key]) || SFX_SOURCES[key])
    el.preload = 'auto'
    attachLoadDetection(el, key)
    sfxEls[key] = el
  }
  return sfxEls[key]
}

function notifyBgm() {
  bgmListeners.forEach((cb) => cb(bgmChoice))
}

function clearFade(key) {
  if (fadeIntervals[key]) {
    clearInterval(fadeIntervals[key])
    delete fadeIntervals[key]
  }
}

function fadeTo(el, target, key) {
  clearFade(key)
  const steps = Math.max(1, Math.round(CROSSFADE_MS / FADE_STEP_MS))
  const startVol = el.volume
  const delta = (target - startVol) / steps
  let i = 0
  fadeIntervals[key] = setInterval(() => {
    i += 1
    const next = startVol + delta * i
    el.volume = Math.min(1, Math.max(0, next))
    if (i >= steps) {
      el.volume = Math.max(0, target)
      clearFade(key)
      if (target === 0) el.pause()
    }
  }, FADE_STEP_MS)
}

// ---------------------------------------------------------------------------
// Web Audio API synthesis — the temporary fallback tones themselves.
// ---------------------------------------------------------------------------

let audioCtx = null
function getAudioCtx() {
  if (audioCtx) return audioCtx
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  try {
    audioCtx = new Ctx()
  } catch {
    audioCtx = null
  }
  return audioCtx
}

// A single shared gain node that EVERY Web Audio sound (the fallback SFX
// tones) is routed through, instead of connecting
// straight to ctx.destination. This is what makes mute instant for the
// synthesized audio path: a currently-playing tone is a
// set of already-scheduled oscillator nodes that can't individually be
// "found and paused" after the fact — but they're all downstream of this
// one gain node, so setting its value to 0 silences literally everything
// currently sounding in one call, regardless of what's mid-playback.
let masterFallbackGain = null
function getMasterFallbackGain() {
  const ctx = getAudioCtx()
  if (!ctx) return null
  if (!masterFallbackGain) {
    masterFallbackGain = ctx.createGain()
    masterFallbackGain.gain.value = 1
    masterFallbackGain.connect(ctx.destination)
  }
  return masterFallbackGain
}

// A single short original tone: a sine/square/triangle blip with a quick
// attack and a smooth exponential decay (avoids the harsh "click" a
// linear/instant cutoff would produce).
function playTone(ctx, { freq, type = 'sine', start, duration, peakGain }) {
  const masterGain = getMasterFallbackGain()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(gain).connect(masterGain || ctx.destination)
  osc.start(start)
  osc.stop(start + duration + 0.03)
}

function playFallbackTone(key) {
  const ctx = getAudioCtx()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  const now = ctx.currentTime
  if (key === 'click') {
    // A short, soft high tick — deliberately quiet and quick so it never
    // feels intrusive on frequent taps (sidebar buttons, entering lessons).
    playTone(ctx, { freq: 880, type: 'square', start: now, duration: 0.05, peakGain: 0.05 })
  } else if (key === 'correct') {
    // A cheerful two-note rising "ding-ding" (C5 -> E5, a bright major third).
    playTone(ctx, { freq: 523.25, type: 'sine', start: now, duration: 0.16, peakGain: 0.13 })
    playTone(ctx, { freq: 659.25, type: 'sine', start: now + 0.11, duration: 0.24, peakGain: 0.13 })
  } else if (key === 'wrong') {
    // A soft two-note DESCENDING tone — clearly different from "correct"
    // without being harsh or discouraging for a young child.
    playTone(ctx, { freq: 329.63, type: 'sine', start: now, duration: 0.11, peakGain: 0.1 })
    playTone(ctx, { freq: 261.63, type: 'sine', start: now + 0.1, duration: 0.18, peakGain: 0.1 })
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Call this once, on the very first user gesture, to satisfy autoplay policies. */
export function unlockAudio() {
  if (unlocked) return
  unlocked = true

  const ctx = getAudioCtx()
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {})

  // Prime every SFX element with a muted play/pause so later real playback
  // isn't the browser's *first* play attempt (which is what gets blocked)
  // — and, as a side effect, this triggers each element's 'error'/
  // 'canplaythrough' events promptly, so fallback detection resolves
  // quickly rather than waiting for the first real SFX.
  Object.keys(SFX_SOURCES).forEach((key) => {
    const el = getSfxEl(key)
    const prevMuted = el.muted
    el.muted = true
    el.play()
      .then(() => {
        el.pause()
        el.currentTime = 0
        el.muted = prevMuted
      })
      .catch(() => {
        el.muted = prevMuted
      })
  })
  // Start the chosen background music, if any (syncBgm was a no-op until now).
  syncBgm()
}

function playSfx(key) {
  if (useFallback[key]) {
    playFallbackTone(key)
    return
  }
  const el = getSfxEl(key)
  try {
    el.currentTime = 0
  } catch {
    /* not loaded yet — fine, play() will still start from 0 */
  }
  el.play().catch(() => {
    /* autoplay blocked or file missing — non-fatal, matches AudioButton's
       existing pattern elsewhere in the app */
  })
}

export const playClick = () => playSfx('click')
export const playCorrect = () => playSfx('correct')
export const playWrong = () => playSfx('wrong')

// Plays an arbitrary, author-supplied audio file — used for a lesson
// item/question's own `introAudio` (plays as it appears on screen) and
// `successAudio` (plays right after the player solves it), across every
// game type. Deliberately separate from playSfx()/SFX_SOURCES above:
// those are a small FIXED set of app-wide UI sounds (click/correct/wrong)
// each with a synthesized fallback tone; this instead plays whatever
// arbitrary path a lesson author put in their own data — no fallback
// tone applies (there's nothing sensible to synthesize in place of a
// missing lesson audio clip), and a missing/broken file should just
// silently not play anything rather than break the game.
//
// Safe to call with `null`/`undefined`/`''` (no-ops) — every call site
// below already looks like `playCustomAudio(item.introAudio)`, so the
// common case of a lesson simply not defining this field never needs its
// own guard at the call site.
/**
 * Plays a one-off custom audio clip (a lesson's introAudio/successAudio).
 *
 * `onEnded` (optional), if given, is ALWAYS called exactly once, whether
 * the clip actually played to completion or not — no src, a
 * missing file, a decode error, or autoplay being blocked all call it
 * immediately instead of playing anything. This lets a caller that needs
 * to know "the clip is done, one way or another" (e.g. QuickTestGame
 * gating its answer options on the prompt audio finishing) never get
 * stuck waiting on a clip that silently never plays.
 *
 * Returns a `cancel()` handle: stops playback (if any) and suppresses the
 * `onEnded` call that would otherwise follow — call it when the caller
 * moves on before the clip would naturally finish (question changed,
 * restarted, unmounted), so a late `onEnded` can't act on stale state.
 */
/**
 * Registers an `<audio>` element THIS FILE DOES NOT OWN — AudioButton.jsx's
 * prompt/choice clips and GameCard.jsx's memory-match audio cards call
 * this right alongside their OWN `el.play()` — so that if the app is
 * backgrounded while `el` is mid-playback, silenceAllAudio() (below) can
 * reach back into this same tracking set and pause it immediately: the
 * same "instant, no fade" guarantee already given to SFX and
 * background-music elements this file creates itself. The element
 * un-registers itself automatically once playback stops for any reason
 * (ended, paused, a replay's own seek-to-0, an error), so nothing here
 * needs an explicit "stop tracking" call from the caller.
 */
export function trackExternalAudio(el) {
  if (!el) return
  activeExternalEls.add(el)
  const untrack = () => activeExternalEls.delete(el)
  el.addEventListener('pause', untrack, { once: true })
  el.addEventListener('ended', untrack, { once: true })
  el.addEventListener('error', untrack, { once: true })
}

/**
 * Convenience wrapper over trackExternalAudio() for simple fire-and-forget
 * callers that don't need their own .play()/.catch() handling (GameCard's
 * memory-match flip sounds): plays `el` and tracks it exactly as above.
 */
export function playGuarded(el) {
  if (!el) return
  el.play().catch(() => {})
  trackExternalAudio(el)
}

export function playCustomAudio(src, { onEnded } = {}) {
  let cancelled = false
  let el = null
  let fallbackTimer = null
  const finish = () => {
    if (cancelled) return
    cancelled = true // finish() itself is one-shot, same as the contract above
    if (fallbackTimer) clearTimeout(fallbackTimer)
    onEnded?.()
  }

  if (!src) {
    finish()
    return { cancel: () => {} }
  }

  const play = (url) => {
    if (cancelled) return
    if (!url) {
      finish() // not found (already logged by resolveAudioSrc)
      return
    }
    try {
      el = new Audio(url)
      el.addEventListener('ended', finish)
      el.addEventListener('error', () => {
        // eslint-disable-next-line no-console
        console.warn(`[playCustomAudio] "${url}" failed to play (MediaError code: ${el.error?.code ?? 'unknown'}).`)
        finish()
      })
      el.play()
        .then(() => {
          // Playback genuinely started: as a last-resort safety net (in
          // case 'ended'/'error' never fire for some browser-specific
          // reason), release any caller waiting on `onEnded` no later
          // than a generous margin past the clip's own reported
          // duration — never leaves a caller hanging forever on a clip
          // that quietly never reports its own end.
          if (Number.isFinite(el.duration) && el.duration > 0) {
            fallbackTimer = setTimeout(finish, el.duration * 1000 + FALLBACK_AUDIO_MARGIN_MS)
          } else {
            fallbackTimer = setTimeout(finish, MAX_CUSTOM_AUDIO_WAIT_MS)
          }
        })
        .catch(() => {
          /* Missing/broken file, or (rarely) autoplay still blocked despite
             the app's own unlock-on-first-gesture handling — non-fatal, this
             is a nice-to-have cue layered on top of the game, but callers
             waiting on `onEnded` still need to be released. */
          finish()
        })
    } catch {
      finish()
    }
  }
  // Same-tick when the path is already resolved; a quick lookup the first time.
  const cached = peekResolvedAudio(src)
  if (cached !== undefined) play(cached)
  else resolveAudioSrc(src).then(play)

  return {
    cancel: () => {
      if (cancelled) return
      cancelled = true
      if (fallbackTimer) clearTimeout(fallbackTimer)
      if (el) {
        el.pause()
        el.removeEventListener('ended', finish)
      }
    },
  }
}

// ---------------------------------------------------------------------------
// Background music
// ---------------------------------------------------------------------------

function findTrack(id) {
  return BACKGROUND_SOUNDS.find((sound) => sound.id === id)
}

// Makes the actual audio match the current state: plays the chosen track
// only if music is ON (a track is chosen), audio has
// been unlocked by a first gesture, and no lesson is open; fades every
// other track out. Safe to call any number of times.
function syncBgm() {
  const request = ++bgmRequest
  const wantedId = unlocked && !bgmSuspended && bgmChoice !== BGM_OFF ? bgmChoice : null

  Object.entries(bgmEls).forEach(([id, el]) => {
    if (id !== wantedId && !el.paused) fadeTo(el, 0, id)
  })
  if (!wantedId) return

  const track = findTrack(wantedId)
  if (!track) return

  const start = (url) => {
    if (request !== bgmRequest) return // a newer sync superseded this one
    if (!url) return // file not found — stay silent (the picker shows why)
    let el = bgmEls[wantedId]
    if (!el) {
      el = new Audio(url)
      el.loop = true
      el.preload = 'auto'
      el.volume = 0
      bgmEls[wantedId] = el
    }
    if (el.paused) {
      el.volume = 0
      el.play().catch(() => {})
    }
    fadeTo(el, BGM_VOLUME, wantedId)
  }

  // Synchronous when the path is already resolved (keeps play() inside the
  // user's click on mobile Safari); async only the very first time.
  const cached = peekResolvedAudio(track.src)
  if (cached !== undefined) start(cached)
  else resolveAudioSrc(track.src).then(start)
}

/** The player's current background-music choice: 'off' or a track id. */
export function getBgmChoice() {
  return bgmChoice
}

/**
 * Picks the background music: pass a track id from backgroundSounds.js, or
 * 'off' / null for none.
 */
export function setBgmChoice(id) {
  const next = id && findTrack(id) ? id : BGM_OFF
  bgmChoice = next
  try {
    localStorage.setItem(BGM_CHOICE_KEY, next)
    if (next !== BGM_OFF) localStorage.setItem(BGM_EVER_ENABLED_KEY, '1')
  } catch {
    /* non-fatal */
  }
  syncBgm()
  notifyBgm()
}

/** App.jsx calls this with `true` while a lesson is open (music pauses) and `false` back on the lists. */
export function setBgmSuspended(next) {
  const value = !!next
  if (bgmSuspended === value) return
  bgmSuspended = value
  syncBgm()
}

/** True once the player has EVER picked a nature-sound track (even if they later switched back to 'بدون'). */
export function hasEverEnabledBgm() {
  if (bgmChoice !== BGM_OFF) return true
  try {
    return localStorage.getItem(BGM_EVER_ENABLED_KEY) === '1'
  } catch {
    return false
  }
}

/** React components call this (in a useEffect) to stay in sync with the music choice. */
export function subscribeBgm(callback) {
  bgmListeners.add(callback)
  return () => bgmListeners.delete(callback)
}

// Pauses EVERY currently playing sound source, of every kind, in one
// stroke — real HTMLAudioElement SFX (if one happens to be mid-playback),
// every background-music <audio> element, every educational-content
// <audio> element registered via playGuarded() (AudioButton/GameCard —
// introAudio, successAudio, QuickTest prompts, memory-match audio cards,
// etc.), and the single shared Web Audio master gain (silencing any
// in-flight synthesized SFX tone). Used by the page-visibility handling
// below — backgrounding the tab must silence everything instantly.
function silenceAllAudio() {
  Object.entries(bgmEls).forEach(([id, el]) => {
    clearFade(id)
    if (el && !el.paused) el.pause()
  })
  Object.values(sfxEls).forEach((el) => {
    if (el && !el.paused) el.pause()
  })
  // Educational content audio (AudioButton/GameCard clips) registered via
  // playGuarded()/trackExternalAudio() — pausing each fires its own
  // 'pause' listener, which un-registers it, so iterate a snapshot
  // rather than the live Set while it's being mutated out from under it.
  Array.from(activeExternalEls).forEach((el) => {
    if (el && !el.paused) el.pause()
  })
  const ctx = getAudioCtx()
  const masterGain = getMasterFallbackGain()
  if (ctx && masterGain) {
    masterGain.gain.cancelScheduledValues(ctx.currentTime)
    masterGain.gain.setValueAtTime(0, ctx.currentTime)
  }
}

// ---------------------------------------------------------------------------
// Page Visibility — backgrounding the tab (switching tabs/apps, minimizing,
// locking the phone, the OS Home button/gesture on mobile) must silence
// every sound immediately — a lesson's narration or a looping nature-sound
// track audibly continuing while the app isn't on screen would be
// unacceptable.
//
// Coming back (tab refocused, app reopened): the Web Audio master gain is
// restored and only the chosen background nature-sound track is resumed,
// via the exact same syncBgm() every other path goes through — so it
// stays silent if no track is chosen ('بدون') or a lesson is currently
// open (bgmSuspended). SFX are instantaneous blips with nothing to resume,
// and an educational clip that was mid-playback is left stopped rather
// than resumed mid-sentence.
function handleVisibilityChange() {
  if (document.hidden) {
    silenceAllAudio()
    return
  }
  const ctx = getAudioCtx()
  if (ctx && masterFallbackGain) {
    masterFallbackGain.gain.cancelScheduledValues(ctx.currentTime)
    masterFallbackGain.gain.setValueAtTime(1, ctx.currentTime)
  }
  syncBgm()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', handleVisibilityChange)
}

// Start looking up the real files right away (a HEAD request each), so by
// the time the first sound is needed the right extension is already known.
// Failures are silent here — a missing SFX file simply flips that key to
// its synthesized fallback tone.
if (typeof window !== 'undefined') {
  Object.entries(SFX_SOURCES).forEach(([key, src]) => {
    resolveAudioSrc(src).then((url) => {
      if (!url) markFailed(key)
    })
  })
  BACKGROUND_SOUNDS.forEach((sound) => {
    resolveAudioSrc(sound.src)
  })
}
