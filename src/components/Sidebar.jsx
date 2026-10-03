import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Palette, MessageCircle, Check, Download, Globe, Wand2, Circle, ALargeSmall, Sun, Moon, Volume2, VolumeX } from 'lucide-react'
import { useInstallPrompt } from '../hooks/useInstallPrompt.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick, isMuted, toggleMuted, subscribeMuted } from '../utils/audioManager.js'
import Select from './Select.jsx'
import BackgroundMusicPicker from './BackgroundMusicPicker.jsx'
import { BubblesIcon, ShapesComboIcon, ArabicLetterMark } from './animatedBackgroundIcons.jsx'

const THEME_OPTIONS = [
  { value: 'pink', key: 'pink', swatch: 'bg-[#FF4F9A]' },
  { value: 'blue', key: 'lightBlue', swatch: 'bg-[#38BDF8]' },
  // Green (أخضر) — the app's default theme, replacing the old Sapphire
  // (navy/blue) option. Two-tone swatch for the same "richer than a flat
  // circle" reason as before.
  { value: 'green', key: 'green', swatch: 'bg-gradient-to-br from-[#15803d] to-[#16a34a]' },
]

// Every option carries its own icon — never text-only. All four are
// deliberately POSITIVE/neutral marks: no ban/slash/prohibition symbol
// for "None" (an empty outlined circle communicates "nothing selected"
// without looking like "forbidden"), a real bubbles glyph for
// "Particles" (not a generic sparkle), the Arabic letter ع itself for
// "Floating Arabic Letters" (not an abstract Type icon), and a
// circle/square/triangle combo for "Geometric Shapes".
const BG_OPTIONS = [
  { value: 'none', key: 'bgNone', icon: Circle },
  { value: 'particles', key: 'bgParticles', icon: BubblesIcon },
  { value: 'letters', key: 'bgFloatingLetters', icon: ArabicLetterMark },
  { value: 'geometric', key: 'bgGeometric', icon: ShapesComboIcon },
]

// Public repository: the support phone number is NOT stored in the code.
// Provide it at build/deploy time as the VITE_WHATSAPP_NUMBER environment
// variable (international format, digits only). When empty, the support
// button is simply not rendered.
const WHATSAPP_NUMBER = import.meta.env.VITE_WHATSAPP_NUMBER || ''

// Swipe-to-close threshold — balanced so a normal tap/scroll inside the
// drawer doesn't accidentally close it, but a deliberate swipe does.
const CLOSE_DRAG_THRESHOLD = 90
const CLOSE_VELOCITY_THRESHOLD = 500

