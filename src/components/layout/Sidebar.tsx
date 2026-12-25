import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronsUpDown,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { primaryNav } from '@/lib/nav'
import { useAppStore } from '@/store/AppStore'
import { Avatar } from '@/components/ui/Avatar'
import { cn } from '@/lib/utils'

const groups = [
  { label: 'Workspace', items: primaryNav.slice(0, 4) },
  { label: 'Operations', items: primaryNav.slice(4, 8) },
  { label: 'System', items: primaryNav.slice(8) },
]

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[9px] border border-lilac/30 bg-gradient-to-br from-lilac/90 to-lavender/80 shadow-[0_4px_18px_-4px_rgba(124,107,174,0.8)]',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" aria-hidden>
        <path d="M4.5 8.2 12 4l7.5 4.2L12 12.5 4.5 8.2Z" fill="#1B1727" fillOpacity="0.9" />
        <path d="m4.5 12.8 7.5 4.3 7.5-4.3" stroke="#1B1727" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.65" />
        <path d="m4.5 17 7.5 4.3 7.5-4.3" stroke="#1B1727" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" opacity="0.4" />
      </svg>
    </span>
  )
}

export function Sidebar() {
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    mobileNavOpen,
    setMobileNavOpen,
    pendingApprovals,
  } = useAppStore()
  const navigate = useNavigate()
  const location = useLocation()

  return (
    <>
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-night-950/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden
        />
      )}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col border-r border-line bg-night-900/95 backdrop-blur-xl transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-[248px]',
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-line px-4">
          <button
            onClick={() => {
              navigate('/')
              setMobileNavOpen(false)
            }}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <BrandMark />
            <span className={cn('min-w-0 transition-opacity duration-200', sidebarCollapsed && 'lg:hidden')}>
              <span className="block text-[13.5px] font-bold tracking-[0.11em] text-snow">SMALLBIZ</span>
              <span className="mt-0.5 block font-mono text-[7.5px] uppercase tracking-[0.22em] text-lilac/40">
                AI Operations
              </span>
            </span>
          </button>
          <button
            onClick={() => setMobileNavOpen(false)}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-pale/40 hover:bg-white/[0.06] hover:text-snow lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-4 w-4" />
          </button>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={cn(
              'hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg text-pale/30 transition-colors hover:bg-white/[0.06] hover:text-lilac lg:flex',
              sidebarCollapsed && 'mx-auto',
            )}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="scroll-area flex-1 overflow-y-auto px-3 py-4">
          {groups.map((group, groupIndex) => (
            <div key={group.label} className={cn(groupIndex > 0 && 'mt-5')}>
              <p
                className={cn(
                  'mb-1.5 px-2.5 font-mono text-[8.5px] font-medium uppercase tracking-[0.18em] text-pale/25',
                  sidebarCollapsed && 'lg:hidden',
                )}
              >
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon
                  const isActive =
                    item.path === '/'
                      ? location.pathname === '/'
                      : location.pathname.startsWith(item.path)
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileNavOpen(false)}
                      title={sidebarCollapsed ? item.label : undefined}
                      className={cn(
                        'group relative flex items-center gap-2.5 rounded-[9px] px-2.5 py-[8px] text-[12px] font-medium transition-all duration-200',
                        isActive
                          ? 'bg-lavender/[0.17] text-snow shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                          : 'text-pale/45 hover:bg-white/[0.04] hover:text-pale/85',
                        sidebarCollapsed && 'lg:justify-center lg:px-0',
                      )}
                    >
                      {isActive && (
                        <span className="absolute -left-3 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-r-full bg-lilac shadow-[0_0_8px_rgba(207,200,248,0.7)]" />
                      )}
                      <Icon
                        className={cn(
                          'h-[15px] w-[15px] shrink-0 transition-transform duration-200 group-hover:translate-x-[1px]',
                          isActive ? 'text-lilac' : 'text-pale/40 group-hover:text-pale/70',
                        )}
                        strokeWidth={1.7}
                      />
                      <span className={cn('flex-1 truncate', sidebarCollapsed && 'lg:hidden')}>{item.label}</span>
                      {item.badge === 'approvals' && pendingApprovals > 0 && (
                        <span
                          className={cn(
                            'rounded-[5px] border border-lilac/25 bg-lilac/[0.12] px-1.5 py-px font-mono text-[9px] text-lilac',
                            sidebarCollapsed && 'lg:hidden',
                          )}
                        >
                          {pendingApprovals}
                        </span>
                      )}
                    </NavLink>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 space-y-2 border-t border-line p-3">
          {!sidebarCollapsed && (
            <div className="hidden rounded-xl border border-line bg-white/[0.02] p-3 lg:block">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-pale/30">
                  <ShieldCheck className="h-3 w-3 text-lilac/70" />
                  System status
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-lilac shadow-[0_0_6px_rgba(207,200,248,0.7)] animate-pulse-soft" />
              </div>
              <p className="mt-1.5 text-[10.5px] font-medium text-pale/65">All systems operational</p>
              <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                <span className="text-[9px] text-pale/30">Orchestrator uptime</span>
                <span className="font-mono text-[9px] text-lilac/65">99.99%</span>
              </div>
            </div>
          )}

          <button
            onClick={() => navigate('/settings')}
            title={sidebarCollapsed ? 'Alex Morgan · Settings' : undefined}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-[10px] border border-transparent p-1.5 text-left transition-colors hover:border-line hover:bg-white/[0.035]',
              sidebarCollapsed && 'lg:justify-center',
            )}
          >
            <Avatar name="Alex Morgan" size="sm" tone="lilac" />
            <span className={cn('min-w-0 flex-1', sidebarCollapsed && 'lg:hidden')}>
              <span className="block truncate text-[11.5px] font-medium text-pale/85">Alex Morgan</span>
              <span className="block truncate text-[9.5px] text-pale/30">Business owner</span>
            </span>
            <ChevronsUpDown className={cn('h-3 w-3 shrink-0 text-pale/25', sidebarCollapsed && 'lg:hidden')} />
          </button>

          {!sidebarCollapsed && (
            <div className="hidden items-center gap-2 px-1.5 pt-0.5 lg:flex">
              <Sparkles className="h-2.5 w-2.5 text-lavender" />
              <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-pale/25">
                5 agents · 4 workflows
              </span>
            </div>
          )}
        </div>
      </aside>
    </>
  )
}
