import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
}: {
  icon: LucideIcon
  title: string
  description?: string
  action?: ReactNode
  className?: string
  compact?: boolean
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-white/[0.015] px-6 text-center',
        compact ? 'py-8' : 'py-14',
        className,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white/[0.03]">
        <Icon className="h-4.5 w-4.5 text-lilac/60" strokeWidth={1.6} />
      </div>
      <p className="text-[13px] font-semibold text-pale">{title}</p>
      {description && <p className="mt-1 max-w-sm text-xs leading-relaxed text-pale/45">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
