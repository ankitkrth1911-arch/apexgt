import { cn, initials } from '@/lib/utils'

export function Avatar({
  name,
  size = 'md',
  className,
  tone = 'lavender',
}: {
  name: string
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
  tone?: 'lavender' | 'lilac' | 'dark'
}) {
  const sizes = {
    xs: 'h-6 w-6 text-[9px]',
    sm: 'h-7 w-7 text-[10px]',
    md: 'h-8 w-8 text-[11px]',
    lg: 'h-10 w-10 text-xs',
  }
  const tones = {
    lavender: 'bg-gradient-to-br from-lavender to-night-600 text-snow border border-lilac/25',
    lilac: 'bg-gradient-to-br from-lilac to-lavender text-night-900 border border-white/30',
    dark: 'bg-night-700 text-lilac border border-line-strong',
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-wide',
        sizes[size],
        tones[tone],
        className,
      )}
      aria-hidden
    >
      {initials(name)}
    </span>
  )
}
