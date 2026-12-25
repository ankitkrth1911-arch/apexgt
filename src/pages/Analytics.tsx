import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Download,
  Gauge,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useAppStore } from '@/store/AppStore'
import {
  agentPerformance,
  approvalSeries,
  leadSourceSeries,
  responseSeries,
  revenueSeries,
  taskDistribution,
  throughputSeries,
} from '@/data/mockAnalytics'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { KpiCard } from '@/components/dashboard/KpiCard'
import { Segmented } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { formatCurrency } from '@/lib/utils'

const axisStyle = { fill: 'rgba(241,238,255,0.28)', fontSize: 9, fontFamily: 'JetBrains Mono' }
const gridStroke = 'rgba(207,200,248,0.07)'
const lavender = '#7C6BAE'
const lilac = '#CFC8F8'
const nightDot = '#1B1727'

function ChartTooltip({ active, payload, label, labelPrefix }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="min-w-[132px] rounded-lg border border-line-strong bg-night-850/98 px-3 py-2 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-xl">
      <p className="mb-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-pale/35">{labelPrefix ?? label}</p>
      {payload.map((item: any) => (
        <div key={item.dataKey} className="flex items-center justify-between gap-3 py-0.5">
          <span className="flex items-center gap-1.5 text-[9.5px] text-pale/45">
            <span className="h-1 w-1 rounded-full" style={{ background: item.color || item.fill }} />
            {item.name}
          </span>
          <span className="font-mono text-[9.5px] text-pale/80">
            {typeof item.value === 'number' ? item.value.toLocaleString() : item.value}
          </span>
        </div>
      ))}
    </div>
  )
}

