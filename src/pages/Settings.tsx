import { useState } from 'react'
import {
  Bell,
  Building2,
  CalendarCheck,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  Database,
  ExternalLink,
  KeyRound,
  Laptop,
  Mail,
  Palette,
  Plug,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  UserRound,
  Users,
  Zap,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { PageHeader } from '@/components/ui/PageHeader'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Field, Input, Select, Textarea, Toggle } from '@/components/ui/Input'
import { Segmented } from '@/components/ui/Tabs'
import { Badge } from '@/components/ui/Badge'
import { Progress } from '@/components/ui/Progress'
import { cn } from '@/lib/utils'

type SettingsTab = 'profile' | 'workspace' | 'notifications' | 'appearance' | 'integrations' | 'security'

const tabs: Array<{ value: SettingsTab; label: string; icon: typeof UserRound; hint: string }> = [
  { value: 'profile', label: 'Profile', icon: UserRound, hint: 'Your identity' },
  { value: 'workspace', label: 'Workspace', icon: Building2, hint: 'Business details' },
  { value: 'notifications', label: 'Notifications', icon: Bell, hint: 'How you get alerted' },
  { value: 'appearance', label: 'Appearance', icon: Palette, hint: 'Interface density' },
  { value: 'integrations', label: 'Integrations', icon: Plug, hint: 'Connected tools' },
  { value: 'security', label: 'Security', icon: ShieldCheck, hint: 'Access & sessions' },
]

const palette = [
  { name: 'Night Violet', hex: '#2B2540', role: 'Base / sidebar' },
  { name: 'Winter Lavender', hex: '#7C6BAE', role: 'Primary accent' },
  { name: 'Ice Lilac', hex: '#CFC8F8', role: 'Highlights' },
  { name: 'Pale Violet', hex: '#F1EEFF', role: 'Secondary text' },
  { name: 'Snow White', hex: '#FFFFFF', role: 'Primary text' },
]