export default function Sidebar({
  open,
  onClose,
  colorTheme,
  onSetColorTheme,
  animatedBackground,
  onSetAnimatedBackground,
  fontScale,
  darkMode,
  onToggleDark,
}) {
  const { canInstall, install } = useInstallPrompt()
  const { t, language, setLanguage, languages } = useTranslation()
  const [muted, setMutedState] = useState(isMuted)

  useEffect(() => subscribeMuted(setMutedState), [])

  function handleToggleMuted() {
    // Toggle first so a click that's un-muting also gets to hear itself.
    const wasMuted = muted
    toggleMuted()
    if (wasMuted) playClick()
  }

  function handleDragEnd(_, info) {
    if (info.offset.x > CLOSE_DRAG_THRESHOLD || info.velocity.x > CLOSE_VELOCITY_THRESHOLD) {
      onClose()
    }
  }

  function handleClose() {
    playClick()
    onClose()
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.aside
            className="fixed top-0 right-0 h-full w-80 max-w-[85vw] bg-white dark:bg-gray-900 shadow-2xl z-50 flex flex-col touch-pan-y"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0, right: 0.35 }}
            onDragEnd={handleDragEnd}
            dir="rtl"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-lg font-extrabold text-gray-700 dark:text-gray-100">{t('menu')}</h2>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={handleClose}
                className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300"
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-6">
              {/* تثبيت التطبيق — only shown when the browser has actually
                  fired beforeinstallprompt (see useInstallPrompt.js).
                  Automatically absent on browsers that don't support it
                  (Safari/iOS, Firefox desktop) or once already installed.
                  Redesigned (item C.7) to be the single most eye-catching
                  thing in the sidebar: the app's own branding image as a
                  large visual anchor at one end, the download icon at the
                  OPPOSITE end. Both ends are plain flex children in DOM
                  order (brand image first, download icon last) rather
                  than hardcoded left/right positions — the browser
                  mirrors flex-row layout automatically based on
                  <html dir>, so they stay on opposite ends correctly in
                  every UI language without any RTL/LTR branching here. */}
              {canInstall && (
                <section>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    animate={{
                      boxShadow: [
                        '0 0 0 0 rgba(155,93,229,0.45)',
                        '0 0 0 12px rgba(155,93,229,0)',
                      ],
                    }}
                    transition={{ boxShadow: { duration: 1.8, repeat: Infinity } }}
                    onClick={() => {
                      playClick()
                      install()
                    }}
                    className="relative w-full flex items-center gap-3 p-3 rounded-3xl bg-gradient-to-l from-candy-purple to-candy-blue text-white shadow-lg overflow-hidden"
                  >
                    {/* App branding image — large, cropped to a rounded
                        square, with a soft ring so it reads as a distinct
                        "app icon" chip rather than a random photo. */}
                    <img
                      src="/icon.png"
                      alt=""
                      className="w-16 h-16 rounded-2xl object-cover shrink-0 ring-2 ring-white/50 shadow-md"
                    />
                    <span className="flex-1 text-start font-extrabold text-base leading-snug">
                      {t('installApp')}
                    </span>
                    <span className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Download className="w-5 h-5" />
                    </span>
                  </motion.button>
                </section>
              )}

              {/* اللغة — language switcher, now a proper accessible
                  dropdown (shared Select component — see Select.jsx)
                  instead of a grid of buttons, per item 1. */}
              <section>
                <h3 className="flex items-center gap-2 font-extrabold text-gray-600 dark:text-gray-300 mb-3">
                  <Globe className="w-5 h-5 text-candy-purple" /> {t('language')}
                </h3>
                <Select
                  idPrefix="language-select"
                  value={language}
                  onChange={(code) => {
                    playClick()
                    setLanguage(code)
                  }}
                  items={languages.map((lang) => ({ value: lang.code, label: lang.label }))}
                />
              </section>

              {/* المظهر — theme picker */}
              <section>
                <h3 className="flex items-center gap-2 font-extrabold text-gray-600 dark:text-gray-300 mb-3">
                  <Palette className="w-5 h-5 text-candy-purple" /> {t('appearance')}
                </h3>

                {/* الوضع الداكن/الفاتح — moved here from the header, so
                    every visual-preference control (dark mode, color
                    theme, animated background, font size) lives together
                    in one place instead of the toggle sitting alone up
                    top. */}
                <div className="flex items-center justify-between gap-3 mb-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl px-3.5 py-2.5">
                  <span className="flex items-center gap-2 font-bold text-sm text-gray-600 dark:text-gray-300">
                    {darkMode ? <Moon className="w-4 h-4 text-candy-purple" /> : <Sun className="w-4 h-4 text-amber-500" />}
                    {t(darkMode ? 'darkMode' : 'lightMode')}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={() => {
                      playClick()
                      onToggleDark?.()
                    }}
                    role="switch"
                    aria-checked={darkMode}
                    aria-label={darkMode ? t('lightMode') : t('darkMode')}
                    className={`w-14 h-8 rounded-full p-1 flex transition-colors shrink-0 ${
                      darkMode ? 'bg-candy-purple justify-end' : 'bg-gray-300 justify-start'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="w-6 h-6 rounded-full bg-white shadow flex items-center justify-center"
                    >
                      {darkMode ? (
                        <Moon className="w-3.5 h-3.5 text-candy-purple" />
                      ) : (
                        <Sun className="w-3.5 h-3.5 text-amber-500" />
                      )}
                    </motion.span>
                  </motion.button>
                </div>

                {/* الصوت (Master Sound) — one switch that governs EVERY
                    sound the app can make: click/correct/wrong feedback
                    SFX, lesson intro/success clips, AND (via the
                    conditional render a bit further down) whether
                    "أصوات الطبيعة" is even offered at all. It used to
                    live in the Header; now it lives here with every
                    other sound/appearance control. Turning this OFF is a
                    strictly stronger silence than picking "بدون" in
                    Nature Sounds — it mutes everything, and Nature
                    Sounds' own options become unreachable while it's off
                    (see the `{!muted && ...}` guard below) rather than
                    just visually disabled, so there's no control left on
                    screen that looks like it should make sound but can't. */}
                <div className="flex items-center justify-between gap-3 mb-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl px-3.5 py-2.5">
                  <span className="flex items-center gap-2 font-bold text-sm text-gray-600 dark:text-gray-300">
                    {muted ? <VolumeX className="w-4 h-4 text-gray-400" /> : <Volume2 className="w-4 h-4 text-candy-purple" />}
                    {t('soundMaster')}
                  </span>
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    onClick={handleToggleMuted}
                    role="switch"
                    aria-checked={!muted}
                    aria-label={t('soundMaster')}
                    className={`w-14 h-8 rounded-full p-1 flex transition-colors shrink-0 ${
                      !muted ? 'bg-candy-purple justify-end' : 'bg-gray-300 justify-start'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                      className="w-6 h-6 rounded-full bg-white shadow flex items-center justify-center"
                    >
                      {muted ? (
                        <VolumeX className="w-3.5 h-3.5 text-gray-400" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5 text-candy-purple" />
                      )}
                    </motion.span>
                  </motion.button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {THEME_OPTIONS.map((opt) => (
                    <motion.button
                      key={opt.value}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        playClick()
                        onSetColorTheme(opt.value)
                      }}
                      className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl border-2 transition ${
                        colorTheme === opt.value
                          ? 'border-candy-purple bg-candy-purple/5'
                          : 'border-gray-100 dark:border-gray-700'
                      }`}
                    >
                      <span className={`w-7 h-7 rounded-full ${opt.swatch} flex items-center justify-center`}>
                        {colorTheme === opt.value && <Check className="w-4 h-4 text-white drop-shadow" />}
                      </span>
                      <span className="text-xs font-bold text-gray-600 dark:text-gray-300">{t(opt.key)}</span>
                    </motion.button>
                  ))}
                </div>

                {/* الخلفية المتحركة — animated background picker, nested
                    right under the theme section as requested. Every
                    option shows its icon ABOVE its label, never
                    text-only. */}
                <h4 className="flex items-center gap-2 font-bold text-sm text-gray-500 dark:text-gray-400 mt-4 mb-2">
                  <Wand2 className="w-4 h-4 text-candy-purple" /> {t('animatedBackground')}
                </h4>
                <div className="grid grid-cols-2 gap-2">
                  {BG_OPTIONS.map((opt) => {
                    const OptIcon = opt.icon
                    const selected = animatedBackground === opt.value
                    return (
                      <motion.button
                        key={opt.value}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          playClick()
                          onSetAnimatedBackground(opt.value)
                        }}
                        className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border-2 font-bold text-xs transition ${
                          selected
                            ? 'border-candy-purple bg-candy-purple/5 text-candy-purple dark:text-purple-300'
                            : 'border-gray-100 dark:border-gray-700 text-gray-600 dark:text-gray-300'
                        }`}
                      >
                        <OptIcon className="w-4 h-4" />
                        {t(opt.key)}
                      </motion.button>
                    )
                  })}
                </div>

                {/* حجم الخط — 3 discrete size buttons (was a slider) */}
                <h4 className="flex items-center gap-2 font-bold text-sm text-gray-500 dark:text-gray-400 mt-4 mb-2">
                  <ALargeSmall className="w-4 h-4 text-candy-purple" /> {t('fontSize')}
                </h4>
                <div className="grid grid-cols-3 gap-2">
                  {fontScale.sizes.map((size) => {
                    const labelKey = size === 'small' ? 'sizeSmall' : size === 'large' ? 'sizeLarge' : 'sizeMedium'
                    const active = fontScale.size === size
                    // The "أ" sample glyph itself scales per-button too —
                    // small/medium/large should visibly LOOK like their
                    // own size, not just be labeled that way.
                    const sampleClass = size === 'small' ? 'text-sm' : size === 'large' ? 'text-2xl' : 'text-lg'
                    return (
                      <motion.button
                        key={size}
                        whileTap={{ scale: 0.94 }}
                        onClick={() => {
                          playClick()
                          fontScale.setSize(size)
                        }}
                        className={`flex flex-col items-center gap-1 py-2.5 rounded-xl border-2 font-bold text-xs transition-colors ${
                          active
                            ? 'bg-candy-purple/10 border-candy-purple text-candy-purple dark:bg-purple-400/10 dark:border-purple-400 dark:text-purple-300'
                            : 'bg-gray-50 dark:bg-gray-800/60 border-transparent text-gray-500 dark:text-gray-400'
                        }`}
                        aria-pressed={active}
                      >
                        <span className={`font-extrabold ${sampleClass}`}>أ</span>
                        {t(labelKey)}
                      </motion.button>
                    )
                  })}
                </div>
              </section>

              {/* أصوات الطبيعة — completely hidden (not just visually
                  disabled) while Master Sound is off: there is then
                  nothing it could do (every track would be silent
                  anyway, per syncBgm()'s own `!muted` check in
                  audioManager.js), so showing live-looking controls that
                  can't actually produce sound would just be confusing.
                  A one-line hint replaces it instead of leaving a gap. */}
              {!muted ? (
                <BackgroundMusicPicker />
              ) : (
                <p className="text-xs text-gray-400 dark:text-gray-500 text-center">{t('soundOffHint')}</p>
              )}

              {/* الدعم — WhatsApp */}
              {WHATSAPP_NUMBER && (
              <section>
                <h3 className="font-extrabold text-gray-600 dark:text-gray-300 mb-3">{t('support')}</h3>
                <motion.a
                  whileTap={{ scale: 0.96 }}
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-300 font-bold hover:bg-green-100 dark:hover:bg-green-900/50 transition"
                >
                  <MessageCircle className="w-5 h-5" /> {t('contactWhatsapp')}
                </motion.a>
              </section>
              )}

              {/* Version + sponsor credit — deliberately plain,
                  non-interactive text at the very bottom of the drawer,
                  not a button. */}
              <div className="text-center pt-2">
                <p className="text-xs text-gray-300 dark:text-gray-600 font-bold">{t('appVersionLabel')}</p>
                <p className="text-xs text-gray-300 dark:text-gray-600 font-bold">{t('sponsoredByLabel')}</p>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}
