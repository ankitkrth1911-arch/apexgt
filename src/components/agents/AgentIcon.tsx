import {
  BrainCircuit,
  Handshake,
  HeartHandshake,
  Landmark,
  Microscope,
  Workflow,
} from 'lucide-react'
import type { AgentIconKey } from '@/types'
import { cn } from '@/lib/utils'

const iconMap = {
  analyst: BrainCircuit,
  sales: Handshake,
  operations: Workflow,
  research: Microscope,
  finance: Landmark,
  support: HeartHandshake,
}

export function AgentIcon({
  icon,
  size = 'md',
  active = false,
  className,
}: {
  icon: AgentIconKey
  size?: 'xs' | 'sm' | 'md' | 'lg'
  active?: boolean
  className?: string
}) {
  const Icon = iconMap[icon] ?? BrainCircuit
  const sizes = {
    xs: { wrap: 'h-5 w-5 rounded-md', icon: 'h-2.5 w-2.5' },
    sm: { wrap: 'h-8 w-8 rounded-lg', icon: 'h-3.5 w-3.5' },
    md: { wrap: 'h-10 w-10 rounded-[11px]', icon: 'h-4.5 w-4.5' },
    lg: { wrap: 'h-14 w-14 rounded-2xl', icon: 'h-6 w-6' },
  }
  return (
    <span
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center border border-lavender/25 bg-gradient-to-br from-lavender/25 to-white/[0.02] text-lilac',
        sizes[size].wrap,
        active && 'shadow-[0_0_24px_-6px_rgba(207,200,248,0.5)]',
        className,
      )}
    >
      <Icon className={sizes[size].icon} strokeWidth={1.6} />
      {active && (
        <span className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full border border-night-850 bg-lilac shadow-[0_0_8px_rgba(207,200,248,0.8)]" />
      )}
    </span>
  )
}
