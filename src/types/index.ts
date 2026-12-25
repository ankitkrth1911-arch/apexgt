export type AgentStatus = 'active' | 'processing' | 'waiting' | 'paused'

export type AgentIconKey = 'analyst' | 'sales' | 'operations' | 'research' | 'finance' | 'support'

export interface AgentMetric {
  label: string
  value: string
  delta?: string
}

export interface AgentMessage {
  id: string
  author: string
  from: 'agent' | 'user' | 'system'
  text: string
  time: string
}

export interface AgentRun {
  id: string
  action: string
  detail: string
  time: string
  duration: string
  status: 'completed' | 'running' | 'failed'
}

export interface Agent {
  id: string
  code: string
  name: string
  role: string
  description: string
  status: AgentStatus
  icon: AgentIconKey
  activity: string
  progress: number
  metrics: AgentMetric[]
  tools: string[]
  messages: AgentMessage[]
  history: AgentRun[]
  model: string
  successRate: number
  operations: number
  uptime: string
  lastAction: string
}

export type LeadStatus = 'New' | 'Qualified' | 'Proposal' | 'Won' | 'Lost'

export interface Lead {
  id: string
  customer: string
  company: string
  email: string
  phone: string
  requirement: string
  budget: number
  status: LeadStatus
  agentId: string
  date: string
  score: number
  source: string
  notes: string
}

export type TaskPriority = 'Urgent' | 'High' | 'Medium' | 'Low'
export type TaskStatus = 'Pending' | 'In Progress' | 'Review' | 'Completed' | 'Blocked'

export interface Task {
  id: string
  title: string
  agentId: string
  priority: TaskPriority
  status: TaskStatus
  due: string
  project: string
  createdAt: string
  requiresApproval: boolean
  description: string
}

export type QuotationStatus = 'Draft' | 'Sent' | 'Accepted' | 'Expired'

export interface Quotation {
  id: string
  customer: string
  company: string
  amount: number
  status: QuotationStatus
  date: string
  validUntil: string
  agentId: string
}

export type ActivityTone = 'success' | 'info' | 'warning' | 'running'

export interface ActivityEntry {
  id: string
  agentId: string
  title: string
  detail?: string
  time: string
  tone: ActivityTone
}

export type WorkflowStatus = 'Active' | 'Draft' | 'Paused'
export type RunStatus = 'Success' | 'Running' | 'Failed'

export interface WorkflowStep {
  id: string
  agentId: string
  name: string
  description: string
}

export interface RunRecord {
  id: string
  startedAt: string
  duration: string
  status: RunStatus
  trigger: string
}

export interface Workflow {
  id: string
  name: string
  description: string
  status: WorkflowStatus
  runs: number
  successRate: number
  avgDuration: string
  lastRun: string
  steps: WorkflowStep[]
  history: RunRecord[]
}

export type ProjectStatus = 'In progress' | 'Planning' | 'At risk' | 'Completed'

export interface Project {
  id: string
  name: string
  client: string
  status: ProjectStatus
  progress: number
  value: number
  due: string
  agentIds: string[]
  tasksDone: number
  tasksTotal: number
  description: string
  updatedAt: string
}

export interface AppNotification {
  id: string
  title: string
  body: string
  time: string
  read: boolean
  kind: 'approval' | 'success' | 'info' | 'warning'
}

export interface ReportItem {
  id: string
  name: string
  type: 'Operations' | 'Revenue' | 'Agents' | 'Leads'
  period: string
  generatedAt: string
  size: string
  status: 'Ready' | 'Generating'
}

export interface ToastItem {
  id: string
  title: string
  description?: string
  tone: 'success' | 'info' | 'warning' | 'error'
}

export type ViewDensity = 'comfortable' | 'compact'
