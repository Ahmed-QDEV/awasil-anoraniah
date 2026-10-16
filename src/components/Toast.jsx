import { useEffect } from 'react'
import { CheckCircle2, XCircle, Info } from 'lucide-react'

// A simple, self-dismissing toast used across the app so save/delete/error
// feedback is always visible instead of failing silently.
//
// `toast` shape: { type: 'success' | 'error' | 'info', message, action? }
// `action` (optional, v1.0.1 — used by the smart sound suggestion):
// { label, onClick } renders a small button inside the toast; info toasts
// that carry an action stay a little longer so a child/parent can read it.
export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return
    const duration = toast.type === 'error' ? 4500 : toast.type === 'info' ? 8000 : 2200
    const timer = setTimeout(onDismiss, duration)
    return () => clearTimeout(timer)
  }, [toast, onDismiss])

  if (!toast) return null

  const isError = toast.type === 'error'
  const isInfo = toast.type === 'info'
  const Icon = isError ? XCircle : isInfo ? Info : CheckCircle2

  return (
    <div className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:left-4 z-[60] flex justify-center sm:justify-start">
      <div
        className={`flex items-center gap-2 px-5 py-3 rounded-2xl shadow-lg font-bold text-white max-w-md animate-pop ${
          isError ? 'bg-red-500' : isInfo ? 'bg-candy-purple' : 'bg-green-500'
        }`}
        role={isInfo ? 'status' : 'alert'}
      >
        <Icon className="w-5 h-5 shrink-0" />
        <span>{toast.message}</span>
        {toast.action && (
          <button
            type="button"
            onClick={() => {
              toast.action.onClick?.()
              onDismiss()
            }}
            className="ms-1 shrink-0 px-3 py-1 rounded-xl bg-white/25 hover:bg-white/35 text-sm font-extrabold transition"
          >
            {toast.action.label}
          </button>
        )}
      </div>
    </div>
  )
}
