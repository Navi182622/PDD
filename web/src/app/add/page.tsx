'use client'

import { useEffect, useState, useRef } from 'react'
import { apiFetch } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2, Receipt, Image as ImageIcon, Mic, MicOff, CreditCard } from 'lucide-react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

interface Category {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
}

export default function AddTransactionPage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isListening, setIsListening] = useState(false)

  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [merchant, setMerchant] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Credit Card')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])

  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await apiFetch<{ success: boolean, data: Category[] }>('/categories')
        if (response.success) {
          setCategories(response.data)
          const firstCat = response.data.find(c => c.type === type)
          if (firstCat) setCategoryId(firstCat.id)
        }
      } catch (err: any) {
        toast.error(err.message || 'Failed to load categories')
      } finally {
        setLoading(false)
      }
    }
    fetchCategories()

    // Initialize Speech Recognition
    if (typeof window !== 'undefined') {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition()
        recognition.continuous = false
        recognition.interimResults = false
        recognition.lang = 'en-US'

        recognition.onstart = () => {
          setIsListening(true)
          toast.info('Listening... Speak your expense description and amount.')
        }

        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript
          handleVoiceCommand(transcript)
        }

        recognition.onerror = (event: any) => {
          console.error('Speech recognition error', event.error)
          toast.error('Voice input failed. Please try again.')
          setIsListening(false)
        }

        recognition.onend = () => {
          setIsListening(false)
        }

        recognitionRef.current = recognition
      }
    }
  }, [])

  useEffect(() => {
    const currentCat = categories.find(c => c.id === categoryId)
    if (currentCat && currentCat.type !== type) {
      const firstCat = categories.find(c => c.type === type)
      if (firstCat) setCategoryId(firstCat.id)
    }
  }, [type, categories, categoryId])

  const handleVoiceCommand = (transcript: string) => {
    // Very basic voice parsing logic (can be replaced with AI later)
    toast.success(`Heard: "${transcript}"`)
    
    // Attempt to extract a number for amount
    const numbers = transcript.match(/\d+(\.\d+)?/g)
    if (numbers && numbers.length > 0) {
      setAmount(numbers[0])
    }

    // Set the rest as description
    setDescription(transcript)
  }

  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      toast.error('Voice input is not supported in this browser.')
      return
    }

    if (isListening) {
      recognitionRef.current.stop()
    } else {
      recognitionRef.current.start()
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || !description || !categoryId) return

    try {
      setSubmitting(true)
      
      const payload = {
        amount: parseFloat(amount),
        description,
        merchant: merchant || null,
        type,
        category_id: categoryId,
        payment_method: type === 'expense' ? paymentMethod : null,
        transaction_date: date
      }

      const response = await apiFetch<{ success: boolean }>('/transactions', {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      if (response.success) {
        toast.success('Transaction added successfully!')
        router.push('/transactions')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to create transaction')
      setSubmitting(false)
    }
  }

  const filteredCategories = categories.filter(c => c.type === type)

  return (
    <div className="p-6 md:p-10 max-w-3xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Add Transaction</h1>
          <p className="text-muted-foreground mt-1">Track a new expense or income</p>
        </div>
        
        <button
          type="button"
          onClick={toggleVoiceInput}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
            isListening 
              ? 'bg-rose-500 text-white animate-pulse shadow-lg shadow-rose-500/20' 
              : 'bg-primary/10 text-primary hover:bg-primary/20'
          }`}
        >
          {isListening ? <Mic size={18} /> : <MicOff size={18} />}
          {isListening ? 'Listening...' : 'Voice Assist'}
        </button>
      </header>

      {/* OCR Placeholder */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 shadow-sm relative overflow-hidden flex items-center justify-between">
        <div className="relative z-10">
          <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary" />
            Scan Receipt (AI OCR)
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Upload a receipt and let AI extract the amount, merchant, and date automatically.
          </p>
          <button type="button" disabled className="mt-4 px-4 py-2 bg-background border border-border text-muted-foreground rounded-lg text-sm font-medium opacity-70 cursor-not-allowed flex items-center gap-2">
            <Receipt size={16} /> Select Image
          </button>
        </div>
        <div className="absolute -right-6 -top-6 text-primary/10">
          <Receipt size={120} />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 md:p-8 rounded-2xl bg-card border border-border shadow-sm space-y-6">
        <div className="flex bg-muted p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setType('expense')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
              type === 'expense' 
                ? 'bg-background text-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Expense
          </button>
          <button
            type="button"
            onClick={() => setType('income')}
            className={`flex-1 py-2.5 text-sm font-medium rounded-lg transition-all ${
              type === 'income' 
                ? 'bg-background text-foreground shadow-sm' 
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Income
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block text-foreground">Amount</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">$</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  required
                  className="w-full pl-8 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-lg font-semibold"
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-1.5 block text-foreground">Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-foreground"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block text-foreground">Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What was this for?"
                required
                className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-1.5 block text-foreground">Merchant (Optional)</label>
              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder={type === 'expense' ? "Where did you spend it?" : "Who paid you?"}
                className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block text-foreground">Category</label>
              <div className="relative">
                {loading ? (
                  <div className="w-full px-4 h-12 bg-background border border-border rounded-xl flex items-center text-muted-foreground text-sm">
                    Loading categories...
                  </div>
                ) : (
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    required
                    className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all appearance-none cursor-pointer"
                  >
                    {filteredCategories.map(c => (
                      <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            {type === 'expense' && (
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Payment Method</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                    <CreditCard size={18} />
                  </span>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full pl-12 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all appearance-none cursor-pointer"
                  >
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Mobile Wallet">Mobile Wallet (Apple/Google Pay)</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || loading}
          className="w-full h-12 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {submitting ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Saving...</>
          ) : (
            `Save ${type === 'expense' ? 'Expense' : 'Income'}`
          )}
        </button>
      </form>
    </div>
  )
}