export function Settings() {
  const { density, setDensity, sidebarCollapsed, setSidebarCollapsed, addToast } = useAppStore()
  const [tab, setTab] = useState<SettingsTab>('profile')
  const [profile, setProfile] = useState({
    name: 'Alex Morgan',
    email: 'alex@smallbiz.ai',
    role: 'Business owner',
    timezone: 'America / Los Angeles',
    bio: 'Running a small studio with a small team and a very capable group of agents.',
  })
  const [workspaceForm, setWorkspaceForm] = useState({
    name: 'SmallBiz HQ',
    domain: 'smallbiz-ops',
    defaultAgent: 'operations',
    timezone: 'America / Los Angeles',
  })
  const [notifications, setNotifications] = useState({
    approvals: true,
    completions: true,
    errors: true,
    digest: true,
    product: false,
    email: true,
    inApp: true,
  })
  const [reducedMotion, setReducedMotion] = useState(false)
  const [twoFactor, setTwoFactor] = useState(true)
  const [integrations, setIntegrations] = useState<Record<string, boolean>>({
    hubspot: true,
    stripe: true,
    slack: false,
    calendar: true,
    notion: false,
  })

  const save = () => addToast({ title: 'Settings saved', description: 'Your workspace preferences were updated.', tone: 'success' })

  return (
    <div className="space-y-4 md:space-y-5">
      <PageHeader
        eyebrow="Workspace · Configuration"
        title="Settings"
        description="Shape how the operations room works for you and your team."
        actions={
          <>
            <Button variant="ghost" onClick={() => addToast({ title: 'Changes discarded', description: 'Unsaved edits were reverted.', tone: 'info' })}>
              <RotateCcw className="h-3.5 w-3.5" /> Discard
            </Button>
            <Button onClick={save}>
              <Check className="h-3.5 w-3.5" /> Save changes
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <aside className="panel h-max overflow-hidden p-1.5 lg:sticky lg:top-[84px] lg:col-span-3">
          <div className="scroll-area flex gap-1 overflow-x-auto lg:flex-col">
            {tabs.map((item) => {
              const active = tab === item.value
              return (
                <button
                  key={item.value}
                  onClick={() => setTab(item.value)}
                  className={cn(
                    'flex min-w-max items-center gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full',
                    active ? 'bg-lavender/[0.17] text-snow' : 'text-pale/45 hover:bg-white/[0.04] hover:text-pale/80',
                  )}
                >
                  <span className={cn('flex h-7 w-7 items-center justify-center rounded-md border', active ? 'border-lilac/25 bg-lilac/[0.08] text-lilac' : 'border-line bg-white/[0.02] text-pale/40')}>
                    <item.icon className="h-3.5 w-3.5" strokeWidth={1.7} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11.5px] font-medium">{item.label}</span>
                    <span className="block text-[9px] text-pale/25">{item.hint}</span>
                  </span>
                  <ChevronRight className={cn('hidden h-3 w-3 lg:block', active ? 'text-lilac/60' : 'text-pale/15')} />
                </button>
              )
            })}
          </div>
          <div className="mt-1.5 hidden border-t border-line pt-2.5 lg:block">
            <div className="flex items-center gap-2 px-2.5 py-1.5">
              <span className="flex h-1.5 w-1.5 rounded-full bg-lilac" />
              <span className="text-[9px] text-pale/30">Frontend preview · v1.0.0</span>
            </div>
          </div>
        </aside>

        <div className="space-y-4 lg:col-span-9">
          {tab === 'profile' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-[14px] font-semibold text-snow">Personal profile</h2>
                    <p className="mt-1 text-[11px] text-pale/40">This is how you appear to your team and agents.</p>
                  </div>
                  <Badge tone="lilac">Owner</Badge>
                </div>
                <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Avatar name={profile.name} size="lg" tone="lilac" className="h-16 w-16 text-lg" />
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => addToast({ title: 'Avatar upload', description: 'Image uploads are disabled in this preview.', tone: 'info' })}>
                        Upload photo
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => addToast({ title: 'Avatar removed', description: 'Using your initials instead.', tone: 'info' })}>
                        Remove
                      </Button>
                    </div>
                    <p className="mt-2 text-[9.5px] text-pale/25">PNG or JPG · 2 MB maximum. Initials are used as fallback.</p>
                  </div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="profile-name">
                    <Input id="profile-name" value={profile.name} onChange={(event) => setProfile({ ...profile, name: event.target.value })} />
                  </Field>
                  <Field label="Email" htmlFor="profile-email">
                    <Input id="profile-email" type="email" value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
                  </Field>
                  <Field label="Role" htmlFor="profile-role">
                    <Input id="profile-role" value={profile.role} onChange={(event) => setProfile({ ...profile, role: event.target.value })} />
                  </Field>
                  <Field label="Time zone" htmlFor="profile-timezone">
                    <Select id="profile-timezone" value={profile.timezone} onChange={(event) => setProfile({ ...profile, timezone: event.target.value })}>
                      {['America / Los Angeles', 'America / New York', 'Europe / London', 'Europe / Berlin', 'Asia / Tokyo'].map((zone) => (
                        <option key={zone} value={zone}>{zone}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
                <Field label="About" htmlFor="profile-bio" className="mt-3">
                  <Textarea id="profile-bio" value={profile.bio} onChange={(event) => setProfile({ ...profile, bio: event.target.value })} />
                </Field>
              </section>

              <section className="panel p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[14px] font-semibold text-snow">Team access</h2>
                    <p className="mt-1 text-[11px] text-pale/40">People who can view and approve operations.</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => addToast({ title: 'Invite sent', description: 'Team invitations are mocked in this preview.', tone: 'info' })}>
                    <Users className="h-3.5 w-3.5" /> Invite
                  </Button>
                </div>
                <div className="mt-4 space-y-2">
                  {[
                    { name: 'Alex Morgan', email: 'alex@smallbiz.ai', role: 'Owner', you: true },
                    { name: 'Priya Shah', email: 'priya@smallbiz.ai', role: 'Approver' },
                    { name: 'Tom Bennett', email: 'tom@smallbiz.ai', role: 'Viewer' },
                  ].map((member) => (
                    <div key={member.email} className="flex items-center gap-3 rounded-lg border border-line bg-white/[0.02] p-3">
                      <Avatar name={member.name} size="sm" tone={member.you ? 'lilac' : 'dark'} />
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-pale/80">
                          {member.name}
                          {member.you && <span className="rounded bg-lilac/[0.1] px-1 font-mono text-[7.5px] uppercase text-lilac/80">You</span>}
                        </p>
                        <p className="truncate text-[9.5px] text-pale/30">{member.email}</p>
                      </div>
                      <span className="font-mono text-[8.5px] uppercase tracking-[0.06em] text-pale/35">{member.role}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'workspace' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Workspace details</h2>
                <p className="mt-1 text-[11px] text-pale/40">Identity and defaults for your operations room.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Field label="Workspace name" htmlFor="workspace-name">
                    <Input id="workspace-name" value={workspaceForm.name} onChange={(event) => setWorkspaceForm({ ...workspaceForm, name: event.target.value })} />
                  </Field>
                  <Field label="Workspace handle" htmlFor="workspace-domain" hint="used in links">
                    <Input id="workspace-domain" value={workspaceForm.domain} onChange={(event) => setWorkspaceForm({ ...workspaceForm, domain: event.target.value })} />
                  </Field>
                  <Field label="Default agent" htmlFor="workspace-agent">
                    <Select id="workspace-agent" value={workspaceForm.defaultAgent} onChange={(event) => setWorkspaceForm({ ...workspaceForm, defaultAgent: event.target.value })}>
                      <option value="analyst">Business Analyst</option>
                      <option value="sales">Sales Manager</option>
                      <option value="operations">Operations Manager</option>
                      <option value="finance">Finance Controller</option>
                    </Select>
                  </Field>
                  <Field label="Business time zone" htmlFor="workspace-timezone">
                    <Select id="workspace-timezone" value={workspaceForm.timezone} onChange={(event) => setWorkspaceForm({ ...workspaceForm, timezone: event.target.value })}>
                      {['America / Los Angeles', 'America / New York', 'Europe / London', 'Europe / Berlin', 'Asia / Tokyo'].map((zone) => (
                        <option key={zone} value={zone}>{zone}</option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </section>

              <section className="panel p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-[14px] font-semibold text-snow">Growth plan</h2>
                      <Badge tone="lavender">Current</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-pale/40">5 agents · unlimited workflows · 4 seats</p>
                  </div>
                  <p className="text-[20px] font-semibold tracking-[-0.03em] text-snow">$149<span className="text-[10px] font-normal text-pale/30">/mo</span></p>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-lg border border-line bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-pale/40">Operations used</span>
                      <span className="font-mono text-[9px] text-lilac/70">6,687 / 10,000</span>
                    </div>
                    <Progress value={67} size="xs" className="mt-2" />
                  </div>
                  <div className="rounded-lg border border-line bg-white/[0.02] p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-pale/40">Seats used</span>
                      <span className="font-mono text-[9px] text-lilac/70">3 / 4</span>
                    </div>
                    <Progress value={75} size="xs" className="mt-2" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => addToast({ title: 'Billing portal', description: 'Plan management is available in production.', tone: 'info' })}>
                    <CreditCard className="h-3.5 w-3.5" /> Manage plan
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => addToast({ title: 'Usage report', description: 'A detailed usage breakdown is being prepared.', tone: 'info' })}>
                    View usage
                  </Button>
                </div>
              </section>

              <section className="panel border-dashed p-5">
                <h2 className="text-[13px] font-semibold text-pale/70">Danger zone</h2>
                <p className="mt-1 text-[10.5px] text-pale/35">Deleting a workspace removes all agent history, workflows and approvals.</p>
                <Button
                  variant="danger"
                  size="sm"
                  className="mt-3"
                  onClick={() => addToast({ title: 'Protected action', description: 'Workspace deletion is disabled in this preview.', tone: 'warning' })}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete workspace
                </Button>
              </section>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Notify me about</h2>
                <p className="mt-1 text-[11px] text-pale/40">Choose which agent events need your attention.</p>
                <div className="mt-4 divide-y divide-line">
                  {[
                    { key: 'approvals' as const, title: 'Approval requests', description: 'Quotations and tasks that require a human decision.', icon: ShieldCheck },
                    { key: 'completions' as const, title: 'Workflow completions', description: 'When a multi-agent workflow run finishes.', icon: Zap },
                    { key: 'errors' as const, title: 'Agent errors & pauses', description: 'Unexpected pauses, retries or failed executions.', icon: Bell },
                    { key: 'digest' as const, title: 'Weekly operations digest', description: 'A Monday summary of throughput and approvals.', icon: CalendarCheck },
                    { key: 'product' as const, title: 'Product updates', description: 'New agent capabilities and workspace improvements.', icon: Sparkles },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white/[0.02] text-lilac/70">
                          <item.icon className="h-3 w-3" />
                        </span>
                        <div>
                          <p className="text-[11.5px] font-medium text-pale/75">{item.title}</p>
                          <p className="mt-0.5 text-[9.5px] text-pale/30">{item.description}</p>
                        </div>
                      </div>
                      <Toggle
                        checked={notifications[item.key]}
                        onChange={(checked) => setNotifications({ ...notifications, [item.key]: checked })}
                        label={item.title}
                      />
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Delivery channels</h2>
                <p className="mt-1 text-[11px] text-pale/40">Where notifications should reach you.</p>
                <div className="mt-4 space-y-2">
                  {[
                    { key: 'email' as const, title: 'Email', value: profile.email, icon: Mail },
                    { key: 'inApp' as const, title: 'In-app', value: 'Notification centre & command palette', icon: Bell },
                  ].map((channel) => (
                    <div key={channel.key} className="flex items-center justify-between rounded-xl border border-line bg-white/[0.02] p-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-lilac/70">
                          <channel.icon className="h-3.5 w-3.5" />
                        </span>
                        <div>
                          <p className="text-[11.5px] font-medium text-pale/75">{channel.title}</p>
                          <p className="text-[9px] text-pale/30">{channel.value}</p>
                        </div>
                      </div>
                      <Toggle
                        checked={notifications[channel.key]}
                        onChange={(checked) => setNotifications({ ...notifications, [channel.key]: checked })}
                        label={channel.title}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'appearance' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Interface</h2>
                <p className="mt-1 text-[11px] text-pale/40">Adjust the operations room to your working style.</p>
                <div className="mt-4 space-y-3">
                  <div className="flex flex-col gap-3 rounded-xl border border-line bg-white/[0.02] p-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11.5px] font-medium text-pale/75">Table density</p>
                      <p className="mt-0.5 text-[9.5px] text-pale/30">Compact mode fits more rows on screen.</p>
                    </div>
                    <Segmented
                      value={density}
                      onChange={setDensity}
                      options={[
                        { value: 'comfortable', label: 'Comfortable' },
                        { value: 'compact', label: 'Compact' },
                      ]}
                    />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/[0.02] p-3.5">
                    <div>
                      <p className="text-[11.5px] font-medium text-pale/75">Collapse sidebar</p>
                      <p className="mt-0.5 text-[9.5px] text-pale/30">Use the icon rail for more canvas space.</p>
                    </div>
                    <Toggle checked={sidebarCollapsed} onChange={setSidebarCollapsed} label="Collapse sidebar" />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/[0.02] p-3.5">
                    <div>
                      <p className="text-[11.5px] font-medium text-pale/75">Reduce motion</p>
                      <p className="mt-0.5 text-[9.5px] text-pale/30">Minimize particle and transition animations.</p>
                    </div>
                    <Toggle
                      checked={reducedMotion}
                      onChange={(checked) => {
                        setReducedMotion(checked)
                        addToast({ title: checked ? 'Reduced motion on' : 'Reduced motion off', description: 'Applies to the canvas on next load.', tone: 'info' })
                      }}
                      label="Reduce motion"
                    />
                  </div>
                </div>
              </section>

              <section className="panel p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-[14px] font-semibold text-snow">Winter lavender palette</h2>
                    <p className="mt-1 text-[11px] text-pale/40">The five-tone system used across the product.</p>
                  </div>
                  <Badge tone="muted">Locked</Badge>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-5">
                  {palette.map((color) => (
                    <div key={color.hex} className="overflow-hidden rounded-lg border border-line">
                      <div className="h-14" style={{ background: color.hex }} />
                      <div className="bg-white/[0.02] px-2.5 py-2">
                        <p className="text-[9.5px] font-medium text-pale/70">{color.name}</p>
                        <p className="mt-0.5 font-mono text-[8px] uppercase text-pale/30">{color.hex}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'integrations' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[14px] font-semibold text-snow">Connected tools</h2>
                    <p className="mt-1 text-[11px] text-pale/40">The systems your agents can read from and act on.</p>
                  </div>
                  <Badge tone="muted">4 available</Badge>
                </div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    { key: 'hubspot', name: 'HubSpot CRM', detail: 'Contacts, deals and lead history', icon: Database, connected: true },
                    { key: 'stripe', name: 'Stripe', detail: 'Payments, invoices and subscriptions', icon: CreditCard, connected: true },
                    { key: 'slack', name: 'Slack', detail: 'Agent alerts and approval routing', icon: Mail, connected: false },
                    { key: 'calendar', name: 'Google Calendar', detail: 'Delivery dates and kickoff scheduling', icon: CalendarCheck, connected: true },
                    { key: 'notion', name: 'Notion', detail: 'Briefs, docs and knowledge base', icon: Plug, connected: false },
                  ].map((integration) => {
                    const connected = integrations[integration.key]
                    return (
                      <div key={integration.key} className="rounded-xl border border-line bg-white/[0.02] p-3.5">
                        <div className="flex items-start justify-between">
                          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-lilac/70">
                            <integration.icon className="h-3.5 w-3.5" />
                          </span>
                          <span className={connected ? 'flex items-center gap-1 rounded-full border border-lilac/25 bg-lilac/[0.08] px-1.5 py-0.5 text-[8px] text-lilac' : 'rounded-full border border-line px-1.5 py-0.5 text-[8px] text-pale/30'}>
                            {connected ? <><span className="h-1 w-1 rounded-full bg-lilac" /> Connected</> : 'Not connected'}
                          </span>
                        </div>
                        <p className="mt-2.5 text-[11.5px] font-medium text-pale/80">{integration.name}</p>
                        <p className="mt-0.5 text-[9.5px] text-pale/30">{integration.detail}</p>
                        <button
                          onClick={() => {
                            setIntegrations({ ...integrations, [integration.key]: !connected })
                            addToast({
                              title: connected ? `${integration.name} disconnected` : `${integration.name} connected`,
                              description: connected ? 'Agents can no longer access this tool.' : 'Agents now have access via the tool registry.',
                              tone: connected ? 'warning' : 'success',
                            })
                          }}
                          className={connected
                            ? 'mt-3 flex h-7 w-full items-center justify-center gap-1 rounded-md border border-line text-[9.5px] text-pale/45 hover:border-line-strong hover:text-pale/75'
                            : 'mt-3 flex h-7 w-full items-center justify-center gap-1 rounded-md border border-lavender/30 bg-lavender/15 text-[9.5px] text-lilac hover:bg-lavender/25'}
                        >
                          {connected ? 'Disconnect' : 'Connect integration'}
                          {!connected && <ExternalLink className="h-2.5 w-2.5" />}
                        </button>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section className="panel p-5">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-3.5 w-3.5 text-lavender" />
                  <h2 className="text-[13px] font-semibold text-snow">Custom tools</h2>
                </div>
                <p className="mt-1 text-[10.5px] text-pale/35">Expose internal APIs as agent tools. No paid dependencies required.</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => addToast({ title: 'Tool builder', description: 'Custom tool registration will connect to FastAPI in production.', tone: 'info' })}
                >
                  <Plug className="h-3.5 w-3.5" /> Register a tool
                </Button>
              </section>
            </div>
          )}

          {tab === 'security' && (
            <div className="space-y-4 animate-enter">
              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Access security</h2>
                <p className="mt-1 text-[11px] text-pale/40">Protect the workspace and the actions your agents can take.</p>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/[0.02] p-3.5">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white/[0.03] text-lilac/70">
                        <ShieldCheck className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="text-[11.5px] font-medium text-pale/75">Two-factor authentication</p>
                        <p className="mt-0.5 text-[9.5px] text-pale/30">Required for approvals above $10,000.</p>
                      </div>
                    </div>
                    <Toggle checked={twoFactor} onChange={setTwoFactor} label="Two-factor authentication" />
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-line bg-white/[0.02] p-3.5">
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-md border border-line bg-white/[0.03] text-lilac/70">
                        <Users className="h-3 w-3" />
                      </span>
                      <div>
                        <p className="text-[11.5px] font-medium text-pale/75">Single sign-on</p>
                        <p className="mt-0.5 text-[9.5px] text-pale/30">SAML and SCIM available on Enterprise.</p>
                      </div>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => addToast({ title: 'Single sign-on', description: 'SSO is available on the Enterprise plan.', tone: 'info' })}>
                      Configure
                    </Button>
                  </div>
                </div>
              </section>

              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">Active sessions</h2>
                <p className="mt-1 text-[11px] text-pale/40">Devices currently signed into your account.</p>
                <div className="mt-4 space-y-2">
                  {[
                    { device: 'Chrome · macOS', location: 'Los Angeles, US', current: true, icon: Laptop, time: 'Active now' },
                    { device: 'Safari · iPhone', location: 'Los Angeles, US', current: false, icon: Smartphone, time: '2 hours ago' },
                  ].map((session) => (
                    <div key={session.device} className="flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-white/[0.03] text-lilac/70">
                        <session.icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-pale/80">
                          {session.device}
                          {session.current && <span className="rounded bg-lilac/[0.1] px-1 font-mono text-[7.5px] uppercase text-lilac/80">This device</span>}
                        </p>
                        <p className="text-[9.5px] text-pale/30">{session.location} · {session.time}</p>
                      </div>
                      {!session.current && (
                        <button onClick={() => addToast({ title: 'Session revoked', description: `${session.device} was signed out.`, tone: 'success' })} className="text-[9.5px] text-pale/35 hover:text-lilac">
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={() => addToast({ title: 'Other sessions ended', description: 'Your other devices have been signed out.', tone: 'success' })}
                >
                  Sign out other sessions
                </Button>
              </section>

              <section className="panel p-5">
                <h2 className="text-[14px] font-semibold text-snow">API access</h2>
                <p className="mt-1 text-[11px] text-pale/40">Frontend preview uses mock data only. Keys will connect to FastAPI.</p>
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-line bg-night-950/35 px-3 py-2.5">
                  <code className="flex-1 truncate font-mono text-[10px] text-pale/50">sb_live_••••••••••••••••••••4f7a</code>
                  <button
                    onClick={() => addToast({ title: 'API key copied', description: 'This key is a mock value for the preview.', tone: 'info' })}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-pale/35 hover:bg-white/[0.06] hover:text-lilac"
                    aria-label="Copy API key"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </div>
              </section>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white/[0.015] px-4 py-3">
            <p className="text-[9.5px] text-pale/25">
              {tab === 'appearance' ? 'Appearance preferences apply instantly.' : 'Changes are saved to this demo session.'}
            </p>
            <Button size="sm" onClick={save}>
              <Check className="h-3.5 w-3.5" /> Save
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
