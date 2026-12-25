import { useMemo, useRef, useState } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
  getBezierPath,
  BaseEdge,
  EdgeLabelRenderer,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import {
  Activity,
  ChevronDown,
  CircleCheck,
  Maximize2,
  Pause,
  Play,
  Workflow as WorkflowIcon,
  Zap,
} from 'lucide-react'
import type { Agent } from '@/types'
import { useAppStore } from '@/store/AppStore'
import { AgentCardContent } from '@/components/agents/AgentCardContent'
import { Button } from '@/components/ui/Button'
import { Progress } from '@/components/ui/Progress'
import { Dropdown, MenuItem, MenuSeparator } from '@/components/ui/Dropdown'
import { Badge, StatusBadge } from '@/components/ui/Badge'
import { cn } from '@/lib/utils'

type AgentNodeData = { agent: Agent }
type AgentFlowNode = Node<AgentNodeData, 'agent'>
type FlowEdgeData = { label: string }
type ParticleEdgeType = Edge<FlowEdgeData, 'particle'>

export function AgentFlowNode({ data }: NodeProps<AgentFlowNode>) {
  const { openAgent } = useAppStore()
  return (
    <>
      <Handle type="target" position={Position.Left} id="in" />
      <AgentCardContent agent={data.agent} onOpen={() => openAgent(data.agent.id)} className="w-[300px]" />
      <Handle type="source" position={Position.Right} id="out" />
    </>
  )
}

export function ParticleEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps<ParticleEdgeType>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    curvature: 0.32,
  })
  const gradientId = `edge-gradient-${id}`

  return (
    <>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7C6BAE" stopOpacity="0.25" />
          <stop offset="45%" stopColor="#CFC8F8" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#7C6BAE" stopOpacity="0.25" />
        </linearGradient>
      </defs>
      <path d={edgePath} fill="none" stroke="rgba(207,200,248,0.07)" strokeWidth={7} />
      <BaseEdge
        path={edgePath}
        style={{ stroke: `url(#${gradientId})`, strokeWidth: 1.3 }}
      />
      <path
        d={edgePath}
        fill="none"
        stroke="rgba(207,200,248,0.42)"
        strokeWidth={1}
        strokeDasharray="2 8"
        className="react-flow__edge-animated-dash"
      />
      {[0, 1.4, 2.8].map((begin) => (
        <circle key={begin} r={2.2} fill="#E4DFFF" opacity={0.85}>
          <animateMotion
            dur="4.2s"
            begin={`${begin}s`}
            repeatCount="indefinite"
            path={edgePath}
          />
          <animate attributeName="opacity" values="0;0.9;0.9;0" dur="4.2s" begin={`${begin}s`} repeatCount="indefinite" />
        </circle>
      ))}
      <EdgeLabelRenderer>
        <div
          style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}
          className="pointer-events-none absolute flex items-center gap-1.5 rounded-full border border-line-strong bg-night-900/95 px-2 py-1"
        >
          <span className="h-1 w-1 rounded-full bg-lilac/80 shadow-[0_0_6px_rgba(207,200,248,0.7)]" />
          <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-lilac/65">
            {data?.label}
          </span>
        </div>
      </EdgeLabelRenderer>
    </>
  )
}

const nodeTypes = { agent: AgentFlowNode }
const edgeTypes = { particle: ParticleEdge }

