import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight,
  Bot,
  CornerDownLeft,
  FileText,
  FolderKanban,
  ListChecks,
  Search,
  SearchX,
  Users,
  Workflow,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { primaryNav } from '@/lib/nav'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { StatusBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

interface Result {
  key: string
  group: string
  label: string
  hint: string
  meta?: string
  icon?: React.ReactNode
  status?: string
  action: () => void
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, agents, leads, tasks, workflows, openAgent, addToast } = useAppStore()
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!commandOpen) return
    setQuery('')
    setActiveIndex(0)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.clearTimeout(timer)
      document.body.style.overflow = previous
    }
  }, [commandOpen])

  const results = useMemo<Result[]>(() => {
    const pageIcons = [FolderKanban, Bot, Workflow, ListChecks, Users, FileText]
    const pages: Result[] = primaryNav.map((item, index) => ({
      key: `page-${item.path}`,
      group: 'Navigate',
      label: item.label,
      hint: item.path === '/' ? 'Operations overview' : `Go to ${item.label.toLowerCase()}`,
      icon: (() => {
        const Icon = item.icon ?? pageIcons[index % pageIcons.length]
        return <Icon className="h-3.5 w-3.5" strokeWidth={1.7} />
      })(),
      action: () => navigate(item.path),
    }))
    const agentResults: Result[] = agents.map((agent) => ({
      key: `agent-${agent.id}`,
      group: 'Agents',
      label: agent.name,
      hint: agent.activity,
      status: agent.status,
      icon: <AgentIcon icon={agent.icon} size="sm" className="h-6 w-6 rounded-md" />,
      action: () => openAgent(agent.id),
    }))
    const leadResults: Result[] = leads.slice(0, 6).map((lead) => ({
      key: `lead-${lead.id}`,
      group: 'Leads',
      label: lead.company,
      hint: `${lead.customer} · ${lead.requirement}`,
      status: lead.status,
      action: () => navigate('/leads', { state: { leadId: lead.id } }),
    }))
    const taskResults: Result[] = tasks.slice(0, 5).map((task) => ({
      key: `task-${task.id}`,
      group: 'Tasks',
      label: task.title,
      hint: `${task.id} · ${task.project}`,
      status: task.status,
      action: () => navigate('/tasks'),
    }))
    const workflowResults: Result[] = workflows.map((workflow) => ({
      key: `workflow-${workflow.id}`,
      group: 'Workflows',
      label: workflow.name,
      hint: `${workflow.runs} runs · ${workflow.successRate}% success`,
      status: workflow.status,
      action: () => navigate('/workflows', { state: { workflowId: workflow.id } }),
    }))
    return [...pages, ...agentResults, ...leadResults, ...taskResults, ...workflowResults]
  }, [agents, leads, tasks, workflows, navigate, openAgent])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return results
    return results.filter((result) =>
      `${result.label} ${result.hint} ${result.group} ${result.status ?? ''}`.toLowerCase().includes(normalized),
    )
  }, [query, results])

  const groups = useMemo(() => {
    const order = ['Navigate', 'Agents', 'Leads', 'Tasks', 'Workflows']
    return order
      .map((group) => ({ group, items: filtered.filter((result) => result.group === group) }))
      .filter((entry) => entry.items.length > 0)
  }, [filtered])

  const runResult = (result: Result) => {
    result.action()
    setCommandOpen(false)
    addToast({ title: 'Moved to ' + result.group.toLowerCase(), description: result.label, tone: 'info' })
  }

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  useEffect(() => {
    if (!commandOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCommandOpen(false)
      } else if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((index) => Math.min(filtered.length - 1, index + 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((index) => Math.max(0, index - 1))
      } else if (event.key === 'Enter') {
        const result = filtered[activeIndex]
        if (result) {
          event.preventDefault()
          runResult(result)
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return createPortal(
    <AnimatePresence>
      {commandOpen && (
        <div className="fixed inset-0 z-[90] flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-night-950/80 backdrop-blur-[6px]"
            onClick={() => setCommandOpen(false)}
          />
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-[620px] overflow-hidden rounded-2xl border border-line-strong bg-night-850/98 shadow-[0_50px_120px_-25px_rgba(0,0,0,0.9)] backdrop-blur-2xl"
            role="dialog"
            aria-modal="true"
            aria-label="Global search"
          >
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Search className="h-4 w-4 text-lilac/70" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search agents, leads, tasks, pages…"
                className="flex-1 bg-transparent text-[13px] text-snow placeholder:text-pale/30 focus:outline-none"
              />
              <kbd className="rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8.5px] uppercase text-pale/30">
                Esc
              </kbd>
            </div>

            <div className="scroll-area max-h-[52vh] overflow-y-auto p-2">
              {groups.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-14">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white/[0.02]">
                    <SearchX className="h-4.5 w-4.5 text-pale/35" />
                  </span>
                  <p className="mt-3 text-[12px] font-medium text-pale/70">No matches for “{query}”</p>
                  <p className="mt-1 text-[10.5px] text-pale/30">Try an agent, company, task ID or page name.</p>
                </div>
              ) : (
                groups.map((group) => (
                  <div key={group.group} className="mb-1.5 last:mb-0">
                    <p className="px-2.5 pb-1 pt-2 text-label-sm">{group.group}</p>
                    {group.items.map((result) => {
                      const index = filtered.indexOf(result)
                      const active = index === activeIndex
                      return (
                        <button
                          key={result.key}
                          onMouseEnter={() => setActiveIndex(index)}
                          onClick={() => runResult(result)}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors',
                            active ? 'bg-lavender/[0.18]' : 'hover:bg-white/[0.04]',
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md border',
                              active ? 'border-lilac/30 bg-lilac/[0.1] text-lilac' : 'border-line bg-white/[0.02] text-pale/45',
                            )}
                          >
                            {result.icon ?? <ArrowRight className="h-3.5 w-3.5" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <span className="truncate text-[11.5px] font-medium text-pale/85">{result.label}</span>
                              {result.status && <StatusBadge status={result.status} dot={false} className="scale-90" />}
                            </span>
                            <span className="mt-0.5 block truncate text-[9.5px] text-pale/30">{result.hint}</span>
                          </span>
                          {active && (
                            <span className="flex items-center gap-1 font-mono text-[8px] uppercase tracking-[0.08em] text-pale/30">
                              Open <CornerDownLeft className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-line bg-white/[0.015] px-4 py-2">
              <div className="flex items-center gap-3 text-[9px] text-pale/25">
                <span className="flex items-center gap-1"><kbd className="rounded border border-line px-1 font-mono">↑↓</kbd> navigate</span>
                <span className="flex items-center gap-1"><kbd className="rounded border border-line px-1 font-mono">↵</kbd> open</span>
              </div>
              <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-pale/20">Workspace search</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
