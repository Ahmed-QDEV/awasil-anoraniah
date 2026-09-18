import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { I18nProvider } from './i18n/I18nContext.jsx'
import './index.css'

// PWA auto-update: registerType: 'autoUpdate' (vite.config.js) means a
// new deploy's service worker installs and takes over silently — but the
// BROWSER only actually checks whether a new one exists on its own
// schedule (mainly full navigations/reloads), which a tab left open in
// the background for a while may simply never do again on its own. This
// explicitly re-checks every time the player comes back to an
// already-open tab (window focus, or the tab becoming visible again after
// being backgrounded — covers both desktop tab-switching and mobile
// app-switching), and reloads once automatically the moment a freshly
// installed service worker actually takes control, so the player always
// ends up on the latest deploy without ever needing to manually refresh.
if ('serviceWorker' in navigator) {
  import('virtual:pwa-register').then(({ registerSW }) => {
    const updateSW = registerSW({
      immediate: true,
      onRegisteredSW(swUrl, registration) {
        if (!registration) return

        const checkForUpdate = () => registration.update().catch(() => {})
        window.addEventListener('focus', checkForUpdate)
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') checkForUpdate()
        })
      },
    })

    // A NEW service worker just took over an ALREADY-OPEN tab (this is
    // what 'autoUpdate' does once its update check above finds one) — the
    // page's already-loaded JS/CSS is now stale relative to it, so this
    // is the one moment a reload should happen automatically rather than
    // waiting for the player to notice anything looks off. Guarded so it
    // can only ever fire once per page load, in case the browser fires
    // this event more than once.
    let reloaded = false
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (reloaded) return
      reloaded = true
      window.location.reload()
    })

    // Referenced so bundlers/linters don't flag it as unused — calling it
    // directly is only needed for the 'prompt' registration flow (a
    // "new version available, refresh?" banner), which this app doesn't
    // use since registerType is 'autoUpdate'.
    void updateSW
  })
}

// No router library needed anymore: the entire app has exactly two states
// (lesson list / game board) toggled by a single ?lesson= query param on
// the root path, handled directly in App.jsx via the History API. Plain
// query strings on "/" don't need any special static-host configuration —
// unlike path-based routes, they never require SPA fallback/rewrite rules.
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
)
