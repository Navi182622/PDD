'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency } from '@/lib/formatters'
import { motion, AnimatePresence } from 'framer-motion'
import { Target, Plus, Loader2, X, Edit2, Trash2, CheckCircle2, Calendar } from 'lucide-react'
import { toast } from 'sonner'

interface Goal {
  id: string
  name: string
  description?: string
  target_amount: number
  current_amount: number
  deadline?: string
  category: string
  icon: string
  color: string
  is_completed: boolean
  created_at: string
}

const GOAL_ICONS = ['🎯', '🏠', '✈️', '🚗', '💻', '📱', '💍', '🎓', '💰', '🏖️', '🏋️', '📚']
const GOAL_COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#f59e0b', '#10b981', '#3b82f6', '#06b6d4']

export default function GoalsPage() {
  const { currency } = useAuth()
  const [goals, setGoals] = useState<Goal[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    name: '',
    description: '',
    target_amount: '',
    current_amount: '',
    deadline: '',
    icon: '🎯',
    color: '#6366f1',
  })

  useEffect(() => {
    fetchGoals()
  }, [])

  const fetchGoals = async () => {
    try {
      setLoading(true)
      const res = await apiFetch<{ success: boolean; data: Goal[] }>('/goals')
      if (res.success) setGoals(res.data || [])
    } catch (err: any) {
      toast.error(err.message || 'Failed to load goals')
    } finally {
      setLoading(false)
    }
  }

  const openCreate = () => {
    setEditingGoal(null)
    setForm({ name: '', description: '', target_amount: '', current_amount: '', deadline: '', icon: '🎯', color: '#6366f1' })
    setShowModal(true)
  }

  const openEdit = (goal: Goal) => {
    setEditingGoal(goal)
    setForm({
      name: goal.name,
      description: goal.description || '',
      target_amount: String(goal.target_amount),
      current_amount: String(goal.current_amount),
      deadline: goal.deadline || '',
      icon: goal.icon || '🎯',
      color: goal.color || '#6366f1',
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name || !form.target_amount) {
      toast.error('Name and target amount are required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        description: form.description || null,
        target_amount: parseFloat(form.target_amount),
        current_amount: parseFloat(form.current_amount || '0'),
        deadline: form.deadline || null,
        icon: form.icon,
        color: form.color,
      }

      if (editingGoal) {
        await apiFetch(`/goals/${editingGoal.id}`, { method: 'PUT', body: JSON.stringify(payload) })
        toast.success('Goal updated!')
      } else {
        await apiFetch('/goals', { method: 'POST', body: JSON.stringify(payload) })
        toast.success('Goal created!')
      }
      setShowModal(false)
      fetchGoals()
    } catch (err: any) {
      toast.error(err.message || 'Failed to save goal')
    } finally {
      setSaving(false)
    }
  }

  const deleteGoal = async (id: string) => {
    if (!confirm('Delete this goal?')) return
    setDeletingId(id)
    try {
      await apiFetch(`/goals/${id}`, { method: 'DELETE' })
      toast.success('Goal deleted')
      setGoals(prev => prev.filter(g => g.id !== id))
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete goal')
    } finally {
      setDeletingId(null)
    }
  }

  const markComplete = async (goal: Goal) => {
    try {
      await apiFetch(`/goals/${goal.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_completed: !goal.is_completed })
      })
      toast.success(goal.is_completed ? 'Goal reopened' : 'Goal marked complete! 🎉')
      fetchGoals()
    } catch (err: any) {
      toast.error(err.message)
    }
  }

  const activeGoals = goals.filter(g => !g.is_completed)
  const completedGoals = goals.filter(g => g.is_completed)

  const getProgress = (goal: Goal) => {
    if (goal.target_amount <= 0) return 0
    return Math.min(Math.round((goal.current_amount / goal.target_amount) * 100), 100)
  }

  const getDaysLeft = (deadline?: string) => {
    if (!deadline) return null
    const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    return days
  }

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Financial Goals</h1>
          <p className="text-muted-foreground mt-1">Track progress toward your financial milestones</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all shadow-md cursor-pointer"
        >
          <Plus size={18} /> New Goal
        </button>
      </div>

      {/* Summary */}
      {goals.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Goals', value: String(goals.length), color: 'bg-blue-500/10 text-blue-600' },
            { label: 'Active', value: String(activeGoals.length), color: 'bg-amber-500/10 text-amber-600' },
            { label: 'Completed', value: String(completedGoals.length), color: 'bg-emerald-500/10 text-emerald-600' },
            {
              label: 'Total Saved',
              value: formatCurrency(goals.reduce((s, g) => s + g.current_amount, 0), currency),
              color: 'bg-purple-500/10 text-purple-600'
            },
          ].map((stat) => (
            <div key={stat.label} className={`p-4 rounded-xl ${stat.color} border border-current/10`}>
              <p className="text-2xl font-bold">{stat.value}</p>
              <p className="text-xs mt-1 opacity-80">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="p-4 bg-primary/10 rounded-full mb-4">
            <Target className="w-10 h-10 text-primary" />
          </div>
          <h3 className="text-xl font-semibold text-foreground mb-2">No Goals Yet</h3>
          <p className="text-muted-foreground mb-6 max-w-sm">Set a financial goal to start tracking your progress toward milestones like saving for a house, vacation, or emergency fund.</p>
          <button onClick={openCreate} className="px-6 py-3 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-all cursor-pointer">
            Create Your First Goal
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Active Goals */}
          {activeGoals.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-foreground mb-4">Active Goals ({activeGoals.length})</h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {activeGoals.map((goal) => {
                  const progress = getProgress(goal)
                  const daysLeft = getDaysLeft(goal.deadline)
                  return (
                    <motion.div
                      key={goal.id}
                      layout
                      whileHover={{ y: -2 }}
                      className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{goal.icon}</span>
                          <div>
                            <h3 className="font-semibold text-foreground">{goal.name}</h3>
                            {goal.description && <p className="text-xs text-muted-foreground mt-0.5">{goal.description}</p>}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => openEdit(goal)} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
                            <Edit2 size={14} />
                          </button>
                          <button onClick={() => deleteGoal(goal.id)} disabled={deletingId === goal.id} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer">
                            {deletingId === goal.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                          </button>
                        </div>
                      </div>

                      {/* Progress */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-muted-foreground">Progress</span>
                          <span className="font-semibold">{progress}%</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2.5">
                          <motion.div
                            className="h-2.5 rounded-full"
                            style={{ backgroundColor: goal.color || '#6366f1' }}
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 1, ease: 'easeOut' }}
                          />
                        </div>
                        <div className="flex justify-between text-xs mt-1.5 text-muted-foreground">
                          <span>{formatCurrency(goal.current_amount, currency)}</span>
                          <span>{formatCurrency(goal.target_amount, currency)}</span>
                        </div>
                      </div>

                      {/* Deadline + Actions */}
                      <div className="flex justify-between items-center pt-2 border-t border-border/50">
                        {goal.deadline ? (
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Calendar size={12} />
                            {daysLeft !== null && daysLeft > 0 ? (
                              <span>{daysLeft} days left</span>
                            ) : daysLeft !== null && daysLeft <= 0 ? (
                              <span className="text-rose-500">Overdue</span>
                            ) : null}
                          </div>
                        ) : <div />}
                        <button
                          onClick={() => markComplete(goal)}
                          className="text-xs text-emerald-600 hover:text-emerald-700 font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 size={13} /> Mark Complete
                        </button>
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </section>
          )}

          {/* Completed Goals */}
          {completedGoals.length > 0 && (
            <section>
              <h2 className="text-lg font-semibold text-foreground mb-4">Completed Goals 🎉 ({completedGoals.length})</h2>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {completedGoals.map((goal) => (
                  <motion.div key={goal.id} layout className="p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 shadow-sm opacity-80 space-y-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{goal.icon}</span>
                        <div>
                          <h3 className="font-semibold text-foreground line-through">{goal.name}</h3>
                          <span className="text-xs text-emerald-600 font-medium">✓ Completed</span>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => markComplete(goal)} className="text-xs text-muted-foreground hover:text-foreground cursor-pointer">Reopen</button>
                        <button onClick={() => deleteGoal(goal.id)} className="p-1.5 rounded-lg hover:bg-rose-500/10 text-muted-foreground hover:text-rose-500 transition-colors cursor-pointer">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-foreground">{formatCurrency(goal.target_amount, currency)}</p>
                  </motion.div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold">{editingGoal ? 'Edit Goal' : 'New Goal'}</h2>
                <button onClick={() => setShowModal(false)} className="p-1.5 hover:bg-muted rounded-lg cursor-pointer"><X size={18} /></button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Goal Name *</label>
                  <input
                    value={form.name}
                    onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Emergency Fund, New Laptop"
                    required
                    className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Target Amount *</label>
                    <input
                      type="number"
                      min="1"
                      step="any"
                      value={form.target_amount}
                      onChange={e => setForm(p => ({ ...p, target_amount: e.target.value }))}
                      placeholder="50000"
                      required
                      className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Current Savings</label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={form.current_amount}
                      onChange={e => setForm(p => ({ ...p, current_amount: e.target.value }))}
                      placeholder="0"
                      className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Deadline (optional)</label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={e => setForm(p => ({ ...p, deadline: e.target.value }))}
                    className="w-full px-4 h-11 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none cursor-pointer"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Icon</label>
                  <div className="flex flex-wrap gap-2">
                    {GOAL_ICONS.map(icon => (
                      <button
                        key={icon}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, icon }))}
                        className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center border-2 transition-all cursor-pointer ${form.icon === icon ? 'border-primary bg-primary/10' : 'border-border hover:bg-muted'}`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block">Color</label>
                  <div className="flex gap-2 flex-wrap">
                    {GOAL_COLORS.map(color => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setForm(p => ({ ...p, color }))}
                        className={`w-8 h-8 rounded-full border-2 transition-all cursor-pointer ${form.color === color ? 'border-foreground scale-110' : 'border-transparent'}`}
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors cursor-pointer">
                    Cancel
                  </button>
                  <button type="submit" disabled={saving} className="flex-1 py-2.5 bg-primary text-primary-foreground rounded-xl text-sm font-medium hover:bg-primary/90 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2">
                    {saving ? <><Loader2 size={14} className="animate-spin" /> Saving...</> : (editingGoal ? 'Update Goal' : 'Create Goal')}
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
