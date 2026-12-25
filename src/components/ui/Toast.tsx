import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { cn } from '@/lib/utils'

const icons = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: XCircle,
}

const tones = {
  success: 'text-lilac',
  info: 'text-lilac/80',
  warning: 'text-pale/85',
  error: 'text-pale/70',
}

export function ToastViewport() {
  const { toasts, removeToast } = useAppStore()

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[calc(100%-2.5rem)] max-w-sm flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const Icon = icons[toast.tone]
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.97 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border border-line-strong bg-night-800/95 px-4 py-3 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl"
            >
              <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tones[toast.tone])} strokeWidth={1.8} />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-snow">{toast.title}</p>
                {toast.description && (
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-pale/50">{toast.description}</p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="-mr-1 -mt-0.5 flex h-6 w-6 items-center justify-center rounded-md text-pale/35 hover:bg-white/[0.06] hover:text-snow"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
