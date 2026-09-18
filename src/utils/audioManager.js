// ---------------------------------------------------------------------------
// audioManager.js — a single, app-wide source of truth for every sound the
// app plays: short UI/feedback SFX (click / correct / wrong) and the two
// looping background music tracks — one for LIGHT mode, one for DARK mode
// (swapped when the color mode changes, not tied to which screen is
// showing), crossfaded between each other. While any lesson is open, BGM
// is stopped entirely — see App.jsx, which calls playBgm(null) on any
// lesson route rather than picking either track, to avoid distracting the
// child mid-activity. Deliberately plain JS (no React) so it can be
// called from anywhere — event handlers, game logic, hooks — without
// prop-drilling an audio context through the whole tree. React components
// that need to reflect the mute state (e.g. the header's mute button)
// subscribe via `subscribeMuted`.
//
// Autoplay policy: browsers block audio (including muted-state-independent
// playback) until the user has interacted with the page at least once.
// `unlockAudio()` is called on the very first pointerdown/keydown/touchstart
// anywhere in the app (wired up in App.jsx) and does a quick play+pause on
// every element to "prime" them, then starts home BGM if that's still the
// active screen. All play() calls are wrapped in .catch(() => {}) throughout
// — exactly like the existing AudioButton/GameCard audio components — since
// a blocked/missing-file playback attempt should never break the game.
//
// TEMPORARY LOCAL FALLBACK TONES (no real /media/*.mp3 files yet):
// This project ships without real audio assets in public/media/ (only a
// README there). Rather than stay completely silent during testing, every
// sound has a synthesized Web Audio API fallback — simple original tones
// generated in-browser, not hotlinked or copyrighted: a short click tick,
// a two-note "ding" for correct, a soft two-note descending tone for wrong,
// and a very quiet ambient pad loop for background music. See
// playFallbackTone()/ensureAmbience() below.
//
// Each of the 5 sound keys independently detects, once per page load,
// whether its real /media/*.mp3 file actually exists and loads (via the
// <audio> element's own 'error'/'canplaythrough' events, with a short
// timeout as a safety net) — see markLoaded()/markFailed() below. If it
// does, that key always uses the real file and the synthesized fallback
// for that key is never used. If a real file is missing or fails to load,
// that key falls back to its synthesized tone for the rest of the session.
// This means: adding real files to public/media/ later requires NO code
// changes — the next page load will simply detect them and stop using the
// fallback automatically, per-key.
// ---------------------------------------------------------------------------

const SFX_SOURCES = {
  click: '/media/click.mp3',
  correct: '/media/correct.mp3',
  wrong: '/media/wrong.mp3',
}

const BGM_SOURCES = {
  light: '/media/bgm-light.mp3',
  dark: '/media/bgm-dark.mp3',
}

const MUTE_STORAGE_KEY = 'app-muted'
const BGM_VOLUME = 0.35
const CROSSFADE_MS = 700
const FADE_STEP_MS = 40
// How long to wait for a real media file to at least start loading before
// assuming it's missing/broken and switching that key to its synthesized
// fallback. A same-origin 404 typically fires its 'error' event almost
// immediately, so this is only a safety net for slower/ambiguous cases.
const LOAD_DETECTION_TIMEOUT_MS = 1200
// The synthesized ambience pad is deliberately very quiet — it's a
// placeholder, not a finished music track.
const AMBIENCE_FALLBACK_PEAK = 0.05

function readStoredMuted() {
  try {
    const stored = localStorage.getItem(MUTE_STORAGE_KEY)
    // No stored preference yet (first-ever visit) — default to MUTED.
    // Only an explicit prior toggle (either value, once actually stored)
    // overrides this; distinguished from "false" via the null check,
    // since localStorage.getItem() returns null for a key that was never
    // set at all, not the string 'false'.
    if (stored === null) return true
    return stored === 'true'
  } catch {
    return true
  }
}

let muted = readStoredMuted()
let unlocked = false
let activeBgmKey = null // 'light' | 'dark' | null — null means "silent" (used while a lesson is open, see App.jsx)
const listeners = new Set()

// Lazily-created <audio> elements, keyed by src — created on first use so
// nothing tries to fetch a file before it's actually needed.
const sfxEls = {}
const bgmEls = {}
// Per-track fade interval handles, so a rapid home <-> lesson <-> home
// switch cancels any fade already in flight instead of fighting it.
const fadeIntervals = {}

