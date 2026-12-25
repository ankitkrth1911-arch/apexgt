import { useMemo, useState, type FormEvent } from 'react'
import {
  Activity,
  Bot,
  Gauge,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  ScanSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Timer,
  Wrench,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { StatusBadge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { SearchInput, Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Tabs'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { Modal } from '@/components/ui/Modal'
import { EmptyState } from '@/components/ui/EmptyState'
import { formatNumber } from '@/lib/utils'
import type { AgentStatus } from '@/types'

type Filter = 'all' | AgentStatus

export function Agents() {
  const { agents, setAgentStatus, openAgent, addToast } = useAppStore()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [deployOpen, setDeployOpen] = useState(false)
  const [deployForm, setDeployForm] = useState({ name: '', role: '', template: 'Research analyst', description: '' })

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return agents.filter((agent) => {
      const matchesFilter = filter === 'all' || agent.status === filter
      const matchesQuery = `${agent.name} ${agent.role} ${agent.activity}`.toLowerCase().includes(normalized)
      return matchesFilter && matchesQuery
    })
  }, [agents, filter, query])

  const stats = useMemo(() => {
    const totalOps = agents.reduce((total, agent) => total + agent.operations, 0)
    const avgSuccess = agents.reduce((total, agent) => total + agent.successRate, 0) / agents.length
    const executing = agents.filter((agent) => agent.status === 'active' || agent.status === 'processing').length
    return { totalOps, avgSuccess, executing, interventions: 7 }
  }, [agents])

  const submitDeploy = (event: FormEvent) => {
    event.preventDefault()
    setDeployOpen(false)
    addToast({
      title: 'Agent provisioning queued',
      description: `${deployForm.name || 'New agent'} will appear in the roster once the backend is connected.`,
      tone: 'info',
    })
    setDeployForm({ name: '', role: '', template: 'Research analyst', description: '' })
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Workforce · Agent roster"
        title="Your AI agents"
        description="Monitor, control and inspect every agent operating inside your business."
        actions={
          <>
            <Button variant="outline" onClick={() => addToast({ title: 'Roster synced', description: 'Agent status is up to date.', tone: 'success' })}>
              <Activity className="h-3.5 w-3.5" /> Sync roster
            </Button>
            <Button onClick={() => setDeployOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Deploy agent
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Agents online', value: `${stats.executing}/${agents.length}`, hint: 'Executing right now', icon: Bot },
          { label: 'Total operations', value: formatNumber(stats.totalOps), hint: 'Across all agents', icon: Sparkles },
          { label: 'Avg. success rate', value: `${stats.avgSuccess.toFixed(1)}%`, hint: 'Last 30 days', icon: Gauge },
          { label: 'Interventions', value: String(stats.interventions).padStart(2, '0'), hint: 'Human actions this week', icon: ShieldCheck },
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
            { value: 'all', label: 'All agents', count: agents.length },
            { value: 'active', label: 'Active', count: agents.filter((agent) => agent.status === 'active').length },
            { value: 'processing', label: 'Processing', count: agents.filter((agent) => agent.status === 'processing').length },
            { value: 'waiting', label: 'Waiting', count: agents.filter((agent) => agent.status === 'waiting').length },
            { value: 'paused', label: 'Paused', count: agents.filter((agent) => agent.status === 'paused').length },
          ]}
        />
        <SearchInput value={query} onChange={setQuery} placeholder="Search agents…" className="w-full lg:w-[260px]" />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No agents match this view"
          description="Try another status filter or clear the search to see the full roster."
          action={<Button variant="outline" size="sm" onClick={() => { setQuery(''); setFilter('all') }}>Clear filters</Button>}
        />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          {filtered.map((agent) => {
            const paused = agent.status === 'paused'
            return (
              <div
                key={agent.id}
                className="panel panel-hover group relative overflow-hidden p-4 animate-enter"
                onClick={() => openAgent(agent.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    openAgent(agent.id)
                  }
                }}
              >
                <div className="pointer-events-none absolute inset-0 agent-card-gradient opacity-50" />
                <div className="relative">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <AgentIcon icon={agent.icon} size="lg" active={!paused} />
                      <div className="min-w-0 pt-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-snow">{agent.name}</h2>
                          <StatusBadge status={agent.status} />
                        </div>
                        <p className="mt-1 text-[10.5px] text-pale/40">{agent.role}</p>
                        <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-pale/25">
                          {agent.code} · {agent.model}
                        </p>
                      </div>
                    </div>
                    <div onClick={(event) => event.stopPropagation()}>
                      <Dropdown
                        align="end"
                        ariaLabel={`Actions for ${agent.name}`}
                        trigger={
                          <span className="flex h-7 w-7 items-center justify-center rounded-md text-pale/35 hover:bg-white/[0.06] hover:text-snow">
                            <MoreHorizontal className="h-4 w-4" />
                          </span>
                        }
                      >
                        <MenuItem icon={ScanSearch} onClick={() => openAgent(agent.id)}>Inspect agent</MenuItem>
                        <MenuItem icon={paused ? Play : Pause} onClick={() => setAgentStatus(agent.id, paused ? 'active' : 'paused')}>
                          {paused ? 'Resume agent' : 'Pause agent'}
                        </MenuItem>
                        <MenuSeparator />
                        <MenuItem icon={Wrench} onClick={() => addToast({ title: 'Tool access', description: `${agent.name} has ${agent.tools.length} tools enabled.`, tone: 'info' })}>
                          Manage tools
                        </MenuItem>
                      </Dropdown>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[32px] text-[11px] leading-relaxed text-pale/45">{agent.description}</p>

                  <div className="mt-3 rounded-lg border border-white/[0.055] bg-night-950/35 px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-pale/30">
                        <span className="h-1 w-1 rounded-full bg-lilac/80 animate-pulse-soft" />
                        {paused ? 'Paused' : 'Current activity'}
                      </span>
                      <span className="font-mono text-[9px] text-lilac/70">{agent.progress}%</span>
                    </div>
                    <p className="mt-1 truncate text-[11px] font-medium text-pale/80">{agent.activity}</p>
                    <Progress value={agent.progress} size="xs" className="mt-2" showGlow={false} />
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-white/[0.055] bg-white/[0.055]">
                    {agent.metrics.map((metric) => (
                      <div key={metric.label} className="bg-night-850 px-2 py-2">
                        <p className="truncate text-[8px] uppercase tracking-[0.06em] text-pale/30">{metric.label}</p>
                        <p className="mt-0.5 text-[12.5px] font-semibold text-snow">{metric.value}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <div className="flex items-center gap-3 text-[9.5px] text-pale/30">
                      <span className="flex items-center gap-1"><Timer className="h-2.5 w-2.5" />{agent.uptime}</span>
                      <span className="flex items-center gap-1"><Wrench className="h-2.5 w-2.5" />{agent.tools.length} tools</span>
                    </div>
                    <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
                      <button
                        onClick={() => setAgentStatus(agent.id, paused ? 'active' : 'paused')}
                        className="flex h-7 items-center gap-1 rounded-md border border-line bg-white/[0.02] px-2 text-[9.5px] text-pale/50 transition-colors hover:border-line-strong hover:text-pale/80"
                      >
                        {paused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
                        {paused ? 'Start' : 'Pause'}
                      </button>
                      <button
                        onClick={() => openAgent(agent.id)}
                        className="flex h-7 items-center gap-1 rounded-md border border-lavender/25 bg-lavender/15 px-2 text-[9.5px] text-lilac transition-colors hover:bg-lavender/25"
                      >
                        Open <ScanSearch className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={deployOpen}
        onClose={() => setDeployOpen(false)}
        title="Deploy a new agent"
        description="Choose a template and define the role. Provisioning is mocked in this preview."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setDeployOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="deploy-agent-form">
              <Plus className="h-3.5 w-3.5" /> Deploy agent
            </Button>
          </div>
        }
      >
        <form id="deploy-agent-form" onSubmit={submitDeploy} className="space-y-4">
          <Field label="Agent name" htmlFor="agent-name">
            <Input id="agent-name" required value={deployForm.name} onChange={(event) => setDeployForm({ ...deployForm, name: event.target.value })} placeholder="Revenue Analyst" />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Role" htmlFor="agent-role">
              <Input id="agent-role" required value={deployForm.role} onChange={(event) => setDeployForm({ ...deployForm, role: event.target.value })} placeholder="Pipeline analysis" />
            </Field>
            <Field label="Template" htmlFor="agent-template">
              <Select id="agent-template" value={deployForm.template} onChange={(event) => setDeployForm({ ...deployForm, template: event.target.value })}>
                {['Research analyst', 'Sales operator', 'Operations coordinator', 'Finance controller', 'Customer success'].map((template) => (
                  <option key={template} value={template}>{template}</option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label="Operating instructions" htmlFor="agent-description">
            <Textarea id="agent-description" value={deployForm.description} onChange={(event) => setDeployForm({ ...deployForm, description: event.target.value })} placeholder="Describe what this agent should own, its guardrails and escalation rules." />
          </Field>
          <div className="rounded-lg border border-line bg-white/[0.02] p-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-pale/65">
              <Sparkles className="h-3 w-3 text-lilac" /> Included with every agent
            </p>
            <p className="mt-1 text-[10px] leading-relaxed text-pale/35">
              Shared memory, execution traces, approval guardrails and access to the workspace tool registry.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  )
}
