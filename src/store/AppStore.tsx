import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { mockAgents } from '@/data/mockAgents'
import { mockActivity, mockNotifications } from '@/data/mockActivity'
import { mockLeads } from '@/data/mockLeads'
import { mockQuotations } from '@/data/mockQuotations'
import { mockTasks } from '@/data/mockTasks'
import { mockWorkflows } from '@/data/mockWorkflows'
import { uid } from '@/lib/utils'
import type {
  ActivityEntry,
  Agent,
  AgentStatus,
  AppNotification,
  Lead,
  LeadStatus,
  Quotation,
  RunRecord,
  Task,
  TaskStatus,
  ToastItem,
  ViewDensity,
  Workflow,
} from '@/types'

interface AppStoreValue {
  agents: Agent[]
  tasks: Task[]
  leads: Lead[]
  quotations: Quotation[]
  workflows: Workflow[]
  activities: ActivityEntry[]
  notifications: AppNotification[]
  toasts: ToastItem[]
  selectedAgentId: string | null
  selectedAgent: Agent | null
  unreadCount: number
  pendingApprovals: number
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  commandOpen: boolean
  density: ViewDensity
  openAgent: (id: string) => void
  closeAgent: () => void
  setAgentStatus: (id: string, status: AgentStatus) => void
  updateTaskStatus: (id: string, status: TaskStatus) => void
  approveTask: (id: string) => void
  addTask: (task: Omit<Task, 'id' | 'createdAt'>) => void
  addLead: (lead: Omit<Lead, 'id' | 'date'>) => void
  updateLeadStatus: (id: string, status: LeadStatus) => void
  updateWorkflow: (workflow: Workflow) => void
  addWorkflow: (workflow: Workflow) => void
  recordRun: (workflowId: string, run: RunRecord) => void
  addToast: (toast: Omit<ToastItem, 'id'>) => void
  removeToast: (id: string) => void
  markNotificationRead: (id: string) => void
  markAllNotificationsRead: () => void
  setSidebarCollapsed: (value: boolean) => void
  setMobileNavOpen: (value: boolean) => void
  setCommandOpen: (value: boolean) => void
  setDensity: (value: ViewDensity) => void
}

