import { motion } from 'framer-motion'
import { cn, clamp } from '@/lib/utils'

export function Progress({
  value,
  tone = 'lavender',
  size = 'sm',
  className,
  showGlow = true,
}: {
  value: number
  tone?: 'lavender' | 'lilac' | 'pale'
  size?: 'xs' | 'sm' | 'md'
  className?: string
  showGlow?: boolean
}) {
  const heights = { xs: 'h-0.5', sm: 'h-1', md: 'h-1.5' }
  const gradients = {
    lavender: 'from-lavender to-lilac',
    lilac: 'from-lilac/80 to-pale',
    pale: 'from-pale/50 to-pale/80',
  }
  return (
    <div className={cn('w-full overflow-hidden rounded-full bg-white/[0.07]', heights[size], className)}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${clamp(value)}%` }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className={cn('h-full rounded-full bg-gradient-to-r', gradients[tone], showGlow && 'shadow-[0_0_10px_rgba(207,200,248,0.35)]')}
      />
    </div>
  )
}

export function RadialProgress({
  value,
  size = 72,
  stroke = 5,
  children,
}: {
  value: number
  size?: number
  stroke?: number
  children?: React.ReactNode
}) {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamp(value) / 100) * circumference
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="rgba(207,200,248,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#radial-progress)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
        <defs>
          <linearGradient id="radial-progress" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C6BAE" />
            <stop offset="100%" stopColor="#CFC8F8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  )
}
