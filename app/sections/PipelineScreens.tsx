'use client'

import React, { useState, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { callAIAgent, uploadFiles } from '@/lib/aiAgent'
import {
  HiOutlineMicrophone, HiOutlineDocumentArrowUp, HiOutlineXMark,
  HiOutlineCheckCircle, HiOutlineXCircle, HiOutlineArrowRight,
  HiOutlineArrowPath, HiOutlinePaperAirplane, HiOutlineChartBar,
  HiOutlineLightBulb, HiOutlineBolt, HiOutlineShieldCheck,
  HiOutlineCpuChip, HiOutlineClipboardDocumentList,
  HiOutlineInformationCircle, HiOutlineExclamationTriangle
} from 'react-icons/hi2'
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Legend } from 'recharts'

// ============ TYPES ============

interface UserData {
  ownerName: string
  email: string
  businessName: string
  language: string
  [key: string]: any
}

interface PlanStep {
  step_number: number
  title: string
  description: string
  action_type: string
  priority: string
  estimated_impact: string
}

interface PlannerResponse {
  plan_title?: string
  total_steps?: number
  steps?: PlanStep[]
  summary?: string
  has_executable_actions?: boolean
}

interface ChartDataPoint {
  name: string
  value: number
}

interface ChartItem {
  chart_type?: string
  title?: string
  data?: ChartDataPoint[]
  description?: string
}

interface KeyMetric {
  metric_name?: string
  value?: string
  trend?: string
}

interface AnalystResponse {
  analysis_type?: string
  insights?: string[]
  charts?: ChartItem[]
  recommendations?: string[]
  summary?: string
  key_metrics?: KeyMetric[]
}

interface ActionExecuted {
  action_type?: string
  recipient?: string
  status?: string
  message_preview?: string
  timestamp?: string
}

interface Draft {
  type?: string
  subject?: string
  body?: string
  variables_used?: string[]
}

interface ExecutionResponse {
  has_actions?: boolean
  total_actions?: number
  actions_executed?: ActionExecuted[]
  drafts?: Draft[]
  execution_summary?: string
  contacts_processed?: number
}

interface Verification {
  action_type?: string
  recipient?: string
  status?: string
  details?: string
  retry_suggested?: boolean
}

interface CriticResponse {
  total_actions_verified?: number
  passed?: number
  failed?: number
  verifications?: Verification[]
  overall_verdict?: string
  verdict_details?: string
  retry_actions?: number[]
  recommendations?: string[]
}

type PipelineStatus = 'waiting' | 'running' | 'done' | 'failed' | 'skipped'

interface PipelineState {
  planner: PipelineStatus
  analyst: PipelineStatus
  execution: PipelineStatus
  critic: PipelineStatus
}

interface Contact {
  name: string
  email: string
  phone: string
}

// ============ CONSTANTS ============

const AGENT_IDS = {
  planner: '69a1c15653640313a0519ec5',
  analyst: '69a1c15653640313a0519ec7',
  execution: '69a1c1578bb3a2f2a7fbeee9',
  critic: '69a1c157826ad862d4515911',
}

const CHART_COLORS = ['hsl(12,76%,61%)', 'hsl(173,58%,39%)', 'hsl(197,37%,24%)', 'hsl(43,74%,66%)', 'hsl(27,87%,67%)']

const LANG_CODES: Record<string, string> = {
  'English': 'en-IN', 'Telugu': 'te-IN', 'Hindi': 'hi-IN',
  'Tamil': 'ta-IN', 'Kannada': 'kn-IN', 'Malayalam': 'ml-IN', 'Bengali': 'bn-IN'
}

const ACTION_EXAMPLES = [
  'Send Diwali offers to all customers',
  'Send payment reminders',
  'New product launch announcement',
  'Monthly newsletter',
  'Feedback request email'
]

// ============ UTILITY COMPONENTS ============

function VoiceMicBtn({ lang, onResult }: { lang: string; onResult: (t: string) => void }) {
  const [listening, setListening] = useState(false)
  const handleClick = useCallback(() => {
    const SR = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null
    if (!SR) return
    const r = new SR()
    r.lang = LANG_CODES[lang] || 'en-IN'
    r.continuous = false
    r.interimResults = false
    r.onstart = () => setListening(true)
    r.onend = () => setListening(false)
    r.onerror = () => setListening(false)
    r.onresult = (e: any) => { const t = e?.results?.[0]?.[0]?.transcript; if (t) onResult(t) }
    r.start()
  }, [lang, onResult])
  return (
    <button type="button" onClick={handleClick} className={cn("p-1.5 rounded-full transition-all", listening ? "bg-red-100 text-red-600 animate-pulse" : "text-muted-foreground hover:text-foreground hover:bg-muted")}>
      <HiOutlineMicrophone className="h-4 w-4" />
    </button>
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) => i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part)
}

function parseCSV(text: string): Contact[] {
  const lines = text.trim().split('\n')
  if (lines.length < 2) return []
  const headers = lines[0].toLowerCase().split(',').map(h => h.trim())
  const nameIdx = headers.findIndex(h => h.includes('name'))
  const emailIdx = headers.findIndex(h => h.includes('email'))
  const phoneIdx = headers.findIndex(h => h.includes('phone') || h.includes('mobile'))
  return lines.slice(1).map(line => {
    const cols = line.split(',').map(c => c.trim())
    return {
      name: nameIdx >= 0 ? (cols[nameIdx] || '') : '',
      email: emailIdx >= 0 ? (cols[emailIdx] || '') : '',
      phone: phoneIdx >= 0 ? (cols[phoneIdx] || '') : '',
    }
  }).filter(c => c.email || c.name)
}

