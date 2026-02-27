'use client'

import React, { useState, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { HiOutlineMicrophone, HiOutlineEye, HiOutlineEyeSlash, HiOutlineBolt, HiOutlineSparkles, HiOutlineCpuChip } from 'react-icons/hi2'
import { cn } from '@/lib/utils'

// Types
export interface UserData {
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

interface RegisterScreenProps {
  onNavigate: (route: string) => void
}

interface LoginScreenProps {
  onNavigate: (route: string) => void
  onLogin: (user: UserData) => void
}

const BUSINESS_TYPES = ['Retail', 'E-commerce', 'Services', 'Manufacturing', 'F&B', 'Healthcare', 'Education', 'Other']
const LANGUAGES = ['English', 'Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'Bengali']
const LANG_CODES: Record<string, string> = {
  'English': 'en-IN',
  'Telugu': 'te-IN',
  'Hindi': 'hi-IN',
  'Tamil': 'ta-IN',
  'Kannada': 'kn-IN',
  'Malayalam': 'ml-IN',
  'Bengali': 'bn-IN'
}

function VoiceMicButton({ lang, onResult }: { lang: string; onResult: (text: string) => void }) {
  const [listening, setListening] = useState(false)

  const startVoice = useCallback(() => {
    const SR = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : null
    if (!SR) return
    const recognition = new SR()
    recognition.lang = LANG_CODES[lang] || 'en-IN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onstart = () => setListening(true)
    recognition.onend = () => setListening(false)
    recognition.onerror = () => setListening(false)
    recognition.onresult = (e: any) => {
      const transcript = e?.results?.[0]?.[0]?.transcript
      if (transcript) onResult(transcript)
    }
    recognition.start()
  }, [lang, onResult])

  return (
    <button
      type="button"
      onClick={startVoice}
      className={cn(
        "absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-all duration-200",
        listening ? "bg-red-100 text-red-600 animate-pulse" : "text-muted-foreground hover:text-foreground hover:bg-muted"
      )}
      title="Voice input"
    >
      <HiOutlineMicrophone className="h-4 w-4" />
    </button>
  )
}

export function RegisterScreen({ onNavigate }: RegisterScreenProps) {
  const [form, setForm] = useState({
    ownerName: '', email: '', phone: '', businessName: '',
    businessType: '', address: '', supportEmail: '', contactNumber: '',
    language: 'English', password: '', confirmPassword: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [success, setSuccess] = useState(false)

  const updateField = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
    setErrors(prev => ({ ...prev, [field]: '' }))
  }

  const validate = () => {
    const errs: Record<string, string> = {}
    if (!form.ownerName.trim()) errs.ownerName = 'Required'
    if (!form.email.trim()) errs.email = 'Required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email'
    if (!form.phone.trim()) errs.phone = 'Required'
    if (!form.businessName.trim()) errs.businessName = 'Required'
    if (!form.businessType) errs.businessType = 'Required'
    if (!form.password) errs.password = 'Required'
    else if (form.password.length < 6) errs.password = 'Min 6 characters'
    if (form.password !== form.confirmPassword) errs.confirmPassword = 'Passwords do not match'
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const userData: UserData = {
      ownerName: form.ownerName,
      email: form.email,
      phone: form.phone,
      businessName: form.businessName,
      businessType: form.businessType,
      address: form.address,
      supportEmail: form.supportEmail,
      contactNumber: form.contactNumber,
      language: form.language,
      password: form.password,
      createdAt: new Date().toISOString()
    }
    try {
      localStorage.setItem('bizagent_user', JSON.stringify(userData))
    } catch {}
    setSuccess(true)
    setTimeout(() => onNavigate('login'), 1500)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 flex items-center justify-center p-4">
      <Card className="w-full max-w-xl shadow-lg border-border/50 animate-fade-in-up">
        <CardHeader className="text-center space-y-2 pb-4">
          <div className="mx-auto w-12 h-12 bg-primary rounded-xl flex items-center justify-center mb-2">
            <HiOutlineSparkles className="h-6 w-6 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl font-bold">BizAgent AI</CardTitle>
          <CardDescription className="text-base">Autonomous Business Assistant</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-xl text-green-700 text-sm text-center">
              Registration successful! Redirecting to login...
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="ownerName">Owner Name *</Label>
              <div className="relative">
                <Input id="ownerName" placeholder="John Doe" value={form.ownerName} onChange={(e) => updateField('ownerName', e.target.value)} className={errors.ownerName ? 'border-destructive' : ''} />
                <VoiceMicButton lang={form.language} onResult={(t) => updateField('ownerName', t)} />
              </div>
              {errors.ownerName && <p className="text-xs text-destructive">{errors.ownerName}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="email">Email *</Label>
              <div className="relative">
                <Input id="email" type="email" placeholder="john@example.com" value={form.email} onChange={(e) => updateField('email', e.target.value)} className={errors.email ? 'border-destructive' : ''} />
              </div>
              {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="phone">Phone *</Label>
              <div className="relative">
                <Input id="phone" type="tel" placeholder="+91 98765 43210" value={form.phone} onChange={(e) => updateField('phone', e.target.value)} className={errors.phone ? 'border-destructive' : ''} />
                <VoiceMicButton lang={form.language} onResult={(t) => updateField('phone', t)} />
              </div>
              {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="businessName">Business Name *</Label>
              <div className="relative">
                <Input id="businessName" placeholder="My Business" value={form.businessName} onChange={(e) => updateField('businessName', e.target.value)} className={errors.businessName ? 'border-destructive' : ''} />
                <VoiceMicButton lang={form.language} onResult={(t) => updateField('businessName', t)} />
              </div>
              {errors.businessName && <p className="text-xs text-destructive">{errors.businessName}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Business Type *</Label>
              <Select value={form.businessType} onValueChange={(v) => updateField('businessType', v)}>
                <SelectTrigger className={errors.businessType ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_TYPES.map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.businessType && <p className="text-xs text-destructive">{errors.businessType}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Language</Label>
              <Select value={form.language} onValueChange={(v) => updateField('language', v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  {LANGUAGES.map(l => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="address">Address</Label>
            <div className="relative">
              <Textarea id="address" placeholder="Business address" rows={2} value={form.address} onChange={(e) => updateField('address', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="supportEmail">Support Email</Label>
              <Input id="supportEmail" type="email" placeholder="support@business.com" value={form.supportEmail} onChange={(e) => updateField('supportEmail', e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="contactNumber">Contact Number</Label>
              <div className="relative">
                <Input id="contactNumber" type="tel" placeholder="+91 98765 43210" value={form.contactNumber} onChange={(e) => updateField('contactNumber', e.target.value)} />
                <VoiceMicButton lang={form.language} onResult={(t) => updateField('contactNumber', t)} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="password">Password *</Label>
              <div className="relative">
                <Input id="password" type={showPassword ? 'text' : 'password'} placeholder="Min 6 characters" value={form.password} onChange={(e) => updateField('password', e.target.value)} className={errors.password ? 'border-destructive' : ''} />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPassword ? <HiOutlineEyeSlash className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">Confirm Password *</Label>
              <div className="relative">
                <Input id="confirmPassword" type={showConfirm ? 'text' : 'password'} placeholder="Re-enter password" value={form.confirmPassword} onChange={(e) => updateField('confirmPassword', e.target.value)} className={errors.confirmPassword ? 'border-destructive' : ''} />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showConfirm ? <HiOutlineEyeSlash className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                </button>
              </div>
              {errors.confirmPassword && <p className="text-xs text-destructive">{errors.confirmPassword}</p>}
            </div>
          </div>

          <Button onClick={handleSubmit} className="w-full h-11 text-base font-semibold rounded-xl mt-2">
            Register My Business
          </Button>

          <p className="text-center text-sm text-muted-foreground">
            Already registered?{' '}
            <button onClick={() => onNavigate('login')} className="text-primary font-medium hover:underline">Login here</button>
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

export function LoginScreen({ onNavigate, onLogin }: LoginScreenProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')
  const [cycleIndex, setCycleIndex] = useState(0)

  React.useEffect(() => {
    const interval = setInterval(() => {
      setCycleIndex(prev => (prev + 1) % 3)
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  const cycleWords = ['Analyze', 'Decide', 'Execute']

  const handleLogin = () => {
    setError('')
    try {
      const stored = localStorage.getItem('bizagent_user')
      if (!stored) {
        setError('No account found. Please register first.')
        return
      }
      const user: UserData = JSON.parse(stored)
      if (user.email !== email) {
        setError('Email not found. Please check or register.')
        return
      }
      if (user.password !== password) {
        setError('Incorrect password.')
        return
      }
      localStorage.setItem('bizagent_session', JSON.stringify({ email: user.email, loggedIn: true, loginAt: new Date().toISOString() }))
      onLogin(user)
    } catch {
      setError('Login error. Please try again.')
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary text-primary-foreground flex-col justify-center items-center p-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-10 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-10 w-80 h-80 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 text-center max-w-md space-y-8">
          <div>
            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-6 backdrop-blur-sm border border-white/20">
              <HiOutlineSparkles className="h-8 w-8" />
            </div>
            <h1 className="text-4xl font-bold mb-3">BizAgent AI</h1>
            <p className="text-lg opacity-80">Autonomous Business Assistant</p>
          </div>

          <div className="h-12 flex items-center justify-center">
            <span className="text-3xl font-bold opacity-90 transition-all duration-500">
              {cycleWords[cycleIndex]}
            </span>
          </div>

          <div className="flex items-center justify-center gap-3">
            <Badge variant="secondary" className="bg-white/10 text-white border-white/20 rounded-full px-3 py-1">
              <HiOutlineCpuChip className="h-3 w-3 mr-1" /> AI Pipeline
            </Badge>
            <Badge variant="secondary" className="bg-white/10 text-white border-white/20 rounded-full px-3 py-1">
              <HiOutlineBolt className="h-3 w-3 mr-1" /> Multi-Agent
            </Badge>
            <Badge variant="secondary" className="bg-white/10 text-white border-white/20 rounded-full px-3 py-1">
              <HiOutlineMicrophone className="h-3 w-3 mr-1" /> Voice
            </Badge>
          </div>
        </div>
      </div>

      {/* Right Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-sm space-y-6 animate-fade-in-up">
          <div className="lg:hidden text-center mb-4">
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center mx-auto mb-3">
              <HiOutlineSparkles className="h-6 w-6 text-primary-foreground" />
            </div>
            <h2 className="text-xl font-bold">BizAgent AI</h2>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-foreground">Welcome back</h2>
            <p className="text-muted-foreground mt-1">Sign in to your business account</p>
          </div>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input id="login-email" type="email" placeholder="john@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input id="login-password" type={showPwd ? 'text' : 'password'} placeholder="Enter password" value={password} onChange={(e) => setPassword(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleLogin()} />
                <button type="button" onClick={() => setShowPwd(!showPwd)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPwd ? <HiOutlineEyeSlash className="h-4 w-4" /> : <HiOutlineEye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <Button onClick={handleLogin} className="w-full h-11 text-base font-semibold rounded-xl">
            Login
          </Button>

          <div className="relative">
            <Separator />
            <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-3 text-xs text-muted-foreground">or</span>
          </div>

          <p className="text-center text-sm text-muted-foreground">
            New to BizAgent?{' '}
            <button onClick={() => onNavigate('register')} className="text-primary font-medium hover:underline">Register your Business</button>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function AuthScreens() {
  return null
}
