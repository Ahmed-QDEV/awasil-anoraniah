import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { translations, SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE } from './translations.js'

const STORAGE_KEY = 'app-language'
const SUPPORTED_CODES = SUPPORTED_LANGUAGES.map((l) => l.code)

function detectInitialLanguage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored && SUPPORTED_CODES.includes(stored)) return stored
  } catch {
    /* non-fatal */
  }
  // The lesson content (Al-Qaida Al-Nooraniya) is authored in Arabic, so
  // the app must always OPEN in Arabic on a first visit — deliberately NOT
  // auto-detected from the browser's language anymore. The player can
  // still switch to any supported language afterward from the sidebar;
  // that choice is what gets remembered via STORAGE_KEY above.
  return DEFAULT_LANGUAGE
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(detectInitialLanguage)

  useEffect(() => {
    const meta = SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0]
    document.documentElement.lang = language
    document.documentElement.dir = meta.dir
    try {
      localStorage.setItem(STORAGE_KEY, language)
    } catch {
      /* non-fatal */
    }
  }, [language])

  const setLanguage = useCallback((code) => {
    if (SUPPORTED_CODES.includes(code)) setLanguageState(code)
  }, [])

  // `params` lets a translation string carry simple `{placeholder}` tokens
  // (e.g. memoryMatchWinSubtitle: 'You finished in {count} attempts') that
  // get substituted at call time — t('memoryMatchWinSubtitle', { count: 5 }).
  const t = useCallback(
    (key, params) => {
      const raw = translations[language]?.[key] ?? translations[DEFAULT_LANGUAGE][key] ?? key
      if (!params) return raw
      return Object.entries(params).reduce(
        (str, [k, v]) => str.replaceAll(`{${k}}`, v),
        raw
      )
    },
    [language]
  )

  const dir = (SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0]).dir

  return (
    <I18nContext.Provider value={{ language, setLanguage, t, dir, languages: SUPPORTED_LANGUAGES }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useTranslation() {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useTranslation must be used within an I18nProvider')
  return ctx
}
