'use client'

import { useState, useEffect, useId } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters'
import {
  Dices,
  TrendingUp,
  TrendingDown,
  Minus,
  Target,
  AlertCircle,
  Info,
  RotateCcw,
  RefreshCw,
  Loader2,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Calculator,
  ArrowRight
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts'

interface WhatIfCurrent {
  monthlyIncome: number
  monthlyExpense: number
  monthlySavings: number
  projectedSavings: number
}

interface GoalImpact {
  goal_name: string
  current_months_to_complete: number | null
  projected_months_to_complete: number | null
  months_saved: number
  months_delayed: number
}

interface MonthlyProjection {
  month: string
  income: number
  expense: number
  savings: number
  cumulative_savings: number
}

interface WhatIfData {
  scenario: string
  description: string
  disclaimer: string
  duration_months: number
  current: WhatIfCurrent
  projected: WhatIfCurrent
  difference: WhatIfCurrent
  goal_impacts: GoalImpact[]
  monthly_projection: MonthlyProjection[]
}

interface BaselineData {
  monthlyIncome: number
  monthlyExpense: number
  totalBalance: number
}

interface CategoryOption {
  id: string
  name: string
}

interface ScenarioConfig {
  value: string
  label: string
  description: string
  icon: string
  amountLabel: string
  amountPlaceholder: string
  showCategory: boolean
  isPercent: boolean
  presets: number[]
  explanationFormula: string
}

const SCENARIOS: ScenarioConfig[] = [
  {
    value: 'save_more',
    label: 'Save More Monthly',
    description: 'Cut discretionary spending by a fixed target amount each month',
    icon: '💰',
    amountLabel: 'Monthly Reduction Amount',
    amountPlaceholder: 'e.g. 5000',
    showCategory: false,
    isPercent: false,
    presets: [1000, 2500, 5000, 10000],
    explanationFormula: 'Projected Expense = Current Expense - Reduction Amount',
  },
  {
    value: 'reduce_category',
    label: 'Cut Category Spending',
    description: 'Trim expenses in a specific spending bucket by a set percentage',
    icon: '✂️',
    amountLabel: 'Category Cut Percentage',
    amountPlaceholder: 'e.g. 20',
    showCategory: true,
    isPercent: true,
    presets: [10, 20, 30, 50],
    explanationFormula: 'Projected Expense = Current Expense × (1 - Cut% / 100)',
  },
  {
    value: 'big_purchase',
    label: 'Plan a Big Purchase',
    description: 'Simulate the impact of a major expense amortized across the timeline',
    icon: '🛒',
    amountLabel: 'Total Purchase Amount',
    amountPlaceholder: 'e.g. 60000',
    showCategory: false,
    isPercent: false,
    presets: [15000, 50000, 100000, 250000],
    explanationFormula: 'Projected Monthly Cost = Current Expense + (Total Cost / Duration Months)',
  },
  {
    value: 'income_increase',
    label: 'Income Increase',
    description: 'Model a raise, promotion, side-hustle revenue, or performance bonus',
    icon: '📈',
    amountLabel: 'Income Increase Percentage',
    amountPlaceholder: 'e.g. 15',
    showCategory: false,
    isPercent: true,
    presets: [5, 10, 15, 25],
    explanationFormula: 'Projected Income = Current Income × (1 + Increase% / 100)',
  },
  {
    value: 'income_drop',
    label: 'Income Reduction',
    description: 'Stress-test your finances against a pay cut, sabbatical, or reduced hours',
    icon: '📉',
    amountLabel: 'Income Drop Percentage',
    amountPlaceholder: 'e.g. 25',
    showCategory: false,
    isPercent: true,
    presets: [10, 20, 30, 50],
    explanationFormula: 'Projected Income = Current Income × (1 - Drop% / 100)',
  },
  {
    value: 'expense_increase',
    label: 'Expense Increase',
    description: 'Account for inflation, rent hike, new loan EMI, or lifestyle upgrade',
    icon: '🏠',
    amountLabel: 'Additional Monthly Cost',
    amountPlaceholder: 'e.g. 3000',
    showCategory: false,
    isPercent: false,
    presets: [1500, 3000, 6000, 12000],
    explanationFormula: 'Projected Expense = Current Expense + Additional Monthly Cost',
  },
]

const DURATION_OPTIONS = [3, 6, 12, 24]

const DEFAULT_CATEGORIES = [
  'Food & Dining',
  'Shopping',
  'Entertainment',
  'Transportation',
  'Healthcare',
  'Education',
  'Housing',
  'Travel',
  'Utilities',
  'Other',
]

function DiffCard({
  label,
  current,
  projected,
  diff,
  currency,
  isSavingsMetric = false,
}: {
  label: string
  current: number
  projected: number
  diff: number
  currency: string
  isSavingsMetric?: boolean
}) {
  const isPositive = diff > 0
  const isNegative = diff < 0
  const isNeutral = Math.abs(diff) < 0.01

  // For expenses: a negative difference is GOOD (saving money)
  // For savings/income: a positive difference is GOOD
  const isGood = isSavingsMetric ? isPositive : !isPositive
  const isBad = isSavingsMetric ? isNegative : !isNegative

  return (
    <div className="p-4 md:p-5 rounded-2xl bg-card border border-border shadow-sm flex flex-col justify-between">
      <div>
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <div>
            <span className="text-[11px] text-muted-foreground block">Baseline</span>
            <span className="text-sm font-semibold text-foreground">
              {formatCurrency(current, currency)}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] text-muted-foreground block">Projected</span>
            <span className="text-base font-bold text-foreground">
              {formatCurrency(projected, currency)}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">Variance</span>
        <div className="flex items-center gap-1 font-semibold">
          {isNeutral ? (
            <span className="text-muted-foreground flex items-center gap-1">
              <Minus className="w-3.5 h-3.5" /> No change
            </span>
          ) : isGood ? (
            <span className="text-emerald-500 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              {diff > 0 ? '+' : ''}
              {formatCurrency(diff, currency)}
            </span>
          ) : (
            <span className="text-rose-500 flex items-center gap-1">
              <TrendingDown className="w-3.5 h-3.5" />
              {diff > 0 ? '+' : ''}
              {formatCurrency(diff, currency)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

export default function WhatIfPage() {
  const { currency } = useAuth()
  const [selectedScenario, setSelectedScenario] = useState<ScenarioConfig>(SCENARIOS[0])
  const [amount, setAmount] = useState<string>('')
  const [category, setCategory] = useState<string>(DEFAULT_CATEGORIES[0])
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES)
  const [durationMonths, setDurationMonths] = useState<number>(12)
  const [loading, setLoading] = useState<boolean>(false)
  const [baselineLoading, setBaselineLoading] = useState<boolean>(true)
  const [baseline, setBaseline] = useState<BaselineData | null>(null)
  const [result, setResult] = useState<WhatIfData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const amountInputId = useId()
  const categorySelectId = useId()

  const currencySymbol = getCurrencySymbol(currency)

  // Fetch initial baseline & categories on mount
  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setBaselineLoading(true)
      const [dashRes, catRes] = await Promise.allSettled([
        apiFetch<{ success: boolean; data: BaselineData }>('/dashboard'),
        apiFetch<{ success: boolean; data: CategoryOption[] }>('/categories'),
      ])

      if (dashRes.status === 'fulfilled' && dashRes.value.success && dashRes.value.data) {
        setBaseline(dashRes.value.data)
      }

      if (catRes.status === 'fulfilled' && catRes.value.success && catRes.value.data) {
        const catNames = catRes.value.data.map((c) => c.name).filter(Boolean)
        if (catNames.length > 0) {
          const combined = Array.from(new Set([...catNames, ...DEFAULT_CATEGORIES]))
          setCategories(combined)
          setCategory(combined[0])
        }
      }
    } catch {
      // Non-blocking fallback
    } finally {
      setBaselineLoading(false)
    }
  }

  const handleScenarioChange = (s: ScenarioConfig) => {
    setSelectedScenario(s)
    setAmount('')
    setError(null)
  }

  const handlePresetClick = (presetValue: number) => {
    setAmount(String(presetValue))
    setError(null)
  }

  const handleReset = () => {
    setAmount('')
    setSelectedScenario(SCENARIOS[0])
    setCategory(categories[0] || DEFAULT_CATEGORIES[0])
    setDurationMonths(12)
    setResult(null)
    setError(null)
    toast.info('Simulator reset to baseline')
  }

  const handleRunSimulation = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()

    const num = parseFloat(amount)
    if (!amount || isNaN(num) || num <= 0) {
      toast.error('Please enter a valid positive number for the amount.')
      return
    }

    if (selectedScenario.isPercent && num > 100) {
      toast.error('Percentage scenarios cannot exceed 100%.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const payload: Record<string, any> = {
        scenario: selectedScenario.value,
        amount: num,
        duration_months: durationMonths,
      }

      if (selectedScenario.showCategory) {
        payload.category = category
      }

      const res = await apiFetch<{ success: boolean; data: WhatIfData }>('/whatif', {
        method: 'POST',
        body: JSON.stringify(payload),
      })

      if (res.success && res.data) {
        setResult(res.data)
        toast.success('Simulation calculated successfully')
      } else {
        throw new Error('Simulation returned empty data')
      }
    } catch (err: any) {
      const msg = err.message || 'Simulation request failed'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const activeBaselineIncome = result ? result.current.monthlyIncome : baseline?.monthlyIncome ?? 0
  const activeBaselineExpense = result ? result.current.monthlyExpense : baseline?.monthlyExpense ?? 0
  const activeBaselineSavings = activeBaselineIncome - activeBaselineExpense
  const activeSavingsRate =
    activeBaselineIncome > 0 ? Math.round((activeBaselineSavings / activeBaselineIncome) * 100) : 0

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-500 flex-shrink-0">
            <Dices className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">What-If Simulator</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Deterministic mathematical models for income shifts, spending adjustments, and major milestones
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {result && (
            <button
              onClick={handleReset}
              className="flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-muted-foreground" />
              <span>Reset</span>
            </button>
          )}

          <button
            onClick={loadInitialData}
            disabled={baselineLoading}
            className="p-2 text-muted-foreground hover:text-foreground rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors disabled:opacity-50"
            title="Refresh Financial Baseline"
          >
            <RefreshCw className={`w-4 h-4 ${baselineLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Financial Baseline Banner */}
      <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <span className="text-xs font-semibold tracking-wider uppercase text-muted-foreground">
              Current Financial Baseline (3-Month Rolling Average)
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            Real tracked transactions
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
            <span className="text-xs text-muted-foreground block">Monthly Income</span>
            <span className="text-base md:text-lg font-bold text-foreground">
              {formatCurrency(activeBaselineIncome, currency)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
            <span className="text-xs text-muted-foreground block">Monthly Expenses</span>
            <span className="text-base md:text-lg font-bold text-foreground">
              {formatCurrency(activeBaselineExpense, currency)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
            <span className="text-xs text-muted-foreground block">Net Monthly Cash Flow</span>
            <span
              className={`text-base md:text-lg font-bold ${
                activeBaselineSavings >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {formatCurrency(activeBaselineSavings, currency)}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-muted/30 border border-border/50">
            <span className="text-xs text-muted-foreground block">Savings Rate</span>
            <span
              className={`text-base md:text-lg font-bold ${
                activeSavingsRate >= 20
                  ? 'text-emerald-500'
                  : activeSavingsRate > 0
                  ? 'text-amber-500'
                  : 'text-rose-500'
              }`}
            >
              {activeSavingsRate}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Form Left, Results Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Scenario Controls (Left Column) */}
        <div className="lg:col-span-5 space-y-5">
          <form
            onSubmit={handleRunSimulation}
            className="p-5 md:p-6 rounded-2xl bg-card border border-border shadow-sm space-y-5"
          >
            {/* Scenario Picker */}
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground block mb-2.5">
                Select Financial Scenario
              </label>
              <div className="grid grid-cols-2 gap-2">
                {SCENARIOS.map((s) => {
                  const isSelected = selectedScenario.value === s.value
                  return (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => handleScenarioChange(s)}
                      className={`flex flex-col items-start p-3 rounded-xl border text-left transition-all ${
                        isSelected
                          ? 'border-primary bg-primary/10 shadow-sm'
                          : 'border-border hover:border-primary/40 hover:bg-muted/30'
                      }`}
                    >
                      <span className="text-xl mb-1">{s.icon}</span>
                      <span
                        className={`text-xs font-semibold leading-tight ${
                          isSelected ? 'text-primary' : 'text-foreground'
                        }`}
                      >
                        {s.label}
                      </span>
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-muted-foreground mt-2 leading-relaxed">
                {selectedScenario.description}
              </p>
            </div>

            {/* Optional Category Picker */}
            {selectedScenario.showCategory && (
              <div>
                <label htmlFor={categorySelectId} className="text-xs font-medium text-muted-foreground block mb-1.5">
                  Target Category
                </label>
                <select
                  id={categorySelectId}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-background border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 font-medium"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Amount / Percentage Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor={amountInputId} className="text-xs font-medium text-muted-foreground">
                  {selectedScenario.amountLabel}
                </label>
                {selectedScenario.isPercent && (
                  <span className="text-[11px] text-muted-foreground">0% to 100%</span>
                )}
              </div>

              <div className="relative">
                {!selectedScenario.isPercent && (
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    {currencySymbol}
                  </span>
                )}
                {selectedScenario.isPercent && (
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold text-sm">
                    %
                  </span>
                )}
                <input
                  id={amountInputId}
                  type="number"
                  min="0.01"
                  max={selectedScenario.isPercent ? '100' : undefined}
                  step="any"
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value)
                    setError(null)
                  }}
                  placeholder={selectedScenario.amountPlaceholder}
                  required
                  className={`w-full py-2.5 bg-background border border-border rounded-xl text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all ${
                    selectedScenario.isPercent ? 'pl-3.5 pr-8' : 'pl-8 pr-3.5'
                  }`}
                />
              </div>

              {/* Quick Presets */}
              <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                <span className="text-[11px] text-muted-foreground mr-1">Presets:</span>
                {selectedScenario.presets.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetClick(preset)}
                    className="px-2 py-0.5 text-xs rounded-lg border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {selectedScenario.isPercent ? `${preset}%` : formatCurrency(preset, currency)}
                  </button>
                ))}
              </div>
            </div>

            {/* Projection Period */}
            <div>
              <label className="text-xs font-medium text-muted-foreground block mb-1.5">
                Simulation Horizon
              </label>
              <div className="grid grid-cols-4 gap-2">
                {DURATION_OPTIONS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDurationMonths(d)}
                    className={`py-2 rounded-xl text-xs font-semibold border transition-all ${
                      durationMonths === d
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                        : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted/40'
                    }`}
                  >
                    {d} Months
                  </button>
                ))}
              </div>
            </div>

            {/* Submit Action */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-primary text-primary-foreground font-semibold rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Computing Simulation...</span>
                </>
              ) : (
                <>
                  <Calculator className="w-4 h-4" />
                  <span>Run What-If Simulation</span>
                </>
              )}
            </button>
          </form>

          {/* Model Transparency Box */}
          <div className="p-4 rounded-2xl bg-muted/30 border border-border/60 text-xs space-y-2">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <Info className="w-4 h-4 text-primary" />
              <span>Model Logic & Deterministic Assumptions</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              <strong>Formula applied:</strong> {selectedScenario.explanationFormula}
            </p>
            <p className="text-muted-foreground leading-relaxed">
              Projections extrapolate your active 3-month verified transaction averages.
              This system does not invent artificial forecasts.
            </p>
          </div>
        </div>

        {/* Results Display (Right Column) */}
        <div className="lg:col-span-7 space-y-6">
          <AnimatePresence mode="wait">
            {/* Empty State before running */}
            {!result && !loading && !error && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center min-h-[420px] text-center p-8 rounded-2xl bg-card border border-dashed border-border"
              >
                <div className="w-14 h-14 rounded-2xl bg-purple-500/10 text-purple-500 flex items-center justify-center mb-4">
                  <Dices className="w-7 h-7" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  Ready to Simulate Scenarios
                </h3>
                <p className="text-sm text-muted-foreground mt-1.5 max-w-sm">
                  Select a scenario on the left, enter your estimated amount or percentage, and compute your projected cash flow.
                </p>
              </motion.div>
            )}

            {/* Error State with Retry Button */}
            {error && !loading && (
              <motion.div
                key="error"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center min-h-[240px] text-center p-6 rounded-2xl bg-card border border-rose-500/30 space-y-3"
              >
                <AlertCircle className="w-10 h-10 text-rose-500" />
                <div>
                  <h3 className="font-semibold text-foreground">Simulation Error</h3>
                  <p className="text-xs text-muted-foreground mt-1 max-w-sm">{error}</p>
                </div>
                <button
                  onClick={() => handleRunSimulation()}
                  className="px-4 py-2 text-xs font-semibold rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 transition-colors"
                >
                  Retry Simulation
                </button>
              </motion.div>
            )}

            {/* Simulation Results */}
            {result && !loading && (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                {/* Result Hero Banner */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-card via-card to-primary/5 border border-primary/20 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-primary/10 text-primary">
                          {result.duration_months} Months Horizon
                        </span>
                        <span className="text-xs text-muted-foreground">Scenario Result</span>
                      </div>
                      <h2 className="text-lg md:text-xl font-bold tracking-tight text-foreground mt-1">
                        {result.scenario}
                      </h2>
                      <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                        {result.description}
                      </p>
                    </div>

                    <div className="text-left sm:text-right p-3 rounded-xl bg-background/80 border border-border/60">
                      <span className="text-[11px] text-muted-foreground block">Net Cumulative Delta</span>
                      <span
                        className={`text-lg font-black tracking-tight ${
                          result.difference.projectedSavings >= 0 ? 'text-emerald-500' : 'text-rose-500'
                        }`}
                      >
                        {result.difference.projectedSavings >= 0 ? '+' : ''}
                        {formatCurrency(result.difference.projectedSavings, currency)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Diff Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DiffCard
                    label="Monthly Income"
                    current={result.current.monthlyIncome}
                    projected={result.projected.monthlyIncome}
                    diff={result.difference.monthlyIncome}
                    currency={currency}
                    isSavingsMetric={true}
                  />

                  <DiffCard
                    label="Monthly Expenses"
                    current={result.current.monthlyExpense}
                    projected={result.projected.monthlyExpense}
                    diff={result.difference.monthlyExpense}
                    currency={currency}
                    isSavingsMetric={false}
                  />

                  <DiffCard
                    label="Net Monthly Savings"
                    current={result.current.monthlySavings}
                    projected={result.projected.monthlySavings}
                    diff={result.difference.monthlySavings}
                    currency={currency}
                    isSavingsMetric={true}
                  />

                  <DiffCard
                    label={`${result.duration_months}-Month Cumulative Savings`}
                    current={result.current.projectedSavings}
                    projected={result.projected.projectedSavings}
                    diff={result.difference.projectedSavings}
                    currency={currency}
                    isSavingsMetric={true}
                  />
                </div>

                {/* Cumulative Savings Trajectory LineChart */}
                {result.monthly_projection && result.monthly_projection.length > 0 && (
                  <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-sm text-foreground">
                          Cumulative Savings Trajectory
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Month-by-month projected accumulation
                        </p>
                      </div>
                    </div>

                    <div className="w-full h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart
                          data={result.monthly_projection}
                          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(150, 150, 150, 0.15)" />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v: number) =>
                              v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`
                            }
                          />
                          <Tooltip
                            formatter={(value: any) => [
                              formatCurrency(Number(value), currency),
                              'Cumulative Savings',
                            ]}
                          />
                          <Line
                            type="monotone"
                            dataKey="cumulative_savings"
                            stroke="#6366f1"
                            strokeWidth={3}
                            dot={{ r: 3, fill: '#6366f1' }}
                            activeDot={{ r: 5 }}
                            name="Cumulative Savings"
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Monthly Cash Flow BarChart */}
                {result.monthly_projection && result.monthly_projection.length > 0 && (
                  <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-sm text-foreground">
                          Monthly Cash Flow Projections
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Comparison of income, expenses, and savings
                        </p>
                      </div>
                    </div>

                    <div className="w-full h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={result.monthly_projection.slice(0, 6)}
                          margin={{ top: 5, right: 10, left: 0, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(150, 150, 150, 0.15)" />
                          <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                          <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v: number) =>
                              v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`
                            }
                          />
                          <Tooltip
                            formatter={(value: any, name: any) => [
                              formatCurrency(Number(value), currency),
                              name === 'income'
                                ? 'Income'
                                : name === 'expense'
                                ? 'Expense'
                                : 'Net Savings',
                            ]}
                          />
                          <Legend />
                          <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="expense" name="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="savings" name="Savings" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                {/* Goal Impact Analysis */}
                {result.goal_impacts && result.goal_impacts.length > 0 && (
                  <div className="p-5 rounded-2xl bg-card border border-border shadow-sm space-y-3">
                    <div className="flex items-center gap-2">
                      <Target className="w-4 h-4 text-primary" />
                      <h3 className="font-semibold text-sm text-foreground">
                        Savings Goals Impact
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      {result.goal_impacts.map((g, idx) => {
                        const currentMonths =
                          g.current_months_to_complete === null ||
                          g.current_months_to_complete > 999
                            ? '∞'
                            : `${g.current_months_to_complete}m`

                        const projMonths =
                          g.projected_months_to_complete === null ||
                          g.projected_months_to_complete > 999
                            ? '∞'
                            : `${g.projected_months_to_complete}m`

                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-3 rounded-xl bg-muted/20 border border-border/50 text-xs"
                          >
                            <div>
                              <p className="font-semibold text-foreground text-sm">{g.goal_name}</p>
                              <p className="text-muted-foreground mt-0.5">
                                Baseline timeline: {currentMonths}
                              </p>
                            </div>

                            <div className="text-right">
                              <span className="font-bold text-foreground block">
                                Projected: {projMonths}
                              </span>
                              {g.months_saved > 0 && (
                                <span className="text-emerald-500 font-semibold flex items-center justify-end gap-1 mt-0.5">
                                  <span>{g.months_saved}m faster</span>
                                  <span>🚀</span>
                                </span>
                              )}
                              {g.months_delayed > 0 && (
                                <span className="text-rose-500 font-semibold flex items-center justify-end gap-1 mt-0.5">
                                  <span>{g.months_delayed}m delayed</span>
                                  <span>⚠️</span>
                                </span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Disclaimer note */}
                <div className="p-3.5 rounded-xl bg-muted/20 border border-border/40 text-[11px] text-muted-foreground flex items-center gap-2.5">
                  <Info className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <p>{result.disclaimer}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
