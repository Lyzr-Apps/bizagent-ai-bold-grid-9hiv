'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { HiOutlineLightBulb, HiOutlineBolt, HiOutlineClock, HiOutlineArrowRight, HiOutlineDocumentText, HiOutlineCheckCircle } from 'react-icons/hi2'
import { format } from 'date-fns'

interface UserData {
  ownerName: string
  email: string
  phone: string
  businessName: string
  businessType: string
  address: string
  supportEmail: string
  contactNumber: string
  language: string
  password: string
  createdAt: string
}

interface HistoryItem {
  id: string
  type: 'issue-resolver' | 'action-executor'
  timestamp: string
  summary: string
  plannerOutput?: any
  analystOutput?: any
  executionOutput?: any
  criticOutput?: any
}

interface DashboardScreenProps {
  user: UserData
  onNavigate: (route: string) => void
}

export default function DashboardScreen({ user, onNavigate }: DashboardScreenProps) {
  const [greeting, setGreeting] = useState('')
  const [dateStr, setDateStr] = useState('')
  const [recentHistory, setRecentHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    const hour = new Date().getHours()
    if (hour < 12) setGreeting('Good morning')
    else if (hour < 17) setGreeting('Good afternoon')
    else setGreeting('Good evening')

    setDateStr(format(new Date(), 'EEEE, MMMM d, yyyy'))

    try {
      const stored = localStorage.getItem('bizagent_history')
      if (stored) {
        const all: HistoryItem[] = JSON.parse(stored)
        setRecentHistory(Array.isArray(all) ? all.slice(-3).reverse() : [])
      }
    } catch {}
  }, [])

  return (
    <div className="flex-1 p-6 lg:p-8 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-8 animate-fade-in-up">
        {/* Greeting */}
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
            {greeting}, {user?.ownerName || 'there'}
          </h1>
          <p className="text-muted-foreground mt-1">{dateStr}</p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Issue Resolver Card */}
          <Card className="group hover:shadow-lg transition-all duration-300 border-border/60 cursor-pointer" onClick={() => onNavigate('issue-resolver')}>
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                <HiOutlineLightBulb className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Issue Resolver</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Analyze business problems and get AI-powered solutions with automated execution
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="rounded-full text-xs">Full Analysis</Badge>
                <Badge variant="secondary" className="rounded-full text-xs">Email Automation</Badge>
                <Badge variant="secondary" className="rounded-full text-xs">Reports</Badge>
              </div>
              <Button className="w-full rounded-xl group-hover:bg-primary/90 transition-colors">
                Start Resolving <HiOutlineArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          {/* Action Executor Card */}
          <Card className="group hover:shadow-lg transition-all duration-300 border-border/60 cursor-pointer" onClick={() => onNavigate('action-executor')}>
            <CardContent className="p-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center group-hover:bg-amber-100 transition-colors">
                <HiOutlineBolt className="h-6 w-6 text-amber-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground mb-1">Action Executor</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Execute actions directly without analysis — send emails, SMS, offers
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary" className="rounded-full text-xs">Quick Execute</Badge>
                <Badge variant="secondary" className="rounded-full text-xs">Bulk Send</Badge>
                <Badge variant="secondary" className="rounded-full text-xs">Templates</Badge>
              </div>
              <Button variant="outline" className="w-full rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50 transition-colors">
                Execute Actions <HiOutlineArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <HiOutlineClock className="h-5 w-5 text-muted-foreground" />
            <h2 className="text-lg font-semibold text-foreground">Recent Activity</h2>
          </div>
          {recentHistory.length === 0 ? (
            <Card className="border-dashed border-border/60">
              <CardContent className="p-8 text-center">
                <HiOutlineDocumentText className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No recent activity. Start by resolving an issue or executing an action.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {recentHistory.map((item) => (
                <Card key={item.id} className="border-border/60 hover:shadow-sm transition-shadow">
                  <CardContent className="p-4 flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${item.type === 'issue-resolver' ? 'bg-blue-50' : 'bg-amber-50'}`}>
                      {item.type === 'issue-resolver' ? (
                        <HiOutlineLightBulb className="h-5 w-5 text-blue-600" />
                      ) : (
                        <HiOutlineBolt className="h-5 w-5 text-amber-600" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Badge variant="secondary" className="rounded-full text-xs">
                          {item.type === 'issue-resolver' ? 'Issue Resolver' : 'Action Executor'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {item.timestamp ? format(new Date(item.timestamp), 'MMM d, h:mm a') : ''}
                        </span>
                      </div>
                      <p className="text-sm text-foreground truncate">{item.summary || 'Completed session'}</p>
                    </div>
                    <HiOutlineCheckCircle className="h-5 w-5 text-green-500 flex-shrink-0" />
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Agent Status */}
        <Card className="border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wide">Powered by AI Agents</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { name: 'Planner', desc: 'Creates execution plans', id: '69a1c156...ec5' },
                { name: 'Data Analyst', desc: 'Analyzes data & trends', id: '69a1c156...ec7' },
                { name: 'Execution', desc: 'Sends emails & actions', id: '69a1c157...ee9' },
                { name: 'Critic', desc: 'Verifies all actions', id: '69a1c157...911' },
              ].map(agent => (
                <div key={agent.name} className="p-3 rounded-xl bg-muted/50 space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="text-sm font-medium text-foreground">{agent.name}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">{agent.desc}</p>
                  <p className="text-xs font-mono text-muted-foreground/60">{agent.id}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
