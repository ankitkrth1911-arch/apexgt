import type { ReactNode, ThHTMLAttributes } from 'react'
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SortDirection = 'asc' | 'desc'

export function TableShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('scroll-area overflow-x-auto', className)}>
      <table className="w-full min-w-[720px] border-collapse text-left">{children}</table>
    </div>
  )
}

export function THead({ children }: { children: ReactNode }) {
  return <thead>{children}</thead>
}

export function TBody({ children }: { children: ReactNode }) {
  return <tbody>{children}</tbody>
}

export function TR({
  children,
  className,
  onClick,
}: {
  children: ReactNode
  className?: string
  onClick?: () => void
}) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        'group border-b border-line/70 transition-colors last:border-0 hover:bg-white/[0.025]',
        onClick && 'cursor-pointer',
        className,
      )}
    >
      {children}
    </tr>
  )
}

export function TH({
  children,
  className,
  sortable,
  active,
  direction,
  onSort,
  align = 'left',
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & {
  sortable?: boolean
  active?: boolean
  direction?: SortDirection
  onSort?: () => void
  align?: 'left' | 'right'
}) {
  if (sortable) {
    return (
      <th
        className={cn(
          'whitespace-nowrap px-4 py-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em]',
          align === 'right' ? 'text-right' : 'text-left',
          active ? 'text-lilac/80' : 'text-pale/35',
          className,
        )}
        {...props}
      >
        <button
          onClick={onSort}
          className={cn(
            'inline-flex items-center gap-1 transition-colors hover:text-lilac',
            align === 'right' && 'flex-row-reverse',
          )}
        >
          {children}
          {active ? (
            direction === 'asc' ? (
              <ArrowUp className="h-3 w-3" />
            ) : (
              <ArrowDown className="h-3 w-3" />
            )
          ) : (
            <ArrowUpDown className="h-2.5 w-2.5 opacity-40" />
          )}
        </button>
      </th>
    )
  }
  return (
    <th
      className={cn(
        'whitespace-nowrap px-4 py-2.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.12em] text-pale/35',
        align === 'right' ? 'text-right' : 'text-left',
        className,
      )}
      {...props}
    >
      {children}
    </th>
  )
}

export function TD({
  children,
  className,
  align = 'left',
  colSpan,
}: {
  children: ReactNode
  className?: string
  align?: 'left' | 'right'
  colSpan?: number
}) {
  return (
    <td
      colSpan={colSpan}
      className={cn(
        'px-4 py-3 text-[12px] text-pale/70',
        align === 'right' && 'text-right',
        className,
      )}
    >
      {children}
    </td>
  )
}

export function useTableSort<T extends string>(
  value: T,
  direction: SortDirection,
  onToggle: (value: T) => void,
) {
  return {
    sortable: true,
    active: undefined,
    direction,
    onSort: () => onToggle(value),
  }
}
