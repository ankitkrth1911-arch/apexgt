import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

const styles: Record<string, string> = {
  active: 'bg-lilac/[0.12] text-lilac border-lilac/25',
  processing: 'bg-lavender/20 text-pale border-lavender/40',
  waiting: 'bg-white/[0.04] text-pale/60 border-line-strong',
  paused: 'bg-white/[0.04] text-lilac/55 border-line',
  new: 'bg-lavender/15 text-pale border-lavender/25',
  qualified: 'bg-lavender/20 text-pale border-lavender/35',
  proposal: 'bg-lilac/[0.12] text-lilac border-lilac/30',
  won: 'bg-lilac/[0.16] text-lilac border-lilac/35',
  lost: 'bg-white/[0.03] text-pale/40 border-line',
  pending: 'bg-white/[0.05] text-pale/65 border-line-strong',
  'in progress': 'bg-lavender/20 text-pale border-lavender/35',
  review: 'bg-lilac/[0.12] text-lilac border-lilac/25',
  completed: 'bg-lilac/[0.1] text-lilac border-lilac/20',
  blocked: 'bg-white/[0.03] text-pale/45 border-line-strong border-dashed',
  draft: 'bg-white/[0.04] text-pale/55 border-line',
  sent: 'bg-lavender/20 text-pale border-lavender/30',
  accepted: 'bg-lilac/[0.14] text-lilac border-lilac/30',
  expired: 'bg-white/[0.03] text-pale/35 border-line',
  ready: 'bg-lilac/[0.12] text-lilac border-lilac/25',
  generating: 'bg-lavender/20 text-pale border-lavender/30',
  success: 'bg-lilac/[0.12] text-lilac border-lilac/25',
  running: 'bg-lavender/20 text-pale border-lavender/35',
  failed: 'bg-white/[0.03] text-pale/40 border-dashed border-line-strong',
  urgent: 'bg-lilac/[0.14] text-pale border-lilac/35',
  high: 'bg-lavender/20 text-pale border-lavender/30',
  medium: 'bg-white/[0.05] text-pale/65 border-line-strong',
  low: 'bg-white/[0.03] text-pale/50 border-line',
  planning: 'bg-white/[0.05] text-pale/70 border-line-strong',
  'at risk': 'bg-lilac/[0.1] text-lilac border-lilac/25',
}

const dots: Record<string, string> = {
  active: 'bg-lilac',
  processing: 'bg-lilac animate-pulse-soft',
  waiting: 'bg-pale/35',
  paused: 'bg-pale/25',
  won: 'bg-lilac',
  completed: 'bg-lilac',
  accepted: 'bg-lilac',
  ready: 'bg-lilac',
  success: 'bg-lilac',
  running: 'bg-lilac animate-pulse-soft',
  failed: 'bg-pale/25',
  lost: 'bg-pale/25',
  expired: 'bg-pale/25',
  urgent: 'bg-lilac',
}

const aliases: Record<string, string> = {
  'in-progress': 'in progress',
  'in_progress': 'in progress',
  atrisk: 'at risk',
  draft: 'draft',
}

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: string
  className?: string
  dot?: boolean
}) {
  const key = (aliases[status.toLowerCase()] ?? status.toLowerCase()) as string
  const style = styles[key] ?? 'bg-white/[0.04] text-pale/60 border-line-strong'
  const dotStyle = dots[key]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-[3px] text-[10.5px] font-medium leading-none tracking-[-0.01em]',
        style,
        className,
      )}
    >
      {dot && <span className={cn('h-1 w-1 rounded-full', dotStyle ?? 'bg-current opacity-50')} />}
      {status}
    </span>
  )
}

export function Badge({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode
  tone?: 'default' | 'lavender' | 'lilac' | 'muted'
  className?: string
}) {
  const tones = {
    default: 'border-line bg-white/[0.04] text-pale/65',
    lavender: 'border-lavender/30 bg-lavender/15 text-pale',
    lilac: 'border-lilac/30 bg-lilac/[0.1] text-lilac',
    muted: 'border-line bg-transparent text-pale/40',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em]',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
