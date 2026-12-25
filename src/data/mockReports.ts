import type { ReportItem } from '@/types'

export const mockReports: ReportItem[] = [
  {
    id: 'rep-1',
    name: 'Weekly operations digest',
    type: 'Operations',
    period: 'Oct 27 – Nov 02, 2026',
    generatedAt: 'Nov 03, 2026 · 08:00',
    size: '1.4 MB',
    status: 'Ready',
  },
  {
    id: 'rep-2',
    name: 'Pipeline & conversion review',
    type: 'Revenue',
    period: 'October 2026',
    generatedAt: 'Nov 01, 2026 · 09:12',
    size: '820 KB',
    status: 'Ready',
  },
  {
    id: 'rep-3',
    name: 'Agent performance scorecard',
    type: 'Agents',
    period: 'Q4 2026 · to date',
    generatedAt: 'Nov 04, 2026 · 07:30',
    size: '612 KB',
    status: 'Ready',
  },
  {
    id: 'rep-4',
    name: 'Lead source attribution',
    type: 'Leads',
    period: 'October 2026',
    generatedAt: 'Oct 31, 2026 · 16:45',
    size: '480 KB',
    status: 'Ready',
  },
  {
    id: 'rep-5',
    name: 'Human approval audit',
    type: 'Operations',
    period: 'Q3 2026',
    generatedAt: 'Oct 02, 2026 · 11:20',
    size: '2.1 MB',
    status: 'Ready',
  },
]

export interface ReportTemplate {
  id: string
  name: string
  description: string
  type: ReportItem['type']
  cadence: string
}

export const reportTemplates: ReportTemplate[] = [
  {
    id: 'tpl-ops',
    name: 'Operations digest',
    description: 'Throughput, blockers, SLA adherence and approval latency.',
    type: 'Operations',
    cadence: 'Weekly',
  },
  {
    id: 'tpl-rev',
    name: 'Revenue review',
    description: 'Pipeline movement, quote conversion and closed revenue.',
    type: 'Revenue',
    cadence: 'Monthly',
  },
  {
    id: 'tpl-agents',
    name: 'Agent scorecard',
    description: 'Success rate, run volume and intervention frequency by agent.',
    type: 'Agents',
    cadence: 'Monthly',
  },
  {
    id: 'tpl-leads',
    name: 'Lead attribution',
    description: 'Source quality, response time and conversion by channel.',
    type: 'Leads',
    cadence: 'Monthly',
  },
]
