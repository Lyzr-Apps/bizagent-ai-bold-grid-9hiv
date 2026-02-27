'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import {
  HiOutlineSparkles, HiOutlineHome, HiOutlineLightBulb, HiOutlineBolt,
  HiOutlineClock, HiOutlineUserCircle, HiOutlineArrowRightOnRectangle,
  HiOutlineBars3
} from 'react-icons/hi2'

import { RegisterScreen, LoginScreen } from './sections/AuthScreens'
import type { UserData } from './sections/AuthScreens'
import DashboardScreen from './sections/DashboardScreen'
import PipelineScreen from './sections/PipelineScreens'
import { HistoryScreen, ProfileScreen } from './sections/HistoryProfileScreens'

// ============ ERROR BOUNDARY ============

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============ SIDEBAR ============

type AppRoute = 'register' | 'login' | 'dashboard' | 'issue-resolver' | 'action-executor' | 'history' | 'profile'

interface SidebarProps {
  currentRoute: AppRoute
  onNavigate: (route: AppRoute) => void
  user: UserData | null
  onLogout: () => void
  sidebarOpen: boolean
  onToggleSidebar: () => void
}

function AppSidebar({ currentRoute, onNavigate, user, onLogout, sidebarOpen, onToggleSidebar }: SidebarProps) {
  const navItems: { route: AppRoute; label: string; icon: React.ElementType }[] = [
    { route: 'dashboard', label: 'Dashboard', icon: HiOutlineHome },
    { route: 'issue-resolver', label: 'Issue Resolver', icon: HiOutlineLightBulb },
    { route: 'action-executor', label: 'Action Executor', icon: HiOutlineBolt },
    { route: 'history', label: 'History', icon: HiOutlineClock },
    { route: 'profile', label: 'Profile', icon: HiOutlineUserCircle },
  ]

  const initials = (user?.ownerName || '').split(' ').map(w => w?.[0] || '').join('').toUpperCase().slice(0, 2)

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/20 z-30 lg:hidden" onClick={onToggleSidebar} />
      )}

      <aside className={cn(
        "fixed lg:static inset-y-0 left-0 z-40 w-[240px] bg-[hsl(210,40%,97%)] border-r border-[hsl(214,32%,91%)] flex flex-col transition-transform duration-300 lg:translate-x-0",
        sidebarOpen ? 'translate-x-0' : '-translate-x-full'
      )}>
        {/* Logo */}
        <div className="p-5 flex items-center gap-3">
          <div className="w-9 h-9 bg-primary rounded-xl flex items-center justify-center flex-shrink-0">
            <HiOutlineSparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-foreground truncate">BizAgent AI</h2>
          </div>
        </div>

        {/* User info */}
        {user && (
          <div className="px-5 pb-4">
            <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white/60 border border-border/40">
              <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-semibold flex-shrink-0">
                {initials || 'BA'}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{user.businessName || 'Business'}</p>
                <p className="text-xs text-muted-foreground truncate">{user.ownerName || 'Owner'}</p>
              </div>
            </div>
          </div>
        )}

        <Separator className="mx-5 w-auto" />

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map(item => {
            const Icon = item.icon
            const active = currentRoute === item.route
            return (
              <button
                key={item.route}
                onClick={() => { onNavigate(item.route); if (window.innerWidth < 1024) onToggleSidebar() }}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
                  active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-foreground hover:bg-muted'
                )}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-[hsl(214,32%,91%)]">
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-red-50 transition-all duration-200"
          >
            <HiOutlineArrowRightOnRectangle className="h-5 w-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  )
}

// ============ MAIN PAGE ============

export default function Page() {
  const [route, setRoute] = useState<AppRoute>('register')
  const [user, setUser] = useState<UserData | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Check session on mount
  useEffect(() => {
    setMounted(true)
    try {
      const session = localStorage.getItem('bizagent_session')
      const userData = localStorage.getItem('bizagent_user')
      if (session && userData) {
        const parsed = JSON.parse(session)
        if (parsed?.loggedIn) {
          setUser(JSON.parse(userData))
          setRoute('dashboard')
          return
        }
      }
      // Check if registered but not logged in
      if (userData) {
        setRoute('login')
      }
    } catch {}
  }, [])

  const handleNavigate = useCallback((newRoute: string) => {
    setRoute(newRoute as AppRoute)
  }, [])

  const handleLogin = useCallback((userData: UserData) => {
    setUser(userData)
    setRoute('dashboard')
  }, [])

  const handleLogout = useCallback(() => {
    try {
      localStorage.removeItem('bizagent_session')
    } catch {}
    setUser(null)
    setRoute('login')
  }, [])

  const handleUpdateUser = useCallback((updated: UserData) => {
    setUser(updated)
  }, [])

  const handleSaveHistory = useCallback((item: any) => {
    try {
      const stored = localStorage.getItem('bizagent_history')
      const existing = stored ? JSON.parse(stored) : []
      const updated = Array.isArray(existing) ? [...existing, item] : [item]
      localStorage.setItem('bizagent_history', JSON.stringify(updated))
    } catch {}
  }, [])

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
            <HiOutlineSparkles className="h-5 w-5 text-primary-foreground" />
          </div>
          <p className="text-sm text-muted-foreground">Loading BizAgent AI...</p>
        </div>
      </div>
    )
  }

  // Auth screens (no sidebar)
  if (route === 'register') {
    return (
      <ErrorBoundary>
        <RegisterScreen onNavigate={handleNavigate} />
      </ErrorBoundary>
    )
  }

  if (route === 'login') {
    return (
      <ErrorBoundary>
        <LoginScreen onNavigate={handleNavigate} onLogin={handleLogin} />
      </ErrorBoundary>
    )
  }

  // If not logged in, redirect to login
  if (!user) {
    return (
      <ErrorBoundary>
        <LoginScreen onNavigate={handleNavigate} onLogin={handleLogin} />
      </ErrorBoundary>
    )
  }

  // Authenticated routes with sidebar
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex">
        <AppSidebar
          currentRoute={route}
          onNavigate={(r) => setRoute(r)}
          user={user}
          onLogout={handleLogout}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        />

        <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
          {/* Mobile header */}
          <div className="lg:hidden flex items-center gap-3 p-4 border-b border-border">
            <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl hover:bg-muted transition-colors">
              <HiOutlineBars3 className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
                <HiOutlineSparkles className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold text-sm">BizAgent AI</span>
            </div>
          </div>

          {/* Content area */}
          {route === 'dashboard' && (
            <DashboardScreen user={user} onNavigate={handleNavigate} />
          )}

          {route === 'issue-resolver' && (
            <PipelineScreen user={user} mode="issue-resolver" onSaveHistory={handleSaveHistory} />
          )}

          {route === 'action-executor' && (
            <PipelineScreen user={user} mode="action-executor" onSaveHistory={handleSaveHistory} />
          )}

          {route === 'history' && (
            <HistoryScreen user={user} />
          )}

          {route === 'profile' && (
            <ProfileScreen user={user} onUpdateUser={handleUpdateUser} />
          )}
        </div>
      </div>
    </ErrorBoundary>
  )
}
