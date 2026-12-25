import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Drawer({
  open,
  onClose,
  children,
  title,
  label,
  width = 'sm:max-w-[460px]',
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  title?: string
  label?: string
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-night-950/70 backdrop-blur-[3px]"
            onClick={onClose}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'absolute inset-y-0 right-0 flex w-full flex-col border-l border-line-strong bg-night-900 shadow-[-30px_0_80px_-20px_rgba(0,0,0,0.7)]',
              width,
            )}
            aria-label={label ?? title ?? 'Details panel'}
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <span className="text-label">{title ?? 'Details'}</span>
              <button
                onClick={onClose}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-pale/45 transition-colors hover:bg-white/[0.06] hover:text-snow"
                aria-label="Close panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="scroll-area flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
