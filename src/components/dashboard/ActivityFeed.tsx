import { useMemo, useState } from 'react'
import { ArrowUpRight, CheckCircle2, ChevronDown, CircleDot, Filter, Loader2, TriangleAlert } from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'
import type { ActivityTone } from '@/types'

const toneStyles: Record<ActivityTone, { icon: typeof CheckCircle2; className: string }> = {
  success: { icon: CheckCircle2, className: 'text-lilac' },
  info: { icon: CircleDot, className: 'text-lavender-bright' },
  warning: { icon: TriangleAlert, className: 'text-pale/55' },
  running: { icon: Loader2, className: 'text-lilac animate-spin' },
}

export function ActivityFeed({ limit = 8, className }: { limit?: number; className?: string }) {
  const { activities, agents, openAgent } = useAppStore()
  const [agentFilter, setAgentFilter] = useState('all')
  const [expanded, setExpanded] = useState(false)

  const filtered = useMemo(
    () => activities.filter((activity) => agentFilter === 'all' || activity.agentId === agentFilter),
    [activities, agentFilter],
  )
  const visible = expanded ? filtered : filtered.slice(0, limit)
  const selectedAgent = agents.find((agent) => agent.id === agentFilter)

  return (
    <section className={cn('panel flex flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-5 w-5 items-center justify-center">
            <span className="absolute h-2 w-2 rounded-full bg-lilac/30 animate-ping" />
            <span className="h-1.5 w-1.5 rounded-full bg-lilac shadow-[0_0_7px_rgba(207,200,248,0.7)]" />
          </span>
          <div>
            <h2 className="text-[13px] font-semibold tracking-[-0.01em] text-snow">Live activity</h2>
            <p className="text-[9.5px] text-pale/35">Orchestrator event stream</p>
          </div>
        </div>
        <Dropdown
          align="end"
          contentClassName="min-w-[188px]"
          trigger={
            <span className="flex h-7 items-center gap-1.5 rounded-md border border-line bg-white/[0.025] px-2 text-[10px] text-pale/45 transition-colors hover:bg-white/[0.05] hover:text-pale/75">
              <Filter className="h-2.5 w-2.5" />
              {selectedAgent ? selectedAgent.name.split(' ')[0] : 'All agents'}
              <ChevronDown className="h-2.5 w-2.5" />
            </span>
          }
        >
          <MenuItem icon={CircleDot} onClick={() => setAgentFilter('all')} meta={activities.length}>
            All agents
          </MenuItem>
          <MenuSeparator />
          {agents.map((agent) => (
            <MenuItem
              key={agent.id}
              icon={CircleDot}
              onClick={() => setAgentFilter(agent.id)}
              meta={activities.filter((activity) => activity.agentId === agent.id).length}
            >
              {agent.name}
            </MenuItem>
          ))}
        </Dropdown>
      </div>

      <div className="scroll-area relative flex-1 overflow-y-auto px-4 py-1">
        {visible.length === 0 ? (
          <EmptyState
            compact
            icon={Filter}
            title="No activity yet"
            description="Events from this agent will appear here as soon as it starts working."
            className="my-5 border-0 bg-transparent"
          />
        ) : (
          <div className="relative">
            <span className="absolute bottom-4 left-[14px] top-5 w-px bg-gradient-to-b from-line-strong via-line to-transparent" aria-hidden />
            {visible.map((activity) => {
              const agent = agents.find((item) => item.id === activity.agentId)
              const tone = toneStyles[activity.tone]
              const ToneIcon = tone.icon
              if (!agent) return null
              return (
                <button
                  key={activity.id}
                  onClick={() => openAgent(agent.id)}
                  className="group relative flex w-full items-start gap-3 rounded-lg py-2.5 pl-0 pr-1 text-left transition-colors hover:bg-white/[0.02]"
                >
                  <span className="relative z-10 mt-px">
                    <AgentIcon icon={agent.icon} size="sm" />
                    <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3 items-center justify-center rounded-full border border-night-900 bg-night-850">
                      <ToneIcon className={cn('h-2 w-2', tone.className)} strokeWidth={2.4} />
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] leading-snug text-pale/65">
                      <span className="font-medium text-pale/90">{agent.name.split(' ')[0]}</span>{' '}
                      {activity.title}
                    </span>
                    {activity.detail && (
                      <span className="mt-0.5 block truncate text-[9.5px] text-pale/30">{activity.detail}</span>
                    )}
                  </span>
                  <span className="mt-0.5 shrink-0 font-mono text-[8px] uppercase tracking-[0.03em] text-pale/25">
                    {activity.time}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="border-t border-line p-2">
        <button
          onClick={() => setExpanded((current) => !current)}
          className="flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-[10px] text-pale/35 transition-colors hover:bg-white/[0.03] hover:text-lilac"
        >
          {expanded ? 'Show less' : `View full activity log (${filtered.length})`}
          <ArrowUpRight className={cn('h-2.5 w-2.5 transition-transform', expanded && 'rotate-90')} />
        </button>
      </div>
    </section>
  )
}