export function OrchestrationCanvas() {
  const { agents, workflows, openAgent, recordRun, addToast, setAgentStatus } = useAppStore()
  const [activeWorkflowId, setActiveWorkflowId] = useState(workflows[0]?.id ?? 'wf-inbound')
  const [running, setRunning] = useState(false)
  const [runProgress, setRunProgress] = useState(0)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const coreAgents = useMemo(
    () => ['analyst', 'sales', 'operations'].map((id) => agents.find((agent) => agent.id === id)).filter(Boolean) as Agent[],
    [agents],
  )
  const activeWorkflow = workflows.find((workflow) => workflow.id === activeWorkflowId) ?? workflows[0]

  const nodes = useMemo<AgentFlowNode[]>(
    () =>
      coreAgents.map((agent, index) => ({
        id: agent.id,
        type: 'agent' as const,
        position: { x: index * 398, y: 16 },
        data: { agent },
        draggable: false,
        selectable: true,
      })),
    [coreAgents],
  )

  const edges = useMemo<ParticleEdgeType[]>(
    () => [
      {
        id: 'analyst-sales',
        source: 'analyst',
        target: 'sales',
        sourceHandle: 'out',
        targetHandle: 'in',
        type: 'particle',
        data: { label: 'Requirements' },
      },
      {
        id: 'sales-operations',
        source: 'sales',
        target: 'operations',
        sourceHandle: 'out',
        targetHandle: 'in',
        type: 'particle',
        data: { label: 'Approved brief' },
      },
    ],
    [],
  )

  const startRun = () => {
    if (running) return
    setRunning(true)
    setRunProgress(0)
    addToast({
      title: 'Workflow run started',
      description: `${activeWorkflow?.name ?? 'Inbound lead to delivery'} · 3 agents engaged.`,
      tone: 'info',
    })
    setAgentStatus('analyst', 'processing')
    intervalRef.current = setInterval(() => {
      setRunProgress((current) => {
        const next = current + 2
        if (next >= 100) {
          if (intervalRef.current) clearInterval(intervalRef.current)
          setRunning(false)
          setAgentStatus('sales', 'active')
          if (activeWorkflow) {
            recordRun(activeWorkflow.id, {
              id: `run-${Date.now()}`,
              startedAt: 'Nov 04, 19:02',
              duration: '2m 06s',
              status: 'Success',
              trigger: 'Manual run',
            })
          }
          addToast({
            title: 'Workflow completed',
            description: 'All three agents finished successfully. 3 tasks created.',
            tone: 'success',
          })
          return 100
        }
        return next
      })
    }, 90)
  }

  return (
    <section className="panel relative overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-line px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-lavender/25 bg-lavender/15 text-lilac">
            <WorkflowIcon className="h-4 w-4" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-snow">Agent orchestration</h2>
              <span className="hidden items-center gap-1 rounded-full border border-lilac/25 bg-lilac/[0.08] px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.1em] text-lilac sm:inline-flex">
                <span className="h-1 w-1 rounded-full bg-lilac animate-pulse-soft" />
                Live
              </span>
            </div>
            <Dropdown
              align="start"
              contentClassName="min-w-[260px]"
              trigger={
                <span className="mt-0.5 flex items-center gap-1 text-left text-[11px] text-pale/40 transition-colors hover:text-pale/70">
                  {activeWorkflow?.name ?? 'Inbound lead to delivery'}
                  <ChevronDown className="h-3 w-3" />
                </span>
              }
            >
              <p className="px-2.5 pb-1 pt-1.5 text-label-sm">Switch workflow</p>
              {workflows.slice(0, 4).map((workflow) => (
                <MenuItem
                  key={workflow.id}
                  icon={workflow.id === activeWorkflowId ? CircleCheck : Activity}
                  onClick={() => {
                    setActiveWorkflowId(workflow.id)
                    addToast({ title: 'Workflow view switched', description: workflow.name, tone: 'info' })
                  }}
                  meta={workflow.status}
                >
                  {workflow.name}
                </MenuItem>
              ))}
              <MenuSeparator />
              <MenuItem onClick={startRun} icon={Zap}>
                Run this workflow
              </MenuItem>
            </Dropdown>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge tone="muted" className="hidden sm:inline-flex">
            <span className="mr-0.5 h-1 w-1 rounded-full bg-lilac/70" />
            3 agents connected
          </Badge>
          <Button variant="outline" size="sm" onClick={startRun} disabled={running}>
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Running' : 'Run workflow'}
          </Button>
        </div>
      </div>

      {running && (
        <div className="border-b border-line bg-lavender/[0.06] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-lilac/80">
              <span className="h-1.5 w-1.5 rounded-full bg-lilac animate-pulse-soft" />
              Executing
            </span>
            <Progress value={runProgress} size="xs" showGlow={false} className="flex-1" />
            <span className="font-mono text-[9px] text-pale/40">{runProgress}%</span>
          </div>
        </div>
      )}

      <div className="relative hidden h-[452px] bg-night-950/25 xl:block">
        <div className="pointer-events-none absolute inset-0 grid-backdrop opacity-70" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[280px] w-[70%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lavender/[0.055] blur-3xl" />
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          fitView
          fitViewOptions={{ padding: 0.11 }}
          minZoom={0.5}
          maxZoom={1.4}
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          panOnScroll={false}
          zoomOnPinch
          zoomOnDoubleClick={false}
          onNodeClick={(_, node) => openAgent(node.id)}
          proOptions={{ hideAttribution: true }}
          className="[&_.react-flow__pane]:cursor-grab [&_.react-flow__pane:active]:cursor-grabbing"
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1} color="rgba(207,200,248,0.13)" />
          <Controls showInteractive={false} position="bottom-right" />
        </ReactFlow>
      </div>

      <div className="space-y-3 p-4 xl:hidden">
        {coreAgents.map((agent, index) => (
          <div key={agent.id} className="relative">
            <AgentCardContent agent={agent} onOpen={() => openAgent(agent.id)} />
            {index < coreAgents.length - 1 && (
              <div className="flex h-9 items-center justify-center gap-2">
                <span className="h-full w-px bg-gradient-to-b from-lavender/50 to-lilac/30" />
                <span className="rounded-full border border-line bg-night-900 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-pale/40">
                  {index === 0 ? 'Requirements' : 'Approved brief'}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-2.5 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {coreAgents.map((agent) => (
            <span key={agent.id} className="flex items-center gap-1.5 text-[10px] text-pale/35">
              <span
                className={cn(
                  'h-1 w-1 rounded-full',
                  agent.status === 'paused' ? 'bg-pale/20' : 'bg-lilac shadow-[0_0_5px_rgba(207,200,248,0.7)]',
                )}
              />
              {agent.name}
            </span>
          ))}
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-pale/25">
          <Maximize2 className="h-2.5 w-2.5" />
          Scroll to pan · pinch to zoom
        </span>
      </div>
    </section>
  )
}
