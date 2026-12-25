import { useEffect, useState } from 'react'
import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Gauge,
  History,
  MessageSquare,
  Pause,
  Play,
  ScanSearch,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { Drawer } from '@/components/ui/Drawer'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { StatusBadge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { Tabs } from '@/components/ui/Tabs'
import { Avatar } from '@/components/ui/Avatar'
import { cn, formatNumber } from '@/lib/utils'
import type { AgentMessage } from '@/types'

type DrawerTab = 'overview' | 'messages' | 'history'

export function AgentDrawer() {
  const { selectedAgent, closeAgent, setAgentStatus, addToast } = useAppStore()
  const [tab, setTab] = useState<DrawerTab>('overview')
  const [draft, setDraft] = useState('')
  const [localMessages, setLocalMessages] = useState<AgentMessage[]>([])

  useEffect(() => {
    setTab('overview')
    setDraft('')
    setLocalMessages([])
  }, [selectedAgent?.id])

  if (!selectedAgent) {
    return <Drawer open={false} onClose={closeAgent}>{null}</Drawer>
  }

  const agent = selectedAgent
  const paused = agent.status === 'paused'
  const allMessages = [...agent.messages, ...localMessages]

  const sendMessage = () => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    setLocalMessages((current) => [
      ...current,
      {
        id: `local-${Date.now()}`,
        author: 'Alex Morgan',
        from: 'user',
        text,
        time: 'Just now',
      },
    ])
    addToast({ title: 'Message sent', description: `${agent.name} received your instruction.`, tone: 'info' })
    window.setTimeout(() => {
      setLocalMessages((current) => [
        ...current,
        {
          id: `reply-${Date.now()}`,
          author: agent.name,
          from: 'agent',
          text: 'Instruction received. I am applying it to the current run and will report back when the operation completes.',
          time: 'Just now',
        },
      ])
    }, 1500)
  }

  return (
    <Drawer open={Boolean(selectedAgent)} onClose={closeAgent} title={agent.code} label={`${agent.name} details`}>
      <div className="relative overflow-hidden border-b border-line px-5 pb-5 pt-5">
        <div className="pointer-events-none absolute inset-0 agent-card-gradient" />
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-lavender/15 blur-3xl" />
        <div className="relative">
          <div className="flex items-start gap-3.5">
            <AgentIcon icon={agent.icon} size="lg" active={!paused} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[18px] font-semibold tracking-[-0.025em] text-snow">{agent.name}</h2>
                <StatusBadge status={agent.status} />
              </div>
              <p className="mt-1 text-[11.5px] text-pale/50">{agent.role}</p>
              <p className="mt-2 flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-pale/30">
                <Sparkles className="h-2.5 w-2.5" />
                {agent.model}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: 'Success', value: `${agent.successRate}%` },
              { label: 'Operations', value: formatNumber(agent.operations) },
              { label: 'Uptime', value: agent.uptime },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-line bg-night-950/35 px-2.5 py-2">
                <p className="text-[8px] uppercase tracking-[0.1em] text-pale/35">{item.label}</p>
                <p className="mt-0.5 text-[13px] font-semibold text-snow">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2">
            <Button
              variant={paused ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setAgentStatus(agent.id, paused ? 'active' : 'paused')}
              className="flex-1"
            >
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              {paused ? 'Start agent' : 'Pause agent'}
            </Button>
            <Button
              variant="subtle"
              size="sm"
              onClick={() => {
                setTab('history')
                addToast({ title: 'Inspect mode', description: 'Showing the full execution trace.', tone: 'info' })
              }}
              className="flex-1"
            >
              <ScanSearch className="h-3.5 w-3.5" />
              Inspect
            </Button>
          </div>
        </div>
      </div>

      <div className="px-5">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'overview', label: 'Overview' },
            { value: 'messages', label: 'Messages', count: allMessages.length },
            { value: 'history', label: 'Execution', count: agent.history.length },
          ]}
        />
      </div>

      {tab === 'overview' && (
        <div className="space-y-5 px-5 py-5 animate-enter">
          <section>
            <p className="text-label mb-2">Profile</p>
            <p className="text-[12px] leading-relaxed text-pale/60">{agent.description}</p>
          </section>

          <section className="rounded-xl border border-lavender/20 bg-lavender/[0.055] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lilac opacity-60" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lilac" />
                </span>
                <p className="text-label">Current task</p>
              </div>
              <span className="font-mono text-[9px] text-lilac/70">{agent.progress}%</span>
            </div>
            <p className="mt-2 text-[12.5px] font-medium text-snow">{agent.activity}</p>
            <p className="mt-1 text-[10.5px] leading-relaxed text-pale/40">{agent.lastAction}</p>
            <Progress value={agent.progress} size="xs" className="mt-3" showGlow={false} />
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-label">Live metrics</p>
              <Gauge className="h-3.5 w-3.5 text-pale/25" />
            </div>
            <div className="grid gap-2">
              {agent.metrics.map((metric) => (
                <div
                  key={metric.label}
                  className="flex items-center justify-between rounded-lg border border-line bg-white/[0.02] px-3 py-2.5"
                >
                  <span className="text-[11.5px] text-pale/55">{metric.label}</span>
                  <div className="flex items-center gap-2">
                    {metric.delta && <span className="text-[9px] text-pale/30">{metric.delta}</span>}
                    <span className="text-[13px] font-semibold text-snow">{metric.value}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <p className="text-label mb-2.5">Assigned tools</p>
            <div className="flex flex-wrap gap-1.5">
              {agent.tools.map((tool) => (
                <span
                  key={tool}
                  className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white/[0.03] px-2 py-1 text-[10.5px] text-pale/60"
                >
                  <Wrench className="h-2.5 w-2.5 text-lavender" />
                  {tool}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-label">Completed operations</p>
              <span className="font-mono text-[9px] text-pale/30">{formatNumber(agent.operations)} total</span>
            </div>
            <div className="rounded-xl border border-line bg-white/[0.02] p-3">
              <div className="flex items-center gap-2 text-[11.5px] text-pale/65">
                <CheckCircle2 className="h-3.5 w-3.5 text-lilac" />
                {agent.history.filter((run) => run.status === 'completed').length} operations in this session
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11.5px] text-pale/65">
                <ShieldCheck className="h-3.5 w-3.5 text-lavender" />
                Guardrails active · human approval required over $20k
              </div>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-label">Recent activity</p>
              <button
                onClick={() => setTab('history')}
                className="flex items-center gap-0.5 text-[10px] text-lilac/70 hover:text-lilac"
              >
                Full trace <ArrowUpRight className="h-2.5 w-2.5" />
              </button>
            </div>
            <div className="space-y-0">
              {agent.history.slice(0, 3).map((run, index) => (
                <div key={run.id} className="flex gap-2.5">
                  <div className="flex flex-col items-center">
                    <span
                      className={cn(
                        'mt-1.5 h-1.5 w-1.5 rounded-full',
                        run.status === 'running'
                          ? 'bg-lilac animate-pulse-soft'
                          : run.status === 'failed'
                            ? 'bg-pale/25'
                            : 'bg-lavender',
                      )}
                    />
                    {index < 2 && <span className="my-1 w-px flex-1 bg-line" />}
                  </div>
                  <div className="pb-3">
                    <p className="text-[11.5px] text-pale/75">{run.action}</p>
                    <p className="mt-0.5 text-[9.5px] text-pale/30">{run.time} · {run.duration}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {tab === 'messages' && (
        <div className="flex min-h-full flex-col animate-enter">
          <div className="flex-1 space-y-4 px-5 py-5">
            <div className="flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3 py-2">
              <Terminal className="h-3 w-3 text-lavender" />
              <p className="font-mono text-[9px] uppercase tracking-[0.08em] text-pale/35">
                Shared agent channel · #ops-room
              </p>
            </div>
            {allMessages.map((message) => {
              const self = message.from === 'user'
              const system = message.from === 'system'
              if (system) {
                return (
                  <p key={message.id} className="text-center text-[9.5px] uppercase tracking-[0.08em] text-pale/25">
                    {message.text}
                  </p>
                )
              }
              return (
                <div key={message.id} className={cn('flex gap-2.5', self && 'flex-row-reverse')}>
                  {self ? (
                    <Avatar name={message.author} size="sm" tone="lilac" />
                  ) : (
                    <AgentIcon icon={agent.icon} size="sm" />
                  )}
                  <div className={cn('max-w-[78%]', self && 'text-right')}>
                    <div className={cn('mb-1 flex items-center gap-2', self && 'flex-row-reverse')}>
                      <span className="text-[10px] font-medium text-pale/65">{message.author}</span>
                      <span className="text-[9px] text-pale/25">{message.time}</span>
                    </div>
                    <div
                      className={cn(
                        'rounded-xl border px-3 py-2.5 text-left text-[11.5px] leading-relaxed',
                        self
                          ? 'border-lavender/30 bg-lavender/20 text-pale/85'
                          : 'border-line bg-white/[0.03] text-pale/70',
                      )}
                    >
                      {message.text}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
          <div className="sticky bottom-0 border-t border-line bg-night-900/95 p-3 backdrop-blur-xl">
            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    sendMessage()
                  }
                }}
                rows={2}
                placeholder={`Message ${agent.name}…`}
                className="scroll-area min-h-[58px] flex-1 resize-none rounded-xl border border-line bg-white/[0.03] px-3 py-2 text-[11.5px] text-snow placeholder:text-pale/25 focus:border-lavender/50 focus:outline-none"
              />
              <Button size="icon" onClick={sendMessage} aria-label="Send message">
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
            <p className="mt-1.5 text-center text-[9px] text-pale/25">
              Enter to send · Shift + Enter for a new line
            </p>
          </div>
        </div>
      )}

      {tab === 'history' && (
        <div className="px-5 py-5 animate-enter">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-label">Execution trace</p>
            <span className="flex items-center gap-1 font-mono text-[9px] text-pale/30">
              <History className="h-2.5 w-2.5" /> Last 24 hours
            </span>
          </div>
          <div className="space-y-2">
            {agent.history.map((run) => (
              <div key={run.id} className="rounded-xl border border-line bg-white/[0.02] p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span
                      className={cn(
                        'mt-1 flex h-5 w-5 items-center justify-center rounded-md border',
                        run.status === 'completed'
                          ? 'border-lilac/25 bg-lilac/[0.08] text-lilac'
                          : run.status === 'running'
                            ? 'border-lavender/30 bg-lavender/15 text-pale'
                            : 'border-line bg-white/[0.03] text-pale/35',
                      )}
                    >
                      {run.status === 'completed' ? (
                        <CheckCircle2 className="h-2.5 w-2.5" />
                      ) : run.status === 'running' ? (
                        <span className="h-1.5 w-1.5 rounded-full bg-lilac animate-pulse-soft" />
                      ) : (
                        <Clock3 className="h-2.5 w-2.5" />
                      )}
                    </span>
                    <div>
                      <p className="text-[11.5px] font-medium text-pale/80">{run.action}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-pale/35">{run.detail}</p>
                      <p className="mt-1.5 flex items-center gap-2 font-mono text-[8.5px] uppercase tracking-[0.06em] text-pale/25">
                        {run.time}
                        <span className="text-pale/15">·</span>
                        {run.duration}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={run.status} />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl border border-line bg-white/[0.015] p-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-3.5 w-3.5 text-lavender" />
              <p className="text-[11px] font-medium text-pale/65">Need more context?</p>
            </div>
            <p className="mt-1 text-[10.5px] leading-relaxed text-pale/35">
              Execution traces are retained for 30 days. Export the raw log from the agent action menu.
            </p>
          </div>
        </div>
      )}
    </Drawer>
  )
}
