'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, formatRelativeTime, getCurrencySymbol } from '@/lib/formatters'
import { Loader2, TrendingUp, TrendingDown, Wallet, Target, Receipt, Sparkles, List, Plus, X } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts'
import { toast } from 'sonner'

interface Category {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
}

interface Transaction {
  id: string
  amount: number
  description: string
  merchant: string | null
  type: 'income' | 'expense'
  transaction_date: string
  category: { name: string, icon: string }
}

interface DashboardData {
  totalBalance: number
  monthlyIncome: number
  monthlyExpense: number
  totalBudget: number
  activeBudgetsCount: number
  budgetProgress: number
  savings: number
  recentTransactions: Transaction[]
}

export default function Home() {
  const { currency, user } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [aiInsights, setAiInsights] = useState<{ id: string, title: string, message: string }[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Budget Modal states
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false)
  const [budgetAmount, setBudgetAmount] = useState('')
  const [budgetCategoryId, setBudgetCategoryId] = useState('')
  const [savingBudget, setSavingBudget] = useState(false)

  const fetchDashboardData = async () => {
    try {
      const response = await apiFetch<{ success: boolean, data: DashboardData }>('/dashboard')
      if (response.success) {
        setData(response.data)
      }

      const aiRes = await apiFetch<{ success: boolean, data: any[] }>('/ai/insights')
      if (aiRes.success && aiRes.data) {
        setAiInsights(aiRes.data)
      }

      const catRes = await apiFetch<{ success: boolean, data: Category[] }>('/categories')
      if (catRes.success && catRes.data) {
        const expenseCats = catRes.data.filter(c => c.type === 'expense')
        setCategories(expenseCats)
        if (expenseCats.length > 0 && !budgetCategoryId) {
          setBudgetCategoryId(expenseCats[0].id)
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  useRealtime({
    table: 'transactions',
    userId: user?.id,
    onDataChange: () => {
      fetchDashboardData()
    },
  })

  useRealtime({
    table: 'budgets',
    userId: user?.id,
    onDataChange: () => {
      fetchDashboardData()
    },
  })

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!budgetAmount || Number(budgetAmount) <= 0) {
      toast.error('Please enter a valid budget amount')
      return
    }

    setSavingBudget(true)
    try {
      const now = new Date()
      const payload = {
        category_id: budgetCategoryId || null,
        amount: parseFloat(budgetAmount),
        month: now.getMonth() + 1,
        year: now.getFullYear()
      }

      const response = await apiFetch<{ success: boolean }>('/budgets', {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      if (response.success) {
        toast.success('Budget updated successfully!')
        setIsBudgetModalOpen(false)
        setBudgetAmount('')
        fetchDashboardData()
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save budget')
    } finally {
      setSavingBudget(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 md:p-10 max-w-xl mx-auto text-center space-y-4">
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-foreground">Authentication Required</h2>
          <p className="text-sm text-muted-foreground">{error}</p>
          <a
            href="/login"
            className="inline-flex items-center justify-center px-6 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all shadow-sm"
          >
            Sign In to Continue
          </a>
        </div>
      </div>
    )
  }

  // Income vs Expense Mini Chart
  const chartData = [
    { name: 'Income', value: data?.monthlyIncome || 0, color: '#10b981' },
    { name: 'Expense', value: data?.monthlyExpense || 0, color: '#f43f5e' }
  ]

  const totalBudget = data?.totalBudget || 0
  const budgetProgress = totalBudget > 0 ? Math.min(Math.round(((data?.monthlyExpense || 0) / totalBudget) * 100), 100) : 0

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {(() => {
              const hour = new Date().getHours()
              if (hour < 12) return 'Good Morning ☀️'
              if (hour < 17) return 'Good Afternoon 🌤️'
              return 'Good Evening 🌙'
            })()}
          </h1>
          <p className="text-muted-foreground mt-1">Here's your financial overview for this month.</p>
        </div>
      </header>

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div whileHover={{ y: -4 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Total Balance</h3>
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.totalBalance || 0, currency)}</p>
            </div>
            <div className="p-3 bg-primary/10 rounded-xl text-primary">
              <Wallet size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -4 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Monthly Income</h3>
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.monthlyIncome || 0, currency)}</p>
            </div>
            <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500">
              <TrendingUp size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -4 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Monthly Expense</h3>
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.monthlyExpense || 0, currency)}</p>
            </div>
            <div className="p-3 bg-rose-500/10 rounded-xl text-rose-500">
              <TrendingDown size={24} />
            </div>
          </div>
        </motion.div>

        <motion.div whileHover={{ y: -4 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Active Budgets</h3>
              <p className="text-3xl font-bold mt-2 text-foreground">{data?.activeBudgetsCount || 0}</p>
            </div>
            <div className="p-3 bg-blue-500/10 rounded-xl text-blue-500">
              <Target size={24} />
            </div>
          </div>
        </motion.div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column (2 spans) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Budget Progress & Mini Chart */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg text-foreground">Budget Progress</h3>
                <button
                  type="button"
                  onClick={() => setIsBudgetModalOpen(true)}
                  className="flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 bg-primary/10 hover:bg-primary/20 px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus size={14} /> Set Budget
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-muted-foreground">Monthly Spending</span>
                    <span className="font-semibold">{formatCurrency(data?.monthlyExpense || 0, currency)} / {totalBudget > 0 ? formatCurrency(totalBudget, currency) : 'No budget set'}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2.5">
                    <div 
                      className={`h-2.5 rounded-full transition-all duration-1000 ${budgetProgress > 90 ? 'bg-rose-500' : budgetProgress > 70 ? 'bg-amber-500' : 'bg-primary'}`}
                      style={{ width: `${totalBudget > 0 ? budgetProgress : 0}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {totalBudget > 0 
                      ? `${budgetProgress}% of your monthly budget used.`
                      : 'Set a budget to track your spending progress.'
                    }
                  </p>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col">
              <h3 className="font-semibold text-lg text-foreground mb-2">Income vs Expense</h3>
              <div className="flex-1 flex items-center justify-center min-h-[150px]">
                {(data?.monthlyIncome === 0 && data?.monthlyExpense === 0) ? (
                  <span className="text-sm text-muted-foreground">No data this month</span>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={40}
                        outerRadius={60}
                        paddingAngle={5}
                        dataKey="value"
                        stroke="none"
                      >
                        {chartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <RechartsTooltip formatter={(value: any) => formatCurrency(Number(value || 0), currency)} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* AI Insights & Quick Action */}
          <div className="grid gap-6 md:grid-cols-2">
            <div className="p-6 rounded-2xl bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/20 shadow-sm relative overflow-hidden">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-purple-500" />
                <h3 className="font-semibold text-lg text-purple-700 dark:text-purple-400">
                  {aiInsights.length > 0 ? aiInsights[0].title : 'AI Insights'}
                </h3>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed relative z-10">
                {aiInsights.length > 0
                  ? aiInsights[0].message
                  : "You've spent 40% of your budget on Food & Dining this month. Consider reducing takeout to boost savings!"}
              </p>
              <div className="absolute -right-4 -bottom-4 text-purple-500/5 rotate-12">
                <Sparkles size={100} />
              </div>
            </div>

            <a href="/add" className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-center items-center text-center group cursor-pointer hover:bg-muted/30 transition-colors">
              <div className="p-3 rounded-full bg-primary/10 text-primary mb-3 group-hover:scale-110 transition-transform">
                <Receipt className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-foreground">Scan Receipt (OCR)</h4>
              <p className="text-xs text-muted-foreground mt-1 px-4">
                Upload image to auto-extract amount & merchant
              </p>
            </a>
          </div>
        </div>

        {/* Right Column (1 span) */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm h-fit">
          <h3 className="font-semibold text-lg text-foreground mb-6">Recent Transactions</h3>
          
          {data?.recentTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <List size={32} className="mb-2 opacity-50" />
              <p className="text-sm">No recent transactions</p>
            </div>
          ) : (
            <div className="space-y-4">
              {data?.recentTransactions.map((tx) => (
                <div key={tx.id} className="flex justify-between items-center pb-4 border-b border-border/50 last:border-0 last:pb-0">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-lg shadow-sm border border-border/50">
                      {tx.category?.icon || '💰'}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-foreground line-clamp-1">{tx.merchant || tx.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{formatRelativeTime(tx.transaction_date)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`font-semibold text-sm ${tx.type === 'income' ? 'text-emerald-500' : 'text-foreground'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Budget Allocation Modal */}
      <AnimatePresence>
        {isBudgetModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-5"
            >
              <div className="flex justify-between items-center border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 bg-primary/10 text-primary rounded-lg">
                    <Target size={20} />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">Set Monthly Budget</h3>
                </div>
                <button
                  onClick={() => setIsBudgetModalOpen(false)}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveBudget} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block text-foreground">Category</label>
                  <select
                    value={budgetCategoryId}
                    onChange={(e) => setBudgetCategoryId(e.target.value)}
                    className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm cursor-pointer"
                  >
                    <option value="">Overall Monthly Budget (All Categories)</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.icon} {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-1.5 block text-foreground">Budget Limit Amount</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">{getCurrencySymbol(currency)}</span>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      value={budgetAmount}
                      onChange={(e) => setBudgetAmount(e.target.value)}
                      placeholder="e.g. 500"
                      required
                      className="w-full pl-8 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-base font-semibold"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsBudgetModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-border text-muted-foreground hover:bg-muted text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingBudget}
                    className="px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingBudget ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                    ) : (
                      'Save Budget'
                    )}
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
