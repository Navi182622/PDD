'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency } from '@/lib/formatters'
import { motion, AnimatePresence } from 'framer-motion'
import { CreditCard, Plus, Loader2, X, Edit2, Trash2, Calendar, Tag } from 'lucide-react'
import { toast } from 'sonner'

interface Subscription {
  id: string
  name: string
  amount: number
  billing_cycle: 'weekly' | 'monthly' | 'quarterly' | 'yearly'
  next_billing_date: string
  category: string
  description?: string
  is_active: boolean
  auto_renew: boolean
}

interface Summary {
  monthly_total: number
  yearly_total: number
  active_count: number
}

const BILLING_LABELS: Record<string, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  yearly: 'Yearly',
}

const SUB_ICONS: Record<string, string> = {
  Entertainment: '🎬',
  Music: '🎵',
  Software: '💻',
  Gaming: '🎮',
  News: '📰',
  Health: '🏋️',
  Education: '📚',
  Shopping: '🛍️',
  Other: '📦',
}

function getDaysUntil(dateStr: string) {
  const days = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  return days
}

export default function SubscriptionsPage() {
  const { currency } = useAuth()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [summary, setSummary] = useState<Summary | null>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingSub, setEditingSub] = useState<Subscription | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    amount: '',
    billing_cycle: 'monthly',
    next_billing_date: '',
    category: 'Entertainment',
    description: '',
    auto_renew: true,
  })

  useEffect(() => { fetchData() }, [])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [subRes, sumRes] = await Promise.all([
        apiFetch<{ success: boolean; data: Subscription[] }>('/subscriptions'),
        apiFetch<{ success: boolean; data: Summary }>('/subscriptions/meta/summary'),
      ])
      if (subRes.success) setSubscriptions(subRes.data || [])
      if (sumRes.success) setSummary(sumRes.data)
    } catch (err: any) {
      toast.error(err.message || 'Failed to load subscriptions')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditingSub(null)
    const today = new Date()
    today.setMonth(today.getMonth() + 1)
    setForm({
      name: '', amount: '', billing_cycle: 'monthly',
      next_billing_date: today.toISOString().split('T')[0],
      category: 'Entertainment', description: '', auto_renew: true,
    })
    setShowModal(true)
  }

  const openEdit = (sub: Subscription) => {
    setEditingSub(sub)
    setForm({
      name: sub.name,
      amount: String(sub.amount),
      billing_cycle: sub.billing_cycle,
      next_billing_date: sub.next_billing_date,
      category: sub.category,
      description: sub.description || '',
      auto_renew: sub.auto_renew,
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.amount || !form.next_billing_date) {
      toast.error('Name, amount, and billing date are required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        amount: parseFloat(form.amount),
        billing_cycle: form.billing_cycle,
        next_billing_date: form.next_billing_date,
        category: form.category,
        description: form.description || null,
        auto_renew: form.auto_renew,
      }
      if (editingSub) {
        await apiFetch(`/subscriptions/${editingSub.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Subscription updated!')
      } else {
        await apiFetch('/subscriptions', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Subscription added!')
      }
      setShowModal(false)
      fetchData()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save subscription')
    } finally {
      setSaving(false)
    }
  }

  const deleteSub = async (id: string) => {
    if (!confirm('Delete this subscription?')) return
    setDeletingId(id)
    try {
      await apiFetch(`/subscriptions/${id}`, { method: 'DELETE' })
      toast.success('Subscription deleted')
      setSubscriptions(prev => prev.filter(s => s.id !== id))
      fetchData()
    } catch (err: any) {
      toast.error(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const upcoming = subscriptions.filter(s => s.is_active && getDaysUntil(s.next_billing_date) <= 7 && getDaysUntil(s.next_billing_date) >= 0)

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Subscriptions</h1>
          <p className="text-muted-foreground mt-1">Track your recurring expenses</p>
        </div>
        <button onClick={openCreate} className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all shadow-md cursor-pointer">
          <Plus size={18} /> Add Subscription
        </button>
      </div>

      {/* Summary Cards */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <p className="text-sm text-muted-foreground">Monthly Cost</p>
            <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(summary.monthly_total, currency)}</p>
          </div>
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <p className="text-sm text-muted-foreground">Yearly Cost</p>
            <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(summary.yearly_total, currency)}</p>
          </div>
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
            <p className="text-sm text-muted-foreground">Active Subscriptions</p>
            <p className="text-3xl font-bold mt-2 text-foreground">{summary.active_count}</p>
          </div>
        </div>
      )}

      {/* Upcoming Renewals Alert */}
      {upcoming.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
          <p className="text-sm font-semibold text-amber-700 dark:text-amber-400 mb-2">⚠️ Upcoming Renewals This Week</p>
          <div className="space-y-1">
            {upcoming.map(sub => (
              <p key={sub.id} className="text-sm text-foreground">
                <strong>{sub.name}</strong> — {formatCurrency(sub.amount, currency)} in {getDaysUntil(sub.next_billing_date)} day(s)
              </p>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : subscriptions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="p-4 bg-primary/10 rounded-full mb-4"><CreditCard className="w-10 h-10 text-primary" /></div>
          <h3 className="text-xl font-semibold mb-2">No Subscriptions</h3>
          <p className="text-muted-foreground mb-6 max-w-sm">Track your recurring subscriptions like Netflix, Spotify, or SaaS tools to see how much you spend monthly.</p>
          <button onClick={openCreate} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 cursor-pointer">
            Add First Subscription
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subscriptions.map(sub => {
            const daysLeft = getDaysUntil(sub.next_billing_date)
            const icon = SUB_ICONS[sub.category] || '📦'
            return (
              <motion.div key={sub.id} layout whileHover={{ y: -2 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-xl">{icon}</div>
                    <div>
                      <h3 className="font-semibold text-foreground">{sub.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Tag size={11} className="text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">{sub.category}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(sub)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground cursor-pointer"><Edit2 size={13} /></button>
                    <button onClick={() => deleteSub(sub.id)} disabled={deletingId === sub.id} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 cursor-pointer">
                      {deletingId === sub.id ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-2xl font-bold text-foreground">{formatCurrency(sub.amount, currency)}</p>
                    <p className="text-xs text-muted-foreground">{BILLING_LABELS[sub.billing_cycle]}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Calendar size={11} />
                      <span>
                        {daysLeft <= 0 ? 'Renewal today' : daysLeft === 1 ? 'Tomorrow' : `${daysLeft} days`}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">{new Date(sub.next_billing_date).toLocaleDateString()}</p>
                  </div>
                </div>

                {!sub.is_active && (
                  <div className="text-xs text-muted-foreground bg-muted/30 rounded-lg px-2 py-1 text-center">Paused</div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">{editingSub ? 'Edit Subscription' : 'Add Subscription'}</h2>
                <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-muted rounded-lg cursor-pointer"><X size={18} /></button>
              </div>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Name *</label>
                  <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Netflix, Spotify..." required className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Amount *</label>
                    <input type="number" min="0.01" step="0.01" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} placeholder="499" required className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none" />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Billing</label>
                    <select value={form.billing_cycle} onChange={e => setForm(p => ({ ...p, billing_cycle: e.target.value }))} className="w-full px-3 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer">
                      {Object.entries(BILLING_LABELS).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Next Billing Date *</label>
                  <input type="date" value={form.next_billing_date} onChange={e => setForm(p => ({ ...p, next_billing_date: e.target.value }))} required className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer" />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Category</label>
                  <select value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} className="w-full px-3 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer">
                    {Object.keys(SUB_ICONS).map(cat => <option key={cat} value={cat}>{SUB_ICONS[cat]} {cat}</option>)}
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <input type="checkbox" id="auto_renew" checked={form.auto_renew} onChange={e => setForm(p => ({ ...p, auto_renew: e.target.checked }))} className="w-4 h-4 cursor-pointer" />
                  <label htmlFor="auto_renew" className="text-sm font-medium cursor-pointer">Auto-renew enabled</label>
                </div>
                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted cursor-pointer">Cancel</button>
                  <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                    {saving ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : (editingSub ? 'Update' : 'Add')}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
