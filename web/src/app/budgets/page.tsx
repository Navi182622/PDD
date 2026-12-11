'use client'

import { useEffect, useState, useMemo } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency } from '@/lib/formatters'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Wallet,
  Plus,
  Loader2,
  X,
  Edit2,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Calendar,
  ChevronLeft,
  ChevronRight,
  PieChart
} from 'lucide-react'
import { toast } from 'sonner'

interface Category {
  id: string
  name: string
  icon?: string
  color?: string
  type: string
}

interface Budget {
  id: string
  user_id: string
  category_id: string | null
  amount: number
  month: number
  year: number
  created_at?: string
  categories?: {
    id: string
    name: string
    icon?: string
    color?: string
  } | null
}

interface Transaction {
  id: string
  category_id: string | null
  amount: number
  type: 'income' | 'expense'
  date: string
  categories?: {
    id: string
    name: string
  } | null
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export default function BudgetsPage() {
  const { currency, user } = useAuth()
  const today = new Date()
  const [selectedMonth, setSelectedMonth] = useState<number>(today.getMonth() + 1)
  const [selectedYear, setSelectedYear] = useState<number>(today.getFullYear())

  const [budgets, setBudgets] = useState<Budget[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  // Modal State
  const [showModal, setShowModal] = useState(false)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  const [form, setForm] = useState({
    category_id: '',
    amount: '',
  })

  useEffect(() => {
    loadData()
  }, [])

  useRealtime({
    table: 'budgets',
    userId: user?.id,
    onDataChange: () => {
      loadData()
    },
  })

  useRealtime({
    table: 'transactions',
    userId: user?.id,
    onDataChange: () => {
      loadData()
    },
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [budgetsRes, categoriesRes, txRes] = await Promise.all([
        apiFetch<{ success: boolean; data: Budget[] }>('/budgets'),
        apiFetch<{ success: boolean; data: Category[] }>('/categories'),
        apiFetch<{ success: boolean; data: Transaction[] }>('/transactions'),
      ])

      if (budgetsRes.success) setBudgets(budgetsRes.data || [])
      if (categoriesRes.success) setCategories(categoriesRes.data || [])
      if (txRes.success) setTransactions(txRes.data || [])
    } catch (err: any) {
      toast.error(err.message || 'Failed to load budget data')
    } finally {
      setLoading(false)
    }
  }

  // Filter budgets for the chosen month and year
  const currentBudgets = useMemo(() => {
    return budgets.filter(
      (b) => Number(b.month) === selectedMonth && Number(b.year) === selectedYear
    )
  }, [budgets, selectedMonth, selectedYear])

  // Compute spending per category for selected month/year
  const categorySpending = useMemo(() => {
    const map: Record<string, number> = {}
    let totalExpense = 0

    transactions.forEach((tx) => {
      if (tx.type !== 'expense') return
      const txDate = new Date(tx.date)
      if (
        txDate.getMonth() + 1 === selectedMonth &&
        txDate.getFullYear() === selectedYear
      ) {
        const amt = Number(tx.amount) || 0
        totalExpense += amt
        if (tx.category_id) {
          map[tx.category_id] = (map[tx.category_id] || 0) + amt
        }
      }
    })

    return { perCategory: map, totalExpense }
  }, [transactions, selectedMonth, selectedYear])

  // Overview stats
  const totalBudgeted = useMemo(() => {
    return currentBudgets.reduce((sum, b) => sum + Number(b.amount || 0), 0)
  }, [currentBudgets])

  const totalSpent = categorySpending.totalExpense
  const totalRemaining = Math.max(0, totalBudgeted - totalSpent)
  const overallPercentage = totalBudgeted > 0 ? Math.round((totalSpent / totalBudgeted) * 100) : 0

  const handlePrevMonth = () => {
    if (selectedMonth === 1) {
      setSelectedMonth(12)
      setSelectedYear((y) => y - 1)
    } else {
      setSelectedMonth((m) => m - 1)
    }
  }

  const handleNextMonth = () => {
    if (selectedMonth === 12) {
      setSelectedMonth(1)
      setSelectedYear((y) => y + 1)
    } else {
      setSelectedMonth((m) => m + 1)
    }
  }

  const openCreateModal = () => {
    setEditingBudget(null)
    setForm({
      category_id: categories.length > 0 ? categories[0].id : '',
      amount: '',
    })
    setShowModal(true)
  }

  const openEditModal = (budget: Budget) => {
    setEditingBudget(budget)
    setForm({
      category_id: budget.category_id || '',
      amount: String(budget.amount),
    })
    setShowModal(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const amt = parseFloat(form.amount)
    if (isNaN(amt) || amt <= 0) {
      toast.error('Please enter a valid positive budget amount')
      return
    }

    setSaving(true)
    try {
      const payload = {
        category_id: form.category_id || null,
        amount: amt,
        month: selectedMonth,
        year: selectedYear,
      }

      if (editingBudget) {
        const res = await apiFetch<{ success: boolean; data: Budget }>(`/budgets/${editingBudget.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        })
        if (res.success) {
          toast.success('Budget updated successfully')
          setBudgets((prev) =>
            prev.map((b) => (b.id === editingBudget.id ? res.data : b))
          )
          setShowModal(false)
        }
      } else {
        const res = await apiFetch<{ success: boolean; data: Budget }>('/budgets', {
          method: 'POST',
          body: JSON.stringify(payload),
        })
        if (res.success) {
          toast.success('Budget created successfully')
          setBudgets((prev) => [res.data, ...prev])
          setShowModal(false)
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save budget')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this budget?')) return
    setDeletingId(id)
    try {
      await apiFetch(`/budgets/${id}`, { method: 'DELETE' })
      toast.success('Budget deleted')
      setBudgets((prev) => prev.filter((b) => b.id !== id))
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete budget')
    } finally {
      setDeletingId(null)
    }
  }

  const getProgressColor = (percent: number) => {
    if (percent >= 100) return 'bg-red-500'
    if (percent >= 90) return 'bg-orange-500'
    if (percent >= 70) return 'bg-amber-500'
    return 'bg-emerald-500'
  }

  const getTextColor = (percent: number) => {
    if (percent >= 100) return 'text-red-500'
    if (percent >= 90) return 'text-orange-500'
    if (percent >= 70) return 'text-amber-500'
    return 'text-emerald-500'
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Budgets</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Set category spending limits and monitor your progress in real time
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Month Navigator */}
          <div className="flex items-center gap-1 bg-card border border-border rounded-xl p-1 shadow-sm">
            <button
              onClick={handlePrevMonth}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-semibold px-2 min-w-[110px] text-center">
              {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
            </span>
            <button
              onClick={handleNextMonth}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
              aria-label="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add Budget</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">Total Budget</p>
          <p className="text-xl md:text-2xl font-bold mt-1 tracking-tight">
            {formatCurrency(totalBudgeted, currency)}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {currentBudgets.length} active budget{currentBudgets.length === 1 ? '' : 's'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">Total Spent</p>
          <p className="text-xl md:text-2xl font-bold mt-1 tracking-tight text-foreground">
            {formatCurrency(totalSpent, currency)}
          </p>
          <div className="flex items-center gap-1 text-xs text-muted-foreground mt-2">
            <span>In {MONTH_NAMES[selectedMonth - 1]}</span>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">Remaining</p>
          <p
            className={`text-xl md:text-2xl font-bold mt-1 tracking-tight ${
              totalSpent > totalBudgeted && totalBudgeted > 0 ? 'text-red-500' : 'text-emerald-500'
            }`}
          >
            {totalBudgeted === 0
              ? '—'
              : totalSpent > totalBudgeted
              ? `-${formatCurrency(totalSpent - totalBudgeted, currency)}`
              : formatCurrency(totalRemaining, currency)}
          </p>
          <p className="text-xs text-muted-foreground mt-2">
            {totalSpent > totalBudgeted && totalBudgeted > 0 ? 'Over budget limit' : 'Under budget limit'}
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">Overall Usage</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className={`text-xl md:text-2xl font-bold tracking-tight ${getTextColor(overallPercentage)}`}>
              {overallPercentage}%
            </p>
            <span className="text-xs text-muted-foreground">of budget</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${getProgressColor(overallPercentage)}`}
              style={{ width: `${Math.min(overallPercentage, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Budgets Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
          <p className="text-sm text-muted-foreground">Loading your budgets...</p>
        </div>
      ) : currentBudgets.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border bg-card/40 p-8 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground">
            <Wallet className="w-7 h-7 text-primary/70" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">No budgets set for this month</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md">
              Create category budgets to keep your expenses under control and receive proactive warnings before overspending.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Create a Budget</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <AnimatePresence>
            {currentBudgets.map((budget) => {
              const category = categories.find((c) => c.id === budget.category_id) || budget.categories
              const spent = budget.category_id
                ? categorySpending.perCategory[budget.category_id] || 0
                : categorySpending.totalExpense
              const limit = Number(budget.amount) || 0
              const percent = limit > 0 ? Math.round((spent / limit) * 100) : 0
              const remaining = Math.max(0, limit - spent)
              const isOver = spent > limit

              return (
                <motion.div
                  key={budget.id}
                  layout
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.2 }}
                  className="group relative p-5 rounded-2xl bg-card border border-border shadow-sm hover:shadow-md hover:border-primary/40 transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Top row: Category info & actions */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shadow-sm"
                          style={{
                            backgroundColor: category?.color ? `${category.color}20` : 'rgba(99, 102, 241, 0.15)',
                            color: category?.color || '#6366f1',
                          }}
                        >
                          {category?.icon || '🏷️'}
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground text-sm tracking-tight">
                            {category?.name || 'All Categories'}
                          </h3>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(budget)}
                          className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
                          title="Edit budget"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(budget.id)}
                          disabled={deletingId === budget.id}
                          className="p-1.5 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors disabled:opacity-50"
                          title="Delete budget"
                        >
                          {deletingId === budget.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Numbers: Spent vs Limit */}
                    <div className="mt-5 flex items-baseline justify-between">
                      <div>
                        <span className="text-xs text-muted-foreground">Spent</span>
                        <p className="text-lg font-bold text-foreground">
                          {formatCurrency(spent, currency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-muted-foreground">Limit</span>
                        <p className="text-lg font-bold text-muted-foreground">
                          {formatCurrency(limit, currency)}
                        </p>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3">
                      <div className="w-full bg-muted rounded-full h-2.5 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.min(percent, 100)}%` }}
                          transition={{ duration: 0.6, ease: 'easeOut' }}
                          className={`h-full rounded-full ${getProgressColor(percent)}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Status / Remaining */}
                  <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-between text-xs">
                    {isOver ? (
                      <div className="flex items-center gap-1.5 text-red-500 font-medium">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Over by {formatCurrency(spent - limit, currency)}</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        <span>{formatCurrency(remaining, currency)} remaining</span>
                      </div>
                    )}
                    <span className={`font-semibold ${getTextColor(percent)}`}>
                      {percent}%
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      {/* Add / Edit Budget Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editingBudget ? 'Edit Budget' : 'Create Budget'}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-muted-foreground hover:text-foreground rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Category picker */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Category
                </label>
                <select
                  value={form.category_id}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                >
                  <option value="">All Categories (Overall Budget)</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon || '🏷️'} {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount input */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Monthly Limit Amount
                </label>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    min="1"
                    placeholder="e.g. 500"
                    value={form.amount}
                    onChange={(e) => setForm({ ...form, amount: e.target.value })}
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
                  />
                </div>
              </div>

              {/* Period display */}
              <div className="p-3 rounded-xl bg-muted/30 border border-border/60 text-xs text-muted-foreground flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                <span>
                  Budget for <strong>{MONTH_NAMES[selectedMonth - 1]} {selectedYear}</strong>
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-border hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-sm disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingBudget ? 'Save Changes' : 'Create Budget'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
