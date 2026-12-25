import { useMemo, useState } from 'react'
import { ChevronRight, FilterX, Users } from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { Avatar } from '@/components/ui/Avatar'
import { StatusBadge } from '@/components/ui/Badge'
import { SearchInput, Select } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableShell, THead, TBody, TR, TH, TD, type SortDirection } from '@/components/ui/Table'
import { formatCurrency } from '@/lib/utils'
import type { Lead, LeadStatus } from '@/types'

type SortKey = 'customer' | 'budget' | 'status' | 'date'

const statuses: LeadStatus[] = ['New', 'Qualified', 'Proposal', 'Won', 'Lost']

export function LeadsTable({
  limit,
  onSelect,
  showToolbar = true,
}: {
  limit?: number
  onSelect?: (lead: Lead) => void
  showToolbar?: boolean
}) {
  const { leads } = useAppStore()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | LeadStatus>('all')
  const [sortKey, setSortKey] = useState<SortKey>('date')
  const [direction, setDirection] = useState<SortDirection>('desc')

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setDirection(key === 'customer' ? 'asc' : 'desc')
    }
  }

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const filtered = leads.filter((lead) => {
      const matchesQuery = `${lead.customer} ${lead.company} ${lead.requirement} ${lead.email} ${lead.source}`
        .toLowerCase()
        .includes(normalized)
      const matchesStatus = status === 'all' || lead.status === status
      return matchesQuery && matchesStatus
    })
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0
      if (sortKey === 'customer') comparison = a.customer.localeCompare(b.customer)
      if (sortKey === 'budget') comparison = a.budget - b.budget
      if (sortKey === 'status') comparison = a.status.localeCompare(b.status)
      if (sortKey === 'date') comparison = new Date(a.date).getTime() - new Date(b.date).getTime()
      return direction === 'asc' ? comparison : -comparison
    })
    return limit ? sorted.slice(0, limit) : sorted
  }, [leads, query, status, sortKey, direction, limit])

  return (
    <div>
      {showToolbar && (
        <div className="flex flex-col gap-2 border-b border-line px-4 py-2.5 sm:flex-row sm:items-center">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="Search leads…"
            className="w-full sm:max-w-[248px]"
          />
          <Select value={status} onChange={(event) => setStatus(event.target.value as 'all' | LeadStatus)} className="w-full sm:w-[138px]">
            <option value="all">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <div className="flex items-center justify-between gap-2 sm:ml-auto">
            <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-pale/25">
              {rows.length} of {leads.length} leads
            </span>
            {(query || status !== 'all') && (
              <button
                onClick={() => {
                  setQuery('')
                  setStatus('all')
                }}
                className="flex items-center gap-1 text-[10px] text-pale/35 hover:text-lilac"
              >
                <FilterX className="h-3 w-3" /> Clear
              </button>
            )}
          </div>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={Users}
            title="No leads match this view"
            description="Try a different status or clear your search to see the full pipeline."
          />
        </div>
      ) : (
        <TableShell className="min-h-[260px]">
          <THead>
            <tr className="border-b border-line">
              <TH sortable active={sortKey === 'customer'} direction={direction} onSort={() => toggleSort('customer')}>
                Customer
              </TH>
              <TH>Business requirement</TH>
              <TH sortable align="right" active={sortKey === 'budget'} direction={direction} onSort={() => toggleSort('budget')} className="text-right">
                Budget
              </TH>
              <TH sortable active={sortKey === 'status'} direction={direction} onSort={() => toggleSort('status')}>
                Lead status
              </TH>
              <TH>Assigned agent</TH>
              <TH sortable active={sortKey === 'date'} direction={direction} onSort={() => toggleSort('date')}>
                Date
              </TH>
              <TH><span className="sr-only">Open</span></TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((lead) => (
              <TR key={lead.id} onClick={() => onSelect?.(lead)}>
                <TD>
                  <div className="flex items-center gap-2.5">
                    <Avatar name={lead.customer} size="sm" tone="dark" />
                    <div className="min-w-0">
                      <p className="truncate text-[11.5px] font-medium text-pale/85">{lead.customer}</p>
                      <p className="truncate text-[9.5px] text-pale/35">{lead.company}</p>
                    </div>
                  </div>
                </TD>
                <TD>
                  <p className="max-w-[280px] truncate text-[11px] text-pale/60" title={lead.requirement}>
                    {lead.requirement}
                  </p>
                  <p className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.04em] text-pale/25">
                    {lead.id} · {lead.source}
                  </p>
                </TD>
                <TD align="right" className="whitespace-nowrap font-mono text-[11px] text-pale/75">
                  {formatCurrency(lead.budget)}
                </TD>
                <TD>
                  <StatusBadge status={lead.status} />
                </TD>
                <TD>
                  <span className="whitespace-nowrap text-[10.5px] text-pale/50">
                    {lead.agentId === 'sales'
                      ? 'Sales Manager'
                      : lead.agentId === 'analyst'
                        ? 'Business Analyst'
                        : 'Operations Manager'}
                  </span>
                </TD>
                <TD className="whitespace-nowrap text-[10px] text-pale/35">{lead.date}</TD>
                <TD align="right" className="w-8 pr-3">
                  <ChevronRight className="h-3.5 w-3.5 text-pale/20 opacity-0 transition-opacity group-hover:opacity-100" />
                </TD>
              </TR>
            ))}
          </TBody>
        </TableShell>
      )}
    </div>
  )
}
