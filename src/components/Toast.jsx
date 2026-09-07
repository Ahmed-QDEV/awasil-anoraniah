import { useEffect } from 'react'
import { CheckCircle2, XCircle } from 'lucide-react'

// A simple, self-dismissing toast used across the app so save/delete/error
// feedback is always visible instead of failing silently.
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(onDismiss, toast.type === 'error' ? 4500 : 2200)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const isError = toast.type === 'error'

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 z-[60] flex justify-center sm:justify-start">
      <div
        className={`flex items-center gap-2 px-5 py-3 rounded-2xl shadow-lg font-bold text-white max-w-md animate-pop ${
          isError ? 'bg-red-500' : 'bg-green-500'
        }`}
        role="alert"
      >
        {isError ? <XCircle className="w-5 h-5 shrink-0" /> : <CheckCircle2 className="w-5 h-5 shrink-0" />}
        <span>{toast.message}</span>
      </div>
    </div>
  )
}
