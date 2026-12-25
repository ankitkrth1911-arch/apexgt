import {
  BarChart3,
  Bot,
  ChartNoAxesCombined,
  FileText,
  FolderKanban,
  LayoutDashboard,
  ListChecks,
  Settings,
  Users,
  Workflow,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  label: string
  path: string
  icon: LucideIcon
  badge?: 'approvals'
}

export const primaryNav: NavItem[] = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'Projects', path: '/projects', icon: FolderKanban },
  { label: 'Agents', path: '/agents', icon: Bot },
  { label: 'Workflows', path: '/workflows', icon: Workflow },
  { label: 'Tasks', path: '/tasks', icon: ListChecks, badge: 'approvals' },
  { label: 'Leads', path: '/leads', icon: Users },
  { label: 'Reports', path: '/reports', icon: FileText },
  { label: 'Analytics', path: '/analytics', icon: ChartNoAxesCombined },
  { label: 'Settings', path: '/settings', icon: Settings },
]

export const secondaryNav: NavItem[] = [{ label: 'Usage', path: '/reports', icon: BarChart3 }]

export const routeTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/projects': 'Projects',
  '/agents': 'Agents',
  '/workflows': 'Workflows',
  '/tasks': 'Tasks',
  '/leads': 'Leads',
  '/reports': 'Reports',
  '/analytics': 'Analytics',
  '/settings': 'Settings',
}
