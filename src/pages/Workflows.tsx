import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronRight,
  CirclePlay,
  Clock3,
  GitBranch,
  LayoutTemplate,
  MoreHorizontal,
  Pause,
  Pencil,
  Play,
  Plus,
  Search,
  Settings2,
  Trash2,
  Workflow as WorkflowIcon,
  Zap,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader, SectionHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { Segmented } from '@/components/ui/Tabs'
import { SearchInput, Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { EmptyState } from '@/components/ui/EmptyState'
import { TableShell, THead, TBody, TR, TH, TD } from '@/components/ui/Table'
import { cn, formatNumber, uid } from '@/lib/utils'
import type { RunRecord, Workflow, WorkflowStatus, WorkflowStep } from '@/types'

type Filter = 'all' | WorkflowStatus

export function Workflows() {
  const { workflows, agents, updateWorkflow, addWorkflow, recordRun, openAgent, addToast } = useAppStore()
  const location = useLocation()
  const [selectedId, setSelectedId] = useState(workflows[0]?.id ?? '')
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(false)
  const [draftSteps, setDraftSteps] = useState<WorkflowStep[]>([])
  const [newStep, setNewStep] = useState({ agentId: 'analyst', name: '' })
  const [createOpen, setCreateOpen] = useState(false)
  const [createForm, setCreateForm] = useState({ name: '', description: '', agentId: 'analyst' })
  const [runProgress, setRunProgress] = useState<number | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const selected = workflows.find((workflow) => workflow.id === selectedId) ?? workflows[0]

  useEffect(() => {
    const state = location.state as { workflowId?: string } | null
    if (state?.workflowId) setSelectedId(state.workflowId)
  }, [location.state])

  useEffect(() => {
    setEditing(false)
    if (intervalRef.current) clearInterval(intervalRef.current)
    setRunProgress(null)
    if (selected) setDraftSteps(selected.steps)
  }, [selectedId, selected?.steps])

  useEffect(
    () => () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    },
    [],
  )

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return workflows.filter((workflow) => {
      const matchesFilter = filter === 'all' || workflow.status === filter
      const matchesQuery = `${workflow.name} ${workflow.description}`.toLowerCase().includes(normalized)
      return matchesFilter && matchesQuery
    })
  }, [workflows, filter, query])

  const stats = useMemo(
    () => ({
      active: workflows.filter((workflow) => workflow.status === 'Active').length,
      runs: workflows.reduce((total, workflow) => total + workflow.runs, 0),
      success: Math.round(
        workflows.filter((workflow) => workflow.runs > 0).reduce((total, workflow) => total + workflow.successRate, 0) /
          Math.max(1, workflows.filter((workflow) => workflow.runs > 0).length),
      ),
      running: runProgress !== null ? 1 : 0,
    }),
    [workflows, runProgress],
  )

  const startEditing = () => {
    if (!selected) return
    setDraftSteps(selected.steps)
    setEditing(true)
  }

  const saveSteps = () => {
    if (!selected) return
    if (draftSteps.length === 0) {
      addToast({ title: 'Add at least one step', description: 'A workflow needs one agent step to run.', tone: 'warning' })
      return
    }
    updateWorkflow({ ...selected, steps: draftSteps })
    setEditing(false)
    addToast({ title: 'Workflow saved', description: `${draftSteps.length} steps in ${selected.name}.`, tone: 'success' })
  }

  const addStep = () => {
    const agent = agents.find((item) => item.id === newStep.agentId)
    if (!agent) return
    setDraftSteps((current) => [
      ...current,
      {
        id: uid('step'),
        agentId: agent.id,
        name: newStep.name || `${agent.name.split(' ')[0]} step`,
        description: `Runs ${agent.role.toLowerCase()}.`,
      },
    ])
    setNewStep({ agentId: newStep.agentId, name: '' })
  }

  const moveStep = (index: number, direction: -1 | 1) => {
    setDraftSteps((current) => {
      const next = [...current]
      const target = index + direction
      if (target < 0 || target >= next.length) return current
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const runWorkflow = () => {
    if (!selected || runProgress !== null || selected.steps.length === 0) return
    setEditing(false)
    setRunProgress(2)
    addToast({ title: 'Workflow started', description: `${selected.name} · ${selected.steps.length} agents engaged.`, tone: 'info' })
    intervalRef.current = setInterval(() => {
      setRunProgress((current) => {
        const next = (current ?? 0) + 4
        if (next >= 100) {
          if (intervalRef.current) clearInterval(intervalRef.current)
          const run: RunRecord = {
            id: `run-${Date.now()}`,
            startedAt: 'Nov 04, 19:08',
            duration: '2m 12s',
            status: 'Success',
            trigger: 'Manual run',
          }
          recordRun(selected.id, run)
          addToast({ title: 'Workflow completed', description: 'Execution finished successfully. All steps passed.', tone: 'success' })
          setRunProgress(null)
          return 100
        }
        return next
      })
    }, 100)
  }

  const toggleStatus = () => {
    if (!selected) return
    const nextStatus: WorkflowStatus = selected.status === 'Active' ? 'Paused' : 'Active'
    updateWorkflow({ ...selected, status: nextStatus })
    addToast({
      title: nextStatus === 'Active' ? 'Workflow activated' : 'Workflow paused',
      description: `${selected.name} is now ${nextStatus.toLowerCase()}.`,
      tone: nextStatus === 'Active' ? 'success' : 'warning',
    })
  }

  const submitCreate = (event: FormEvent) => {
    event.preventDefault()
    const agent = agents.find((item) => item.id === createForm.agentId) ?? agents[0]
    const next: Workflow = {
      id: `wf-${Date.now()}`,
      name: createForm.name,
      description: createForm.description || 'New workflow created in the operations room.',
      status: 'Draft',
      runs: 0,
      successRate: 0,
      avgDuration: '—',
      lastRun: 'Never',
      steps: [
        {
          id: uid('step'),
          agentId: agent.id,
          name: 'Analyse intake',
          description: `Runs ${agent.role.toLowerCase()}.`,
        },
      ],
      history: [],
    }
    addWorkflow(next)
    setSelectedId(next.id)
    setCreateOpen(false)
    setCreateForm({ name: '', description: '', agentId: 'analyst' })
    addToast({ title: 'Workflow created', description: `${next.name} is in draft. Add steps to complete it.`, tone: 'success' })
    setEditing(true)
    setDraftSteps(next.steps)
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Automation · Orchestration"
        title="Workflows"
        description="Design multi-agent sequences, run them and inspect every execution."
        actions={
          <>
            <Button variant="outline" onClick={() => addToast({ title: 'Templates', description: 'Template gallery is available in the full release.', tone: 'info' })}>
              <LayoutTemplate className="h-3.5 w-3.5" /> Templates
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Create workflow
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Active workflows', value: String(stats.active).padStart(2, '0'), hint: 'Running on schedule', icon: GitBranch },
          { label: 'Total executions', value: formatNumber(stats.runs), hint: 'All time', icon: CirclePlay },
          { label: 'Avg. success rate', value: `${stats.success}%`, hint: 'Across executed runs', icon: Zap },
          { label: 'Running now', value: String(stats.running).padStart(2, '0'), hint: 'Live workflow', icon: Play },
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

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="panel overflow-hidden xl:col-span-4">
          <div className="space-y-2.5 border-b border-line p-3">
            <div className="flex items-center justify-between">
              <SectionHeader title="Workflow library" description={`${workflows.length} sequences`} />
              <Button variant="ghost" size="icon" onClick={() => setCreateOpen(true)} aria-label="Create workflow">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <SearchInput value={query} onChange={setQuery} placeholder="Search workflows…" />
            <Segmented
              size="sm"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: 'All' },
                { value: 'Active', label: 'Active' },
                { value: 'Paused', label: 'Paused' },
                { value: 'Draft', label: 'Draft' },
              ]}
              className="w-full [&>button]:flex-1"
            />
          </div>
          <div className="scroll-area max-h-[620px] space-y-1.5 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <EmptyState compact icon={Search} title="No workflows" description="Try a different filter." className="m-2" />
            ) : (
              filtered.map((workflow) => (
                <button
                  key={workflow.id}
                  onClick={() => setSelectedId(workflow.id)}
                  className={cn(
                    'w-full rounded-xl border p-3 text-left transition-all duration-200',
                    selected?.id === workflow.id
                      ? 'border-lavender/40 bg-lavender/[0.12]'
                      : 'border-transparent bg-white/[0.015] hover:border-line-strong hover:bg-white/[0.03]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-pale/85">{workflow.name}</p>
                      <p className="mt-1 line-clamp-2 text-[9.5px] leading-relaxed text-pale/30">{workflow.description}</p>
                    </div>
                    <StatusBadge status={workflow.status} dot={false} />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="flex -space-x-1">
                      {workflow.steps.map((step) => {
                        const agent = agents.find((item) => item.id === step.agentId)
                        if (!agent) return null
                        return <AgentIcon key={step.id} icon={agent.icon} size="xs" className="ring-2 ring-night-900" />
                      })}
                    </div>
                    <div className="flex items-center gap-2 font-mono text-[8.5px] text-pale/30">
                      <span>{workflow.runs} runs</span>
                      <span className="h-2 w-px bg-line" />
                      <span className={workflow.successRate >= 90 ? 'text-lilac/65' : ''}>{workflow.successRate}%</span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-line p-2">
            <button
              onClick={() => setCreateOpen(true)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong py-2.5 text-[10.5px] text-pale/35 transition-colors hover:border-lavender/40 hover:text-lilac"
            >
              <Plus className="h-3 w-3" /> New workflow
            </button>
          </div>
        </section>

        <section className="panel overflow-hidden xl:col-span-8">
          {!selected ? (
            <EmptyState icon={WorkflowIcon} title="No workflow selected" description="Choose a sequence from the library." />
          ) : (
            <>
              <div className="border-b border-line px-5 py-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[16px] font-semibold tracking-[-0.02em] text-snow">{selected.name}</h2>
                      <StatusBadge status={selected.status} />
                    </div>
                    <p className="mt-1 max-w-xl text-[11px] leading-relaxed text-pale/40">{selected.description}</p>
                    <p className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[8.5px] uppercase tracking-[0.06em] text-pale/25">
                      <span>{selected.runs} runs</span>
                      <span>{selected.successRate}% success</span>
                      <span>avg {selected.avgDuration}</span>
                      <span>last run {selected.lastRun}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {editing ? (
                      <>
                        <Button variant="ghost" size="sm" onClick={() => { setEditing(false); setDraftSteps(selected.steps) }}>Cancel</Button>
                        <Button size="sm" onClick={saveSteps}><Check className="h-3.5 w-3.5" /> Save</Button>
                      </>
                    ) : (
                      <>
                        <Dropdown
                          align="end"
                          trigger={
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-pale/45 hover:bg-white/[0.05] hover:text-snow">
                              <MoreHorizontal className="h-4 w-4" />
                            </span>
                          }
                        >
                          <MenuItem icon={Pencil} onClick={startEditing}>Edit sequence</MenuItem>
                          <MenuItem icon={selected.status === 'Paused' ? Play : Pause} onClick={toggleStatus}>
                            {selected.status === 'Paused' ? 'Activate workflow' : 'Pause workflow'}
                          </MenuItem>
                          <MenuSeparator />
                          <MenuItem icon={Settings2} onClick={() => addToast({ title: 'Workflow settings', description: 'Guardrails and retry policy are available in production.', tone: 'info' })}>
                            Settings
                          </MenuItem>
                        </Dropdown>
                        <Button variant="outline" size="sm" onClick={startEditing}>
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Button>
                        <Button size="sm" onClick={runWorkflow} disabled={runProgress !== null || selected.steps.length === 0 || selected.status === 'Paused'}>
                          {runProgress !== null ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                          {runProgress !== null ? 'Running' : 'Run workflow'}
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {runProgress !== null && (
                  <div className="mt-3 flex items-center gap-3 rounded-lg border border-lavender/20 bg-lavender/[0.07] px-3 py-2">
                    <span className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-lilac">
                      <span className="h-1.5 w-1.5 rounded-full bg-lilac animate-pulse-soft" /> Executing
                    </span>
                    <Progress value={runProgress} size="xs" className="flex-1" showGlow={false} />
                    <span className="font-mono text-[9px] text-pale/40">{runProgress}%</span>
                  </div>
                )}
              </div>

              <div className="border-b border-line px-5 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <SectionHeader
                    title="Agent sequence"
                    description={editing ? 'Reorder steps, add agents, then save the workflow.' : 'Click any step to inspect the agent.'}
                  />
                  <span className="hidden font-mono text-[8.5px] uppercase tracking-[0.08em] text-pale/25 sm:block">
                    {editing ? draftSteps.length : selected.steps.length} steps
                  </span>
                </div>

                <div className="scroll-area flex items-stretch gap-2 overflow-x-auto pb-1">
                  {(editing ? draftSteps : selected.steps).map((step, index) => {
                    const agent = agents.find((item) => item.id === step.agentId)
                    if (!agent) return null
                    const stepSize = 100 / (editing ? draftSteps.length : selected.steps.length)
                    const completed = runProgress !== null && runProgress >= (index + 1) * stepSize
                    const activeStep = runProgress !== null && runProgress >= index * stepSize && !completed
                    return (
                      <div key={step.id} className="flex shrink-0 items-center gap-2">
                        <div
                          className={cn(
                            'relative flex h-full w-[172px] flex-col rounded-xl border p-2.5 transition-colors',
                            completed
                              ? 'border-lilac/35 bg-lilac/[0.07]'
                              : activeStep
                                ? 'border-lavender/50 bg-lavender/[0.12]'
                                : 'border-line bg-white/[0.02]',
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[8px] uppercase tracking-[0.08em] text-pale/25">
                              Step {String(index + 1).padStart(2, '0')}
                            </span>
                            {completed ? (
                              <Check className="h-3 w-3 text-lilac" />
                            ) : activeStep ? (
                              <span className="h-1.5 w-1.5 rounded-full bg-lilac animate-pulse-soft" />
                            ) : (
                              <span className="h-1.5 w-1.5 rounded-full bg-pale/15" />
                            )}
                          </div>
                          <div className="mt-2 flex items-start gap-2">
                            <AgentIcon icon={agent.icon} size="sm" active={activeStep} />
                            {editing ? (
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[10.5px] font-medium text-pale/80">{step.name}</p>
                                <p className="mt-0.5 truncate text-[8.5px] text-pale/30">{agent.name}</p>
                                <div className="mt-1.5 flex items-center gap-0.5">
                                  <button onClick={() => moveStep(index, -1)} disabled={index === 0} className="flex h-5 w-5 items-center justify-center rounded border border-line text-pale/40 hover:text-snow disabled:opacity-25" aria-label="Move step up">
                                    <ArrowUp className="h-2.5 w-2.5" />
                                  </button>
                                  <button onClick={() => moveStep(index, 1)} disabled={index === draftSteps.length - 1} className="flex h-5 w-5 items-center justify-center rounded border border-line text-pale/40 hover:text-snow disabled:opacity-25" aria-label="Move step down">
                                    <ArrowDown className="h-2.5 w-2.5" />
                                  </button>
                                  <button
                                    onClick={() => setDraftSteps((current) => current.filter((item) => item.id !== step.id))}
                                    disabled={draftSteps.length === 1}
                                    className="ml-auto flex h-5 w-5 items-center justify-center rounded border border-line text-pale/35 hover:text-snow disabled:opacity-25"
                                    aria-label="Remove step"
                                  >
                                    <Trash2 className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button onClick={() => openAgent(agent.id)} className="min-w-0 flex-1 text-left">
                                <p className="truncate text-[10.5px] font-medium text-pale/80">{step.name}</p>
                                <p className="mt-0.5 truncate text-[8.5px] text-pale/30">{agent.name}</p>
                                <p className="mt-1.5 flex items-center gap-0.5 text-[8px] text-lilac/55">
                                  Inspect <ArrowUpRight className="h-2 w-2" />
                                </p>
                              </button>
                            )}
                          </div>
                        </div>
                        {index < (editing ? draftSteps.length : selected.steps.length) - 1 && (
                          <span className="shrink-0 text-pale/25"><ChevronRight className="h-3.5 w-3.5" /></span>
                        )}
                      </div>
                    )
                  })}
                </div>

                {editing && (
                  <div className="mt-3 flex flex-col gap-2 rounded-xl border border-line bg-white/[0.02] p-2.5 sm:flex-row sm:items-end">
                    <div className="w-full sm:w-[176px]">
                      <label className="mb-1 block text-[9px] text-pale/35">Agent</label>
                      <Select value={newStep.agentId} onChange={(event) => setNewStep({ ...newStep, agentId: event.target.value })}>
                        {agents.map((agent) => (
                          <option key={agent.id} value={agent.id}>{agent.name}</option>
                        ))}
                      </Select>
                    </div>
                    <div className="flex-1">
                      <label className="mb-1 block text-[9px] text-pale/35">Step name</label>
                      <Input value={newStep.name} onChange={(event) => setNewStep({ ...newStep, name: event.target.value })} placeholder="e.g. Review quotation" />
                    </div>
                    <Button variant="subtle" size="md" onClick={addStep}>
                      <Plus className="h-3.5 w-3.5" /> Add step
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between px-5 py-3.5">
                  <SectionHeader title="Execution history" description="Most recent runs for this workflow." />
                  <button
                    onClick={() => addToast({ title: 'Execution log', description: 'Full run traces are retained for 30 days.', tone: 'info' })}
                    className="flex items-center gap-1 text-[10px] text-pale/35 hover:text-lilac"
                  >
                    View all <ArrowUpRight className="h-2.5 w-2.5" />
                  </button>
                </div>
                {selected.history.length === 0 ? (
                  <div className="px-5 pb-5">
                    <EmptyState
                      compact
                      icon={Clock3}
                      title="No executions yet"
                      description="Run this workflow to create its first execution record."
                      action={<Button size="sm" variant="outline" onClick={runWorkflow}>Run now</Button>}
                    />
                  </div>
                ) : (
                  <TableShell>
                    <THead>
                      <tr className="border-y border-line">
                        <TH>Run</TH>
                        <TH>Started</TH>
                        <TH>Trigger</TH>
                        <TH>Duration</TH>
                        <TH>Status</TH>
                      </tr>
                    </THead>
                    <TBody>
                      {selected.history.slice(0, 6).map((run) => (
                        <TR key={run.id}>
                          <TD><span className="font-mono text-[10px] text-lilac/65">{run.id.slice(0, 14)}</span></TD>
                          <TD className="whitespace-nowrap text-[10px] text-pale/40">{run.startedAt}</TD>
                          <TD className="text-[10px] text-pale/40">{run.trigger}</TD>
                          <TD className="font-mono text-[10px] text-pale/40">{run.duration}</TD>
                          <TD><StatusBadge status={run.status} /></TD>
                        </TR>
                      ))}
                    </TBody>
                  </TableShell>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a workflow"
        description="Start with one agent step, then build the sequence visually."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" form="create-workflow-form">
              <Plus className="h-3.5 w-3.5" /> Create workflow
            </Button>
          </div>
        }
      >
        <form id="create-workflow-form" onSubmit={submitCreate} className="space-y-4">
          <Field label="Workflow name" htmlFor="workflow-name">
            <Input id="workflow-name" required value={createForm.name} onChange={(event) => setCreateForm({ ...createForm, name: event.target.value })} placeholder="Weekly pipeline review" />
          </Field>
          <Field label="Description" htmlFor="workflow-description">
            <Textarea id="workflow-description" value={createForm.description} onChange={(event) => setCreateForm({ ...createForm, description: event.target.value })} placeholder="What should this workflow accomplish?" />
          </Field>
          <Field label="Starting agent" htmlFor="workflow-agent">
            <Select id="workflow-agent" value={createForm.agentId} onChange={(event) => setCreateForm({ ...createForm, agentId: event.target.value })}>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </Select>
          </Field>
          <div className="rounded-lg border border-line bg-white/[0.02] p-3">
            <p className="flex items-center gap-1.5 text-[10.5px] font-medium text-pale/60"><GitBranch className="h-3 w-3 text-lilac" /> Built for orchestration</p>
            <p className="mt-1 text-[10px] leading-relaxed text-pale/30">
              Add agent steps, reorder them and set execution guardrails. Runs create a full trace in the history panel.
            </p>
          </div>
        </form>
      </Modal>
    </div>
  )
}
