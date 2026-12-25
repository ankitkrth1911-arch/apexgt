import { useMemo, useState } from 'react'
import { Check, ChevronDown, ListChecks, ShieldAlert } from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { StatusBadge } from '@/components/ui/Badge'
import { SearchInput, Select } from '@/components/ui/Input'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableShell, THead, TBody, TR, TH, TD, type SortDirection } from '@/components/ui/Table'
import { Dropdown, MenuItem } from '@/components/ui/Dropdown'
import type { Task, TaskPriority, TaskStatus } from '@/types'

type SortKey = 'title' | 'priority' | 'status' | 'due'

const taskStatuses: TaskStatus[] = ['Pending', 'In Progress', 'Review', 'Completed', 'Blocked']
const priorities: Array<'all' | TaskPriority> = ['all', 'Urgent', 'High', 'Medium', 'Low']
const priorityWeight: Record<TaskPriority, number> = { Urgent: 0, High: 1, Medium: 2, Low: 3 }

function TaskStatusControl({ task }: { task: Task }) {
  const { updateTaskStatus } = useAppStore()
  return (
    <Dropdown
      align="start"
      contentClassName="min-w-[148px]"
      trigger={
        <span className="inline-flex cursor-pointer items-center gap-1 rounded-full transition-opacity hover:opacity-80">
          <StatusBadge status={task.status} />
          <ChevronDown className="h-2.5 w-2.5 text-pale/25" />
        </span>
      }
    >
      <p className="px-2.5 pb-1 pt-1.5 text-label-sm">Change status</p>
      {taskStatuses.map((status) => (
        <MenuItem
          key={status}
          icon={task.status === status ? Check : undefined}
          onClick={() => updateTaskStatus(task.id, status)}
          meta={task.status === status ? 'Current' : undefined}
        >
          {status}
        </MenuItem>
      ))}
    </Dropdown>
  )
}

export function TasksTable({
  limit,
  showToolbar = true,
  initialStatus = 'all',
  onSelect,
}: {
  limit?: number
  showToolbar?: boolean
  initialStatus?: 'all' | TaskStatus
  onSelect?: (task: Task) => void
}) {
  const { tasks, agents } = useAppStore()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | TaskStatus>(initialStatus)
  const [priority, setPriority] = useState<'all' | TaskPriority>('all')
  const [sortKey, setSortKey] = useState<SortKey>('due')
  const [direction, setDirection] = useState<SortDirection>('asc')

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setDirection((current) => (current === 'asc' ? 'desc' : 'asc'))
    else {
      setSortKey(key)
      setDirection(key === 'due' || key === 'title' ? 'asc' : 'desc')
    }
  }

  const rows = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const filtered = tasks.filter((task) => {
      const matchesQuery = `${task.title} ${task.id} ${task.project}`.toLowerCase().includes(normalized)
      const matchesStatus = status === 'all' || task.status === status
      const matchesPriority = priority === 'all' || task.priority === priority
      return matchesQuery && matchesStatus && matchesPriority
    })
    const sorted = [...filtered].sort((a, b) => {
      let comparison = 0
      if (sortKey === 'title') comparison = a.title.localeCompare(b.title)
      if (sortKey === 'priority') comparison = priorityWeight[a.priority] - priorityWeight[b.priority]
      if (sortKey === 'status') comparison = a.status.localeCompare(b.status)
      if (sortKey === 'due') comparison = new Date(a.due).getTime() - new Date(b.due).getTime()
      return direction === 'asc' ? comparison : -comparison
    })
    return limit ? sorted.slice(0, limit) : sorted
  }, [tasks, query, status, priority, sortKey, direction, limit])

  return (
    <div>
      {showToolbar && (
        <div className="flex flex-col gap-2 border-b border-line px-4 py-2.5 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search tasks…" className="w-full sm:max-w-[230px]" />
          <Select value={status} onChange={(event) => setStatus(event.target.value as 'all' | TaskStatus)} className="w-full sm:w-[130px]">
            <option value="all">All statuses</option>
            {taskStatuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select value={priority} onChange={(event) => setPriority(event.target.value as 'all' | TaskPriority)} className="w-full sm:w-[120px]">
            {priorities.map((item) => (
              <option key={item} value={item}>
                {item === 'all' ? 'All priorities' : item}
              </option>
            ))}
          </Select>
          <span className="font-mono text-[9px] uppercase tracking-[0.06em] text-pale/25 sm:ml-auto">
            {rows.length} tasks
          </span>
        </div>
      )}

      {rows.length === 0 ? (
        <div className="p-4">
          <EmptyState
            icon={ListChecks}
            title="No tasks in this view"
            description="Adjust the filters, or create a task and assign it to an agent."
          />
        </div>
      ) : (
        <TableShell>
          <THead>
            <tr className="border-b border-line">
              <TH sortable active={sortKey === 'title'} direction={direction} onSort={() => toggleSort('title')}>
                Task name
              </TH>
              <TH>Assigned agent</TH>
              <TH sortable active={sortKey === 'priority'} direction={direction} onSort={() => toggleSort('priority')}>
                Priority
              </TH>
              <TH sortable active={sortKey === 'status'} direction={direction} onSort={() => toggleSort('status')}>
                Status
              </TH>
              <TH sortable active={sortKey === 'due'} direction={direction} onSort={() => toggleSort('due')}>
                Due date
              </TH>
            </tr>
          </THead>
          <TBody>
            {rows.map((task) => {
              const agent = agents.find((item) => item.id === task.agentId)
              return (
                <TR key={task.id} onClick={onSelect ? () => onSelect(task) : undefined}>
                  <TD>
                    <div className="flex items-start gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[11.5px] font-medium text-pale/80">{task.title}</p>
                          {task.requiresApproval && (
                            <ShieldAlert className="h-3 w-3 shrink-0 text-lilac/80" aria-label="Requires human approval" />
                          )}
                        </div>
                        <p className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.04em] text-pale/25">
                          {task.id} · {task.project}
                        </p>
                      </div>
                    </div>
                  </TD>
                  <TD>
                    {agent && (
                      <span className="flex items-center gap-2 whitespace-nowrap">
                        <AgentIcon icon={agent.icon} size="xs" />
                        <span className="text-[10.5px] text-pale/50">{agent.name}</span>
                      </span>
                    )}
                  </TD>
                  <TD>
                    <StatusBadge status={task.priority} dot={false} />
                  </TD>
                  <TD>
                    <TaskStatusControl task={task} />
                  </TD>
                  <TD className="whitespace-nowrap font-mono text-[10px] text-pale/35">{task.due}</TD>
                </TR>
              )
            })}
          </TBody>
        </TableShell>
      )}
    </div>
  )
}
