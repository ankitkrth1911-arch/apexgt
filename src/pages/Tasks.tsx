import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  ClipboardList,
  Columns3,
  Download,
  ListChecks,
  Plus,
  ShieldAlert,
  Timer,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader, SectionHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { TasksTable } from '@/components/tables/TasksTable'
import { Modal } from '@/components/ui/Modal'
import { Drawer } from '@/components/ui/Drawer'
import { Field, Input, Select, Textarea, Toggle } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Tabs'
import { StatusBadge } from '@/components/ui/Badge'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'
import type { Task, TaskPriority, TaskStatus } from '@/types'

const boardStatuses: TaskStatus[] = ['Pending', 'In Progress', 'Review', 'Completed', 'Blocked']
const taskStatuses: TaskStatus[] = ['Pending', 'In Progress', 'Review', 'Completed', 'Blocked']
const priorities: TaskPriority[] = ['Urgent', 'High', 'Medium', 'Low']
const projects = ['Northwind Portal', 'Meridian Automation', 'Arcadia Onboarding', 'Finance Ops', 'Revenue Ops', 'Fern & Field Ops']

function formatDateInput(value: string) {
  if (!value) return 'Nov 30, 2026'
  const date = new Date(`${value}T00:00:00`)
  return date.toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

export function Tasks() {
  const { tasks, agents, addTask, updateTaskStatus, approveTask, addToast } = useAppStore()
  const [view, setView] = useState<'table' | 'board'>('table')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({
    title: '',
    agentId: 'operations',
    priority: 'Medium' as TaskPriority,
    due: '2026-11-07',
    project: projects[0],
    description: '',
    requiresApproval: false,
  })

  const selectedTask = tasks.find((task) => task.id === selectedId) ?? null

  const stats = useMemo(
    () => ({
      total: tasks.length,
      progress: tasks.filter((task) => task.status === 'In Progress').length,
      completed: tasks.filter((task) => task.status === 'Completed').length,
      blocked: tasks.filter((task) => task.status === 'Blocked').length,
      approvals: tasks.filter((task) => task.requiresApproval && task.status !== 'Completed').length,
    }),
    [tasks],
  )

  useEffect(() => {
    if (!createOpen) return
    setForm((current) => ({ ...current }))
  }, [createOpen])

  const submitTask = (event: FormEvent) => {
    event.preventDefault()
    addTask({
      title: form.title,
      agentId: form.agentId,
      priority: form.priority,
      status: 'Pending',
      due: formatDateInput(form.due),
      project: form.project,
      description: form.description || 'Created manually from the operations room.',
      requiresApproval: form.requiresApproval,
    })
    setCreateOpen(false)
    setForm({
      title: '',
      agentId: 'operations',
      priority: 'Medium',
      due: '2026-11-07',
      project: projects[0],
      description: '',
      requiresApproval: false,
    })
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Execution · Task queue"
        title="Task management"
        description="Work assigned by your agents, with human approval gates where it matters."
        actions={
          <>
            <Button variant="outline" onClick={() => addToast({ title: 'Export started', description: 'Task backlog CSV will be ready shortly.', tone: 'info' })}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New task
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Total tasks', value: String(stats.total).padStart(2, '0'), hint: 'This sprint', icon: ClipboardList },
          { label: 'In progress', value: String(stats.progress).padStart(2, '0'), hint: 'Across 3 agents', icon: Timer },
          { label: 'Completed', value: String(stats.completed).padStart(2, '0'), hint: 'Current sprint', icon: CheckCircle2 },
          { label: 'Blocked / approvals', value: String(stats.blocked + stats.approvals).padStart(2, '0'), hint: `${stats.approvals} await human review`, icon: ShieldAlert },
        ].map((item) => (
          <div key={item.label} className="panel flex items-center justify-between gap-3 px-4 py-3.5">
            <div>
              <p className="text-label">{item.label}</p>
              <p className="mt-1.5 text-[20px] font-semibold tracking-[-0.03em] text-snow">{item.value}</p>
              <p className="mt-0.5 text-[9.5px] text-pale/30">{item.hint}</p>
            </div>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.025] text-lilac/60">
              <item.icon className="h-3.5 w-3.5" strokeWidth={1.7} />
            </span>
          </div>
        ))}
      </div>

      <section className="panel overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          <SectionHeader
            title={view === 'table' ? 'All tasks' : 'Execution board'}
            description={view === 'table' ? 'Sort, filter and update task state inline.' : 'Move work through the queue. Click a card to inspect.'}
          />
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'table', label: 'List', icon: ListChecks },
              { value: 'board', label: 'Board', icon: Columns3 },
            ]}
          />
        </div>

        {view === 'table' ? (
          <TasksTable onSelect={(task) => setSelectedId(task.id)} />
        ) : (
          <div className="scroll-area overflow-x-auto p-4">
            <div className="grid min-w-[1040px] grid-cols-5 gap-3">
              {boardStatuses.map((status) => {
                const columnTasks = tasks.filter((task) => task.status === status)
                return (
                  <div key={status} className="flex flex-col rounded-xl border border-line bg-night-950/25">
                    <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <StatusBadge status={status} dot={false} />
                        <span className="font-mono text-[9px] text-pale/30">{columnTasks.length}</span>
                      </div>
                      <span className="h-1 w-1 rounded-full bg-pale/15" />
                    </div>
                    <div className="scroll-area flex-1 space-y-2 overflow-y-auto p-2" style={{ maxHeight: 480 }}>
                      {columnTasks.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-10 text-center">
                          <CircleDashed className="h-4 w-4 text-pale/20" />
                          <p className="mt-2 text-[9.5px] text-pale/25">No tasks here</p>
                        </div>
                      ) : (
                        columnTasks.map((task) => {
                          const agent = agents.find((item) => item.id === task.agentId)
                          return (
                            <button
                              key={task.id}
                              onClick={() => setSelectedId(task.id)}
                              className="w-full rounded-lg border border-line bg-night-850/90 p-2.5 text-left transition-colors hover:border-lilac/25 hover:bg-night-800"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-[8px] uppercase tracking-[0.06em] text-pale/25">{task.id}</span>
                                <StatusBadge status={task.priority} dot={false} className="scale-90" />
                              </div>
                              <p className="mt-1.5 text-[11px] font-medium leading-snug text-pale/85">{task.title}</p>
                              <p className="mt-1 truncate text-[9px] text-pale/30">{task.project}</p>
                              {task.requiresApproval && (
                                <span className="mt-1.5 inline-flex items-center gap-1 rounded border border-lilac/20 bg-lilac/[0.07] px-1.5 py-0.5 text-[8px] text-lilac/80">
                                  <ShieldAlert className="h-2 w-2" /> Approval gate
                                </span>
                              )}
                              <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                                {agent && (
                                  <span className="flex items-center gap-1.5">
                                    <AgentIcon icon={agent.icon} size="xs" />
                                    <span className="text-[8.5px] text-pale/35">{agent.name.split(' ')[0]}</span>
                                  </span>
                                )}
                                <span className={cn('font-mono text-[8px]', task.priority === 'Urgent' ? 'text-lilac/70' : 'text-pale/25')}>{task.due}</span>
                              </div>
                            </button>
                          )
                        })
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a task"
        description="Add work to the queue and assign it to an agent."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="new-task-form">
              <Plus className="h-3.5 w-3.5" /> Create task
            </Button>
          </div>
        }
      >
        <form id="new-task-form" onSubmit={submitTask} className="space-y-4">
          <Field label="Task name" htmlFor="task-title">
            <Input id="task-title" required value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="Prepare delivery plan" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Assigned agent" htmlFor="task-agent">
              <Select id="task-agent" value={form.agentId} onChange={(event) => setForm({ ...form, agentId: event.target.value })}>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Priority" htmlFor="task-priority">
              <Select id="task-priority" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value as TaskPriority })}>
                {priorities.map((priority) => (
                  <option key={priority} value={priority}>{priority}</option>
                ))}
              </Select>
            </Field>
            <Field label="Project" htmlFor="task-project">
              <Select id="task-project" value={form.project} onChange={(event) => setForm({ ...form, project: event.target.value })}>
                {projects.map((project) => (
                  <option key={project} value={project}>{project}</option>
                ))}
              </Select>
            </Field>
            <Field label="Due date" htmlFor="task-due">
              <Input id="task-due" type="date" required value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} />
            </Field>
          </div>
          <Field label="Description" htmlFor="task-description" hint="optional">
            <Textarea id="task-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="What needs to happen? Include acceptance criteria." />
          </Field>
          <div className="flex items-center justify-between rounded-lg border border-line bg-white/[0.02] px-3 py-2.5">
            <div>
              <p className="text-[11.5px] font-medium text-pale/75">Requires human approval</p>
              <p className="text-[9.5px] text-pale/30">Hold completion until an owner reviews it.</p>
            </div>
            <Toggle checked={form.requiresApproval} onChange={(checked) => setForm({ ...form, requiresApproval: checked })} label="Requires human approval" />
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(selectedTask)} onClose={() => setSelectedId(null)} title={selectedTask?.id ?? 'Task'} label="Task details">
        {selectedTask && (
          <div className="animate-enter">
            <div className="border-b border-line px-5 py-5">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-label mb-2">{selectedTask.project}</p>
                  <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.02em] text-snow">{selectedTask.title}</h2>
                </div>
                <StatusBadge status={selectedTask.priority} dot={false} />
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedTask.status} />
                {selectedTask.requiresApproval && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-lilac/25 bg-lilac/[0.08] px-2 py-[3px] text-[10px] text-lilac">
                    <ShieldAlert className="h-2.5 w-2.5" /> Approval required
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-5 px-5 py-5">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Due date</p>
                  <p className="mt-1 flex items-center gap-1.5 text-[11.5px] text-pale/70"><CalendarDays className="h-3 w-3 text-lavender" />{selectedTask.due}</p>
                </div>
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Created</p>
                  <p className="mt-1 text-[11.5px] text-pale/70">{selectedTask.createdAt}</p>
                </div>
              </div>

              <section>
                <p className="text-label mb-2">Status</p>
                <Select value={selectedTask.status} onChange={(event) => updateTaskStatus(selectedTask.id, event.target.value as TaskStatus)}>
                  {taskStatuses.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </Select>
              </section>

              <section>
                <p className="text-label mb-2">Description</p>
                <p className="rounded-lg border border-line bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-pale/55">{selectedTask.description}</p>
              </section>

              <section>
                <p className="text-label mb-2.5">Assigned agent</p>
                {(() => {
                  const agent = agents.find((item) => item.id === selectedTask.agentId)
                  if (!agent) return null
                  return (
                    <div className="flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3">
                      <AgentIcon icon={agent.icon} size="sm" active />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-medium text-pale/85">{agent.name}</p>
                        <p className="truncate text-[9.5px] text-pale/35">{agent.activity}</p>
                      </div>
                      <StatusBadge status={agent.status} />
                    </div>
                  )
                })()}
              </section>

              <section>
                <p className="text-label mb-2.5">Task history</p>
                <div className="space-y-2">
                  {[
                    { label: 'Task created by agent', time: selectedTask.createdAt },
                    { label: 'Assigned to execution queue', time: selectedTask.createdAt },
                    { label: `Current status: ${selectedTask.status}`, time: 'Just now' },
                  ].map((entry, index) => (
                    <div key={index} className="flex items-center gap-2.5 text-[10.5px]">
                      <span className={cn('h-1 w-1 rounded-full', index === 2 ? 'bg-lilac' : 'bg-lavender')} />
                      <span className="flex-1 text-pale/55">{entry.label}</span>
                      <span className="font-mono text-[8.5px] text-pale/25">{entry.time}</span>
                    </div>
                  ))}
                </div>
              </section>

              <div className="flex gap-2 border-t border-line pt-4">
                {selectedTask.requiresApproval && selectedTask.status !== 'Completed' && (
                  <Button
                    className="flex-1"
                    size="sm"
                    onClick={() => approveTask(selectedTask.id)}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve task
                  </Button>
                )}
                <Dropdown
                  align="end"
                  className="flex-1"
                  contentClassName="w-full"
                  trigger={
                    <span className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-line-strong bg-white/[0.02] text-[11.5px] text-pale/70 hover:bg-white/[0.05]">
                      Change status <ChevronDown className="h-3 w-3" />
                    </span>
                  }
                >
                  {taskStatuses.map((status) => (
                    <MenuItem key={status} onClick={() => updateTaskStatus(selectedTask.id, status)}>
                      {status}
                    </MenuItem>
                  ))}
                  <MenuSeparator />
                  <MenuItem onClick={() => addToast({ title: 'Task link copied', description: selectedTask.id, tone: 'info' })}>
                    Copy task link
                  </MenuItem>
                </Dropdown>
              </div>
              <p className="text-center text-[9px] text-pale/20">
                <ArrowUpRight className="mr-1 inline h-2.5 w-2.5" />
                Execution is tracked in the agent trace for 30 days.
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
