'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency } from '@/lib/formatters'
import { motion } from 'framer-motion'
import {
  Heart,
  TrendingUp,
  ShieldAlert,
  ShieldCheck,
  Target,
  Wallet,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Loader2,
  Info,
  DollarSign,
  PiggyBank,
  CheckCircle2,
  AlertCircle
} from 'lucide-react'
import { toast } from 'sonner'

interface HealthFactor {
  name: string
  score: number
  maxScore: number
  value: string
  status: 'good' | 'fair' | 'poor'
  tip: string
}

interface HealthSummary {
  monthlyIncome: number
  monthlyExpense: number
  totalBalance: number
  savingsRate: number
  emergencyMonths: number
}

interface FinancialHealthData {
  score: number
  grade: string
  color: string
  disclaimer: string
  factors: HealthFactor[]
  summary: HealthSummary
}

export default function FinancialHealthPage() {
  const { currency } = useAuth()
  const [data, setData] = useState<FinancialHealthData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchHealthData()
  }, [])

  const fetchHealthData = async () => {
    try {
      setLoading(true)
      const res = await apiFetch<{ success: boolean; data: FinancialHealthData }>('/financial-health')
      if (res.success && res.data) {
        setData(res.data)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to calculate financial health')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: 'good' | 'fair' | 'poor') => {
    switch (status) {
      case 'good':
        return (
          <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> Good
          </span>
        )
      case 'fair':
        return (
          <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center gap-1">
            <AlertCircle className="w-3 h-3" /> Fair
          </span>
        )
      default:
        return (
          <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-red-500/10 text-red-500 border border-red-500/20 flex items-center gap-1">
            <ShieldAlert className="w-3 h-3" /> Needs Attention
          </span>
        )
    }
  }

  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/10 text-primary">
              <Heart className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Financial Health</h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                AI diagnostics and health check across savings, budgeting, and goals
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchHealthData}
          disabled={loading}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 text-sm font-medium rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Analysis</span>
        </button>
      </div>

      {loading && !data ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
          <p className="text-sm text-muted-foreground">Diagnosing your financial health...</p>
        </div>
      ) : !data ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl border border-dashed border-border bg-card p-8">
          <p className="text-sm text-muted-foreground">No financial data available yet. Add transactions to get your health score.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Hero Score Card */}
          <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-card via-card to-card/60 p-6 md:p-8 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Score Display (Gauge) */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center text-center">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  {/* Circular SVG Gauge */}
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 120 120">
                    <circle
                      cx="60"
                      cy="60"
                      r="48"
                      className="text-muted/30 stroke-current"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    <motion.circle
                      cx="60"
                      cy="60"
                      r="48"
                      stroke={data.color || '#6366f1'}
                      strokeWidth="10"
                      strokeDasharray={2 * Math.PI * 48}
                      initial={{ strokeDashoffset: 2 * Math.PI * 48 }}
                      animate={{
                        strokeDashoffset: (2 * Math.PI * 48) * (1 - Math.min(data.score, 100) / 100),
                      }}
                      transition={{ duration: 1.2, ease: 'easeOut' }}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>

                  {/* Centered Score */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl md:text-5xl font-black tracking-tight" style={{ color: data.color }}>
                      {data.score}
                    </span>
                    <span className="text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                      out of 100
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col items-center">
                  <span
                    className="px-4 py-1 text-sm font-bold rounded-full text-white tracking-wide shadow-sm"
                    style={{ backgroundColor: data.color }}
                  >
                    {data.grade}
                  </span>
                  <p className="text-xs text-muted-foreground mt-2 max-w-xs">
                    {data.score >= 80
                      ? 'Your finances are exceptionally healthy with strong savings and reserves.'
                      : data.score >= 60
                      ? 'Solid foundation. A few optimizations can push you to the top tier.'
                      : data.score >= 40
                      ? 'Fair financial state with opportunities to strengthen emergency reserves.'
                      : 'Immediate attention recommended for savings and expense controls.'}
                  </p>
                </div>
              </div>

              {/* Summary Vital Signs */}
              <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                    <span className="text-xs font-medium">Monthly Income</span>
                  </div>
                  <p className="text-base md:text-lg font-bold tracking-tight">
                    {formatCurrency(data.summary.monthlyIncome, currency)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <Wallet className="w-4 h-4 text-red-500" />
                    <span className="text-xs font-medium">Monthly Expenses</span>
                  </div>
                  <p className="text-base md:text-lg font-bold tracking-tight">
                    {formatCurrency(data.summary.monthlyExpense, currency)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <PiggyBank className="w-4 h-4 text-primary" />
                    <span className="text-xs font-medium">Savings Rate</span>
                  </div>
                  <p className="text-base md:text-lg font-bold tracking-tight text-primary">
                    {data.summary.savingsRate}%
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <DollarSign className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-medium">Net Balance</span>
                  </div>
                  <p
                    className={`text-base md:text-lg font-bold tracking-tight ${
                      data.summary.totalBalance >= 0 ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {formatCurrency(data.summary.totalBalance, currency)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 col-span-2 sm:col-span-2">
                  <div className="flex items-center gap-2 text-muted-foreground mb-1">
                    <ShieldCheck className="w-4 h-4 text-purple-500" />
                    <span className="text-xs font-medium">Emergency Runway</span>
                  </div>
                  <p className="text-base md:text-lg font-bold tracking-tight text-purple-500">
                    {data.summary.emergencyMonths} months of living expenses
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4 Health Diagnostic Factor Cards */}
          <div>
            <h2 className="text-lg font-bold tracking-tight mb-4">Diagnostic Factors</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.factors.map((factor, idx) => {
                const percent = Math.round((factor.score / factor.maxScore) * 100)
                return (
                  <motion.div
                    key={factor.name}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className="p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      {/* Factor Header */}
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-sm tracking-tight">{factor.name}</h3>
                          <p className="text-xs text-muted-foreground mt-0.5">Current: {factor.value}</p>
                        </div>
                        {getStatusBadge(factor.status)}
                      </div>

                      {/* Score Bar */}
                      <div className="mt-4">
                        <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                          <span className="text-muted-foreground">Category Score</span>
                          <span className="font-bold">
                            {factor.score} / {factor.maxScore} pts
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${percent}%` }}
                            transition={{ duration: 0.8, ease: 'easeOut' }}
                            className={`h-full rounded-full ${
                              factor.status === 'good'
                                ? 'bg-emerald-500'
                                : factor.status === 'fair'
                                ? 'bg-amber-500'
                                : 'bg-red-500'
                            }`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Recommendation Tip */}
                    <div className="mt-4 p-3 rounded-xl bg-muted/40 border border-border/50 text-xs text-muted-foreground flex items-start gap-2.5">
                      <Sparkles className="w-4 h-4 text-primary flex-shrink-0 mt-0.5" />
                      <p className="leading-relaxed">{factor.tip}</p>
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </div>

          {/* Quick Action Prescriptions */}
          <div>
            <h2 className="text-lg font-bold tracking-tight mb-4">Improve Your Score</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <Link
                href="/budgets"
                className="group p-4 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <Wallet className="w-4 h-4" />
                  </div>
                  <h4 className="font-semibold text-sm">Set Monthly Budgets</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Keep categories within reasonable targets to maximize points.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-primary mt-4 group-hover:translate-x-0.5 transition-transform">
                  <span>Manage budgets</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>

              <Link
                href="/goals"
                className="group p-4 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-3">
                    <Target className="w-4 h-4" />
                  </div>
                  <h4 className="font-semibold text-sm">Create Savings Goals</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Set tangible targets for your emergency fund or big purchases.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-purple-500 mt-4 group-hover:translate-x-0.5 transition-transform">
                  <span>View goals</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>

              <Link
                href="/whatif"
                className="group p-4 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center mb-3">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h4 className="font-semibold text-sm">Simulate Scenarios</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    See how small spending cuts accelerate your savings runway.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-amber-500 mt-4 group-hover:translate-x-0.5 transition-transform">
                  <span>Run simulation</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>

              <Link
                href="/ai"
                className="group p-4 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center mb-3">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h4 className="font-semibold text-sm">Ask AI Coach</h4>
                  <p className="text-xs text-muted-foreground mt-1">
                    Receive personalized budgeting and expense reduction strategies.
                  </p>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-emerald-500 mt-4 group-hover:translate-x-0.5 transition-transform">
                  <span>Chat with coach</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            </div>
          </div>

          {/* Disclaimer */}
          <div className="p-4 rounded-2xl bg-muted/20 border border-border/50 text-xs text-muted-foreground flex items-center gap-3">
            <Info className="w-4 h-4 text-muted-foreground flex-shrink-0" />
            <p>{data.disclaimer}</p>
          </div>
        </div>
      )}
    </div>
  )
}
