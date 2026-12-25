import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'subtle' | 'danger'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary:
    'bg-lilac text-night-950 hover:bg-pale shadow-[0_2px_20px_-4px_rgba(207,200,248,0.35)] hover:shadow-[0_2px_28px_-4px_rgba(207,200,248,0.5)]',
  secondary:
    'bg-lavender text-snow hover:bg-lavender-bright border border-white/10 shadow-[0_4px_20px_-8px_rgba(124,107,174,0.9)]',
  ghost: 'text-lilac/65 hover:text-snow hover:bg-white/[0.06]',
  outline: 'border border-line-strong bg-white/[0.02] text-pale hover:bg-white/[0.06] hover:border-lilac/30',
  subtle: 'bg-lavender/15 text-lilac hover:bg-lavender/25 border border-lavender/15',
  danger: 'border border-lilac/25 bg-white/[0.02] text-pale/80 hover:bg-white/[0.06] hover:text-snow',
}

const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-xs gap-1.5 rounded-lg',
  md: 'h-9.5 px-4 text-[13px] gap-2 rounded-[10px]',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  icon: 'h-9 w-9 rounded-[10px] justify-center',
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  children?: ReactNode
}

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium tracking-[-0.01em] transition-all duration-200 disabled:pointer-events-none disabled:opacity-40',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