// Per-key fallback state — see the big comment above. `useFallback[key]`
// is only ever set to true (once decided, real files never "come back"
// mid-session without a reload, which is fine since a reload is exactly
// when the next detection happens).
const useFallback = { click: false, correct: false, wrong: false, light: false, dark: false }
const fallbackDecided = { click: false, correct: false, wrong: false, light: false, dark: false }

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
    const el = new Audio(SFX_SOURCES[key])
    el.preload = 'auto'
    attachLoadDetection(el, key)
    sfxEls[key] = el
  }
  return sfxEls[key]
}

function getBgmEl(key) {
  if (!bgmEls[key]) {
    const el = new Audio(BGM_SOURCES[key])
    el.loop = true
    el.preload = 'auto'
    el.volume = 0
    attachLoadDetection(el, key)
    bgmEls[key] = el
  }
  return bgmEls[key]
}

function notify() {
  listeners.forEach((cb) => cb(muted))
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

// A single shared gain node that EVERY Web Audio sound (fallback SFX
// tones AND the ambience pad) is routed through, instead of connecting
// straight to ctx.destination. This is what makes mute instant for the
// synthesized audio path: a currently-playing tone or ambience loop is a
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
    masterFallbackGain.gain.value = muted ? 0 : 1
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

// Ambience fallback: a very quiet, slowly "breathing" two-note pad loop —
// a placeholder for real background music, not intended as a finished
// track. Light and dark mode use different (but related) note pairs so
// switching between them is still audibly distinguishable, matching the
// same intent as the real bgm-light.mp3/bgm-dark.mp3 crossfade.
const AMBIENCE_FREQS = {
  light: [261.63, 329.63], // C4 + E4 — warm, open, brighter for daytime
  dark: [220.0, 277.18], // A3 + C#4 — a touch lower/calmer for nighttime
}

const ambienceNodes = {} // key -> { masterGain, oscillators, lfo }

function ensureAmbience(key) {
  const ctx = getAudioCtx()
  if (!ctx || ambienceNodes[key]) return
  const masterGain = getMasterFallbackGain()
  const trackGain = ctx.createGain()
  trackGain.gain.value = 0
  trackGain.connect(masterGain || ctx.destination)

  const oscillators = AMBIENCE_FREQS[key].map((freq) => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.value = freq
    const oscGain = ctx.createGain()
    oscGain.gain.value = 0.5 // relative balance between the pair; absolute level is trackGain
    osc.connect(oscGain).connect(trackGain)
    osc.start()
    return osc
  })

  // A slow amplitude LFO so the pad gently "breathes" rather than droning
  // at a perfectly flat volume — subtle, not a vibrato/tremolo effect.
  const lfo = ctx.createOscillator()
  lfo.frequency.value = 0.12
  const lfoGain = ctx.createGain()
  lfoGain.gain.value = AMBIENCE_FALLBACK_PEAK * 0.2
  lfo.connect(lfoGain).connect(trackGain.gain)
  lfo.start()

  ambienceNodes[key] = { masterGain: trackGain, oscillators, lfo }
}

function fadeAmbience(key, target) {
  const ctx = getAudioCtx()
  if (!ctx) return
  ensureAmbience(key)
  const node = ambienceNodes[key]
  if (!node) return
  const now = ctx.currentTime
  node.masterGain.gain.cancelScheduledValues(now)
  node.masterGain.gain.setValueAtTime(Math.max(0.0001, node.masterGain.gain.value), now)
  node.masterGain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + CROSSFADE_MS / 1000)
  // Land exactly on 0 rather than the ~0.0001 floor exponential/linear
  // ramps need to avoid "can't ramp to 0" errors — otherwise a fully
  // faded-out pad would keep a barely-audible residual forever.
  if (target === 0) {
    node.masterGain.gain.setTargetAtTime(0, now + CROSSFADE_MS / 1000, 0.01)
  }
}

