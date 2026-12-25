import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export function Dropdown({
  trigger,
  children,
  align = 'end',
  className,
  contentClassName,
  ariaLabel,
}: {
  trigger: ReactNode
  children: ReactNode
  align?: 'start' | 'end'
  className?: string
  contentClassName?: string
  ariaLabel?: string
}) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointer)
    document.addEventListener('touchstart', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onPointer)
      document.removeEventListener('touchstart', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={ariaLabel}
        className="outline-none"
      >
        {trigger}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => {
              if ((event.target as HTMLElement).closest('[data-menu-item]')) setOpen(false)
            }}
            className={cn(
              'absolute top-[calc(100%+8px)] z-50 min-w-[200px] overflow-hidden rounded-xl border border-line-strong bg-night-850/98 p-1.5 shadow-[0_24px_60px_-18px_rgba(0,0,0,0.85)] backdrop-blur-xl',
              align === 'end' ? 'right-0' : 'left-0',
              contentClassName,
            )}
            role="menu"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function MenuItem({
  icon: Icon,
  children,
  onClick,
  danger = false,
  disabled = false,
  meta,
}: {
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>
  children: ReactNode
  onClick?: () => void
  danger?: boolean
  disabled?: boolean
  meta?: ReactNode
}) {
  return (
    <button
      type="button"
      role="menuitem"
      data-menu-item
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12px] transition-colors disabled:opacity-40',
        danger ? 'text-pale/60 hover:bg-white/[0.05] hover:text-snow' : 'text-pale/70 hover:bg-white/[0.06] hover:text-snow',
      )}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0 opacity-70" strokeWidth={1.8} />}
      <span className="flex-1">{children}</span>
      {meta && <span className="text-[10px] text-pale/35">{meta}</span>}
    </button>
  )
}

export function MenuSeparator() {
  return <div className="my-1 h-px bg-line" />
}

export function MenuLabel({ children }: { children: ReactNode }) {
  return <p className="px-2.5 pb-1 pt-1.5 text-label-sm">{children}</p>
}