function ChartCard({
  title,
  description,
  children,
  action,
  className,
  badge,
}: {
  title: string
  description: string
  children: React.ReactNode
  action?: React.ReactNode
  className?: string
  badge?: string
}) {
  return (
    <section className={`panel overflow-hidden p-4 ${className ?? ''}`}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[12.5px] font-semibold tracking-[-0.01em] text-snow">{title}</h2>
            {badge && <Badge tone="muted">{badge}</Badge>}
          </div>
          <p className="mt-0.5 text-[10px] text-pale/35">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export function Analytics() {
  const { addToast } = useAppStore()
  const [range, setRange] = useState<'30d' | '90d' | '6m'>('90d')

  const factor = range === '30d' ? 0.62 : range === '90d' ? 1 : 1.6
  const revenue = useMemo(
    () => revenueSeries.map((item) => ({ ...item, revenue: Math.round(item.revenue * factor), target: Math.round(item.target * factor), pipeline: Math.round(item.pipeline * factor) })),
    [factor],
  )
  const throughput = useMemo(
    () => throughputSeries.map((item) => ({ ...item, completed: Math.round(item.completed * factor), created: Math.round(item.created * factor) })),
    [factor],
  )
  const response = useMemo(() => responseSeries.map((item) => ({ ...item, hours: Number((item.hours * (range === '30d' ? 1.25 : 1)).toFixed(1)) })), [range])
  const approvals = useMemo(() => approvalSeries.map((item) => ({ ...item, approved: Math.round(item.approved * factor), rejected: Math.round(item.rejected * factor) })), [factor])

  const totalTasks = taskDistribution.reduce((total, item) => total + item.value, 0)

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Intelligence · Analytics"
        title="Business analytics"
        description="How your agents, pipeline and delivery operations are performing."
        actions={
          <>
            <Segmented
              value={range}
              onChange={setRange}
              options={[
                { value: '30d', label: '30 days' },
                { value: '90d', label: '90 days' },
                { value: '6m', label: '6 months' },
              ]}
            />
            <Button variant="outline" onClick={() => addToast({ title: 'Analytics export', description: 'Your analytics workbook is being prepared.', tone: 'info' })}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Revenue this month"
          value={formatCurrency(revenue[4].revenue, true)}
          suffix="vs target"
          description={`${formatCurrency(revenue[4].target, true)} target · ${Math.round((revenue[4].revenue / revenue[4].target) * 100)}% achieved`}
          trend="+9.4% vs last month"
          icon={TrendingUp}
          spark={[38, 42, 39, 48, 52]}
        />
        <KpiCard
          label="Lead conversion"
          value="38.2%"
          suffix="30-day"
          description="142 qualified · 54 won"
          trend="+4.1 pts"
          icon={Target}
          spark={[29, 31, 30, 34, 36, 38]}
          delay={60}
        />
        <KpiCard
          label="Avg. task completion"
          value="1.4"
          suffix="days"
          description="From assignment to done"
          trend="-18% faster"
          icon={Zap}
          spark={[2.4, 2.2, 2.0, 1.9, 1.6, 1.4]}
          delay={120}
        />
        <KpiCard
          label="Approval turnaround"
          value="3.2"
          suffix="hours"
          description="3 items awaiting review"
          trend="2 urgent today"
          trendDirection="flat"
          icon={Clock3}
          spark={[5, 4.6, 4.2, 3.8, 3.4, 3.2]}
          delay={180}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <ChartCard
          title="Revenue vs target"
          description="Closed revenue and pipeline value by month."
          className="xl:col-span-8"
          badge="Revenue"
          action={
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 text-[9px] text-pale/35"><span className="h-1 w-1 rounded-full bg-lilac" /> Revenue</span>
              <span className="flex items-center gap-1 text-[9px] text-pale/35"><span className="h-1 w-1 rounded-full bg-lavender" /> Pipeline</span>
            </div>
          }
        >
          <div className="h-[248px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenue} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={lilac} stopOpacity={0.22} />
                    <stop offset="100%" stopColor={lilac} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="pipelineFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={lavender} stopOpacity={0.16} />
                    <stop offset="100%" stopColor={lavender} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="month" tick={axisStyle} axisLine={false} tickLine={false} dy={6} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={(value) => `$${Math.round(value / 1000)}k`} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(207,200,248,0.15)', strokeDasharray: '3 4' }} />
                <Area type="monotone" dataKey="pipeline" name="Pipeline" stroke={lavender} strokeWidth={1.2} fill="url(#pipelineFill)" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke={lilac} strokeWidth={1.8} fill="url(#revenueFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Task throughput"
          description="Created vs completed this week."
          className="xl:col-span-4"
          badge="Delivery"
          action={<span className="flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.08em] text-lilac/60"><Activity className="h-2.5 w-2.5" /> +18.6%</span>}
        >
          <div className="h-[248px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={throughput} barGap={2} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="day" tick={axisStyle} axisLine={false} tickLine={false} dy={6} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(207,200,248,0.04)' }} />
                <Bar dataKey="created" name="Created" fill="rgba(124,107,174,0.45)" radius={[3, 3, 0, 0]} maxBarSize={14} />
                <Bar dataKey="completed" name="Completed" fill={lilac} radius={[3, 3, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-line pt-2.5">
            <span className="text-[9px] text-pale/30">Completion rate</span>
            <span className="font-mono text-[10px] text-lilac/75">92.4%</span>
          </div>
        </ChartCard>

        <ChartCard
          title="Task distribution"
          description="Current workload across all agents."
          className="xl:col-span-4"
          badge="Workload"
        >
          <div className="relative h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={taskDistribution}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={62}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="none"
                >
                  {taskDistribution.map((entry, index) => (
                    <Cell
                      key={entry.key}
                      fill={['#CFC8F8', '#9384C4', '#7C6BAE', '#66578F', '#3D3557'][index % 5]}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[24px] font-semibold tracking-[-0.04em] text-snow">{totalTasks}</span>
              <span className="mt-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-pale/30">Total tasks</span>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t border-line pt-3">
            {taskDistribution.map((entry, index) => (
              <div key={entry.key} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-[9px] text-pale/40">
                  <span className="h-1 w-1 rounded-full" style={{ background: ['#CFC8F8', '#9384C4', '#7C6BAE', '#66578F', '#3D3557'][index % 5] }} />
                  {entry.name}
                </span>
                <span className="font-mono text-[9px] text-pale/55">{entry.value}</span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Agent performance"
          description="Success rate by agent across all runs."
          className="xl:col-span-8"
          badge="Agents"
          action={<span className="flex items-center gap-1 text-[9px] text-pale/35"><Sparkles className="h-2.5 w-2.5 text-lavender" /> 6,687 operations</span>}
        >
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agentPerformance} layout="vertical" margin={{ top: 4, right: 18, left: 12, bottom: 0 }}>
                <defs>
                  <linearGradient id="agentBar" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={lavender} stopOpacity={0.55} />
                    <stop offset="100%" stopColor={lilac} stopOpacity={0.95} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" domain={[80, 100]} hide />
                <YAxis type="category" dataKey="agent" tick={axisStyle} axisLine={false} tickLine={false} width={70} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(207,200,248,0.04)' }} />
                <Bar dataKey="success" name="Success rate %" fill="url(#agentBar)" radius={[0, 4, 4, 0]} barSize={13}>
                  {agentPerformance.map((entry) => (
                    <Cell key={entry.agent} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 border-t border-line pt-3 sm:grid-cols-5">
            {agentPerformance.map((agent) => (
              <div key={agent.agent}>
                <p className="text-[8px] uppercase tracking-[0.06em] text-pale/25">{agent.agent}</p>
                <p className="mt-0.5 font-mono text-[9px] text-pale/55">{agent.runs.toLocaleString()} runs</p>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard
          title="Lead sources"
          description="Attribution and conversion by channel."
          className="xl:col-span-7"
          badge="Growth"
          action={<span className="font-mono text-[8.5px] text-lilac/60">REFERRAL 54% WON</span>}
        >
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={leadSourceSeries} margin={{ top: 4, right: 4, left: -26, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="source" tick={axisStyle} axisLine={false} tickLine={false} dy={6} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(207,200,248,0.04)' }} />
                <Bar dataKey="leads" name="Leads" fill="rgba(124,107,174,0.45)" radius={[3, 3, 0, 0]} maxBarSize={20} />
                <Bar dataKey="won" name="Won" fill={lilac} radius={[3, 3, 0, 0]} maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Agent response time"
          description="Median time to first action, weekly."
          className="xl:col-span-5"
          badge="Speed"
          action={<span className="flex items-center gap-0.5 text-[9px] text-lilac/70"><ArrowDownRight className="h-2.5 w-2.5" /> 65% faster</span>}
        >
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={response} margin={{ top: 4, right: 6, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="responseLine" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={lavender} />
                    <stop offset="100%" stopColor={lilac} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="week" tick={axisStyle} axisLine={false} tickLine={false} dy={6} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} tickFormatter={(value) => `${value}h`} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'rgba(207,200,248,0.15)' }} />
                <Line type="monotone" dataKey="hours" name="Response time" stroke="url(#responseLine)" strokeWidth={2} dot={{ r: 2, fill: lilac, strokeWidth: 0 }} activeDot={{ r: 4, fill: lilac, stroke: nightDot }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
            <span className="flex items-center gap-1.5 text-[9px] text-pale/30"><Gauge className="h-2.5 w-2.5" /> Approval turnaround</span>
            <span className="font-mono text-[9px] text-lilac/70">3.2h avg</span>
          </div>
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="panel p-4 xl:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[12.5px] font-semibold text-snow">Human approvals</h2>
              <p className="mt-0.5 text-[10px] text-pale/35">Decision quality and intervention volume.</p>
            </div>
            <Badge tone="lilac">96.8% approved</Badge>
          </div>
          <div className="mt-4 h-[150px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={approvals} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 6" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="week" tick={axisStyle} axisLine={false} tickLine={false} dy={6} />
                <YAxis tick={axisStyle} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(207,200,248,0.04)' }} />
                <Bar dataKey="approved" name="Approved" stackId="a" fill={lilac} radius={[0, 0, 0, 0]} maxBarSize={22} />
                <Bar dataKey="rejected" name="Returned" stackId="a" fill="rgba(124,107,174,0.5)" radius={[3, 3, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel p-4 xl:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-[12.5px] font-semibold text-snow">What changed</h2>
              <p className="mt-0.5 text-[10px] text-pale/35">Signals worth acting on this week.</p>
            </div>
            <Sparkles className="h-3.5 w-3.5 text-lavender" />
          </div>
          <div className="mt-4 space-y-2">
            {[
              { icon: ArrowUpRight, title: 'Referral conversion is up 12%', detail: 'Sales Manager closed 4 referrals this week.' },
              { icon: ArrowDownRight, title: 'Task completion is faster', detail: 'Average cycle dropped from 1.9 to 1.4 days.' },
              { icon: Clock3, title: 'Approval queue needs attention', detail: '2 quotes exceed the $20k human-review gate.' },
            ].map((insight) => (
              <div key={insight.title} className="flex items-start gap-2.5 rounded-lg border border-line bg-white/[0.02] p-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-line bg-white/[0.03] text-lilac">
                  <insight.icon className="h-3 w-3" />
                </span>
                <div>
                  <p className="text-[10.5px] font-medium text-pale/75">{insight.title}</p>
                  <p className="mt-0.5 text-[9.5px] leading-relaxed text-pale/30">{insight.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
