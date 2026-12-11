'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters'
import { Loader2, TrendingUp, TrendingDown, PieChart as PieChartIcon } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend } from 'recharts'
import { motion } from 'framer-motion'

interface AnalyticsData {
  spendingByCategory: {
    categoryName: string
    totalAmount: number
    percentage: number
  }[]
  overallSavings: {
    totalIncome: number
    totalExpense: number
    savingsAmount: number
    savingsRate: number
  }
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#ffc658', '#82ca9d', '#a4de6c'];

export default function AnalyticsPage() {
  const { currency, user } = useAuth()
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchAnalytics = async () => {
    try {
      const response = await apiFetch<{ success: boolean, data: AnalyticsData }>('/analytics')
      if (response.success) {
        setData(response.data)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load analytics')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAnalytics()
  }, [])

  useRealtime({
    table: 'transactions',
    userId: user?.id,
    onDataChange: () => {
      fetchAnalytics()
    },
  })

  useRealtime({
    table: 'budgets',
    userId: user?.id,
    onDataChange: () => {
      fetchAnalytics()
    },
  })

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

  const spendingByCategory = data?.spendingByCategory || (data as any)?.category_spending?.map((c: any) => ({
    categoryName: c.name || c.categoryName,
    totalAmount: c.amount || c.totalAmount || 0,
    percentage: c.percentage || 0
  })) || []

  const overallSavings = data?.overallSavings || {
    totalIncome: (data as any)?.income_vs_expense?.income || 0,
    totalExpense: (data as any)?.income_vs_expense?.expenses || 0,
    savingsAmount: (data as any)?.savings || 0,
    savingsRate: 0
  }

  // Prepare data for the Bar Chart
  const barChartData = [
    {
      name: 'Cash Flow',
      Income: overallSavings.totalIncome,
      Expense: overallSavings.totalExpense,
      Savings: overallSavings.savingsAmount > 0 ? overallSavings.savingsAmount : 0
    }
  ]

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border p-3 rounded-lg shadow-xl">
          <p className="font-semibold text-foreground mb-1">{payload[0].name || payload[0].payload.categoryName}</p>
          <p className="text-primary font-medium">{formatCurrency(payload[0].value, currency)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Analytics</h1>
        <p className="text-muted-foreground mt-1">Deep dive into your financial habits.</p>
      </header>

      {/* Savings Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-transparent border border-emerald-500/20 shadow-sm">
          <div className="flex items-center gap-3 text-emerald-600 mb-2">
            <TrendingUp size={20} />
            <h3 className="font-medium text-sm uppercase tracking-wider">Total Income</h3>
          </div>
          <p className="text-3xl font-bold text-foreground">{formatCurrency(overallSavings.totalIncome, currency)}</p>
        </div>
        
        <div className="p-6 rounded-2xl bg-gradient-to-br from-rose-500/10 to-transparent border border-rose-500/20 shadow-sm">
          <div className="flex items-center gap-3 text-rose-600 mb-2">
            <TrendingDown size={20} />
            <h3 className="font-medium text-sm uppercase tracking-wider">Total Expense</h3>
          </div>
          <p className="text-3xl font-bold text-foreground">{formatCurrency(overallSavings.totalExpense, currency)}</p>
        </div>

        <div className="p-6 rounded-2xl bg-gradient-to-br from-primary/10 to-transparent border border-primary/20 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 text-primary/10">
            <PieChartIcon size={100} />
          </div>
          <div className="relative z-10">
            <h3 className="font-medium text-sm uppercase tracking-wider text-primary mb-2">Savings Rate</h3>
            <p className="text-3xl font-bold text-foreground mb-1">{overallSavings.savingsRate}%</p>
            <p className="text-sm font-medium text-muted-foreground">
              {formatCurrency(overallSavings.savingsAmount, currency)} saved
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spending by Category Pie Chart */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col min-h-[400px]">
          <h3 className="font-semibold text-lg text-foreground mb-6">Spending by Category</h3>
          {spendingByCategory.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              No expense data available.
            </div>
          ) : (
            <div className="flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spendingByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="totalAmount"
                    nameKey="categoryName"
                  >
                    {spendingByCategory.map((entry: any, index: number) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    layout="horizontal" 
                    verticalAlign="bottom" 
                    align="center"
                    formatter={(value) => <span className="text-foreground">{value}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Cash Flow Bar Chart */}
        <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col min-h-[400px]">
          <h3 className="font-semibold text-lg text-foreground mb-6">Cash Flow</h3>
          {(overallSavings.totalIncome === 0 && overallSavings.totalExpense === 0) ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              No financial data available.
            </div>
          ) : (
            <div className="flex-1 min-h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis dataKey="name" tick={{fill: 'hsl(var(--foreground))'}} axisLine={false} tickLine={false} />
                  <YAxis 
                    tickFormatter={(value) => `${getCurrencySymbol(currency)}${value}`} 
                    tick={{fill: 'hsl(var(--muted-foreground))'}} 
                    axisLine={false} 
                    tickLine={false}
                  />
                  <Tooltip 
                    cursor={{fill: 'hsl(var(--muted)/0.5)'}}
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '0.5rem', color: 'hsl(var(--foreground))' }}
                  />
                  <Legend />
                  <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={60} />
                  <Bar dataKey="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={60} />
                  {barChartData[0].Savings > 0 && (
                    <Bar dataKey="Savings" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={60} />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
