'use client'

import { useEffect, useState, useRef } from 'react'
import { apiFetch, apiUpload } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { getCurrencySymbol } from '@/lib/formatters'
import { useRouter } from 'next/navigation'
import { Loader2, Receipt, Image as ImageIcon, Mic, MicOff, CreditCard, Plus, X, Tag } from 'lucide-react'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'

interface Category {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
}

export default function AddTransactionPage() {
  const { currency } = useAuth()
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [scanningOcr, setScanningOcr] = useState(false)

  const [type, setType] = useState<'expense' | 'income'>('expense')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [merchant, setMerchant] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Credit Card')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])

  // New Category Modal states
  const [isNewCategoryModalOpen, setIsNewCategoryModalOpen] = useState(false)
  const [newCatName, setNewCatName] = useState('')
  const [newCatIcon, setNewCatIcon] = useState('🛍️')
  const [newCatType, setNewCatType] = useState<'expense' | 'income'>('expense')
  const [creatingCategory, setCreatingCategory] = useState(false)

  const recognitionRef = useRef<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCatName.trim()) {
      toast.error('Please enter a category name')
      return
    }

    setCreatingCategory(true)
    try {
      const response = await apiFetch<{ success: boolean; data: Category }>('/categories', {
        method: 'POST',
        body: JSON.stringify({
          name: newCatName.trim(),
          type: newCatType,
          icon: newCatIcon,
          color: '#6366F1'
        })
      })

      if (response.success && response.data) {
        setCategories(prev => [...prev, response.data])
        if (response.data.type === type) {
          setCategoryId(response.data.id)
        }
        toast.success(`Category "${response.data.name}" created!`)
        setIsNewCategoryModalOpen(false)
        setNewCatName('')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to create category')
    } finally {
      setCreatingCategory(false)
    }
  }

  const handleVoiceCommand = async (transcript: string) => {
    toast.info(`Processing: "${transcript}"`)
    try {
      const response = await apiFetch<{ success: boolean; data: any }>('/voice/parse', {
        method: 'POST',
        body: JSON.stringify({ transcript })
      })
      if (response.success && response.data) {
        const parsed = response.data
        if (parsed.amount) setAmount(parsed.amount.toString())
        if (parsed.description) setDescription(parsed.description)
        if (parsed.merchant) setMerchant(parsed.merchant)
        if (parsed.type) setType(parsed.type)
        if (parsed.payment_method) setPaymentMethod(parsed.payment_method)
        if (parsed.date) setDate(parsed.date)
        if (parsed.category) {
          const matchingCat = categories.find(c =>
            c.name.toLowerCase().includes(parsed.category.toLowerCase()) ||
            parsed.category.toLowerCase().includes(c.name.toLowerCase())
          )
          if (matchingCat) setCategoryId(matchingCat.id)
        }
        toast.success(`AI parsed: ${parsed.description || transcript} — ₹${parsed.amount || '?'}`, { duration: 4000 })
      } else {
        setDescription(transcript)
        const numbers = transcript.match(/\d+(\.\d+)?/g)
        if (numbers) setAmount(numbers[0])
      }
    } catch {
      setDescription(transcript)
      const numbers = transcript.match(/\d+(\.\d+)?/g)
      if (numbers) setAmount(numbers[0])
      toast.success(`Heard: "${transcript}"`)
    }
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

  const handleOcrScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setScanningOcr(true)
    toast.info('Scanning receipt with AI OCR...')

    try {
      const formData = new FormData()
      formData.append('receipt', file)

      const result = await apiUpload<{ success: boolean; data: any; message?: string }>('/ocr/process', formData)

      if (result.success && result.data) {
        const { amount: scannedAmount, merchant: scannedMerchant, date: scannedDate, suggested_category } = result.data
        if (scannedAmount) setAmount(scannedAmount.toString())
        if (scannedMerchant) setMerchant(scannedMerchant)
        if (scannedDate) setDate(scannedDate)
        if (scannedMerchant || scannedDate) setDescription(`Receipt from ${scannedMerchant || 'Store'}`)

        if (suggested_category) {
          const matchingCat = categories.find(c =>
            c.name.toLowerCase().includes(suggested_category.toLowerCase()) ||
            suggested_category.toLowerCase().includes(c.name.toLowerCase())
          )
          if (matchingCat) setCategoryId(matchingCat.id)
        }

        toast.success(`Receipt scanned! Amount: ₹${scannedAmount}, Merchant: ${scannedMerchant || 'Unknown'}`, { duration: 4000 })
      } else {
        toast.error(result.message || 'Failed to scan receipt')
      }
    } catch (err: any) {
      toast.error('Failed to scan receipt. Please check the image and try again.')
    } finally {
      setScanningOcr(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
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
        date: date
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

      {/* OCR Scanner Card */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-primary/10 to-accent/10 border border-primary/20 shadow-sm relative overflow-hidden flex items-center justify-between">
        <div className="relative z-10">
          <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-primary" />
            Scan Receipt (AI OCR)
          </h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Upload a receipt and let AI extract the amount, merchant, and date automatically.
          </p>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleOcrScan}
            accept="image/*"
            className="hidden"
          />

          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={scanningOcr}
            className="mt-4 px-4 py-2 bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer shadow-sm disabled:opacity-50"
          >
            {scanningOcr ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Scanning Receipt...</>
            ) : (
              <><Receipt size={16} /> Select Receipt Image</>
            )}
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
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">{getCurrencySymbol(currency)}</span>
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
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-sm font-medium block text-foreground">Category</label>
                <button
                  type="button"
                  onClick={() => setIsNewCategoryModalOpen(true)}
                  className="flex items-center gap-1 text-xs text-primary hover:underline font-medium cursor-pointer"
                >
                  <Plus size={14} /> New Category
                </button>
              </div>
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
                    <option value="UPI">UPI (GPay/PhonePe/Paytm)</option>
                    <option value="Credit Card">Credit Card</option>
                    <option value="Debit Card">Debit Card</option>
                    <option value="Cash">Cash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Mobile Wallet">Mobile Wallet</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || loading}
          className="w-full h-12 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
        >
          {submitting ? (
            <><Loader2 className="w-5 h-5 animate-spin" /> Saving...</>
          ) : (
            `Save ${type === 'expense' ? 'Expense' : 'Income'}`
          )}
        </button>
      </form>

      {/* New Category Modal */}
      <AnimatePresence>
        {isNewCategoryModalOpen && (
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
                    <Tag size={20} />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">Add Custom Category</h3>
                </div>
                <button
                  onClick={() => setIsNewCategoryModalOpen(false)}
                  className="p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateCategory} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block text-foreground">Category Name</label>
                  <input
                    type="text"
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="e.g. Subscriptions, Gym, Coffee"
                    required
                    className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Category Type</label>
                    <select
                      value={newCatType}
                      onChange={(e) => setNewCatType(e.target.value as any)}
                      className="w-full px-3 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm cursor-pointer"
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Icon Emoji</label>
                    <input
                      type="text"
                      value={newCatIcon}
                      onChange={(e) => setNewCatIcon(e.target.value)}
                      placeholder="Emoji e.g. 🏋️"
                      maxLength={4}
                      className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-center text-xl"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-border flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsNewCategoryModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-border text-muted-foreground hover:bg-muted text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={creatingCategory}
                    className="px-5 py-2.5 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all text-sm flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {creatingCategory ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Adding...</>
                    ) : (
                      'Create Category'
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
