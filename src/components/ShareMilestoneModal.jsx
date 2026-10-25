import { useState } from 'react'
import { motion } from 'framer-motion'
import { Heart, Share2, X } from 'lucide-react'
import { TAP_BOUNCE, HOVER_BOUNCE, SPRING_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'
import { playClick } from '../utils/audioManager.js'
import Toast from './Toast.jsx'

// Shown exactly once, the moment the player reaches 12 completed lessons
// overall (see App.jsx's own effect watching useCompletedLessons'
// `completed.size`, guarded by a one-time `shareMilestoneShown`
// localStorage flag so it can never fire twice). A friendly nudge to
// share the app — not a hard paywall-style interruption: dismissible via
// the × button or a backdrop click, same as WinModal.
export default function ShareMilestoneModal({ onClose }) {
  const { t } = useTranslation()
  const [toast, setToast] = useState(null)

  function handleShare() {
    playClick()
    const shareUrl = `${window.location.origin}${window.location.pathname}`
    const shareData = {
      title: t('appName'),
      text: t('shareMilestoneShareText'),
      url: shareUrl,
    }
    if (navigator.share) {
      navigator.share(shareData).catch((err) => {
        if (err?.name === 'AbortError') return
        navigator.clipboard
          .writeText(shareUrl)
          .then(() => setToast({ type: 'success', message: t('linkCopied') }))
          .catch(() => setToast({ type: 'error', message: t('linkCopyFailed') }))
      })
    } else {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => setToast({ type: 'success', message: t('linkCopied') }))
        .catch(() => setToast({ type: 'error', message: t('linkCopyFailed') }))
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <motion.div
        initial={{ scale: 0.85, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={SPRING_BOUNCE}
        className="relative bg-white dark:bg-gray-900 rounded-3xl shadow-xl p-8 w-full max-w-sm text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label={t('close')}
          className="absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          <X className="w-4 h-4" />
        </button>

        <motion.div
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Heart className="w-14 h-14 text-pink-400 mx-auto mb-3" fill="currentColor" />
        </motion.div>

        <h2 className="text-xl font-extrabold text-gray-800 dark:text-gray-100 mb-2">{t('shareMilestoneTitle')}</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-6">{t('shareMilestoneBody')}</p>

        <div className="flex flex-col gap-2">
          <motion.button
            whileTap={TAP_BOUNCE}
            whileHover={HOVER_BOUNCE}
            transition={SPRING_BOUNCE}
            onClick={handleShare}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-white font-bold bg-candy-purple hover:opacity-90 transition"
          >
            <Share2 className="w-4 h-4" /> {t('share')}
          </motion.button>
          <button onClick={onClose} className="w-full py-2 text-gray-400 dark:text-gray-500 font-bold text-sm">
            {t('shareMilestoneDismiss')}
          </button>
        </div>
      </motion.div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  )
}