// ============ PIPELINE VISUALIZATION ============

function PipelineViz({ pipelineState, mode }: { pipelineState: PipelineState; mode: 'full' | 'short' }) {
  const stages = mode === 'full'
    ? [
        { key: 'planner' as const, label: 'Planner', icon: HiOutlineClipboardDocumentList },
        { key: 'analyst' as const, label: 'Data Analyst', icon: HiOutlineChartBar },
        { key: 'execution' as const, label: 'Execution', icon: HiOutlineBolt },
        { key: 'critic' as const, label: 'Critic', icon: HiOutlineShieldCheck },
      ]
    : [
        { key: 'execution' as const, label: 'Execution', icon: HiOutlineBolt },
        { key: 'critic' as const, label: 'Critic', icon: HiOutlineShieldCheck },
      ]

  const statusColors: Record<PipelineStatus, string> = {
    waiting: 'bg-muted text-muted-foreground border-border',
    running: 'bg-blue-50 text-blue-700 border-blue-200 animate-pulse-blue',
    done: 'bg-green-50 text-green-700 border-green-200',
    failed: 'bg-red-50 text-red-700 border-red-200',
    skipped: 'bg-gray-50 text-gray-400 border-gray-200',
  }

  const statusBadge: Record<PipelineStatus, { label: string; variant: string }> = {
    waiting: { label: 'Waiting', variant: 'secondary' },
    running: { label: 'Running', variant: 'default' },
    done: { label: 'Done', variant: 'default' },
    failed: { label: 'Failed', variant: 'destructive' },
    skipped: { label: 'Skipped', variant: 'secondary' },
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2">
      {stages.map((stage, idx) => {
        const status = pipelineState[stage.key]
        const Icon = stage.icon
        return (
          <React.Fragment key={stage.key}>
            <div className={cn("flex items-center gap-2 px-4 py-3 rounded-xl border min-w-[140px] transition-all duration-300", statusColors[status])}>
              <Icon className="h-5 w-5 flex-shrink-0" />
              <div>
                <div className="text-sm font-medium">{stage.label}</div>
                <Badge variant={status === 'failed' ? 'destructive' : status === 'done' ? 'default' : 'secondary'} className="text-xs mt-0.5 rounded-full">
                  {statusBadge[status].label}
                </Badge>
              </div>
            </div>
            {idx < stages.length - 1 && <HiOutlineArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
          </React.Fragment>
        )
      })}
    </div>
  )
}

// ============ OUTPUT CARDS ============

function PlannerOutputCard({ data }: { data: PlannerResponse | null }) {
  if (!data) return null
  const steps = Array.isArray(data?.steps) ? data.steps : []
  const actionColors: Record<string, string> = {
    EMAIL: 'bg-blue-100 text-blue-700', SMS: 'bg-green-100 text-green-700',
    WHATSAPP: 'bg-emerald-100 text-emerald-700', REPORT: 'bg-purple-100 text-purple-700',
    ANALYSIS: 'bg-indigo-100 text-indigo-700', DATA_UPDATE: 'bg-orange-100 text-orange-700',
  }
  const priorityColors: Record<string, string> = {
    HIGH: 'bg-red-100 text-red-700', MEDIUM: 'bg-yellow-100 text-yellow-700', LOW: 'bg-gray-100 text-gray-600',
  }
  return (
    <Card className="border-blue-200/50 bg-blue-50/20 animate-fade-in-up">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <HiOutlineClipboardDocumentList className="h-5 w-5 text-blue-600" />
          <CardTitle className="text-lg">Execution Plan</CardTitle>
        </div>
        {data.plan_title && <CardDescription className="text-base font-medium text-foreground">{data.plan_title}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3">
        {steps.map((step) => (
          <div key={step.step_number} className="p-3 rounded-xl bg-white border border-border/40 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-sm font-semibold flex-shrink-0">{step.step_number}</span>
                <h4 className="font-medium text-sm text-foreground">{step.title || 'Untitled Step'}</h4>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <Badge className={cn("text-xs rounded-full", actionColors[step.action_type?.toUpperCase()] || 'bg-gray-100 text-gray-700')}>
                  {step.action_type || 'N/A'}
                </Badge>
                <Badge className={cn("text-xs rounded-full", priorityColors[step.priority?.toUpperCase()] || 'bg-gray-100 text-gray-600')}>
                  {step.priority || 'N/A'}
                </Badge>
              </div>
            </div>
            <p className="text-sm text-muted-foreground ml-9">{step.description || ''}</p>
            {step.estimated_impact && (
              <p className="text-xs text-muted-foreground ml-9">Impact: {step.estimated_impact}</p>
            )}
          </div>
        ))}
        {data.summary && (
          <div className="pt-2">
            <h4 className="text-sm font-medium text-muted-foreground mb-1">Summary</h4>
            {renderMarkdown(data.summary)}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function AnalystOutputCard({ data }: { data: AnalystResponse | null }) {
  if (!data) return null
  const charts = Array.isArray(data?.charts) ? data.charts : []
  const insights = Array.isArray(data?.insights) ? data.insights : []
  const recommendations = Array.isArray(data?.recommendations) ? data.recommendations : []
  const keyMetrics = Array.isArray(data?.key_metrics) ? data.key_metrics : []

  return (
    <Card className="border-indigo-200/50 bg-indigo-50/10 animate-fade-in-up">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <HiOutlineChartBar className="h-5 w-5 text-indigo-600" />
          <CardTitle className="text-lg">Data Analysis</CardTitle>
          {data.analysis_type && <Badge variant="secondary" className="rounded-full text-xs ml-auto">{data.analysis_type}</Badge>}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Key Metrics */}
        {keyMetrics.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {keyMetrics.map((m, i) => (
              <div key={i} className="p-3 rounded-xl bg-white border border-border/40 text-center">
                <p className="text-xs text-muted-foreground">{m.metric_name || 'Metric'}</p>
                <p className="text-xl font-bold text-foreground mt-1">{m.value || '-'}</p>
                {m.trend && (
                  <Badge variant="secondary" className={cn("text-xs rounded-full mt-1", m.trend?.toLowerCase()?.includes('up') || m.trend?.toLowerCase()?.includes('increas') ? 'bg-green-100 text-green-700' : m.trend?.toLowerCase()?.includes('down') || m.trend?.toLowerCase()?.includes('decreas') ? 'bg-red-100 text-red-700' : '')}>
                    {m.trend}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Charts */}
        {charts.map((chart, idx) => {
          const chartData = Array.isArray(chart?.data) ? chart.data : []
          if (chartData.length === 0) return null
          const chartType = (chart.chart_type || '').toLowerCase()
          return (
            <div key={idx} className="p-4 rounded-xl bg-white border border-border/40">
              {chart.title && <h4 className="text-sm font-medium text-foreground mb-3">{chart.title}</h4>}
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType.includes('pie') ? (
                    <PieChart>
                      <Pie data={chartData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                        {chartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <RechartsTooltip />
                      <Legend />
                    </PieChart>
                  ) : (
                    <BarChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(214,32%,91%)" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <RechartsTooltip />
                      <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                        {chartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Bar>
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
              {chart.description && <p className="text-xs text-muted-foreground mt-2">{chart.description}</p>}
            </div>
          )
        })}

        {/* Insights */}
        {insights.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Insights</h4>
            <ul className="space-y-1.5">
              {insights.map((ins, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <HiOutlineLightBulb className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                  <span>{ins}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Recommendations</h4>
            <ul className="space-y-1.5">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <HiOutlineCheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary */}
        {data.summary && (
          <div className="pt-1">
            <h4 className="text-sm font-medium text-muted-foreground mb-1">Summary</h4>
            {renderMarkdown(data.summary)}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function ExecutionOutputCard({ data, contacts, onEditAndSend }: {
  data: ExecutionResponse | null
  contacts: Contact[]
  onEditAndSend?: (subject: string, body: string) => void
}) {
  const [editMode, setEditMode] = useState(false)
  const [editSubject, setEditSubject] = useState('')
  const [editBody, setEditBody] = useState('')
  const drafts = Array.isArray(data?.drafts) ? data.drafts : []
  const actionsExecuted = Array.isArray(data?.actions_executed) ? data.actions_executed : []

  React.useEffect(() => {
    if (drafts.length > 0) {
      setEditSubject(drafts[0]?.subject || '')
      setEditBody(drafts[0]?.body || '')
    }
  }, [data])

  if (!data) return null

  if (!data.has_actions) {
    return (
      <Card className="border-blue-200/50 animate-fade-in-up">
        <CardContent className="p-6 text-center">
          <HiOutlineInformationCircle className="h-10 w-10 text-blue-400 mx-auto mb-2" />
          <h3 className="font-medium text-foreground mb-1">No Execution Required</h3>
          <p className="text-sm text-muted-foreground">{data.execution_summary || 'The plan does not contain actionable steps that require automated execution.'}</p>
        </CardContent>
      </Card>
    )
  }

  const variables = ['customer_name', 'business_name']
  const showContacts = contacts.length > 0
  const displayContacts = contacts.slice(0, 5)
  const remaining = contacts.length - 5

  return (
    <Card className="border-amber-200/50 bg-amber-50/10 animate-fade-in-up">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <HiOutlineBolt className="h-5 w-5 text-amber-600" />
          <CardTitle className="text-lg">Execution</CardTitle>
          {(data.contacts_processed ?? 0) > 0 && (
            <Badge variant="secondary" className="rounded-full ml-auto">{data.contacts_processed} contacts processed</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Contact Preview */}
        {showContacts && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Contact Preview</h4>
            <div className="rounded-xl border border-border/40 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-xs">Name</TableHead>
                    <TableHead className="text-xs">Email</TableHead>
                    <TableHead className="text-xs">Phone</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {displayContacts.map((c, i) => (
                    <TableRow key={i}>
                      <TableCell className="text-sm">{c.name}</TableCell>
                      <TableCell className="text-sm">{c.email}</TableCell>
                      <TableCell className="text-sm">{c.phone}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {remaining > 0 && (
                <div className="px-4 py-2 bg-muted/20 text-xs text-muted-foreground text-center">+{remaining} more contacts</div>
              )}
            </div>
          </div>
        )}

        {/* Drafts / Message Editor */}
        {drafts.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium text-foreground">Message Draft</h4>
              <div className="flex items-center gap-2">
                <Label htmlFor="edit-toggle" className="text-xs text-muted-foreground">Edit Message</Label>
                <Switch id="edit-toggle" checked={editMode} onCheckedChange={setEditMode} />
              </div>
            </div>
            <Tabs defaultValue="email" className="w-full">
              <TabsList className="rounded-xl">
                <TabsTrigger value="email" className="rounded-lg text-xs">Email</TabsTrigger>
                <TabsTrigger value="sms" className="rounded-lg text-xs">SMS</TabsTrigger>
              </TabsList>
              <TabsContent value="email" className="space-y-3 mt-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Subject</Label>
                  {editMode ? (
                    <Input value={editSubject} onChange={(e) => setEditSubject(e.target.value)} className="text-sm" />
                  ) : (
                    <div className="p-2.5 rounded-lg bg-white border border-border/40 text-sm">{editSubject || drafts[0]?.subject || 'No subject'}</div>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Body</Label>
                  {editMode ? (
                    <Textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={6} className="text-sm" />
                  ) : (
                    <div className="p-2.5 rounded-lg bg-white border border-border/40 text-sm whitespace-pre-wrap">{editBody || drafts[0]?.body || 'No body'}</div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {variables.map(v => (
                    <button key={v} onClick={() => { if (editMode) setEditBody(prev => prev + ` {${v}}`) }} className="px-2 py-1 rounded-full bg-blue-50 text-blue-700 text-xs border border-blue-200 hover:bg-blue-100 transition-colors">
                      {`{${v}}`}
                    </button>
                  ))}
                  {Array.isArray(drafts[0]?.variables_used) && drafts[0].variables_used.filter(v => !variables.includes(v)).map(v => (
                    <button key={v} onClick={() => { if (editMode) setEditBody(prev => prev + ` {${v}}`) }} className="px-2 py-1 rounded-full bg-purple-50 text-purple-700 text-xs border border-purple-200 hover:bg-purple-100 transition-colors">
                      {`{${v}}`}
                    </button>
                  ))}
                </div>
                {onEditAndSend && (
                  <Button onClick={() => onEditAndSend(editSubject, editBody)} className="w-full rounded-xl bg-amber-600 hover:bg-amber-700">
                    <HiOutlinePaperAirplane className="h-4 w-4 mr-2" />
                    Send to All {contacts.length > 0 ? `${contacts.length} Contacts` : 'Contacts'}
                  </Button>
                )}
              </TabsContent>
              <TabsContent value="sms" className="space-y-3 mt-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">SMS Body</Label>
                  {editMode ? (
                    <Textarea value={editBody} onChange={(e) => setEditBody(e.target.value)} rows={4} className="text-sm" maxLength={160} />
                  ) : (
                    <div className="p-2.5 rounded-lg bg-white border border-border/40 text-sm whitespace-pre-wrap">{editBody || 'No content'}</div>
                  )}
                  <p className="text-xs text-muted-foreground text-right">{(editBody || '').length}/160</p>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Actions Executed Log */}
        {actionsExecuted.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Execution Log</h4>
            <div className="rounded-xl border border-border/40 overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/30">
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Recipient</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Preview</TableHead>
                    <TableHead className="text-xs">Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {actionsExecuted.map((action, i) => (
                    <TableRow key={i}>
                      <TableCell><Badge variant="secondary" className="text-xs rounded-full">{action.action_type || 'N/A'}</Badge></TableCell>
                      <TableCell className="text-sm">{action.recipient || '-'}</TableCell>
                      <TableCell>
                        <Badge className={cn("text-xs rounded-full", (action.status || '').toLowerCase().includes('success') || (action.status || '').toLowerCase().includes('sent') ? 'bg-green-100 text-green-700' : (action.status || '').toLowerCase().includes('fail') ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700')}>
                          {action.status || 'Unknown'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">{action.message_preview || '-'}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{action.timestamp || '-'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {/* Execution Summary */}
        {data.execution_summary && (
          <div className="pt-1">
            <h4 className="text-sm font-medium text-muted-foreground mb-1">Summary</h4>
            {renderMarkdown(data.execution_summary)}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function CriticOutputCard({ data }: { data: CriticResponse | null }) {
  if (!data) return null
  const verifications = Array.isArray(data?.verifications) ? data.verifications : []
  const recommendations = Array.isArray(data?.recommendations) ? data.recommendations : []
  const retryActions = Array.isArray(data?.retry_actions) ? data.retry_actions : []
  const verdict = (data.overall_verdict || '').toUpperCase()
  const borderColor = verdict.includes('SUCCESS') && !verdict.includes('PARTIAL') ? 'border-green-300' : verdict.includes('PARTIAL') ? 'border-yellow-300' : verdict.includes('FAIL') ? 'border-red-300' : 'border-border'

  return (
    <Card className={cn("animate-fade-in-up", borderColor)}>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <HiOutlineShieldCheck className="h-5 w-5 text-green-600" />
          <CardTitle className="text-lg">Verification Report</CardTitle>
          <Badge className={cn("rounded-full ml-auto text-xs", verdict.includes('SUCCESS') && !verdict.includes('PARTIAL') ? 'bg-green-100 text-green-700' : verdict.includes('PARTIAL') ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700')}>
            {data.overall_verdict || 'Unknown'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-muted/50 text-center">
            <p className="text-2xl font-bold text-foreground">{data.total_actions_verified ?? 0}</p>
            <p className="text-xs text-muted-foreground">Verified</p>
          </div>
          <div className="p-3 rounded-xl bg-green-50 text-center">
            <p className="text-2xl font-bold text-green-700">{data.passed ?? 0}</p>
            <p className="text-xs text-green-600">Passed</p>
          </div>
          <div className="p-3 rounded-xl bg-red-50 text-center">
            <p className="text-2xl font-bold text-red-700">{data.failed ?? 0}</p>
            <p className="text-xs text-red-600">Failed</p>
          </div>
        </div>

        {/* Verifications */}
        {verifications.length > 0 && (
          <div className="space-y-2">
            {verifications.map((v, i) => (
              <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-white border border-border/40">
                {(v.status || '').toLowerCase().includes('pass') || (v.status || '').toLowerCase().includes('success') ? (
                  <HiOutlineCheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                ) : (
                  <HiOutlineXCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="secondary" className="text-xs rounded-full">{v.action_type || 'N/A'}</Badge>
                    <span className="text-sm font-medium text-foreground">{v.recipient || 'Unknown'}</span>
                    {v.retry_suggested && <Badge className="text-xs rounded-full bg-amber-100 text-amber-700">Retry</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">{v.details || ''}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Verdict Details */}
        {data.verdict_details && (
          <div>
            <h4 className="text-sm font-medium text-muted-foreground mb-1">Verdict Details</h4>
            {renderMarkdown(data.verdict_details)}
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div>
            <h4 className="text-sm font-medium text-foreground mb-2">Recommendations</h4>
            <ul className="space-y-1.5">
              {recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <HiOutlineArrowRight className="h-3.5 w-3.5 mt-1 flex-shrink-0 text-primary" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ============ FILE UPLOAD ZONE ============

function FileUploadZone({ file, onFileSelect, onRemove }: { file: File | null; onFileSelect: (f: File) => void; onRemove: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const f = e.dataTransfer.files[0]
    if (f) onFileSelect(f)
  }

  return (
    <div>
      <input ref={inputRef} type="file" accept=".csv,.xlsx,.pdf,.docx" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) onFileSelect(f) }} />
      {file ? (
        <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/40">
          <HiOutlineDocumentArrowUp className="h-5 w-5 text-primary flex-shrink-0" />
          <span className="text-sm text-foreground flex-1 truncate">{file.name}</span>
          <button onClick={onRemove} className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
            <HiOutlineXMark className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div
          className={cn("border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors", dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50')}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
        >
          <HiOutlineDocumentArrowUp className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Drop file here or click to upload</p>
          <p className="text-xs text-muted-foreground/60 mt-1">CSV, XLSX, PDF, DOCX</p>
        </div>
      )}
    </div>
  )
}

// ============ MAIN PIPELINE SCREEN ============

interface PipelineScreenProps {
  user: UserData
  mode: 'issue-resolver' | 'action-executor'
  onSaveHistory: (item: any) => void
}

export default function PipelineScreen({ user, mode, onSaveHistory }: PipelineScreenProps) {
  // Input state
  const [input, setInput] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [contacts, setContacts] = useState<Contact[]>([])
  const [langSelect, setLangSelect] = useState(user?.language || 'English')

  // Pipeline state
  const [pipelineState, setPipelineState] = useState<PipelineState>({
    planner: mode === 'issue-resolver' ? 'waiting' : 'skipped',
    analyst: mode === 'issue-resolver' ? 'waiting' : 'skipped',
    execution: 'waiting',
    critic: 'waiting',
  })
  const [isRunning, setIsRunning] = useState(false)
  const [activeAgent, setActiveAgent] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [sendProgress, setSendProgress] = useState(0)
  const [isSending, setIsSending] = useState(false)

  // Output state
  const [plannerOutput, setPlannerOutput] = useState<PlannerResponse | null>(null)
  const [analystOutput, setAnalystOutput] = useState<AnalystResponse | null>(null)
  const [executionOutput, setExecutionOutput] = useState<ExecutionResponse | null>(null)
  const [criticOutput, setCriticOutput] = useState<CriticResponse | null>(null)

  // Sample data
  const [showSample, setShowSample] = useState(false)

  const samplePlanner: PlannerResponse = {
    plan_title: 'Customer Retention Campaign',
    total_steps: 4,
    steps: [
      { step_number: 1, title: 'Analyze Customer Data', description: 'Review customer purchase history and identify at-risk customers', action_type: 'ANALYSIS', priority: 'HIGH', estimated_impact: 'Identify 30% of customers needing attention' },
      { step_number: 2, title: 'Generate Personalized Offers', description: 'Create tailored discount offers based on customer segments', action_type: 'REPORT', priority: 'HIGH', estimated_impact: 'Increase engagement by 25%' },
      { step_number: 3, title: 'Send Email Campaign', description: 'Send personalized retention emails to at-risk customers', action_type: 'EMAIL', priority: 'MEDIUM', estimated_impact: 'Retain 40% of at-risk customers' },
      { step_number: 4, title: 'SMS Follow-up', description: 'Send SMS reminders to customers who have not opened emails', action_type: 'SMS', priority: 'LOW', estimated_impact: 'Additional 15% engagement' },
    ],
    summary: 'A comprehensive 4-step retention plan targeting at-risk customers through personalized offers sent via email and SMS.',
    has_executable_actions: true,
  }

  const sampleAnalyst: AnalystResponse = {
    analysis_type: 'Customer Retention Analysis',
    insights: ['45% of customers have not made a purchase in 90 days', 'Email open rates have declined 12% this quarter', 'Top 20% of customers generate 65% of revenue'],
    charts: [{ chart_type: 'bar', title: 'Customer Segments by Risk Level', data: [{ name: 'Low Risk', value: 350 }, { name: 'Medium Risk', value: 210 }, { name: 'High Risk', value: 140 }, { name: 'Churned', value: 85 }], description: 'Distribution of customers across risk segments' }],
    recommendations: ['Prioritize high-risk segment with immediate outreach', 'Offer loyalty rewards for medium-risk customers', 'Review pricing strategy for churned customers'],
    summary: 'Analysis reveals a significant portion of the customer base is at medium to high risk of churning. Immediate targeted outreach is recommended.',
    key_metrics: [{ metric_name: 'At-Risk Customers', value: '350', trend: 'Increasing' }, { metric_name: 'Avg. Retention Rate', value: '72%', trend: 'Decreasing' }, { metric_name: 'Revenue at Risk', value: '$45,000', trend: 'Increasing' }],
  }

  const sampleExecution: ExecutionResponse = {
    has_actions: true, total_actions: 3,
    actions_executed: [
      { action_type: 'EMAIL', recipient: 'customer1@example.com', status: 'Sent', message_preview: 'Dear valued customer, we have a special offer...', timestamp: '2024-01-15 10:30:00' },
      { action_type: 'EMAIL', recipient: 'customer2@example.com', status: 'Sent', message_preview: 'Dear valued customer, we have a special offer...', timestamp: '2024-01-15 10:30:05' },
      { action_type: 'SMS', recipient: '+91 98765 43210', status: 'Queued', message_preview: 'Special offer! Use code SAVE20...', timestamp: '2024-01-15 10:30:10' },
    ],
    drafts: [{ type: 'EMAIL', subject: 'Special Offer Just for You, {customer_name}!', body: 'Dear {customer_name},\n\nWe noticed you have not visited us recently. As a valued customer of {business_name}, we would like to offer you an exclusive 20% discount on your next purchase.\n\nUse code: SAVE20\n\nBest regards,\n{business_name} Team', variables_used: ['customer_name', 'business_name'] }],
    execution_summary: 'Successfully sent 2 emails and queued 1 SMS. All actions completed without errors.',
    contacts_processed: 3,
  }

  const sampleCritic: CriticResponse = {
    total_actions_verified: 3, passed: 2, failed: 1,
    verifications: [
      { action_type: 'EMAIL', recipient: 'customer1@example.com', status: 'PASSED', details: 'Email delivered successfully. Open tracking confirmed.', retry_suggested: false },
      { action_type: 'EMAIL', recipient: 'customer2@example.com', status: 'PASSED', details: 'Email delivered successfully.', retry_suggested: false },
      { action_type: 'SMS', recipient: '+91 98765 43210', status: 'FAILED', details: 'SMS gateway timeout. Message not delivered.', retry_suggested: true },
    ],
    overall_verdict: 'PARTIAL_SUCCESS',
    verdict_details: '2 out of 3 actions completed successfully. 1 SMS delivery failed and requires retry.',
    retry_actions: [3],
    recommendations: ['Retry failed SMS in 5 minutes', 'Monitor email open rates over the next 24 hours', 'Consider A/B testing subject lines for future campaigns'],
  }

  // Handle file selection and parse contacts
  const handleFileSelect = async (f: File) => {
    setFile(f)
    if (f.name.endsWith('.csv')) {
      const text = await f.text()
      const parsed = parseCSV(text)
      setContacts(parsed)
    }
  }

  // Run pipeline
  const runPipeline = async () => {
    if (!input.trim()) { setError('Please describe the problem or action.'); return }
    setError('')
    setIsRunning(true)
    setPlannerOutput(null)
    setAnalystOutput(null)
    setExecutionOutput(null)
    setCriticOutput(null)

    const biz = user?.businessName || 'My Business'
    let assetIds: string[] = []

    // Local vars to avoid stale state in sequential async calls
    let localPlannerOutput: PlannerResponse | null = null
    let localAnalystOutput: AnalystResponse | null = null
    let localExecutionOutput: ExecutionResponse | null = null
    let localCriticOutput: CriticResponse | null = null

    // Upload file if present
    if (file) {
      try {
        const uploadResult = await uploadFiles(file)
        if (uploadResult.success) {
          assetIds = uploadResult.asset_ids || []
        }
      } catch {}
    }

    const contactInfo = contacts.length > 0 ? `Contacts from uploaded file: ${JSON.stringify(contacts)}` : 'No contacts uploaded'

    if (mode === 'issue-resolver') {
      // Step 1: Planner
      setPipelineState(prev => ({ ...prev, planner: 'running' }))
      setActiveAgent(AGENT_IDS.planner)
      try {
        const planMsg = `Business: ${biz}. Problem: ${input}. Uploaded data: ${file ? file.name : 'none'}. ${contactInfo}`
        const planResult = await callAIAgent(planMsg, AGENT_IDS.planner, { assets: assetIds.length > 0 ? assetIds : undefined })
        if (planResult.success) {
          const parsed = planResult?.response?.result as PlannerResponse
          localPlannerOutput = parsed
          setPlannerOutput(parsed)
          setPipelineState(prev => ({ ...prev, planner: 'done' }))
        } else {
          setPipelineState(prev => ({ ...prev, planner: 'failed' }))
          setError(planResult?.error || 'Planner agent failed')
          setIsRunning(false)
          setActiveAgent(null)
          return
        }
      } catch (e: any) {
        setPipelineState(prev => ({ ...prev, planner: 'failed' }))
        setError(e?.message || 'Planner error')
        setIsRunning(false)
        setActiveAgent(null)
        return
      }

      // Step 2: Data Analyst
      setPipelineState(prev => ({ ...prev, analyst: 'running' }))
      setActiveAgent(AGENT_IDS.analyst)
      try {
        const analystMsg = `Business: ${biz}. Problem: ${input}. Plan: ${JSON.stringify(localPlannerOutput || {})}. Data: ${file ? file.name : 'No dataset uploaded'}. ${contactInfo}`
        const analystResult = await callAIAgent(analystMsg, AGENT_IDS.analyst, { assets: assetIds.length > 0 ? assetIds : undefined })
        if (analystResult.success) {
          const parsed = analystResult?.response?.result as AnalystResponse
          localAnalystOutput = parsed
          setAnalystOutput(parsed)
          setPipelineState(prev => ({ ...prev, analyst: 'done' }))
        } else {
          setPipelineState(prev => ({ ...prev, analyst: 'failed' }))
          setError(analystResult?.error || 'Analyst agent failed')
          setIsRunning(false)
          setActiveAgent(null)
          return
        }
      } catch (e: any) {
        setPipelineState(prev => ({ ...prev, analyst: 'failed' }))
        setError(e?.message || 'Analyst error')
        setIsRunning(false)
        setActiveAgent(null)
        return
      }
    }

    // Step 3: Execution Agent
    setPipelineState(prev => ({ ...prev, execution: 'running' }))
    setActiveAgent(AGENT_IDS.execution)
    try {
      const execMsg = mode === 'issue-resolver'
        ? `Business: ${biz}. Plan: ${JSON.stringify(localPlannerOutput?.steps || [])}. Contacts: ${contactInfo}. Generate drafts for executable actions.`
        : `Business: ${biz}. Action requested: ${input}. Contacts: ${contactInfo}. Generate drafts and execute.`
      const execResult = await callAIAgent(execMsg, AGENT_IDS.execution, { assets: assetIds.length > 0 ? assetIds : undefined })
      if (execResult.success) {
        const parsed = execResult?.response?.result as ExecutionResponse
        localExecutionOutput = parsed
        setExecutionOutput(parsed)
        setPipelineState(prev => ({ ...prev, execution: 'done' }))
      } else {
        setPipelineState(prev => ({ ...prev, execution: 'failed' }))
        setError(execResult?.error || 'Execution agent failed')
        setIsRunning(false)
        setActiveAgent(null)
        return
      }
    } catch (e: any) {
      setPipelineState(prev => ({ ...prev, execution: 'failed' }))
      setError(e?.message || 'Execution error')
      setIsRunning(false)
      setActiveAgent(null)
      return
    }

    // Step 4: Critic Agent
    setPipelineState(prev => ({ ...prev, critic: 'running' }))
    setActiveAgent(AGENT_IDS.critic)
    try {
      const criticMsg = `Verify these executed actions: ${JSON.stringify(localExecutionOutput || {})}. Business: ${biz}.`
      const criticResult = await callAIAgent(criticMsg, AGENT_IDS.critic)
      if (criticResult.success) {
        const parsed = criticResult?.response?.result as CriticResponse
        localCriticOutput = parsed
        setCriticOutput(parsed)
        setPipelineState(prev => ({ ...prev, critic: 'done' }))
      } else {
        setPipelineState(prev => ({ ...prev, critic: 'failed' }))
        setError(criticResult?.error || 'Critic agent failed')
      }
    } catch (e: any) {
      setPipelineState(prev => ({ ...prev, critic: 'failed' }))
      setError(e?.message || 'Critic error')
    }

    setIsRunning(false)
    setActiveAgent(null)

    // Save to history using local vars (not stale state)
    try {
      onSaveHistory({
        id: Date.now().toString(),
        type: mode,
        timestamp: new Date().toISOString(),
        summary: input.slice(0, 100),
        plannerOutput: localPlannerOutput,
        analystOutput: localAnalystOutput,
        executionOutput: localExecutionOutput,
        criticOutput: localCriticOutput,
      })
    } catch {}
  }

  // Handle send after editing
  const handleEditAndSend = async (subject: string, body: string) => {
    setIsSending(true)
    setSendProgress(0)
    const contactEmails = contacts.map(c => c.email).filter(Boolean)
    const total = contactEmails.length || 1
    let sent = 0
    const interval = setInterval(() => {
      sent++
      setSendProgress(Math.min((sent / total) * 100, 100))
      if (sent >= total) clearInterval(interval)
    }, 500)

    try {
      const sendMsg = `Execute now. Send to: ${contactEmails.join(', ') || 'all contacts'}. Subject: ${subject}. Body: ${body}`
      const sendResult = await callAIAgent(sendMsg, AGENT_IDS.execution)
      if (sendResult.success) {
        const parsed = sendResult?.response?.result as ExecutionResponse
        setExecutionOutput(parsed)
      }
    } catch {}
    clearInterval(interval)
    setSendProgress(100)
    setIsSending(false)
  }

  // Toggle sample data
  const toggleSample = (on: boolean) => {
    setShowSample(on)
    if (on) {
      setInput(mode === 'issue-resolver' ? 'Our customer retention rate has dropped by 15% this quarter. Analyze customer data and create a targeted retention campaign with personalized emails.' : 'Send Diwali offers to all customers')
      setPlannerOutput(samplePlanner)
      setAnalystOutput(sampleAnalyst)
      setExecutionOutput(sampleExecution)
      setCriticOutput(sampleCritic)
      setContacts([{ name: 'Raj Kumar', email: 'raj@example.com', phone: '+91 98765 43210' }, { name: 'Priya Sharma', email: 'priya@example.com', phone: '+91 98765 43211' }, { name: 'Amit Singh', email: 'amit@example.com', phone: '+91 98765 43212' }])
      setPipelineState({ planner: mode === 'issue-resolver' ? 'done' : 'skipped', analyst: mode === 'issue-resolver' ? 'done' : 'skipped', execution: 'done', critic: 'done' })
    } else {
      setInput('')
      setPlannerOutput(null)
      setAnalystOutput(null)
      setExecutionOutput(null)
      setCriticOutput(null)
      setContacts([])
      setPipelineState({ planner: mode === 'issue-resolver' ? 'waiting' : 'skipped', analyst: mode === 'issue-resolver' ? 'waiting' : 'skipped', execution: 'waiting', critic: 'waiting' })
    }
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              {mode === 'issue-resolver' ? <><HiOutlineLightBulb className="h-6 w-6 text-blue-600" /> Issue Resolver</> : <><HiOutlineBolt className="h-6 w-6 text-amber-600" /> Action Executor</>}
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              {mode === 'issue-resolver' ? 'Analyze problems and get AI-powered solutions with automated execution' : 'Execute actions directly — send emails, SMS, offers'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
            <Switch id="sample-toggle" checked={showSample} onCheckedChange={toggleSample} />
          </div>
        </div>

        {/* Action Example Chips (Action Executor only) */}
        {mode === 'action-executor' && (
          <div className="flex flex-wrap gap-2">
            {ACTION_EXAMPLES.map(ex => (
              <button key={ex} onClick={() => setInput(ex)} className="px-3 py-1.5 rounded-full text-xs bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100 transition-colors">
                {ex}
              </button>
            ))}
          </div>
        )}

        {/* Input Section */}
        <Card className="border-border/60">
          <CardContent className="p-5 space-y-4">
            <FileUploadZone file={file} onFileSelect={handleFileSelect} onRemove={() => { setFile(null); setContacts([]) }} />

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label className="text-sm">{mode === 'issue-resolver' ? 'Describe the problem' : 'Describe the action'}</Label>
                <div className="flex items-center gap-2">
                  <Select value={langSelect} onValueChange={setLangSelect}>
                    <SelectTrigger className="w-[110px] h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(LANG_CODES).map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <VoiceMicBtn lang={langSelect} onResult={(t) => setInput(prev => prev ? prev + ' ' + t : t)} />
                </div>
              </div>
              <Textarea value={input} onChange={(e) => setInput(e.target.value)} rows={4} placeholder={mode === 'issue-resolver' ? 'e.g., Our customer retention rate has dropped. Analyze the data and send personalized offers...' : 'e.g., Send Diwali offers to all customers...'} className="resize-none" />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
                <HiOutlineExclamationTriangle className="h-4 w-4 flex-shrink-0" />
                {error}
              </div>
            )}

            <Button onClick={runPipeline} disabled={isRunning || !input.trim()} className={cn("w-full h-11 rounded-xl font-semibold", mode === 'action-executor' ? 'bg-amber-600 hover:bg-amber-700' : '')}>
              {isRunning ? (
                <><HiOutlineArrowPath className="h-4 w-4 mr-2 animate-spin" /> Processing...</>
              ) : mode === 'issue-resolver' ? (
                <><HiOutlineCpuChip className="h-4 w-4 mr-2" /> Analyze & Solve</>
              ) : (
                <><HiOutlineBolt className="h-4 w-4 mr-2" /> Execute Now</>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Pipeline Visualization */}
        {(isRunning || plannerOutput || executionOutput) && (
          <PipelineViz pipelineState={pipelineState} mode={mode === 'issue-resolver' ? 'full' : 'short'} />
        )}

        {/* Active Agent Indicator */}
        {activeAgent && (
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-sm">
            <HiOutlineArrowPath className="h-4 w-4 animate-spin" />
            <span>Agent processing...</span>
            <span className="font-mono text-xs text-blue-500 ml-auto">{activeAgent}</span>
          </div>
        )}

        {/* Send Progress */}
        {isSending && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-foreground font-medium">Sending messages...</span>
              <span className="text-muted-foreground">{Math.round(sendProgress)}%</span>
            </div>
            <Progress value={sendProgress} className="h-2 rounded-full" />
          </div>
        )}

        {/* Output Cards */}
        {mode === 'issue-resolver' && plannerOutput && <PlannerOutputCard data={plannerOutput} />}
        {mode === 'issue-resolver' && analystOutput && <AnalystOutputCard data={analystOutput} />}
        {executionOutput && <ExecutionOutputCard data={executionOutput} contacts={contacts} onEditAndSend={handleEditAndSend} />}
        {criticOutput && <CriticOutputCard data={criticOutput} />}
      </div>
    </div>
  )
}