// Instantly (not gradually) silences the ambience track's own gain node —
// used only by the immediate-mute path below. Distinct from fadeAmbience,
// which is the normal gradual crossfade used for switching tracks.
function hardSilenceAmbience(key) {
  const ctx = getAudioCtx()
  const node = ambienceNodes[key]
  if (!ctx || !node) return
  node.masterGain.gain.cancelScheduledValues(ctx.currentTime)
  node.masterGain.gain.setValueAtTime(0, ctx.currentTime)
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

  // Prime every real-file element with a muted play/pause so later real
  // playback isn't the browser's *first* play attempt (which is what gets
  // blocked) — and, as a side effect, this is also what triggers each
  // element's 'error'/'canplaythrough' events promptly, so fallback
  // detection resolves quickly rather than waiting for the first real SFX.
  ;[...Object.keys(SFX_SOURCES), ...Object.keys(BGM_SOURCES)].forEach((key) => {
    const el = SFX_SOURCES[key] ? getSfxEl(key) : getBgmEl(key)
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
  // Resume whichever BGM was meant to be playing (playBgm may have been
  // called before the user interacted, and silently no-op'd).
  if (activeBgmKey) playBgm(activeBgmKey)
}

function playSfx(key) {
  if (muted) return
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

/**
 * Crossfades background music to `key` ('light' | 'dark' — matching the
 * app's current color MODE, not the color theme), or fades everything
 * out if `key` is null/undefined (used while a lesson is open — see
 * App.jsx, which stops BGM entirely on any lesson route to avoid
 * distraction, rather than playing a third "lesson" track). Safe to call
 * repeatedly with the same key (no-ops once that track is already the
 * active one). Each of 'light'/'dark' independently uses either the real
 * file or the synthesized ambience fallback, per that key's own detected
 * state.
 */
export function playBgm(key) {
  activeBgmKey = key || null
  if (!unlocked) return // wait for the first user gesture — see unlockAudio()

  Object.keys(BGM_SOURCES).forEach((otherKey) => {
    const isTarget = otherKey === key

    if (useFallback[otherKey]) {
      fadeAmbience(otherKey, isTarget && !muted ? AMBIENCE_FALLBACK_PEAK : 0)
      return
    }

    const el = getBgmEl(otherKey)
    if (isTarget) {
      if (muted) return
      if (el.paused) {
        el.volume = 0
        el.play().catch(() => {})
      }
      fadeTo(el, BGM_VOLUME, otherKey)
    } else if (!el.paused) {
      fadeTo(el, 0, otherKey)
    }
  })
}

export function stopBgm() {
  playBgm(null)
}

export function isMuted() {
  return muted
}

export function setMuted(next) {
  muted = next
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, String(muted))
  } catch {
    /* non-fatal */
  }

  if (muted) {
    // MUTING must be INSTANT, not a gradual fade — every currently
    // playing sound source, of every kind, goes silent in this one call:
    //   - real HTMLAudioElement SFX (click/correct/wrong mp3s), if one
    //     happens to be mid-playback right now — .pause() stops it dead,
    //     rather than just flagging it "muted" while it keeps running
    //   - both real BGM <audio> elements (home/lesson), regardless of
    //     which is currently the crossfade target
    //   - the single shared Web Audio master gain — this alone silences
    //     any in-flight fallback tone (click/correct/wrong) AND both
    //     ambience pad loops in one stroke, since everything synthesized
    //     is routed through it (see getMasterFallbackGain)
    Object.values(bgmEls).forEach((el) => {
      if (el && !el.paused) el.pause()
    })
    Object.values(sfxEls).forEach((el) => {
      if (el && !el.paused) el.pause()
    })
    clearFade('light')
    clearFade('dark')
    const ctx = getAudioCtx()
    const masterGain = getMasterFallbackGain()
    if (ctx && masterGain) {
      masterGain.gain.cancelScheduledValues(ctx.currentTime)
      masterGain.gain.setValueAtTime(0, ctx.currentTime)
    }
    // Also zero each ambience track's own gain (belt-and-suspenders —
    // the master gain above already silences them, but this keeps their
    // individual state consistent so a later fadeAmbience() call starts
    // from an accurate "0" rather than whatever level it was at).
    Object.keys(ambienceNodes).forEach(hardSilenceAmbience)
  } else {
    // Unmuting: restore the Web Audio master gain immediately (this does
    // NOT itself make anything audible — nothing is scheduled to play
    // until playBgm()/playSfx() are called again), then resume BGM
    // through the normal playBgm() crossfade-in, which already respects
    // the autoplay-unlock gate and won't spin up a duplicate <audio> or
    // ambience instance since getSfxEl/getBgmEl/ensureAmbience are all
    // idempotent per key.
    const ctx = getAudioCtx()
    if (ctx && masterFallbackGain) {
      masterFallbackGain.gain.cancelScheduledValues(ctx.currentTime)
      masterFallbackGain.gain.setValueAtTime(1, ctx.currentTime)
    }
    if (activeBgmKey) playBgm(activeBgmKey)
  }
  notify()
}

export function toggleMuted() {
  setMuted(!muted)
}

/** React components call this (in a useEffect) to stay in sync with mute state. */
export function subscribeMuted(callback) {
  listeners.add(callback)
  return () => listeners.delete(callback)
}
