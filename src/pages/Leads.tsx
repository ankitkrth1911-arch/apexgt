import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Download,
  Mail,
  Phone,
  Plus,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader, SectionHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { LeadsTable } from '@/components/tables/LeadsTable'
import { Modal } from '@/components/ui/Modal'
import { Drawer } from '@/components/ui/Drawer'
import { Avatar } from '@/components/ui/Avatar'
import { StatusBadge } from '@/components/ui/Badge'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Progress } from '@/components/ui/Progress'
import { AgentIcon } from '@/components/agents/AgentIcon'
import { formatCurrency, formatNumber } from '@/lib/utils'
import type { Lead, LeadStatus } from '@/types'

const statuses: LeadStatus[] = ['New', 'Qualified', 'Proposal', 'Won', 'Lost']

const sources = ['Website form', 'Referral', 'Outbound', 'Partner', 'Event', 'Webinar']

export function Leads() {
  const { leads, agents, addLead, updateLeadStatus, openAgent, addToast } = useAppStore()
  const location = useLocation()
  const navigate = useNavigate()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState({
    customer: '',
    company: '',
    email: '',
    phone: '',
    requirement: '',
    budget: '12000',
    source: 'Website form',
    agentId: 'analyst',
  })

  const selectedLead = leads.find((lead) => lead.id === selectedId) ?? null

  useEffect(() => {
    const state = location.state as { leadId?: string; create?: boolean } | null
    if (state?.leadId) setSelectedId(state.leadId)
    if (state?.create) setCreateOpen(true)
    if (state?.leadId || state?.create) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location.key, location.pathname, navigate, location.state])

  const stats = useMemo(() => {
    const open = leads.filter((lead) => !['Won', 'Lost'].includes(lead.status))
    const won = leads.filter((lead) => lead.status === 'Won').length
    const lost = leads.filter((lead) => lead.status === 'Lost').length
    return {
      pipeline: open.reduce((total, lead) => total + lead.budget, 0),
      qualified: leads.filter((lead) => ['Qualified', 'Proposal'].includes(lead.status)).length,
      conversion: Math.round((won / Math.max(1, won + lost)) * 100),
      avgScore: Math.round(leads.reduce((total, lead) => total + lead.score, 0) / leads.length),
    }
  }, [leads])

  const submitLead = (event: FormEvent) => {
    event.preventDefault()
    addLead({
      customer: form.customer,
      company: form.company,
      email: form.email,
      phone: form.phone || '+1 (555) 000-0000',
      requirement: form.requirement,
      budget: Number(form.budget) || 0,
      status: 'New',
      agentId: form.agentId,
      score: Math.floor(55 + Math.random() * 35),
      source: form.source,
      notes: 'Captured manually from the operations room. Awaiting agent enrichment.',
    })
    setCreateOpen(false)
    setForm({
      customer: '',
      company: '',
      email: '',
      phone: '',
      requirement: '',
      budget: '12000',
      source: 'Website form',
      agentId: 'analyst',
    })
  }

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Growth · Pipeline"
        title="Leads & pipeline"
        description="Every inquiry analysed, qualified and routed by your revenue agents."
        actions={
          <>
            <Button variant="outline" onClick={() => addToast({ title: 'Export started', description: 'Your lead pipeline CSV is being prepared.', tone: 'info' })}>
              <Download className="h-3.5 w-3.5" /> Export
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> New lead
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Open pipeline', value: formatCurrency(stats.pipeline, true), hint: 'Across active leads', icon: TrendingUp },
          { label: 'Qualified leads', value: String(stats.qualified).padStart(2, '0'), hint: 'Ready for a proposal', icon: Target },
          { label: 'Win rate', value: `${stats.conversion}%`, hint: 'Closed in the last 30 days', icon: Users },
          { label: 'Avg. lead score', value: `${stats.avgScore}/100`, hint: 'Analyst confidence score', icon: Sparkles },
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
        <div className="border-b border-line px-4 py-3.5">
          <SectionHeader
            title="Lead pipeline"
            description={`${leads.length} leads across all sources · click a row to inspect`}
            action={
              <span className="hidden items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-pale/25 sm:flex">
                <span className="h-1 w-1 rounded-full bg-lilac/70" /> Synced with CRM
              </span>
            }
          />
        </div>
        <LeadsTable onSelect={(lead) => setSelectedId(lead.id)} />
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Capture a new lead"
        description="The Business Analyst will enrich and qualify this inquiry automatically."
        size="lg"
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="hidden text-[10px] text-pale/30 sm:block">Demo environment · no data leaves your browser.</p>
            <div className="ml-auto flex items-center gap-2">
              <Button variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" type="submit" form="new-lead-form">
                <Plus className="h-3.5 w-3.5" /> Add lead
              </Button>
            </div>
          </div>
        }
      >
        <form id="new-lead-form" onSubmit={submitLead} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Contact name" htmlFor="lead-customer">
              <Input id="lead-customer" required value={form.customer} onChange={(event) => setForm({ ...form, customer: event.target.value })} placeholder="Maya Chen" />
            </Field>
            <Field label="Company" htmlFor="lead-company">
              <Input id="lead-company" required value={form.company} onChange={(event) => setForm({ ...form, company: event.target.value })} placeholder="Northwind Studio" />
            </Field>
            <Field label="Email" htmlFor="lead-email">
              <Input id="lead-email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="maya@northwind.studio" />
            </Field>
            <Field label="Phone" htmlFor="lead-phone" hint="optional">
              <Input id="lead-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+1 (415) 555-0138" />
            </Field>
          </div>
          <Field label="Business requirement" htmlFor="lead-requirement">
            <Textarea
              id="lead-requirement"
              required
              value={form.requirement}
              onChange={(event) => setForm({ ...form, requirement: event.target.value })}
              placeholder="What does the customer need? Include scope, timeline and any constraints."
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Budget (USD)" htmlFor="lead-budget">
              <Input id="lead-budget" type="number" min="0" step="500" value={form.budget} onChange={(event) => setForm({ ...form, budget: event.target.value })} />
            </Field>
            <Field label="Source" htmlFor="lead-source">
              <Select id="lead-source" value={form.source} onChange={(event) => setForm({ ...form, source: event.target.value })}>
                {sources.map((source) => (
                  <option key={source} value={source}>{source}</option>
                ))}
              </Select>
            </Field>
            <Field label="Assigned agent" htmlFor="lead-agent">
              <Select id="lead-agent" value={form.agentId} onChange={(event) => setForm({ ...form, agentId: event.target.value })}>
                {agents.filter((agent) => ['analyst', 'sales', 'operations'].includes(agent.id)).map((agent) => (
                  <option key={agent.id} value={agent.id}>{agent.name}</option>
                ))}
              </Select>
            </Field>
          </div>
        </form>
      </Modal>

      <Drawer open={Boolean(selectedLead)} onClose={() => setSelectedId(null)} title={selectedLead?.id ?? 'Lead'} label="Lead details">
        {selectedLead && (
          <div className="animate-enter">
            <div className="border-b border-line px-5 py-5">
              <div className="flex items-start gap-3">
                <Avatar name={selectedLead.customer} size="lg" tone="lilac" />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-snow">{selectedLead.company}</h2>
                  <p className="text-[11.5px] text-pale/45">{selectedLead.customer}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <StatusBadge status={selectedLead.status} />
                    <span className="font-mono text-[9px] text-pale/30">{selectedLead.source}</span>
                  </div>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Budget</p>
                  <p className="mt-1 text-[16px] font-semibold text-snow">{formatCurrency(selectedLead.budget)}</p>
                </div>
                <div className="rounded-lg border border-line bg-white/[0.02] p-2.5">
                  <p className="text-label-sm">Lead score</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-[16px] font-semibold text-snow">{selectedLead.score}</span>
                    <Progress value={selectedLead.score} size="xs" className="flex-1" />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-5 px-5 py-5">
              <section>
                <p className="text-label mb-2">Update status</p>
                <Select value={selectedLead.status} onChange={(event) => updateLeadStatus(selectedLead.id, event.target.value as LeadStatus)}>
                  {statuses.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </Select>
              </section>

              <section>
                <p className="text-label mb-2">Business requirement</p>
                <p className="text-[12px] leading-relaxed text-pale/60">{selectedLead.requirement}</p>
              </section>

              <section className="grid gap-2">
                <p className="text-label">Contact</p>
                <a href={`mailto:${selectedLead.email}`} className="flex items-center gap-2.5 rounded-lg border border-line bg-white/[0.02] px-3 py-2.5 text-[11.5px] text-pale/60 transition-colors hover:border-line-strong hover:text-pale/85">
                  <Mail className="h-3.5 w-3.5 text-lavender" />
                  {selectedLead.email}
                </a>
                <div className="flex items-center gap-2.5 rounded-lg border border-line bg-white/[0.02] px-3 py-2.5 text-[11.5px] text-pale/60">
                  <Phone className="h-3.5 w-3.5 text-lavender" />
                  {selectedLead.phone}
                </div>
                <div className="flex items-center gap-2.5 rounded-lg border border-line bg-white/[0.02] px-3 py-2.5 text-[11.5px] text-pale/60">
                  <CalendarDays className="h-3.5 w-3.5 text-lavender" />
                  Added {selectedLead.date}
                </div>
              </section>

              <section>
                <p className="text-label mb-2">Qualification notes</p>
                <p className="rounded-lg border border-line bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-pale/50">
                  {selectedLead.notes}
                </p>
              </section>

              <section>
                <p className="text-label mb-2.5">Assigned agent</p>
                {(() => {
                  const agent = agents.find((item) => item.id === selectedLead.agentId)
                  if (!agent) return null
                  return (
                    <button
                      onClick={() => {
                        setSelectedId(null)
                        openAgent(agent.id)
                      }}
                      className="flex w-full items-center gap-3 rounded-xl border border-line bg-white/[0.025] p-3 text-left transition-colors hover:border-lavender/30 hover:bg-white/[0.045]"
                    >
                      <AgentIcon icon={agent.icon} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[11.5px] font-medium text-pale/85">{agent.name}</p>
                        <p className="truncate text-[9.5px] text-pale/35">{agent.activity}</p>
                      </div>
                      <ArrowUpRight className="h-3.5 w-3.5 text-pale/30" />
                    </button>
                  )
                })()}
              </section>

              <section>
                <p className="text-label mb-2.5">Activity</p>
                <div className="space-y-0">
                  {[
                    { title: 'Inquiry received', detail: 'Website form · auto-routed to Analyst', done: true },
                    { title: 'Requirements extracted', detail: '7 structured requirements · 94% confidence', done: true },
                    { title: 'Lead qualified', detail: `Score ${selectedLead.score}/100`, done: selectedLead.status !== 'New' },
                    { title: 'Proposal prepared', detail: 'Quotation generated by Sales Manager', done: ['Proposal', 'Won'].includes(selectedLead.status) },
                  ].map((step, index) => (
                    <div key={step.title} className="flex gap-2.5">
                      <div className="flex flex-col items-center">
                        <span className={step.done ? 'mt-1.5 h-1.5 w-1.5 rounded-full bg-lilac' : 'mt-1.5 h-1.5 w-1.5 rounded-full border border-pale/25'} />
                        {index < 3 && <span className="my-1 w-px flex-1 bg-line" />}
                      </div>
                      <div className="pb-3.5">
                        <p className={step.done ? 'text-[11.5px] text-pale/75' : 'text-[11.5px] text-pale/35'}>{step.title}</p>
                        <p className="mt-0.5 text-[9.5px] text-pale/25">{step.detail}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className="flex gap-2 border-t border-line pt-4">
                <Button
                  className="flex-1"
                  size="sm"
                  onClick={() => {
                    updateLeadStatus(selectedLead.id, 'Won')
                    addToast({ title: 'Lead converted', description: `${selectedLead.company} is ready for onboarding.`, tone: 'success' })
                  }}
                >
                  <ArrowRight className="h-3.5 w-3.5" /> Convert lead
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => addToast({ title: 'Follow-up drafted', description: `A follow-up to ${selectedLead.customer} is ready for review.`, tone: 'info' })}
                >
                  <Send className="h-3.5 w-3.5" /> Follow up
                </Button>
              </div>
              <p className="text-center text-[9px] text-pale/20">
                Pipeline value {formatCurrency(selectedLead.budget)} · {formatNumber(selectedLead.score)} confidence
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  )
}
