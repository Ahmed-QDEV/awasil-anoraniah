import { useEffect, useState } from 'react'

// Wraps the PWA install flow (the `beforeinstallprompt` event). Browsers
// fire this event when they've decided the app is installable; we stash
// it (it can only be `.prompt()`-ed once) and expose a simple API:
//   canInstall — true once a real install prompt is available
//   install()  — triggers the native install dialog
// canInstall stays false entirely on browsers that never fire the event
// (Safari/iOS, Firefox desktop) or once the app is already installed —
// there's deliberately no fallback UI for those cases, matching "hide the
// button if the browser doesn't support it or it's already installed".
function isRunningStandalone() {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true // iOS Safari's own flag
  )
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [installed, setInstalled] = useState(isRunningStandalone)

  useEffect(() => {
    function handleBeforeInstallPrompt(e) {
      e.preventDefault() // stop the browser's own mini-infobar
      setDeferredPrompt(e)
    }
    function handleAppInstalled() {
      setInstalled(true)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    window.addEventListener('appinstalled', handleAppInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
      window.removeEventListener('appinstalled', handleAppInstalled)
    }
  }, [])

  async function install() {
    if (!deferredPrompt) return false
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    setDeferredPrompt(null) // the event can only be used once
    return outcome === 'accepted'
  }

  return {
    canInstall: !installed && !!deferredPrompt,
    install,
  }
}
