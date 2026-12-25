import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  CalendarDays,
  CircleCheck,
  Download,
  FolderKanban,
  Plus,
  Search,
  Target,
  Users,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { mockProjects } from '@/data/mockProjects'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { Segmented } from '@/components/ui/Tabs'
import { SearchInput, Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Drawer } from '@/components/ui/Drawer'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatCurrency } from '@/lib/utils'
import type { Project, ProjectStatus } from '@/types'

type Filter = 'all' | ProjectStatus

function formatDate(value: string) {
  if (!value) return 'Dec 15, 2026'
  return new Date(`${value}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' })
}

export function Projects() {
  const { agents, openAgent, addToast, tasks } = useAppStore()
  const [projects, setProjects] = useState<Project[]>(mockProjects)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({
    name: '',
    client: '',
    value: '12000',
    due: '2026-12-15',
    description: '',
    agentIds: ['analyst'] as string[],
  })
  const navigate = useNavigate()

  const selected = projects.find((project) => project.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return projects.filter((project) => {
      const matchesFilter = filter === 'all' || project.status === filter
      const matchesQuery = `${project.name} ${project.client} ${project.description}`.toLowerCase().includes(normalized)
      return matchesFilter && matchesQuery
    })
  }, [projects, filter, query])

  const stats = useMemo(() => {
    const active = projects.filter((project) => project.status === 'In progress').length
    const value = projects.reduce((total, project) => total + project.value, 0)
    const atRisk = projects.filter((project) => project.status === 'At risk').length
    const avg = Math.round(projects.reduce((total, project) => total + project.progress, 0) / projects.length)
    return { active, value, atRisk, avg }
  }, [projects])

  const submitProject = (event: FormEvent) => {
    event.preventDefault()
    const next: Project = {
      id: `p-${Date.now()}`,
      name: form.name,
      client: form.client,
      status: 'Planning',
      progress: 0,
      value: Number(form.value) || 0,
      due: formatDate(form.due),
      agentIds: form.agentIds.length ? form.agentIds : ['analyst'],
      tasksDone: 0,
      tasksTotal: 0,
      description: form.description || 'New project created from the operations room.',
      updatedAt: 'Just now',
    }
    setProjects((current) => [next, ...current])
    setCreateOpen(false)
    addToast({ title: 'Project created', description: `${next.name} is now in planning.`, tone: 'success' })
    setForm({ name: '', client: '', value: '12000', due: '2026-12-15', description: '', agentIds: ['analyst'] })
  }

  const toggleAgent = (id: string) => {
    setForm((current) => ({
      ...current,
      agentIds: current.agentIds.includes(id)
        ? current.agentIds.filter((agentId) => agentId !== id)
        : [...current.agentIds, id],
    }))
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Delivery · Portfolio"
        title="Projects"
        description="Business outcomes your agents are actively delivering, from intake to handoff."
        actions={
          <>
            <Button variant="outline" onClick={() => addToast({ title: 'Portfolio export', description: 'Your project summary is being generated.', tone: 'info' })}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New project
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Active projects', value: String(stats.active).padStart(2, '0'), hint: 'In delivery right now', icon: FolderKanban },
          { label: 'Portfolio value', value: formatCurrency(stats.value, true), hint: 'Contracted revenue', icon: Target },
          { label: 'Average progress', value: `${stats.avg}%`, hint: 'Across all projects', icon: CircleCheck },
          { label: 'Needs attention', value: String(stats.atRisk).padStart(2, '0'), hint: 'At-risk projects', icon: Users },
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

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All', count: projects.length },
            { value: 'In progress', label: 'In progress', count: projects.filter((project) => project.status === 'In progress').length },
            { value: 'Planning', label: 'Planning', count: projects.filter((project) => project.status === 'Planning').length },
            { value: 'At risk', label: 'At risk', count: projects.filter((project) => project.status === 'At risk').length },
            { value: 'Completed', label: 'Completed', count: projects.filter((project) => project.status === 'Completed').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="Search projects…" className="w-full lg:w-[260px]" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No projects match this view"
          description="Try another status or create a new project to get started."
          action={<Button variant="outline" size="sm" onClick={() => { setFilter('all'); setQuery('') }}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((project) => (
            <button
              key={project.id}
              onClick={() => setSelectedId(project.id)}
              className="panel panel-hover group p-4 text-left animate-enter"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <StatusBadge status={project.status} />
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-pale/25">{project.client}</span>
                </div>
                <span className="font-mono text-[11px] text-pale/55">{formatCurrency(project.value, true)}</span>
              </div>

              <h2 className="mt-3 text-[14.5px] font-semibold tracking-[-0.015em] text-snow transition-colors group-hover:text-lilac">
                {project.name}
              </h2>
              <p className="mt-1 line-clamp-2 min-h-[32px] text-[10.5px] leading-relaxed text-pale/40">{project.description}</p>

              <div className="mt-4">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="font-mono text-[8.5px] uppercase tracking-[0.08em] text-pale/30">
                    {project.tasksDone}/{project.tasksTotal} tasks complete
                  </span>
                  <span className="font-mono text-[9px] text-lilac/70">{project.progress}%</span>
                </div>
                <Progress value={project.progress} size="xs" showGlow={false} />
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
                <div className="flex -space-x-1.5">
                  {project.agentIds.slice(0, 3).map((id) => {
                    const agent = agents.find((item) => item.id === id)
                    if (!agent) return null
                    return <AgentIcon key={id} icon={agent.icon} size="xs" className="ring-2 ring-night-900" />
                  })}
                  {project.agentIds.length > 3 && (
                    <span className="flex h-5 w-5 items-center justify-center rounded-md border border-line bg-night-800 font-mono text-[8px] text-pale/40 ring-2 ring-night-900">
                      +{project.agentIds.length - 3}
                    </span>
                  )}
                </div>
                <span className="flex items-center gap-1.5 text-[9px] text-pale/30">
                  <CalendarDays className="h-2.5 w-2.5" /> {project.due}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a project"
        description="Set the outcome, budget and agent team. The Operations Manager will build the delivery plan."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="new-project-form">
              <Plus className="h-3.5 w-3.5" /> Create project
            </Button>
          </div>
        }
      >
        <form id="new-project-form" onSubmit={submitProject} className="space-y-4">
          <Field label="Project name" htmlFor="project-name">
            <Input id="project-name" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Northwind client portal" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Client" htmlFor="project-client">
              <Input id="project-client" required value={form.client} onChange={(event) => setForm({ ...form, client: event.target.value })} placeholder="Northwind Studio" />
            </Field>
            <Field label="Contracted value" htmlFor="project-value">
              <Input id="project-value" type="number" min="0" step="500" value={form.value} onChange={(event) => setForm({ ...form, value: event.target.value })} />
            </Field>
            <Field label="Target delivery" htmlFor="project-due">
              <Input id="project-due" type="date" value={form.due} onChange={(event) => setForm({ ...form, due: event.target.value })} />
            </Field>
            <Field label="Lead agent" htmlFor="project-lead">
              <Select id="project-lead" value={form.agentIds[0]} onChange={(event) => setForm({ ...form, agentIds: [event.target.value, ...form.agentIds.slice(1)] })}>
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Description" htmlFor="project-description">
            <Textarea id="project-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Scope, success criteria and any constraints." />
          </Field>
          <div>
            <p className="mb-2 text-[11px] font-medium text-pale/65">Supporting agents</p>
            <div className="flex flex-wrap gap-1.5">
              {agents.map((agent) => {
                const active = form.agentIds.includes(agent.id)
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => toggleAgent(agent.id)}
                    className={active
                      ? 'flex items-center gap-1.5 rounded-lg border border-lavender/40 bg-lavender/15 px-2 py-1 text-[10px] text-lilac'
                      : 'flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-2 py-1 text-[10px] text-pale/40 hover:border-line-strong hover:text-pale/70'}
                  >
                    <AgentIcon icon={agent.icon} size="xs" />
                    {agent.name}
                  </button>
                )
              })}
            </div>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(selected)} onClose={() => setSelectedId(null)} title={selected?.client ?? 'Project'} label="Project details">
        {selected && (
          <div className="animate-enter">
            <div className="border-b border-line px-5 py-5">
              <div className="flex items-center gap-2">
                <StatusBadge status={selected.status} />
                <span className="font-mono text-[9px] text-pale/30">{selected.updatedAt}</span>
              </div>
              <h2 className="mt-2.5 text-[18px] font-semibold tracking-[-0.02em] text-snow">{selected.name}</h2>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Value</p>
                  <p className="mt-1 text-[15px] font-semibold text-snow">{formatCurrency(selected.value)}</p>
                </div>
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Due date</p>
                  <p className="mt-1 text-[11.5px] text-pale/70">{selected.due}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between text-[10px]">
                <span className="text-pale/40">{selected.tasksDone} of {selected.tasksTotal} tasks complete</span>
                <span className="font-mono text-lilac/70">{selected.progress}%</span>
              </div>
              <Progress value={selected.progress} size="sm" className="mt-2" />
            </div>

            <div className="space-y-5 px-5 py-5">
              <section>
                <p className="text-label mb-2">Overview</p>
                <p className="text-[11.5px] leading-relaxed text-pale/55">{selected.description}</p>
              </section>

              <section>
                <p className="text-label mb-2.5">Agent team</p>
                <div className="space-y-1.5">
                  {selected.agentIds.map((id) => {
                    const agent = agents.find((item) => item.id === id)
                    if (!agent) return null
                    return (
                      <button
                        key={id}
                        onClick={() => { setSelectedId(null); openAgent(agent.id) }}
                        className="flex w-full items-center gap-2.5 rounded-lg border border-line bg-white/[0.02] p-2.5 text-left transition-colors hover:border-lavender/30"
                      >
                        <AgentIcon icon={agent.icon} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-medium text-pale/80">{agent.name}</p>
                          <p className="truncate text-[9px] text-pale/30">{agent.role}</p>
                        </div>
                        <ArrowUpRight className="h-3 w-3 text-pale/25" />
                      </button>
                    )
                  })}
                </div>
              </section>

              <section>
                <p className="text-label mb-2.5">Delivery milestones</p>
                <div className="space-y-2">
                  {[
                    { title: 'Discovery & requirements', threshold: 10 },
                    { title: 'Proposal approved', threshold: 25 },
                    { title: 'Build & configuration', threshold: 55 },
                    { title: 'Review & handoff', threshold: 85 },
                  ].map((milestone) => {
                    const done = selected.progress >= milestone.threshold + 25
                    return (
                      <div key={milestone.title} className="flex items-center gap-2.5">
                        <span className={done ? 'flex h-4 w-4 items-center justify-center rounded-full bg-lilac/15 text-lilac' : 'flex h-4 w-4 items-center justify-center rounded-full border border-line'}>
                          {done && <CircleCheck className="h-2.5 w-2.5" />}
                        </span>
                        <span className={done ? 'flex-1 text-[11px] text-pale/70' : 'flex-1 text-[11px] text-pale/35'}>{milestone.title}</span>
                        <span className="font-mono text-[8.5px] text-pale/25">{done ? 'Done' : 'Queued'}</span>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section>
                <p className="text-label mb-2.5">Open tasks</p>
                <div className="space-y-1.5">
                  {tasks.filter((task) => task.project.toLowerCase().includes(selected.client.split(' ')[0].toLowerCase())).slice(0, 3).map((task) => (
                    <div key={task.id} className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10.5px] text-pale/65">{task.title}</p>
                        <StatusBadge status={task.status} className="scale-90" />
                      </div>
                    </div>
                  ))}
                  {tasks.filter((task) => task.project.toLowerCase().includes(selected.client.split(' ')[0].toLowerCase())).length === 0 && (
                    <p className="rounded-lg border border-dashed border-line px-3 py-4 text-center text-[10px] text-pale/25">
                      No open tasks for this project.
                    </p>
                  )}
                </div>
              </section>

              <div className="flex gap-2 border-t border-line pt-4">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => { setSelectedId(null); navigate('/tasks') }}
                >
                  Open task board <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addToast({ title: 'Project updated', description: `${selected.name} is on track.`, tone: 'success' })}
                >
                  Project status
                </Button>
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
