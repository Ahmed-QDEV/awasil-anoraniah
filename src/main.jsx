import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { I18nProvider } from './i18n/I18nContext.jsx'
import './index.css'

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