const AppStoreContext = createContext<AppStoreValue | null>(null)

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [agents, setAgents] = useState<Agent[]>(mockAgents)
  const [tasks, setTasks] = useState<Task[]>(mockTasks)
  const [leads, setLeads] = useState<Lead[]>(mockLeads)
  const [quotations] = useState<Quotation[]>(mockQuotations)
  const [workflows, setWorkflows] = useState<Workflow[]>(mockWorkflows)
  const [activities, setActivities] = useState<ActivityEntry[]>(mockActivity)
  const [notifications, setNotifications] = useState<AppNotification[]>(mockNotifications)
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [commandOpen, setCommandOpen] = useState(false)
  const [density, setDensity] = useState<ViewDensity>('comfortable')
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const removeToast = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current[id]
    if (timer) {
      clearTimeout(timer)
      delete timers.current[id]
    }
  }, [])

  const addToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = uid('toast')
      setToasts((current) => [...current.slice(-3), { ...toast, id }])
      timers.current[id] = setTimeout(() => {
        setToasts((current) => current.filter((item) => item.id !== id))
        delete timers.current[id]
      }, 4200)
    },
    [],
  )

  const pushActivity = useCallback(
    (agentId: string, title: string, detail: string | undefined, tone: ActivityEntry['tone'] = 'success') => {
      setActivities((current) => [
        {
          id: uid('activity'),
          agentId,
          title,
          detail,
          time: 'Just now',
          tone,
        },
        ...current.slice(0, 23),
      ])
    },
    [],
  )

  const openAgent = useCallback((id: string) => setSelectedAgentId(id), [])
  const closeAgent = useCallback(() => setSelectedAgentId(null), [])

  const setAgentStatus = useCallback(
    (id: string, status: AgentStatus) => {
      setAgents((current) =>
        current.map((agent) => (agent.id === id ? { ...agent, status } : agent)),
      )
      const agent = agents.find((item) => item.id === id)
      if (!agent) return
      if (status === 'paused') {
        addToast({ title: `${agent.name} paused`, description: 'Execution stopped. You can resume at any time.', tone: 'warning' })
        pushActivity(id, 'was paused by Alex', 'Manual intervention · no tasks lost', 'warning')
      } else if (status === 'active') {
        addToast({ title: `${agent.name} is running`, description: 'Agent resumed with its current task queue.', tone: 'success' })
        pushActivity(id, 'resumed operations', agent.activity, 'running')
      }
    },
    [addToast, agents, pushActivity],
  )

  const updateTaskStatus = useCallback(
    (id: string, status: TaskStatus) => {
      const target = tasks.find((task) => task.id === id)
      setTasks((current) => current.map((task) => (task.id === id ? { ...task, status } : task)))
      if (target) {
        addToast({
          title: 'Task updated',
          description: `${target.id} moved to ${status}.`,
          tone: status === 'Blocked' ? 'warning' : 'success',
        })
        pushActivity(
          target.agentId,
          `moved ${target.id} to ${status}`,
          target.title,
          status === 'Blocked' ? 'warning' : 'success',
        )
      }
    },
    [addToast, pushActivity, tasks],
  )

  const approveTask = useCallback(
    (id: string) => {
      const target = tasks.find((task) => task.id === id)
      setTasks((current) =>
        current.map((task) => (task.id === id ? { ...task, status: 'Completed' } : task)),
      )
      if (target) {
        addToast({
          title: 'Approval recorded',
          description: `${target.id} approved and completed.`,
          tone: 'success',
        })
        pushActivity(target.agentId, 'received human approval', target.title, 'success')
      }
    },
    [addToast, pushActivity, tasks],
  )

  const addTask = useCallback(
    (task: Omit<Task, 'id' | 'createdAt'>) => {
      const next: Task = {
        ...task,
        id: `T-${Math.floor(300 + Math.random() * 90)}`,
        createdAt: 'Nov 04, 2026',
      }
      setTasks((current) => [next, ...current])
      addToast({ title: 'Task created', description: `${next.title} assigned to an agent.`, tone: 'success' })
    },
    [addToast],
  )

  const addLead = useCallback(
    (lead: Omit<Lead, 'id' | 'date'>) => {
      const next: Lead = {
        ...lead,
        id: `L-${Math.floor(1050 + Math.random() * 40)}`,
        date: 'Nov 04, 2026',
      }
      setLeads((current) => [next, ...current])
      addToast({ title: 'Lead captured', description: `${next.company} added to the pipeline.`, tone: 'success' })
      pushActivity('analyst', 'received a new inquiry', `${next.company} · ${next.requirement}`, 'info')
    },
    [addToast, pushActivity],
  )

  const updateLeadStatus = useCallback(
    (id: string, status: LeadStatus) => {
      const target = leads.find((lead) => lead.id === id)
      setLeads((current) => current.map((lead) => (lead.id === id ? { ...lead, status } : lead)))
      if (target) {
        addToast({ title: 'Lead updated', description: `${target.customer} is now ${status}.`, tone: 'success' })
        pushActivity(target.agentId, `moved ${target.company} to ${status}`, `${target.id} · pipeline update`, 'info')
      }
    },
    [addToast, leads, pushActivity],
  )

  const updateWorkflow = useCallback((workflow: Workflow) => {
    setWorkflows((current) => current.map((item) => (item.id === workflow.id ? workflow : item)))
  }, [])

  const addWorkflow = useCallback((workflow: Workflow) => {
    setWorkflows((current) => [workflow, ...current])
  }, [])

  const recordRun = useCallback((workflowId: string, run: RunRecord) => {
    setWorkflows((current) =>
      current.map((workflow) =>
        workflow.id === workflowId
          ? {
              ...workflow,
              lastRun: 'Just now',
              runs: workflow.status === 'Draft' ? 1 : workflow.runs + 1,
              history: [run, ...workflow.history].slice(0, 8),
            }
          : workflow,
      ),
    )
  }, [])

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((current) =>
      current.map((notification) => (notification.id === id ? { ...notification, read: true } : notification)),
    )
  }, [])

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((current) => current.map((notification) => ({ ...notification, read: true })))
  }, [])

  const selectedAgent = useMemo(
    () => agents.find((agent) => agent.id === selectedAgentId) ?? null,
    [agents, selectedAgentId],
  )

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications],
  )

  const pendingApprovals = useMemo(
    () => tasks.filter((task) => task.requiresApproval && task.status !== 'Completed').length,
    [tasks],
  )

  const value: AppStoreValue = {
    agents,
    tasks,
    leads,
    quotations,
    workflows,
    activities,
    notifications,
    toasts,
    selectedAgentId,
    selectedAgent,
    unreadCount,
    pendingApprovals,
    sidebarCollapsed,
    mobileNavOpen,
    commandOpen,
    density,
    openAgent,
    closeAgent,
    setAgentStatus,
    updateTaskStatus,
    approveTask,
    addTask,
    addLead,
    updateLeadStatus,
    updateWorkflow,
    addWorkflow,
    recordRun,
    addToast,
    removeToast,
    markNotificationRead,
    markAllNotificationsRead,
    setSidebarCollapsed,
    setMobileNavOpen,
    setCommandOpen,
    setDensity,
  }

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}

export function useAppStore() {
  const context = useContext(AppStoreContext)
  if (!context) {
    throw new Error('useAppStore must be used inside AppStoreProvider')
  }
  return context
}
