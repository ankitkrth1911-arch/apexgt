import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  count?: number
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
  size = 'md',
}: {
  options: SegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
  size?: 'sm' | 'md'
}) {
  return (
    <div
      className={cn(
        'inline-flex items-center gap-0.5 rounded-[10px] border border-line bg-white/[0.025] p-0.5',
        className,
      )}
      role="tablist"
    >
      {options.map((option) => {
        const Icon = option.icon
        const active = option.value === value
        return (
          <button
            key={option.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'relative inline-flex items-center gap-1.5 rounded-lg font-medium transition-all duration-200',
              size === 'sm' ? 'h-7 px-2.5 text-[11px]' : 'h-8 px-3 text-[11.5px]',
              active
                ? 'bg-lavender/25 text-snow shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                : 'text-pale/45 hover:bg-white/[0.04] hover:text-pale/80',
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />}
            {option.label}
            {typeof option.count === 'number' && (
              <span
                className={cn(
                  'ml-0.5 rounded px-1 font-mono text-[9px]',
                  active ? 'bg-night-950/30 text-lilac' : 'bg-white/[0.05] text-pale/40',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ value: T; label: string; count?: number }>
  value: T
  onChange: (value: T) => void
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-5 border-b border-line', className)} role="tablist">
      {tabs.map((tab) => {
        const active = tab.value === value
        return (
          <button
            key={tab.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.value)}
            className={cn(
              'relative -mb-px flex items-center gap-1.5 pb-3 text-[12px] font-medium transition-colors',
              active ? 'text-snow' : 'text-pale/40 hover:text-pale/75',
            )}
          >
            {tab.label}
            {typeof tab.count === 'number' && (
              <span className="rounded bg-white/[0.05] px-1 font-mono text-[9px] text-pale/40">{tab.count}</span>
            )}
            {active && (
              <span className="absolute inset-x-0 -bottom-px h-px bg-gradient-to-r from-transparent via-lilac to-transparent" />
            )}
          </button>
        )
      })}
    </div>
  )
}
