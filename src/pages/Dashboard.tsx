import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowUpRight,
  Bot,
  CalendarDays,
  CircleCheck,
  Download,
  ListChecks,
  Plus,
  ShieldAlert,
  Workflow,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader, SectionHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { OrchestrationCanvas } from '@/components/workflows/OrchestrationCanvas'
import { ActivityFeed } from '@/components/dashboard/ActivityFeed'
import { LeadsTable } from '@/components/tables/LeadsTable'
import { TasksTable } from '@/components/tables/TasksTable'
import { QuotationsTable } from '@/components/tables/QuotationsTable'
import { Skeleton } from '@/components/ui/Skeleton'

const todayLabel = new Date().toLocaleDateString('en-US', {
  weekday: 'long',
  month: 'long',
  day: '2-digit',
})

export function Dashboard() {
  const { agents, workflows, tasks, pendingApprovals, addToast } = useAppStore()
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 650)
    return () => window.clearTimeout(timer)
  }, [])

  const activeAgents = agents.filter((agent) => agent.status === 'active' || agent.status === 'processing').length
  const completedTasks = tasks.filter((task) => task.status === 'Completed').length
  const activeWorkflows = workflows.filter((workflow) => workflow.status === 'Active').length

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow={`${todayLabel} · Operations room`}
        title="Good evening, Alex."
        description="Here's what's happening inside your business operations today."
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] text-pale/40 sm:flex">
              <CalendarDays className="h-3.5 w-3.5" />
              Last 7 days
            </span>
            <Button
              variant="outline"
              size="md"
              onClick={() => addToast({ title: 'Snapshot queued', description: 'Your operations export is being prepared.', tone: 'info' })}
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button size="md" onClick={() => navigate('/leads', { state: { create: true } })}>
              <Plus className="h-3.5 w-3.5" />
              New lead
            </Button>
          </>
        }
      />

      {loading ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="panel space-y-4 p-4">
                <div className="flex justify-between">
                  <Skeleton className="h-2.5 w-24" />
                  <Skeleton className="h-8 w-8" />
                </div>
                <Skeleton className="h-7 w-16" />
                <div className="flex justify-between">
                  <Skeleton className="h-2.5 w-32" />
                  <Skeleton className="h-5 w-16" />
                </div>
              </div>
            ))}
          </div>
          <div className="panel h-[560px] p-5">
            <div className="flex justify-between">
              <Skeleton className="h-9 w-52" />
              <Skeleton className="h-8 w-32" />
            </div>
            <div className="mt-10 grid gap-6 lg:grid-cols-3">
              {[0, 1, 2].map((item) => (
                <Skeleton key={item} className="h-[310px] rounded-2xl" />
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Active agents"
              value={String(agents.length).padStart(2, '0')}
              suffix={`${activeAgents} executing`}
              description={`${activeAgents} running · ${agents.length - activeAgents} idle`}
              trend="+1 this week"
              icon={Bot}
              spark={[2, 2, 3, 3, 2, 4, 4, 5]}
              delay={0}
            />
            <KpiCard
              label="Total workflows"
              value={String(workflows.length).padStart(2, '0')}
              suffix={`${activeWorkflows} active`}
              description={`${activeWorkflows} active · ${workflows.length - activeWorkflows} in draft`}
              trend="+2 this month"
              icon={Workflow}
              spark={[1, 2, 2, 3, 3, 3, 4, 5]}
              delay={60}
            />
            <KpiCard
              label="Tasks completed"
              value="32"
              suffix="this week"
              description={`${completedTasks} in the current sprint · 94% on time`}
              trend="+18.6% vs last week"
              icon={ListChecks}
              spark={[12, 15, 14, 19, 18, 24, 28, 32]}
              delay={120}
            />
            <KpiCard
              label="Pending approvals"
              value={String(pendingApprovals).padStart(2, '0')}
              suffix="waiting"
              description="Human review required before sending"
              trend="2 urgent today"
              trendDirection="flat"
              icon={ShieldAlert}
              spark={[1, 2, 1, 2, 3, 2, 4, 3]}
              delay={180}
            />
          </div>

          <OrchestrationCanvas />

          <div className="grid gap-4 xl:grid-cols-3">
            <section className="panel overflow-hidden xl:col-span-2">
              <div className="border-b border-line px-4 py-3.5">
                <SectionHeader
                  title="Recent leads"
                  description="Latest inquiries analysed and routed by your agents."
                  action={
                    <Button variant="ghost" size="sm" onClick={() => navigate('/leads')}>
                      View pipeline
                      <ArrowUpRight className="h-3 w-3" />
                    </Button>
                  }
                />
              </div>
              <LeadsTable limit={5} onSelect={(lead) => navigate('/leads', { state: { leadId: lead.id } })} />
            </section>
            <ActivityFeed limit={7} />
          </div>

          <div className="grid gap-4 xl:grid-cols-12">
            <section className="panel overflow-hidden xl:col-span-7">
              <div className="border-b border-line px-4 py-3.5">
                <SectionHeader
                  title="Task management"
                  description="Execution queue across all active agents."
                  action={
                    <Button variant="ghost" size="sm" onClick={() => navigate('/tasks')}>
                      All tasks
                      <ArrowUpRight className="h-3 w-3" />
                    </Button>
                  }
                />
              </div>
              <TasksTable limit={6} onSelect={() => navigate('/tasks')} />
            </section>

            <section className="panel overflow-hidden xl:col-span-5">
              <div className="border-b border-line px-4 py-3.5">
                <SectionHeader
                  title="Recent quotations"
                  description="Generated by the Sales Manager."
                  action={
                    <Button variant="ghost" size="sm" onClick={() => navigate('/reports')}>
                      Reports
                      <ArrowUpRight className="h-3 w-3" />
                    </Button>
                  }
                />
              </div>
              <QuotationsTable limit={5} />
            </section>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-white/[0.015] px-4 py-3">
            <div className="flex items-center gap-2 text-[10.5px] text-pale/35">
              <CircleCheck className="h-3.5 w-3.5 text-lilac/60" />
              All agents are operating within their guardrails. Last sync 12 seconds ago.
            </div>
            <span className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-pale/20">
              Orchestrator v2.4 · mock environment
            </span>
          </div>
        </>
      )}
    </div>
  )
}
