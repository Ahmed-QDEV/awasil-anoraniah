import { motion, AnimatePresence } from 'framer-motion'
import { Download, X } from 'lucide-react'
import { TAP_BOUNCE } from '../utils/motionPresets.js'
import { useTranslation } from '../i18n/I18nContext.jsx'

export default function InstallSuggestion({ open, onInstall, onDismiss }) {
  const { t, dir } = useTranslation()
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ y: 120, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 120, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 sm:max-w-sm z-[70] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl p-4 flex items-center gap-3 border-2 border-candy-purple/30"
          dir={dir}
        >
          <span className="w-12 h-12 rounded-2xl bg-candy-purple/10 flex items-center justify-center shrink-0">
            <Download className="w-6 h-6 text-candy-purple" />
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-extrabold text-gray-800 dark:text-gray-100 text-sm">{t('completedTwoLessons')}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">{t('installSuggestion')}</p>
          </div>
          <div className="flex flex-col gap-1.5 shrink-0">
            <motion.button
              whileTap={TAP_BOUNCE}
              onClick={onInstall}
              className="px-3 py-1.5 rounded-xl bg-candy-purple text-white text-xs font-bold"
            >
              {t('install')}
            </motion.button>
            <motion.button
              whileTap={TAP_BOUNCE}
              onClick={onDismiss}
              className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-300 text-xs font-bold"
            >
              <X className="w-3 h-3" /> {t('later')}
            </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
