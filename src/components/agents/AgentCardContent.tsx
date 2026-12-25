import { ArrowUpRight, MoreHorizontal, Pause, Play, UserRound } from 'lucide-react'
import type { Agent } from '@/types'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { StatusBadge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { useAppStore } from '@/store/AppStore'
import { cn } from '@/lib/utils'

export function AgentCardContent({
  agent,
  onOpen,
  className,
  interactive = true,
}: {
  agent: Agent
  onOpen: () => void
  className?: string
  interactive?: boolean
}) {
  const { setAgentStatus, addToast } = useAppStore()
  const isPaused = agent.status === 'paused'

  return (
    <div
      className={cn(
        'agent-node-shell group relative overflow-hidden rounded-2xl border border-line-strong bg-night-850/95 p-[14px] transition-all duration-300',
        interactive && 'cursor-pointer hover:border-lilac/30 hover:bg-night-800/95',
        className,
      )}
      onClick={onOpen}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      aria-label={`Open ${agent.name} details`}
    >
      <div className="pointer-events-none absolute inset-0 agent-card-gradient opacity-70" />
      <div className="pointer-events-none absolute -right-14 -top-16 h-32 w-32 rounded-full bg-lavender/10 blur-2xl" />

      <div className="relative">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-pale/35">
            {agent.code}
          </span>
          <div className="flex items-center gap-1.5">
            <StatusBadge status={agent.status} />
            <Dropdown
              align="end"
              className="nodrag"
              ariaLabel={`Actions for ${agent.name}`}
              trigger={
                <span className="flex h-6 w-6 items-center justify-center rounded-md text-pale/35 transition-colors hover:bg-white/[0.08] hover:text-snow">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </span>
              }
              contentClassName="min-w-[176px]"
            >
              <MenuItem icon={UserRound} onClick={onOpen}>
                Open details
              </MenuItem>
              <MenuItem
                icon={isPaused ? Play : Pause}
                onClick={() => setAgentStatus(agent.id, isPaused ? 'active' : 'paused')}
              >
                {isPaused ? 'Resume agent' : 'Pause agent'}
              </MenuItem>
              <MenuSeparator />
              <MenuItem
                onClick={() => addToast({ title: 'Logs copied', description: `${agent.name} execution log is on your clipboard.`, tone: 'info' })}
              >
                Copy execution log
              </MenuItem>
            </Dropdown>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3">
          <AgentIcon icon={agent.icon} active={agent.status === 'active' || agent.status === 'processing'} />
          <div className="min-w-0 pt-0.5">
            <h3 className="text-[14.5px] font-semibold leading-tight tracking-[-0.02em] text-snow">
              {agent.name}
            </h3>
            <p className="mt-1 truncate text-[10px] leading-snug text-pale/40">{agent.role}</p>
          </div>
        </div>

        <div className="mt-3 rounded-xl border border-white/[0.055] bg-night-950/40 px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            <span
              className={cn(
                'h-1 w-1 rounded-full',
                agent.status === 'processing' || agent.status === 'active'
                  ? 'bg-lilac shadow-[0_0_6px_rgba(207,200,248,0.8)]'
                  : 'bg-pale/30',
              )}
            />
            <span className="text-[8.5px] font-mono uppercase tracking-[0.13em] text-pale/35">
              {agent.status === 'waiting' ? 'Queued activity' : 'Current activity'}
            </span>
          </div>
          <p className="mt-1 truncate text-[11.5px] font-medium text-pale/85">{agent.activity}</p>
          <div className="mt-2 flex items-center gap-2">
            <Progress value={agent.progress} size="xs" showGlow={false} />
            <span className="w-7 shrink-0 text-right font-mono text-[9px] text-lilac/70">{agent.progress}%</span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-white/[0.055] bg-white/[0.055]">
          {agent.metrics.map((metric) => (
            <div key={metric.label} className="bg-night-850 px-2 py-2">
              <p className="truncate text-[8px] uppercase tracking-[0.07em] text-pale/35">{metric.label}</p>
              <p className="mt-0.5 text-[13px] font-semibold leading-none tracking-[-0.02em] text-snow">
                {metric.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[9.5px] text-pale/30">{agent.lastAction}</p>
          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line bg-white/[0.03] text-pale/45 transition-all duration-200 group-hover:border-lilac/30 group-hover:text-lilac">
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </div>
      </div>
    </div>
  )
}
