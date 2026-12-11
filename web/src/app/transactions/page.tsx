'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useRealtime } from '@/hooks/useRealtime'
import { formatCurrency, formatDate } from '@/lib/formatters'
import { Loader2, Search, Filter, Trash2, ArrowUpRight, ArrowDownRight, ArrowUpDown, Calendar, Edit, X, Check } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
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
  category: Category | null
}

type SortOption = 'date-desc' | 'date-asc' | 'amount-desc' | 'amount-asc'

export default function TransactionsPage() {
  const { currency, user } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all')
  const [sortBy, setSortBy] = useState<SortOption>('date-desc')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Inline edit modal state
  const [editingTx, setEditingTx] = useState<Transaction | null>(null)
  const [editAmount, setEditAmount] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editMerchant, setEditMerchant] = useState('')
  const [editSaving, setEditSaving] = useState(false)

  useEffect(() => {
    fetchTransactions()
  }, [])

  useRealtime({
    table: 'transactions',
    userId: user?.id,
    onDataChange: () => {
      fetchTransactions()
    },
  })

  const fetchTransactions = async () => {
    try {
      setLoading(true)
      const response = await apiFetch<{ success: boolean, data: Transaction[] }>('/transactions')
      if (response.success) {
        setTransactions(response.data)
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load transactions')
      toast.error('Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this transaction?')) return

    try {
      const response = await apiFetch<{ success: boolean }>(`/transactions/${id}`, {
        method: 'DELETE'
      })
      
      if (response.success) {
        setTransactions(prev => prev.filter(t => t.id !== id))
        toast.success('Transaction deleted successfully')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete transaction')
    }
  }

  const handleEdit = (tx: Transaction) => {
    setEditingTx(tx)
    setEditAmount(tx.amount.toString())
    setEditDescription(tx.description || '')
    setEditMerchant(tx.merchant || '')
  }

  const handleEditSave = async () => {
    if (!editingTx) return
    const newAmount = parseFloat(editAmount)
    if (isNaN(newAmount) || newAmount <= 0) {
      toast.error('Please enter a valid amount')
      return
    }
    setEditSaving(true)
    try {
      const response = await apiFetch<{ success: boolean, data: Transaction }>(`/transactions/${editingTx.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          amount: newAmount,
          description: editDescription,
          merchant: editMerchant
        })
      })
      if (response.success) {
        setTransactions(prev => prev.map(t =>
          t.id === editingTx.id ? { ...t, amount: newAmount, description: editDescription, merchant: editMerchant } : t
        ))
        toast.success('Transaction updated successfully')
        setEditingTx(null)
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update transaction')
    } finally {
      setEditSaving(false)
    }
  }

  let filteredTransactions = transactions.filter(t => {
    const desc = (t.description || '').toLowerCase()
    const merch = (t.merchant || '').toLowerCase()
    const catName = (t.category?.name || '').toLowerCase()
    const q = searchQuery.toLowerCase()
    const matchesSearch =
      desc.includes(q) ||
      merch.includes(q) ||
      catName.includes(q)
    
    const matchesType = filterType === 'all' || t.type === filterType
    
    const rawDate = t.transaction_date || (t as any).date || ''
    let matchesDate = true
    if (dateFrom && rawDate) {
      matchesDate = matchesDate && new Date(rawDate) >= new Date(dateFrom)
    }
    if (dateTo && rawDate) {
      matchesDate = matchesDate && new Date(rawDate) <= new Date(dateTo)
    }

    return matchesSearch && matchesType && matchesDate
  })

  // Sort
  filteredTransactions.sort((a, b) => {
    const dateA = new Date(a.transaction_date || (a as any).date || 0).getTime()
    const dateB = new Date(b.transaction_date || (b as any).date || 0).getTime()
    switch (sortBy) {
      case 'date-desc':
        return dateB - dateA
      case 'date-asc':
        return dateA - dateB
      case 'amount-desc':
        return b.amount - a.amount
      case 'amount-asc':
        return a.amount - b.amount
      default:
        return 0
    }
  })

  // Group by date (only makes sense if sorted by date)
  const isSortedByDate = sortBy === 'date-desc' || sortBy === 'date-asc'
  
  let groupedTransactions: Record<string, Transaction[]> = {}
  if (isSortedByDate) {
    groupedTransactions = filteredTransactions.reduce((groups, transaction) => {
      const date = formatDate(transaction.transaction_date || (transaction as any).date || '') || 'Unknown Date'
      if (!groups[date]) {
        groups[date] = []
      }
      groups[date].push(transaction)
      return groups
    }, {} as Record<string, Transaction[]>)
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

  return (
    <div className="p-6 md:p-10 space-y-6 max-w-6xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Transactions</h1>
          <p className="text-muted-foreground mt-1">View and manage all your past expenses and incomes.</p>
        </div>
      </header>

      {/* Filters and Search */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 p-4 bg-card border border-border rounded-2xl shadow-sm">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input 
            type="text" 
            placeholder="Search by merchant, description, or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 h-10 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
          />
        </div>
        
        <div className="flex items-center gap-2 md:col-span-3">
          <Filter className="w-4 h-4 text-muted-foreground hidden lg:block" />
          <select 
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as any)}
            className="h-10 px-3 w-full bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm cursor-pointer"
          >
            <option value="all">All Types</option>
            <option value="expense">Expenses Only</option>
            <option value="income">Income Only</option>
          </select>
        </div>

        <div className="flex items-center gap-2 md:col-span-4">
          <ArrowUpDown className="w-4 h-4 text-muted-foreground hidden lg:block" />
          <select 
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="h-10 px-3 w-full bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm cursor-pointer"
          >
            <option value="date-desc">Newest First</option>
            <option value="date-asc">Oldest First</option>
            <option value="amount-desc">Highest Amount</option>
            <option value="amount-asc">Lowest Amount</option>
          </select>
        </div>

        <div className="flex items-center gap-2 md:col-span-12 lg:col-span-6 mt-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">From:</span>
          <input 
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="h-10 px-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm"
          />
          <span className="text-sm text-muted-foreground ml-2">To:</span>
          <input 
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="h-10 px-3 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none text-sm"
          />
          {(dateFrom || dateTo) && (
            <button 
              onClick={() => { setDateFrom(''); setDateTo('') }}
              className="text-xs text-primary hover:underline ml-2"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Transaction List */}
      <div className="space-y-6">
        {filteredTransactions.length === 0 ? (
          <div className="text-center py-20 bg-card border border-border rounded-2xl shadow-sm">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted text-muted-foreground mb-4">
              <Search size={24} />
            </div>
            <h3 className="text-lg font-medium text-foreground">No transactions found</h3>
            <p className="text-muted-foreground text-sm mt-1">Try adjusting your search or filters.</p>
          </div>
        ) : isSortedByDate ? (
          Object.entries(groupedTransactions).map(([date, txs], index) => (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={date} 
              className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
            >
              <div className="bg-muted/30 px-6 py-3 border-b border-border/50">
                <h3 className="font-semibold text-sm text-muted-foreground">{date}</h3>
              </div>
              <div className="divide-y divide-border/50">
                {txs.map((tx) => (
                  <TransactionRow key={tx.id} tx={tx} currency={currency} onEdit={handleEdit} onDelete={handleDelete} />
                ))}
              </div>
            </motion.div>
          ))
        ) : (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden"
          >
            <div className="divide-y divide-border/50">
              {filteredTransactions.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} currency={currency} onEdit={handleEdit} onDelete={handleDelete} showDate />
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Inline Edit Modal */}
      <AnimatePresence>
        {editingTx && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            onClick={(e) => { if (e.target === e.currentTarget) setEditingTx(null) }}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-foreground">Edit Transaction</h2>
                <button onClick={() => setEditingTx(null)} className="p-2 rounded-lg hover:bg-muted text-muted-foreground transition-colors">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Amount</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    className="w-full h-11 px-4 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    placeholder="0.00"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
                  <input
                    type="text"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full h-11 px-4 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    placeholder="Transaction description"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground mb-1.5 block">Merchant</label>
                  <input
                    type="text"
                    value={editMerchant}
                    onChange={(e) => setEditMerchant(e.target.value)}
                    className="w-full h-11 px-4 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                    placeholder="Merchant or payee"
                  />
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setEditingTx(null)}
                  className="flex-1 h-11 border border-border rounded-xl font-medium text-muted-foreground hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleEditSave}
                  disabled={editSaving}
                  className="flex-1 h-11 bg-primary text-primary-foreground rounded-xl font-medium hover:bg-primary/90 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {editSaving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                  Save Changes
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function TransactionRow({ tx, currency, onEdit, onDelete, showDate = false }: { tx: Transaction, currency?: string, onEdit: (tx: Transaction) => void, onDelete: (id: string) => void, showDate?: boolean }) {
  return (
    <div className="p-6 flex items-center justify-between group hover:bg-muted/10 transition-colors">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center text-xl shadow-sm border border-border/50 relative">
          {tx.category?.icon || '💰'}
          <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full flex items-center justify-center border-2 border-card ${tx.type === 'income' ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'}`}>
            {tx.type === 'income' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          </div>
        </div>
        <div>
          <p className="font-semibold text-foreground text-base">
            {tx.merchant || tx.description}
          </p>
          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <span className="text-xs uppercase tracking-wider font-medium text-primary">
              {tx.category?.name || 'Uncategorized'}
            </span>
            {tx.merchant && tx.description && (
              <>
                <span className="w-1 h-1 rounded-full bg-border"></span>
                <span className="text-xs text-muted-foreground">{tx.description}</span>
              </>
            )}
            {showDate && (
              <>
                <span className="w-1 h-1 rounded-full bg-border"></span>
                <span className="text-xs text-muted-foreground font-medium">{formatDate(tx.transaction_date)}</span>
              </>
            )}
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-4">
        <p className={`font-bold text-lg ${tx.type === 'income' ? 'text-emerald-500' : 'text-foreground'}`}>
          {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount, currency)}
        </p>
        
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button 
            onClick={() => onEdit(tx)}
            className="p-2 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-lg transition-colors"
            title="Edit Transaction"
          >
            <Edit size={16} />
          </button>
          <button 
            onClick={() => onDelete(tx.id)}
            className="p-2 text-muted-foreground hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
            title="Delete Transaction"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
