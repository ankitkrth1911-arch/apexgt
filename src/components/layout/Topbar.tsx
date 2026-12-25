import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  Check,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  Command,
  CreditCard,
  ExternalLink,
  Keyboard,
  LifeBuoy,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react'
import { useAppStore } from '@/store/AppStore'
import { Dropdown, MenuItem, MenuLabel, MenuSeparator } from '@/components/ui/Dropdown'
import { Avatar } from '@/components/ui/Avatar'
import { cn } from '@/lib/utils'

const services = [
  { name: 'Orchestrator', detail: '99.99% · 42ms', ok: true },
  { name: 'Model gateway', detail: '99.97% · 1.2s', ok: true },
  { name: 'CRM sync', detail: '99.95% · 84ms', ok: true },
  { name: 'Task queue', detail: '0 stalled jobs', ok: true },
]

export function Topbar() {
  const { setMobileNavOpen, setCommandOpen, notifications, unreadCount, markAllNotificationsRead, markNotificationRead, addToast } =
    useAppStore()
  const [workspace, setWorkspace] = useState('SmallBiz HQ')
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-night-900/75 backdrop-blur-2xl">
      <div className="flex h-16 items-center gap-2.5 px-4 sm:px-6">
        <button
          onClick={() => setMobileNavOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white/[0.02] text-pale/60 transition-colors hover:text-snow lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          onClick={() => setCommandOpen(true)}
          className="group flex h-9 w-full max-w-[290px] items-center gap-2.5 rounded-[10px] border border-line bg-white/[0.025] px-3 text-left transition-all duration-200 hover:border-line-strong hover:bg-white/[0.04] sm:min-w-[240px]"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-pale/35 transition-colors group-hover:text-lilac/70" />
          <span className="flex-1 truncate text-[11.5px] text-pale/35">Search workspace</span>
          <kbd className="hidden items-center gap-0.5 rounded border border-line bg-white/[0.04] px-1.5 py-0.5 font-mono text-[8.5px] text-pale/30 sm:flex">
            <Command className="h-2.5 w-2.5" />K
          </kbd>
        </button>

        <div className="hidden md:block">
          <Dropdown
            align="start"
            contentClassName="min-w-[248px]"
            trigger={
              <span className="flex h-9 items-center gap-2 rounded-[10px] border border-line bg-white/[0.02] px-2.5 transition-colors hover:bg-white/[0.04]">
                <span className="flex h-5 w-5 items-center justify-center rounded-md border border-lavender/25 bg-lavender/15 text-lilac">
                  <Building2 className="h-3 w-3" />
                </span>
                <span className="hidden max-w-[100px] truncate text-[11.5px] font-medium text-pale/70 xl:block">
                  {workspace}
                </span>
                <ChevronDown className="h-3 w-3 text-pale/30" />
              </span>
            }
          >
            <MenuLabel>Workspace</MenuLabel>
            {[
              { name: 'SmallBiz HQ', meta: 'Owner' },
              { name: 'SmallBiz Studio', meta: 'Admin' },
              { name: 'Demo Sandbox', meta: 'Guest' },
            ].map((item) => (
              <MenuItem
                key={item.name}
                icon={item.name === workspace ? Check : Building2}
                onClick={() => {
                  setWorkspace(item.name)
                  addToast({ title: 'Workspace switched', description: `Now viewing ${item.name}.`, tone: 'info' })
                }}
                meta={item.meta}
              >
                {item.name}
              </MenuItem>
            ))}
            <MenuSeparator />
            <MenuItem icon={Settings} onClick={() => navigate('/settings')}>
              Workspace settings
            </MenuItem>
          </Dropdown>
        </div>

        <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
          <Dropdown
            align="end"
            contentClassName="w-[286px] min-w-0"
            trigger={
              <span className="hidden h-9 items-center gap-2 rounded-[10px] border border-line bg-white/[0.02] px-2.5 transition-colors hover:bg-white/[0.04] lg:flex">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lilac opacity-40" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-lilac" />
                </span>
                <span className="text-[10.5px] font-medium text-pale/60">Operational</span>
                <ChevronDown className="h-2.5 w-2.5 text-pale/25" />
              </span>
            }
          >
            <div className="flex items-center justify-between px-2.5 py-2">
              <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-pale/35">
                <ShieldCheck className="h-3 w-3 text-lilac/70" /> System status
              </span>
              <span className="font-mono text-[8px] text-lilac/70">ALL GOOD</span>
            </div>
            <div className="space-y-1 px-1 pb-1">
              {services.map((service) => (
                <div key={service.name} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-white/[0.035]">
                  <span className="flex items-center gap-2 text-[11px] text-pale/65">
                    <span className={cn('h-1 w-1 rounded-full', service.ok ? 'bg-lilac' : 'bg-pale/30')} />
                    {service.name}
                  </span>
                  <span className="font-mono text-[8.5px] text-pale/30">{service.detail}</span>
                </div>
              ))}
            </div>
            <MenuSeparator />
            <p className="px-2.5 py-1 text-[9px] leading-relaxed text-pale/25">
              Updated 12 seconds ago · incidents: none
            </p>
          </Dropdown>

          <Dropdown
            align="end"
            contentClassName="w-[344px] min-w-0 p-0"
            trigger={
              <span className="relative flex h-9 w-9 items-center justify-center rounded-[10px] border border-transparent text-pale/45 transition-colors hover:border-line hover:bg-white/[0.04] hover:text-snow">
                <Bell className="h-4 w-4" strokeWidth={1.7} />
                {unreadCount > 0 && (
                  <span className="absolute right-[7px] top-[7px] flex h-3.5 min-w-3.5 items-center justify-center rounded-full border border-night-900 bg-lilac px-0.5 font-mono text-[7.5px] font-semibold text-night-950">
                    {unreadCount}
                  </span>
                )}
              </span>
            }
          >
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <p className="text-[12px] font-semibold text-snow">Notifications</p>
                {unreadCount > 0 && (
                  <span className="rounded border border-lilac/25 bg-lilac/[0.1] px-1 font-mono text-[8px] text-lilac">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <button
                onClick={markAllNotificationsRead}
                className="flex items-center gap-1 text-[9.5px] text-pale/35 hover:text-lilac"
              >
                <CheckCheck className="h-2.5 w-2.5" /> Mark all read
              </button>
            </div>
            <div className="scroll-area max-h-[320px] overflow-y-auto p-1.5">
              {notifications.map((notification) => (
                <button
                  key={notification.id}
                  data-menu-item
                  onClick={() => markNotificationRead(notification.id)}
                  className={cn(
                    'flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left transition-colors hover:bg-white/[0.045]',
                    !notification.read && 'bg-lavender/[0.055]',
                  )}
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-line bg-white/[0.03]">
                    {notification.kind === 'approval' ? (
                      <Sparkles className="h-3 w-3 text-lilac" />
                    ) : notification.kind === 'warning' ? (
                      <ShieldCheck className="h-3 w-3 text-pale/50" />
                    ) : (
                      <CheckCheck className="h-3 w-3 text-lilac/70" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[11.5px] font-medium text-pale/85">{notification.title}</span>
                      <span className="shrink-0 text-[8.5px] text-pale/25">{notification.time}</span>
                    </span>
                    <span className="mt-0.5 block text-[10px] leading-relaxed text-pale/40">{notification.body}</span>
                  </span>
                  {!notification.read && <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-lilac" />}
                </button>
              ))}
            </div>
            <div className="border-t border-line p-1.5">
              <MenuItem
                icon={ExternalLink}
                onClick={() => {
                  navigate('/tasks')
                  addToast({ title: 'Approval queue', description: 'Opening pending human approvals.', tone: 'info' })
                }}
              >
                Open approval queue
              </MenuItem>
            </div>
          </Dropdown>

          <Dropdown
            align="end"
            contentClassName="min-w-[212px]"
            trigger={
              <span className="hidden h-9 w-9 items-center justify-center rounded-[10px] border border-transparent text-pale/45 transition-colors hover:border-line hover:bg-white/[0.04] hover:text-snow sm:flex">
                <CircleHelp className="h-4 w-4" strokeWidth={1.7} />
              </span>
            }
          >
            <MenuItem icon={LifeBuoy} onClick={() => addToast({ title: 'Support centre', description: 'A support specialist will be with you shortly.', tone: 'info' })}>
              Contact support
            </MenuItem>
            <MenuItem icon={Keyboard} onClick={() => addToast({ title: 'Keyboard shortcuts', description: 'Cmd/Ctrl + K for search · Esc to close panels.', tone: 'info' })}>
              Keyboard shortcuts
            </MenuItem>
            <MenuItem icon={ExternalLink} onClick={() => addToast({ title: 'Documentation', description: 'Docs open in your browser in production.', tone: 'info' })}>
              Documentation
            </MenuItem>
            <MenuSeparator />
            <MenuItem icon={Sparkles} onClick={() => addToast({ title: "What's new", description: 'Agent orchestration canvas, execution traces and approvals.', tone: 'success' })}>
              What&apos;s new
            </MenuItem>
          </Dropdown>

          <div className="mx-1 hidden h-5 w-px bg-line sm:block" />

          <Dropdown
            align="end"
            contentClassName="w-[232px] min-w-0"
            trigger={
              <span className="flex items-center gap-2 rounded-[10px] p-1 transition-colors hover:bg-white/[0.04]">
                <Avatar name="Alex Morgan" size="sm" tone="lilac" />
                <span className="hidden text-left xl:block">
                  <span className="block text-[10.5px] font-medium leading-tight text-pale/80">Alex Morgan</span>
                  <span className="block text-[8.5px] leading-tight text-pale/30">Owner</span>
                </span>
                <ChevronDown className="hidden h-2.5 w-2.5 text-pale/25 xl:block" />
              </span>
            }
          >
            <div className="flex items-center gap-2.5 px-2.5 py-2">
              <Avatar name="Alex Morgan" size="md" tone="lilac" />
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-semibold text-snow">Alex Morgan</p>
                <p className="truncate text-[9.5px] text-pale/35">alex@smallbiz.ai</p>
              </div>
            </div>
            <MenuSeparator />
            <MenuItem icon={UserRound} onClick={() => navigate('/settings')}>
              Profile & preferences
            </MenuItem>
            <MenuItem icon={CreditCard} onClick={() => addToast({ title: 'Billing', description: 'You are on the Growth plan. 3 seats available.', tone: 'info' })}>
              Plan & billing
            </MenuItem>
            <MenuItem icon={Settings} onClick={() => navigate('/settings')}>
              Workspace settings
            </MenuItem>
            <MenuSeparator />
            <MenuItem
              icon={LogOut}
              onClick={() =>
                addToast({
                  title: 'Demo workspace',
                  description: 'Authentication is mocked in this frontend preview.',
                  tone: 'info',
                })
              }
            >
              Sign out
            </MenuItem>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}
