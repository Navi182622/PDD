'use client'

import { useEffect, useState, useMemo } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency, formatRelativeTime, formatDate } from '@/lib/formatters'
import { useRealtime } from '@/hooks/useRealtime'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  BellOff,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCircle,
  CheckCheck,
  RefreshCw,
  Loader2,
  Sliders,
  Trash2,
  X,
  ExternalLink,
  Wallet,
  Receipt,
  Sparkles,
  Zap,
  Filter,
  Search,
  Calendar
} from 'lucide-react'
import { toast } from 'sonner'

export interface NotificationItem {
  id: string
  user_id: string
  type: 'budget_exceeded' | 'budget_warning' | 'anomaly' | 'ai_insight' | 'reminder' | 'system' | 'success' | 'info' | string
  title: string
  message: string
  is_read: boolean
  metadata?: {
    budget_id?: string
    transaction_id?: string
    category?: string
    spent?: number
    limit?: number
    percentage?: number
    amount?: number
    date?: string
    period?: string
    income?: number
    expense?: number
    net?: number
    [key: string]: any
  } | null
  created_at: string
}

interface UserPreferences {
  email_notifications: boolean
  push_notifications: boolean
  budget_alerts: boolean
  theme?: string
}

export default function NotificationsPage() {
  const { user, currency } = useAuth()
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'unread' | 'budgets' | 'transactions'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [actionInProgress, setActionInProgress] = useState<string | null>(null)
  const [isClearingRead, setIsClearingRead] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)

  // Preferences Modal
  const [showPreferences, setShowPreferences] = useState(false)
  const [savingPrefs, setSavingPrefs] = useState(false)
  const [preferences, setPreferences] = useState<UserPreferences>({
    email_notifications: true,
    push_notifications: true,
    budget_alerts: true,
  })

  useEffect(() => {
    fetchNotifications()
    fetchPreferences()
  }, [])

  // Supabase Realtime synchronization
  useRealtime({
    table: 'notifications',
    userId: user?.id,
    onDataChange: () => {
      fetchNotifications(true)
    },
    enabled: !!user?.id,
  })

  const fetchNotifications = async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true)
      setError(null)
      const res = await apiFetch<{ success: boolean; data: NotificationItem[] }>('/notifications')
      if (res.success) {
        setNotifications(res.data || [])
      } else {
        throw new Error('Failed to load notifications')
      }
    } catch (err: any) {
      const msg = err.message || 'Could not fetch notifications from server'
      setError(msg)
      if (!isBackground) toast.error(msg)
    } finally {
      if (!isBackground) setLoading(false)
    }
  }

  const fetchPreferences = async () => {
    try {
      const res = await apiFetch<{ success: boolean; data: UserPreferences }>('/notifications/preferences')
      if (res.success && res.data) {
        setPreferences({
          email_notifications: res.data.email_notifications ?? true,
          push_notifications: res.data.push_notifications ?? true,
          budget_alerts: res.data.budget_alerts ?? true,
        })
      }
    } catch {
      // Preferences failure is non-blocking
    }
  }

  const markAsRead = async (id: string) => {
    // Optimistic update
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    )
    try {
      await apiFetch(`/notifications/${id}/read`, { method: 'PUT' })
    } catch (err: any) {
      toast.error('Could not mark as read')
      fetchNotifications(true)
    }
  }

  const markAllAsRead = async () => {
    const unread = notifications.filter((n) => !n.is_read)
    if (unread.length === 0) return

    setIsMarkingAll(true)
    // Optimistic update
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))

    try {
      await apiFetch('/notifications/read-all', { method: 'PUT' })
      toast.success('All notifications marked as read')
    } catch (err: any) {
      toast.error('Failed to mark all as read')
      fetchNotifications(true)
    } finally {
      setIsMarkingAll(false)
    }
  }

  const dismissNotification = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()

    setActionInProgress(id)
    const prevList = [...notifications]
    // Optimistic delete
    setNotifications((prev) => prev.filter((n) => n.id !== id))

    try {
      await apiFetch(`/notifications/${id}`, { method: 'DELETE' })
      toast.success('Notification dismissed')
    } catch (err: any) {
      setNotifications(prevList)
      toast.error('Failed to dismiss notification')
    } finally {
      setActionInProgress(null)
    }
  }

  const clearAllRead = async () => {
    const hasRead = notifications.some((n) => n.is_read)
    if (!hasRead) return

    setIsClearingRead(true)
    const prevList = [...notifications]
    // Optimistic delete
    setNotifications((prev) => prev.filter((n) => !n.is_read))

    try {
      await apiFetch('/notifications/read', { method: 'DELETE' })
      toast.success('Read notifications cleared')
    } catch (err: any) {
      setNotifications(prevList)
      toast.error('Failed to clear read notifications')
    } finally {
      setIsClearingRead(false)
    }
  }

  const savePreferences = async () => {
    setSavingPrefs(true)
    try {
      const res = await apiFetch<{ success: boolean; message?: string }>('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify(preferences),
      })
      if (res.success) {
        toast.success(res.message || 'Preferences saved')
        setShowPreferences(false)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save preferences')
    } finally {
      setSavingPrefs(false)
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'budget_exceeded':
        return (
          <div className="p-2.5 rounded-xl bg-red-500/10 text-red-500 flex-shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        )
      case 'budget_warning':
        return (
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-500 flex-shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
        )
      case 'anomaly':
        return (
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 flex-shrink-0">
            <Zap className="w-5 h-5" />
          </div>
        )
      case 'ai_insight':
        return (
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary flex-shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
        )
      case 'reminder':
        return (
          <div className="p-2.5 rounded-xl bg-blue-500/10 text-blue-500 flex-shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
        )
      case 'success':
        return (
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-500 flex-shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
        )
      default:
        return (
          <div className="p-2.5 rounded-xl bg-muted text-foreground flex-shrink-0">
            <Bell className="w-5 h-5" />
          </div>
        )
    }
  }

  const unreadCount = useMemo(() => notifications.filter((n) => !n.is_read).length, [notifications])
  const readCount = useMemo(() => notifications.filter((n) => n.is_read).length, [notifications])

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      // Type Tab Filtering
      if (filter === 'unread' && item.is_read) return false
      if (filter === 'budgets' && !item.type.includes('budget')) return false
      if (filter === 'transactions' && item.type !== 'anomaly' && !item.metadata?.transaction_id) return false

      // Search Query Filtering
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const titleMatch = item.title?.toLowerCase().includes(q)
        const messageMatch = item.message?.toLowerCase().includes(q)
        const categoryMatch = item.metadata?.category?.toLowerCase().includes(q)
        return titleMatch || messageMatch || categoryMatch
      }

      return true
    })
  }, [notifications, filter, searchQuery])

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Notification Center</h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-primary/20 text-primary border border-primary/30">
                {unreadCount} unread
              </span>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            Real-time updates, spending alerts, budget limits, and AI-driven insights
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowPreferences(true)}
            className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors"
          >
            <Sliders className="w-4 h-4 text-muted-foreground" />
            <span className="hidden sm:inline">Preferences</span>
          </button>

          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              disabled={isMarkingAll}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors disabled:opacity-50"
            >
              {isMarkingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4 text-primary" />}
              <span>Mark all read</span>
            </button>
          )}

          {readCount > 0 && (
            <button
              onClick={clearAllRead}
              disabled={isClearingRead}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-muted-foreground hover:text-red-500 disabled:opacity-50"
              title="Clear all read notifications"
            >
              {isClearingRead ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              <span className="hidden sm:inline">Clear read</span>
            </button>
          )}

          <button
            onClick={() => fetchNotifications(false)}
            disabled={loading}
            aria-label="Refresh notifications"
            className="p-2 text-muted-foreground hover:text-foreground rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(
            [
              { id: 'all', label: 'All', count: notifications.length },
              { id: 'unread', label: 'Unread', count: unreadCount },
              {
                id: 'budgets',
                label: 'Budgets',
                count: notifications.filter((n) => n.type.includes('budget')).length,
              },
              {
                id: 'transactions',
                label: 'Transactions',
                count: notifications.filter((n) => n.type === 'anomaly' || n.metadata?.transaction_id).length,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/40 border border-transparent'
              }`}
            >
              {tab.label}
              {tab.count > 0 && (
                <span
                  className={`ml-1.5 px-1.5 py-0.2 rounded-full text-[10px] ${
                    filter === tab.id
                      ? 'bg-primary-foreground/20 text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search notifications..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-background border border-border focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      {loading && notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
          <p className="text-sm text-muted-foreground">Loading your notifications from server...</p>
        </div>
      ) : error && notifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center rounded-2xl border border-rose-500/30 bg-card p-6 space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <div>
            <h3 className="font-semibold text-foreground">Failed to Load Notifications</h3>
            <p className="text-xs text-muted-foreground mt-1 max-w-sm">{error}</p>
          </div>
          <button
            onClick={() => fetchNotifications(false)}
            className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : filteredNotifications.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border bg-card/40 p-8 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <BellOff className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-semibold">No notifications found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm">
              {filter === 'unread'
                ? "You're all caught up! No unread notifications right now."
                : searchQuery
                ? 'No notifications match your search query.'
                : 'Budget thresholds and spending alerts will appear here as you log transactions.'}
            </p>
          </div>
          {(filter !== 'all' || searchQuery) && (
            <button
              onClick={() => {
                setFilter('all')
                setSearchQuery('')
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false}>
            {filteredNotifications.map((notification) => {
              const hasBudget = Boolean(notification.metadata?.budget_id || notification.metadata?.spent !== undefined)
              const hasTx = Boolean(notification.metadata?.transaction_id || notification.metadata?.amount !== undefined)

              return (
                <motion.div
                  key={notification.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -16 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => !notification.is_read && markAsRead(notification.id)}
                  className={`group relative p-4 rounded-2xl border transition-all ${
                    notification.is_read
                      ? 'bg-card border-border/60 hover:border-border hover:bg-muted/20 opacity-80'
                      : 'bg-card border-primary/40 shadow-sm hover:border-primary/60'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Icon */}
                    {getNotificationIcon(notification.type)}

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-8">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h4
                            className={`text-sm tracking-tight ${
                              notification.is_read ? 'font-medium text-foreground' : 'font-bold text-foreground'
                            }`}
                          >
                            {notification.title}
                          </h4>
                          {!notification.is_read && (
                            <span className="w-2 h-2 rounded-full bg-primary flex-shrink-0 animate-pulse" />
                          )}
                        </div>

                        <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                          {formatRelativeTime(notification.created_at)}
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                        {notification.message}
                      </p>

                      {/* Context Metadata Cards */}
                      {notification.metadata && (
                        <div className="mt-3 pt-2.5 border-t border-border/40 flex flex-wrap items-center gap-2 text-xs">
                          {/* Budget Context */}
                          {hasBudget && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {notification.metadata.category && (
                                <span className="px-2 py-0.5 rounded-md bg-muted/60 text-foreground font-medium text-[11px] flex items-center gap-1">
                                  <span>🏷️</span> {notification.metadata.category}
                                </span>
                              )}
                              {notification.metadata.spent !== undefined && notification.metadata.limit !== undefined && (
                                <span className="text-[11px] text-muted-foreground">
                                  {formatCurrency(notification.metadata.spent, currency)} / {formatCurrency(notification.metadata.limit, currency)}
                                </span>
                              )}
                              {notification.metadata.percentage !== undefined && (
                                <span
                                  className={`text-[11px] font-bold ${
                                    notification.metadata.percentage >= 100
                                      ? 'text-red-500'
                                      : 'text-amber-500'
                                  }`}
                                >
                                  ({notification.metadata.percentage}%)
                                </span>
                              )}
                              <Link
                                href="/budgets"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline ml-1"
                              >
                                <Wallet className="w-3 h-3" />
                                <span>View Budget</span>
                              </Link>
                            </div>
                          )}

                          {/* Transaction Context */}
                          {hasTx && !hasBudget && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {notification.metadata.amount !== undefined && (
                                <span className="font-semibold text-foreground text-[11px]">
                                  {formatCurrency(notification.metadata.amount, currency)}
                                </span>
                              )}
                              {notification.metadata.category && (
                                <span className="px-2 py-0.5 rounded-md bg-muted/60 text-foreground text-[11px]">
                                  {notification.metadata.category}
                                </span>
                              )}
                              <Link
                                href="/transactions"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline ml-1"
                              >
                                <Receipt className="w-3 h-3" />
                                <span>View Transactions</span>
                              </Link>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Timestamp tooltip / details subline */}
                      <p className="text-[10px] text-muted-foreground/60 mt-2">
                        {formatDate(notification.created_at)}
                      </p>
                    </div>
                  </div>

                  {/* Dismiss / Delete Button (Top Right) */}
                  <button
                    onClick={(e) => dismissNotification(notification.id, e)}
                    disabled={actionInProgress === notification.id}
                    className="absolute top-4 right-3 p-1.5 text-muted-foreground/60 hover:text-red-500 rounded-lg hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                    title="Dismiss notification"
                  >
                    {actionInProgress === notification.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <X className="w-3.5 h-3.5" />
                    )}
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Notification Preferences Modal */}
      {showPreferences && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Notification Preferences</h2>
                <p className="text-xs text-muted-foreground mt-0.5">Control which notifications trigger alerts</p>
              </div>
              <button
                onClick={() => setShowPreferences(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-semibold">Budget Warning Alerts</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Alerts when nearing or crossing budget limits</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.budget_alerts}
                  onChange={(e) =>
                    setPreferences({ ...preferences, budget_alerts: e.target.checked })
                  }
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-semibold">Push Notifications</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Instant alerts on connected mobile devices</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.push_notifications}
                  onChange={(e) =>
                    setPreferences({ ...preferences, push_notifications: e.target.checked })
                  }
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20 cursor-pointer hover:bg-muted/30 transition-colors">
                <div>
                  <div className="text-sm font-semibold">Email Digest Notifications</div>
                  <div className="text-xs text-muted-foreground mt-0.5">Weekly summaries and unusual expense digests</div>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.email_notifications}
                  onChange={(e) =>
                    setPreferences({ ...preferences, email_notifications: e.target.checked })
                  }
                  className="w-4 h-4 accent-primary rounded cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                type="button"
                onClick={() => setShowPreferences(false)}
                className="px-4 py-2 text-sm font-medium rounded-xl border border-border hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={savePreferences}
                disabled={savingPrefs}
                className="flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
              >
                {savingPrefs && <Loader2 className="w-4 h-4 animate-spin" />}
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
