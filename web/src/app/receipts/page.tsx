'use client'

import { useEffect, useState, useRef } from 'react'
import { apiFetch, apiUpload } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { getCurrencySymbol } from '@/lib/formatters'
import { useRouter } from 'next/navigation'
import { Loader2, Receipt, Image as ImageIcon, Upload, Check, CreditCard, Sparkles, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import { motion } from 'framer-motion'

interface Category {
  id: string
  name: string
  icon: string
  type: 'income' | 'expense'
}

interface OCRParsedData {
  merchant: string
  amount: number
  date: string
  suggested_category: string
  items: string[]
  raw_text: string
  confidence: number
}

export default function ReceiptScannerPage() {
  const { currency } = useAuth()
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [loadingCats, setLoadingCats] = useState(true)
  const [scanning, setScanning] = useState(false)
  const [saving, setSaving] = useState(false)
  
  // OCR Extracted state & User review state
  const [extractedData, setExtractedData] = useState<OCRParsedData | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  
  // Editable form fields after scan
  const [merchant, setMerchant] = useState('')
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [description, setDescription] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Credit Card')

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await apiFetch<{ success: boolean; data: Category[] }>('/categories')
        if (response.success && response.data) {
          setCategories(response.data)
          const firstExpense = response.data.find(c => c.type === 'expense')
          if (firstExpense) setCategoryId(firstExpense.id)
        }
      } catch (err: any) {
        toast.error(err.message || 'Failed to load categories')
      } finally {
        setLoadingCats(false)
      }
    }
    fetchCategories()
  }, [])

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Show image preview
    const url = URL.createObjectURL(file)
    setPreviewUrl(url)
    setScanning(true)
    toast.info('Scanning receipt with Gemini AI Vision...')

    try {
      const formData = new FormData()
      formData.append('receipt', file)

      const response = await apiUpload<{ success: boolean; data: OCRParsedData; message?: string }>('/ocr/process', formData)

      if (response.success && response.data) {
        const data = response.data
        setExtractedData(data)

        // Populate review form fields
        setMerchant(data.merchant || 'Store')
        setAmount(data.amount ? data.amount.toString() : '0.00')
        setDate(data.date || new Date().toISOString().split('T')[0])
        setDescription(`Receipt at ${data.merchant || 'Store'}`)

        // Match suggested category
        if (data.suggested_category && categories.length > 0) {
          const matched = categories.find(c =>
            c.name.toLowerCase().includes(data.suggested_category.toLowerCase()) ||
            data.suggested_category.toLowerCase().includes(c.name.toLowerCase())
          )
          if (matched) setCategoryId(matched.id)
        }

        toast.success(`Receipt scanned! Extracted ₹${data.amount || 0} from ${data.merchant || 'Store'}`, { duration: 4000 })
      } else {
        toast.error(response.message || 'Failed to extract receipt data')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to process receipt image')
    } finally {
      setScanning(false)
    }
  }

  const handleSaveTransaction = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) {
      toast.error('Please enter a valid amount')
      return
    }
    if (!categoryId) {
      toast.error('Please select a category')
      return
    }

    setSaving(true)
    try {
      const payload = {
        amount: parseFloat(amount),
        description: description || `Receipt from ${merchant}`,
        merchant: merchant || null,
        type: 'expense',
        category_id: categoryId,
        payment_method: paymentMethod,
        date: date,
        ai_generated: true,
      }

      const response = await apiFetch<{ success: boolean }>('/transactions', {
        method: 'POST',
        body: JSON.stringify(payload)
      })

      if (response.success) {
        toast.success('Transaction confirmed and saved to database!')
        router.push('/transactions')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to save transaction')
    } finally {
      setSaving(false)
    }
  }

  const expenseCategories = categories.filter(c => c.type === 'expense')

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-3">
          <Receipt className="w-8 h-8 text-primary" />
          AI Receipt Scanner
        </h1>
        <p className="text-muted-foreground mt-1">
          Upload receipt image to automatically extract merchant, amount, date, and category.
        </p>
      </header>

      {/* Upload Zone */}
      <div className="p-8 rounded-2xl bg-card border-2 border-dashed border-border hover:border-primary/50 transition-colors text-center space-y-4 relative overflow-hidden">
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="image/*"
          className="hidden"
        />

        {previewUrl ? (
          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <img
              src={previewUrl}
              alt="Scanned Receipt Preview"
              className="w-48 h-64 object-cover rounded-xl border border-border shadow-md"
            />
            <div className="text-left space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <Check size={14} /> Image Uploaded
              </span>
              <h3 className="font-semibold text-foreground">Selected Receipt</h3>
              <p className="text-xs text-muted-foreground">Click below to choose a different image</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={scanning}
                className="mt-2 px-4 py-2 bg-muted text-foreground hover:bg-muted/80 rounded-xl text-xs font-medium transition-colors cursor-pointer"
              >
                Change Image
              </button>
            </div>
          </div>
        ) : (
          <div className="py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto">
              <Upload size={32} />
            </div>
            <div>
              <p className="font-semibold text-lg text-foreground">Upload or Snap Receipt</p>
              <p className="text-sm text-muted-foreground mt-1">Supports PNG, JPG, WEBP receipt images (max 10MB)</p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={scanning}
              className="px-6 py-3 bg-primary text-primary-foreground hover:bg-primary/90 rounded-xl font-medium shadow-md transition-all flex items-center gap-2 mx-auto cursor-pointer"
            >
              {scanning ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Scanning with AI...</>
              ) : (
                <><ImageIcon size={18} /> Select Image File</>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Review and Edit Form (Shows up when extracted or manually populated) */}
      {(extractedData || previewUrl) && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-6 md:p-8 rounded-2xl bg-card border border-border shadow-lg space-y-6"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div>
              <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                Review & Confirm Details
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Verify AI extracted values before saving to your transactions database.
              </p>
            </div>

            {extractedData?.confidence && (
              <span className="px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-semibold">
                AI Confidence: {Math.round(extractedData.confidence * 100)}%
              </span>
            )}
          </div>

          <form onSubmit={handleSaveTransaction} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Merchant / Store</label>
                <input
                  type="text"
                  value={merchant}
                  onChange={(e) => setMerchant(e.target.value)}
                  placeholder="e.g. Star Supermarket"
                  required
                  className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all font-medium"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Extracted Total Amount</label>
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
                    className="w-full pl-8 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-lg font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Receipt Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                  className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Assigned Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                  className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all cursor-pointer"
                >
                  {expenseCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.icon} {c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes about this receipt"
                  className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                />
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all cursor-pointer"
                >
                  <option value="UPI">UPI (GPay/PhonePe)</option>
                  <option value="Credit Card">Credit Card</option>
                  <option value="Debit Card">Debit Card</option>
                  <option value="Cash">Cash</option>
                </select>
              </div>
            </div>

            {extractedData?.items && extractedData.items.length > 0 && (
              <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wider">Detected Line Items</p>
                <div className="flex flex-wrap gap-2">
                  {extractedData.items.map((item, idx) => (
                    <span key={idx} className="px-2.5 py-1 bg-background border border-border rounded-lg text-xs font-medium text-foreground">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={saving}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer disabled:opacity-50"
            >
              {saving ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> Saving Transaction...</>
              ) : (
                <><Check size={20} /> Confirm & Save Transaction to Database</>
              )}
            </button>
          </form>
        </motion.div>
      )}
    </div>
  )
}
