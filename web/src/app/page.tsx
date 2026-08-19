'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { formatCurrency, formatRelativeTime } from '@/lib/formatters'
import { Loader2, TrendingUp, TrendingDown, Wallet, Target, Receipt, Sparkles, List } from 'lucide-react'
import { motion } from 'framer-motion'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip } from 'recharts'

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
  activeBudgetsCount: number
  recentTransactions: Transaction[]
}

export default function Home() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await apiFetch<{ success: boolean, data: DashboardData }>('/dashboard')
        if (response.success) {
          setData(response.data)
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard data')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboard()
  }, [])

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 md:p-10">
        <div className="p-4 rounded-xl bg-red-500/10 text-red-500 border border-red-500/20">
          <h2 className="font-semibold">Error Loading Dashboard</h2>
          <p className="text-sm mt-1">{error}</p>
        </div>
      </div>
    )
  }

  // Mock data for Income vs Expense Mini Chart
  const chartData = [
    { name: 'Income', value: data?.monthlyIncome || 0, color: '#10b981' },
    { name: 'Expense', value: data?.monthlyExpense || 0, color: '#f43f5e' }
  ]

  return (
    <div className="p-6 md:p-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Welcome back! Here's your financial overview.</p>
        </div>
      </header>

      {/* Top Stats */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div whileHover={{ y: -4 }} className="p-6 rounded-2xl bg-card border border-border shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-medium text-muted-foreground">Total Balance</h3>
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.totalBalance || 0)}</p>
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
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.monthlyIncome || 0)}</p>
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
              <p className="text-3xl font-bold mt-2 text-foreground">{formatCurrency(data?.monthlyExpense || 0)}</p>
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
              <h3 className="font-semibold text-lg text-foreground mb-4">Budget Progress</h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-2">
                    <span className="font-medium text-muted-foreground">Monthly Spending</span>
                    <span className="font-semibold">{formatCurrency(data?.monthlyExpense || 0)} / $2,500.00</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2.5">
                    <div 
                      className="bg-primary h-2.5 rounded-full transition-all duration-1000" 
                      style={{ width: `${Math.min(((data?.monthlyExpense || 0) / 2500) * 100, 100)}%` }}
                    ></div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    {Math.round(((data?.monthlyExpense || 0) / 2500) * 100)}% of your estimated monthly budget used.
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
                      <RechartsTooltip formatter={(value: number) => formatCurrency(value)} />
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
                <h3 className="font-semibold text-lg text-purple-700 dark:text-purple-400">AI Insights</h3>
              </div>
              <p className="text-sm text-foreground/80 leading-relaxed relative z-10">
                You've spent 40% of your budget on Food & Dining this month. Consider reducing weekend takeout to stay on track for your $500 savings goal!
              </p>
              <div className="absolute -right-4 -bottom-4 text-purple-500/5 rotate-12">
                <Sparkles size={100} />
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-center items-center text-center group cursor-pointer hover:bg-muted/30 transition-colors">
              <div className="p-3 rounded-full bg-primary/10 text-primary mb-3 group-hover:scale-110 transition-transform">
                <Receipt className="w-6 h-6" />
              </div>
              <h4 className="font-semibold text-foreground">Scan Receipt</h4>
              <p className="text-xs text-muted-foreground mt-1 px-4">
                Let AI auto-extract amount and merchant
              </p>
            </div>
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
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
