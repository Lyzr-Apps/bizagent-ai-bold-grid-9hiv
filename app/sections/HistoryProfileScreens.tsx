'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import {
  HiOutlineLightBulb, HiOutlineBolt, HiOutlineClock, HiOutlineMagnifyingGlass,
  HiOutlineCheckCircle, HiOutlineEye,
  HiOutlineEyeSlash, HiOutlineUserCircle, HiOutlinePencilSquare, HiOutlineShieldCheck,
  HiOutlineChartBar, HiOutlineClipboardDocumentList, HiOutlineInboxStack
} from 'react-icons/hi2'

// ============ TYPES ============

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

// ============ MARKDOWN RENDERER ============

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-2 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-2 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-3 mb-1">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{line.slice(2)}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{line.replace(/^\d+\.\s/, '')}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{line}</p>
      })}
    </div>
  )
}

// ============ HISTORY SCREEN ============

interface HistoryScreenProps {
  user: UserData
}

export function HistoryScreen({ user }: HistoryScreenProps) {
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [filter, setFilter] = useState<'all' | 'issue-resolver' | 'action-executor'>('all')
  const [search, setSearch] = useState('')
  const [selectedItem, setSelectedItem] = useState<HistoryItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('bizagent_history')
      if (stored) {
        const parsed = JSON.parse(stored)
        setHistory(Array.isArray(parsed) ? parsed.reverse() : [])
      }
    } catch {}
  }, [])

  const filtered = history.filter(item => {
    if (filter !== 'all' && item.type !== filter) return false
    if (search && !(item.summary || '').toLowerCase().includes(search.toLowerCase())) return false
    return true
  })

  const openDetail = (item: HistoryItem) => {
    setSelectedItem(item)
    setDialogOpen(true)
  }

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <HiOutlineClock className="h-6 w-6 text-muted-foreground" /> Execution History
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Review past analyses and executed actions</p>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3">
          <Tabs value={filter} onValueChange={(v) => setFilter(v as any)} className="w-full sm:w-auto">
            <TabsList className="rounded-xl">
              <TabsTrigger value="all" className="rounded-lg text-xs">All</TabsTrigger>
              <TabsTrigger value="issue-resolver" className="rounded-lg text-xs">Issue Resolver</TabsTrigger>
              <TabsTrigger value="action-executor" className="rounded-lg text-xs">Action Executor</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className="relative flex-1">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search history..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 rounded-xl" />
          </div>
        </div>

        {/* History Items */}
        {filtered.length === 0 ? (
          <Card className="border-dashed border-border/60">
            <CardContent className="p-12 text-center">
              <HiOutlineInboxStack className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">No history yet</h3>
              <p className="text-sm text-muted-foreground">Start by resolving an issue or executing an action.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <Card key={item.id} className="border-border/60 hover:shadow-sm transition-shadow cursor-pointer" onClick={() => openDetail(item)}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", item.type === 'issue-resolver' ? 'bg-blue-50' : 'bg-amber-50')}>
                      {item.type === 'issue-resolver' ? <HiOutlineLightBulb className="h-5 w-5 text-blue-600" /> : <HiOutlineBolt className="h-5 w-5 text-amber-600" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge variant="secondary" className="rounded-full text-xs">
                          {item.type === 'issue-resolver' ? 'Issue Resolver' : 'Action Executor'}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {item.timestamp ? format(new Date(item.timestamp), 'MMM d, yyyy h:mm a') : 'Unknown'}
                        </span>
                      </div>
                      <p className="text-sm text-foreground line-clamp-2">{item.summary || 'Completed session'}</p>
                      <div className="flex items-center gap-3 mt-2">
                        {item.plannerOutput && <Badge variant="outline" className="text-xs rounded-full"><HiOutlineClipboardDocumentList className="h-3 w-3 mr-1" /> Plan</Badge>}
                        {item.analystOutput && <Badge variant="outline" className="text-xs rounded-full"><HiOutlineChartBar className="h-3 w-3 mr-1" /> Analysis</Badge>}
                        {item.executionOutput && <Badge variant="outline" className="text-xs rounded-full"><HiOutlineBolt className="h-3 w-3 mr-1" /> Execution</Badge>}
                        {item.criticOutput && <Badge variant="outline" className="text-xs rounded-full"><HiOutlineShieldCheck className="h-3 w-3 mr-1" /> Verified</Badge>}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="flex-shrink-0 rounded-lg">
                      View Details
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Detail Dialog */}
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {selectedItem?.type === 'issue-resolver' ? <HiOutlineLightBulb className="h-5 w-5 text-blue-600" /> : <HiOutlineBolt className="h-5 w-5 text-amber-600" />}
                Session Details
              </DialogTitle>
            </DialogHeader>
            {selectedItem && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary" className="rounded-full text-xs">
                    {selectedItem.type === 'issue-resolver' ? 'Issue Resolver' : 'Action Executor'}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {selectedItem.timestamp ? format(new Date(selectedItem.timestamp), 'MMM d, yyyy h:mm a') : ''}
                  </span>
                </div>
                <p className="text-sm font-medium text-foreground">{selectedItem.summary}</p>

                <Separator />

                {/* Planner Output */}
                {selectedItem.plannerOutput && (
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <HiOutlineClipboardDocumentList className="h-4 w-4 text-blue-600" /> Planner Output
                    </h4>
                    <div className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 text-sm space-y-1">
                      <p className="font-medium">{selectedItem.plannerOutput?.plan_title || 'Plan'}</p>
                      {selectedItem.plannerOutput?.summary && renderMarkdown(selectedItem.plannerOutput.summary)}
                      {Array.isArray(selectedItem.plannerOutput?.steps) && selectedItem.plannerOutput.steps.map((s: any, i: number) => (
                        <p key={i} className="text-muted-foreground">{s?.step_number}. {s?.title}</p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Analyst Output */}
                {selectedItem.analystOutput && (
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <HiOutlineChartBar className="h-4 w-4 text-indigo-600" /> Data Analysis
                    </h4>
                    <div className="p-3 rounded-xl bg-indigo-50/50 border border-indigo-100 text-sm">
                      {selectedItem.analystOutput?.summary && renderMarkdown(selectedItem.analystOutput.summary)}
                      {Array.isArray(selectedItem.analystOutput?.insights) && (
                        <ul className="mt-2 space-y-1">
                          {selectedItem.analystOutput.insights.map((ins: string, i: number) => (
                            <li key={i} className="text-muted-foreground flex items-start gap-1.5">
                              <HiOutlineLightBulb className="h-3.5 w-3.5 text-amber-500 mt-0.5 flex-shrink-0" />
                              {ins}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                )}

                {/* Execution Output */}
                {selectedItem.executionOutput && (
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <HiOutlineBolt className="h-4 w-4 text-amber-600" /> Execution
                    </h4>
                    <div className="p-3 rounded-xl bg-amber-50/50 border border-amber-100 text-sm">
                      {selectedItem.executionOutput?.execution_summary && renderMarkdown(selectedItem.executionOutput.execution_summary)}
                      <p className="text-muted-foreground mt-1">Actions: {selectedItem.executionOutput?.total_actions ?? 0} | Contacts: {selectedItem.executionOutput?.contacts_processed ?? 0}</p>
                    </div>
                  </div>
                )}

                {/* Critic Output */}
                {selectedItem.criticOutput && (
                  <div>
                    <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-1.5">
                      <HiOutlineShieldCheck className="h-4 w-4 text-green-600" /> Verification
                    </h4>
                    <div className={cn("p-3 rounded-xl text-sm border", (selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('SUCCESS') && !(selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('PARTIAL') ? 'bg-green-50/50 border-green-100' : (selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('PARTIAL') ? 'bg-yellow-50/50 border-yellow-100' : 'bg-red-50/50 border-red-100')}>
                      <div className="flex items-center gap-2 mb-1">
                        <Badge className={cn("text-xs rounded-full", (selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('SUCCESS') && !(selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('PARTIAL') ? 'bg-green-100 text-green-700' : (selectedItem.criticOutput?.overall_verdict || '').toUpperCase().includes('PARTIAL') ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700')}>
                          {selectedItem.criticOutput?.overall_verdict || 'Unknown'}
                        </Badge>
                        <span className="text-muted-foreground">Passed: {selectedItem.criticOutput?.passed ?? 0} / Failed: {selectedItem.criticOutput?.failed ?? 0}</span>
                      </div>
                      {selectedItem.criticOutput?.verdict_details && renderMarkdown(selectedItem.criticOutput.verdict_details)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}

// ============ PROFILE SCREEN ============

const BUSINESS_TYPES = ['Retail', 'E-commerce', 'Services', 'Manufacturing', 'F&B', 'Healthcare', 'Education', 'Other']
const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali']

interface ProfileScreenProps {
  user: UserData
  onUpdateUser: (user: UserData) => void
}

export function ProfileScreen({ user, onUpdateUser }: ProfileScreenProps) {
  const [form, setForm] = useState({
    ownerName: user?.ownerName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    businessName: user?.businessName || '',
    businessType: user?.businessType || '',
    address: user?.address || '',
    supportEmail: user?.supportEmail || '',
    contactNumber: user?.contactNumber || '',
    language: user?.language || 'English',
  })
  const [passwordForm, setPasswordForm] = useState({ current: '', newPwd: '', confirm: '' })
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    setError('')
    setSuccess('')
    const updated: UserData = { ...user, ...form }
    try {
      localStorage.setItem('bizagent_user', JSON.stringify(updated))
      onUpdateUser(updated)
      setSuccess('Profile updated successfully!')
      setTimeout(() => setSuccess(''), 3000)
    } catch {
      setError('Failed to save profile.')
    }
  }

  const handlePasswordChange = () => {
    setError('')
    setSuccess('')
    if (passwordForm.current !== user?.password) {
      setError('Current password is incorrect.')
      return
    }
    if (passwordForm.newPwd.length < 6) {
      setError('New password must be at least 6 characters.')
      return
    }
    if (passwordForm.newPwd !== passwordForm.confirm) {
      setError('New passwords do not match.')
      return
    }
    const updated: UserData = { ...user, password: passwordForm.newPwd }
    try {
      localStorage.setItem('bizagent_user', JSON.stringify(updated))
      onUpdateUser(updated)
      setPasswordForm({ current: '', newPwd: '', confirm: '' })
      setSuccess('Password changed successfully!')
      setTimeout(() => setSuccess(''), 3000)
    } catch {
      setError('Failed to change password.')
    }
  }

  const initials = (user?.ownerName || '').split(' ').map(w => w[0] || '').join('').toUpperCase().slice(0, 2)
  const memberSince = user?.createdAt ? format(new Date(user.createdAt), 'MMMM yyyy') : 'Unknown'

  return (
    <div className="flex-1 overflow-y-auto p-6 lg:p-8">
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <HiOutlineUserCircle className="h-6 w-6 text-muted-foreground" /> Profile
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your business profile and settings</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <Card className="lg:col-span-1 border-border/60 h-fit">
            <CardContent className="p-6 text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold mx-auto">
                {initials || 'BA'}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-foreground">{user?.businessName || 'My Business'}</h3>
                <p className="text-sm text-muted-foreground">{user?.ownerName || 'Owner'}</p>
                <p className="text-xs text-muted-foreground mt-1">{user?.email || ''}</p>
              </div>
              <Separator />
              <div className="text-left space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Business Type</span>
                  <span className="text-foreground font-medium">{user?.businessType || 'N/A'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Language</span>
                  <span className="text-foreground font-medium">{user?.language || 'English'}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Member Since</span>
                  <span className="text-foreground font-medium">{memberSince}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Edit Form */}
          <div className="lg:col-span-2 space-y-6">
            {success && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm">
                {success}
              </div>
            )}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
                {error}
              </div>
            )}

            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <HiOutlinePencilSquare className="h-4 w-4" /> Edit Profile
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label>Owner Name</Label>
                    <Input value={form.ownerName} onChange={(e) => updateField('ownerName', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Email</Label>
                    <Input type="email" value={form.email} onChange={(e) => updateField('email', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Phone</Label>
                    <Input type="tel" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business Name</Label>
                    <Input value={form.businessName} onChange={(e) => updateField('businessName', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Business Type</Label>
                    <Select value={form.businessType} onValueChange={(v) => updateField('businessType', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {BUSINESS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Language</Label>
                    <Select value={form.language} onValueChange={(v) => updateField('language', v)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {LANGUAGES.map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Support Email</Label>
                    <Input type="email" value={form.supportEmail} onChange={(e) => updateField('supportEmail', e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Contact Number</Label>
                    <Input type="tel" value={form.contactNumber} onChange={(e) => updateField('contactNumber', e.target.value)} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label>Address</Label>
                  <Textarea value={form.address} onChange={(e) => updateField('address', e.target.value)} rows={2} />
                </div>
                <Button onClick={handleSave} className="w-full sm:w-auto rounded-xl">Save Changes</Button>
              </CardContent>
            </Card>

            {/* Password Change */}
            <Card className="border-border/60">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <HiOutlineShieldCheck className="h-4 w-4" /> Change Password
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label>Current Password</Label>
                    <div className="relative">
                      <Input type={showCurrent ? 'text' : 'password'} value={passwordForm.current} onChange={(e) => setPasswordForm(prev => ({ ...prev, current: e.target.value }))} />
                      <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {showCurrent ? <HiOutlineEyeSlash className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>New Password</Label>
                    <div className="relative">
                      <Input type={showNew ? 'text' : 'password'} value={passwordForm.newPwd} onChange={(e) => setPasswordForm(prev => ({ ...prev, newPwd: e.target.value }))} />
                      <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                        {showNew ? <HiOutlineEyeSlash className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Confirm New Password</Label>
                    <Input type="password" value={passwordForm.confirm} onChange={(e) => setPasswordForm(prev => ({ ...prev, confirm: e.target.value }))} />
                  </div>
                </div>
                <Button onClick={handlePasswordChange} variant="outline" className="rounded-xl" disabled={!passwordForm.current || !passwordForm.newPwd || !passwordForm.confirm}>
                  Change Password
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function HistoryProfileScreensExport() {
  return null
}
