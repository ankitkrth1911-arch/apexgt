/**
 * Repository boundary for the SmallBiz operations API.
 *
 * The UI currently reads from in-memory mock state. These functions describe the
 * shape a future FastAPI client will implement, so pages never need to talk to
 * fetch directly. Swap the implementations below for real requests when the
 * backend lands at /api/v1.
 */

import { mockAgents } from '@/data/mockAgents'
import { mockTasks } from '@/data/mockTasks'
import { mockLeads } from '@/data/mockLeads'
import { mockWorkflows } from '@/data/mockWorkflows'
import type { Agent, Lead, Task, Workflow } from '@/types'

const delay = (ms = 320) => new Promise((resolve) => setTimeout(resolve, ms))

export const api = {
  async listAgents(): Promise<Agent[]> {
    await delay()
    return mockAgents
  },
  async listTasks(): Promise<Task[]> {
    await delay()
    return mockTasks
  },
  async listLeads(): Promise<Lead[]> {
    await delay()
    return mockLeads
  },
  async listWorkflows(): Promise<Workflow[]> {
    await delay()
    return mockWorkflows
  },
}

export const API_BASE = '/api/v1'
