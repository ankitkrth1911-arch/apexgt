import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from '@/components/layout/Sidebar'
import { Topbar } from '@/components/layout/Topbar'
import { CommandPalette } from '@/components/layout/CommandPalette'
import { AgentDrawer } from '@/components/agents/AgentDrawer'
import { ToastViewport } from '@/components/ui/Toast'
import { useAppStore } from '@/store/AppStore'
import { cn } from '@/lib/utils'

export function AppShell() {
  const { sidebarCollapsed, setMobileNavOpen, setCommandOpen, commandOpen } = useAppStore()
  const location = useLocation()

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname, setMobileNavOpen])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setCommandOpen(!commandOpen)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setCommandOpen, commandOpen])

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div
        className={cn(
          'flex min-h-screen flex-col transition-[padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[248px]',
        )}
      >
        <Topbar />
        <main className="relative flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-7">
          <div className="pointer-events-none fixed inset-x-0 top-16 -z-10 h-72 bg-[radial-gradient(ellipse_60%_100%_at_50%_0%,rgba(124,107,174,0.09),transparent_75%)]" />
          <div className="mx-auto w-full max-w-[1560px]">
            <div key={location.pathname} className="animate-enter">
              <Outlet />
            </div>
          </div>
        </main>
        <footer className="mt-auto border-t border-line/60 px-6 py-4">
          <div className="mx-auto flex w-full max-w-[1560px] flex-wrap items-center justify-between gap-2">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-pale/20">
              SmallBiz AI Operations Room · Frontend preview
            </p>
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-[9px] text-pale/25">
                <span className="h-1 w-1 rounded-full bg-lilac/60" />
                All systems operational
              </span>
              <span className="font-mono text-[8px] text-pale/15">v1.0.0</span>
            </div>
          </div>
        </footer>
      </div>

      <CommandPalette />
      <AgentDrawer />
      <ToastViewport />
    </div>
  )
}
