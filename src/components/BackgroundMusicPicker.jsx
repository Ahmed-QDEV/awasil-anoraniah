import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Trees, Circle, Check, AlertTriangle } from 'lucide-react'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { BACKGROUND_SOUNDS } from '../data/backgroundSounds.js'
import { getBgmChoice, setBgmChoice, subscribeBgm, playClick } from '../utils/audioManager.js'
import { resolveAudioSrc } from '../utils/media.js'

// "أصوات الطبيعة" (Nature Sounds) — a standalone setting, independent of
// the light/dark appearance mode (see data/backgroundSounds.js). Exactly
// three choices, each rendered from its own translation key: "بدون"
// (off, the default — nothing plays), "صوت الصباح" (Morning Sound), and
// "صوت الليل" (Night Sound). Tapping a track starts it immediately (and
// unmutes the app if it was muted — see audioManager.setBgmChoice). A
// track whose file can't be found is disabled and says so, instead of
// silently doing nothing.
export default function BackgroundMusicPicker() {
  const { t } = useTranslation()
  const [choice, setChoice] = useState(getBgmChoice)
  // { [trackId]: true | false } — undefined while still being checked.
  const [available, setAvailable] = useState({})

  useEffect(() => subscribeBgm(setChoice), [])

  useEffect(() => {
    let cancelled = false
    BACKGROUND_SOUNDS.forEach((sound) => {
      resolveAudioSrc(sound.src).then((url) => {
        if (!cancelled) setAvailable((prev) => ({ ...prev, [sound.id]: !!url }))
      })
    })
    return () => {
      cancelled = true
    }
  }, [])

  function pick(id) {
    if (id !== 'off') {
      // Set first, click-sound after: the click is a no-op while muted, and
      // choosing a track unmutes — so this order lets it be heard.
      setBgmChoice(id)
      playClick()
    } else {
      playClick()
      setBgmChoice('off')
    }
  }

  const rows = [
    { id: 'off', label: t('bgmOff'), Icon: Circle, missing: false },
    ...BACKGROUND_SOUNDS.map((sound) => ({
      id: sound.id,
      label: t(sound.labelKey),
      Icon: Trees,
      missing: available[sound.id] === false,
    })),
  ]

  return (
    <section>
      <h3 className="flex items-center gap-2 font-extrabold text-gray-600 dark:text-gray-300 mb-3">
        <Trees className="w-5 h-5 text-candy-purple" /> {t('natureSounds')}
      </h3>
      <div role="radiogroup" aria-label={t('natureSounds')} className="flex flex-col gap-2">
        {rows.map(({ id, label, Icon, missing }) => {
          const selected = choice === id
          return (
            <motion.button
              key={id}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={missing}
              whileTap={!missing ? { scale: 0.97 } : undefined}
              onClick={() => pick(id)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border-2 text-start font-bold text-sm transition ${
                missing
                  ? 'border-gray-100 dark:border-gray-800 text-gray-300 dark:text-gray-600 cursor-not-allowed'
                  : selected
                    ? 'border-candy-purple bg-candy-purple/5 text-candy-purple dark:text-purple-300'
                    : 'border-gray-100 dark:border-gray-700 text-gray-600 dark:text-gray-300'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 min-w-0">
                {label}
                {missing && (
                  <span className="flex items-center gap-1 text-xs font-bold text-amber-500 mt-0.5">
                    <AlertTriangle className="w-3 h-3" /> {t('bgmMissing')}
                  </span>
                )}
              </span>
              {selected && <Check className="w-4 h-4 shrink-0" />}
            </motion.button>
          )
        })}
      </div>
      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">{t('bgmHint')}</p>
    </section>
  )
}
