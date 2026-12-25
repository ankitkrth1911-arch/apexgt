import { ChevronDown, Search, X } from 'lucide-react'
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export const inputBase =
  'h-9.5 w-full rounded-[10px] border border-line bg-white/[0.03] px-3 text-[12.5px] text-snow placeholder:text-pale/30 transition-all duration-200 hover:border-line-strong focus:border-lavender/60 focus:bg-white/[0.045] focus:outline-none focus:ring-2 focus:ring-lavender/15'

export function Input({
  icon: Icon,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { icon?: LucideIcon }) {
  if (Icon) {
    return (
      <div className="relative">
        <Icon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-pale/35" />
        <input className={cn(inputBase, 'pl-9', className)} {...props} />
      </div>
    )
  }
  return <input className={cn(inputBase, className)} {...props} />
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  className,
  shortcut,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  shortcut?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-pale/35" />
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(inputBase, 'pl-9 pr-14')}
      />
      <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
        {value && (
          <button
            onClick={() => onChange('')}
            className="flex h-5 w-5 items-center justify-center rounded text-pale/35 hover:bg-white/[0.06] hover:text-snow"
            aria-label="Clear search"
          >
            <X className="h-3 w-3" />
          </button>
        )}
        {shortcut && !value && (
          <kbd className="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] text-pale/35">
            {shortcut}
          </kbd>
        )}
      </div>
    </div>
  )
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={cn('relative', className)}>
      <select
        className={cn(inputBase, 'cursor-pointer appearance-none pr-8 [&>option]:bg-night-850')}
        {...props}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-pale/40" />
    </div>
  )
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        inputBase,
        'h-auto min-h-[88px] resize-none py-2.5 leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

export function Field({
  label,
  hint,
  children,
  className,
  htmlFor,
}: {
  label: string
  hint?: string
  children: ReactNode
  className?: string
  htmlFor?: string
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <label htmlFor={htmlFor} className="flex items-center justify-between text-[11px] font-medium text-pale/65">
        {label}
        {hint && <span className="text-[10px] font-normal text-pale/30">{hint}</span>}
      </label>
      {children}
    </div>
  )
}

export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean
  onChange: (checked: boolean) => void
  label?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative h-[22px] w-[38px] shrink-0 rounded-full border transition-all duration-300 disabled:opacity-40',
        checked
          ? 'border-lavender/60 bg-lavender/80 shadow-[0_0_16px_-4px_rgba(124,107,174,0.9)]'
          : 'border-line-strong bg-white/[0.07]',
      )}
    >
      <span
        className={cn(
          'absolute top-1/2 h-[16px] w-[16px] -translate-y-1/2 rounded-full transition-all duration-300',
          checked ? 'left-[18px] bg-snow' : 'left-[3px] bg-pale/50',
        )}
      />
    </button>
  )
}
