import { useId } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

function Sparkline({ values }: { values: number[] }) {
  const id = useId().replace(/:/g, '')
  const width = 78
  const height = 28
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width
    const y = height - 3 - ((value - min) / range) * (height - 7)
    return [x, y] as const
  })
  const line = points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `M0,${height} L${points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L')} L${width},${height} Z`

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="shrink-0 overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`spark-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CFC8F8" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#CFC8F8" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#spark-${id})`} />
      <polyline
        points={line}
        fill="none"
        stroke="rgba(207,200,248,0.75)"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={points[points.length - 1][0]} cy={points[points.length - 1][1]} r="2" fill="#F1EEFF" />
    </svg>
  )
}

export function KpiCard({
  label,
  value,
  suffix,
  description,
  trend,
  trendDirection = 'up',
  icon: Icon,
  spark,
  delay = 0,
}: {
  label: string
  value: string
  suffix?: string
  description: string
  trend: string
  trendDirection?: 'up' | 'down' | 'flat'
  icon: LucideIcon
  spark: number[]
  delay?: number
}) {
  const TrendIcon = trendDirection === 'up' ? ArrowUpRight : trendDirection === 'down' ? ArrowDownRight : Minus
  return (
    <div
      className="panel panel-hover group relative overflow-hidden p-4 animate-enter"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="pointer-events-none absolute -right-8 -top-10 h-24 w-24 rounded-full bg-lavender/[0.08] blur-2xl transition-opacity duration-500 group-hover:opacity-150" />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-label">{label}</p>
          <div className="mt-2.5 flex items-baseline gap-1.5">
            <span className="text-[28px] font-semibold leading-none tracking-[-0.04em] text-snow">{value}</span>
            {suffix && <span className="text-[10px] text-pale/35">{suffix}</span>}
          </div>
        </div>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-lilac/75 transition-all duration-300 group-hover:border-lavender/30 group-hover:bg-lavender/15 group-hover:text-lilac">
          <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
        </span>
      </div>

      <div className="relative mt-4 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[10.5px] text-pale/40">{description}</p>
          <span
            className={cn(
              'mt-1.5 inline-flex items-center gap-0.5 rounded px-1 py-0.5 text-[9.5px] font-medium',
              trendDirection === 'flat'
                ? 'bg-white/[0.04] text-pale/55'
                : 'bg-lilac/[0.09] text-lilac/85',
            )}
          >
            <TrendIcon className="h-2.5 w-2.5" strokeWidth={2} />
            {trend}
          </span>
        </div>
        <Sparkline values={spark} />
      </div>
    </div>
  )
}
