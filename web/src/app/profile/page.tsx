'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from 'next-themes'
import { createClient } from '@/lib/supabase/client'
import { Loader2, LogOut, User, Mail, Phone, Save, CreditCard, Moon, Sun, Monitor, Bell, Shield, Lock, FileText, Download, CheckCircle, Key, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'

interface Profile {
  id: string
  full_name: string | null
  email: string | null
  phone: string | null
  currency: string
  avatar_url: string | null
}

export default function ProfilePage() {
  const { user, signOut, setCurrency: setGlobalCurrency } = useAuth()
  const { theme, setTheme } = useTheme()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'personal' | 'notifications' | 'security' | 'privacy' | 'terms'>('personal')

  // Form states
  const [fullName, setFullName] = useState('')
  const [currency, setCurrency] = useState('USD')

  // Preferences states
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [pushNotifications, setPushNotifications] = useState(true)
  const [budgetAlerts, setBudgetAlerts] = useState(true)
  const [prefSaving, setPrefSaving] = useState(false)
  const [exporting, setExporting] = useState(false)

  // Security form states
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordSaving, setPasswordSaving] = useState(false)

  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const fetchProfile = async () => {
      try {
        const response = await apiFetch<{ success: boolean, data: Profile }>('/profile')
        if (response.success) {
          setProfile(response.data)
          setFullName(response.data.full_name || '')
          setCurrency(response.data.currency || 'USD')
          if (response.data.currency) {
            setGlobalCurrency(response.data.currency)
          }
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load profile')
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()

    // Load notification preferences from backend DB
    const fetchPreferences = async () => {
      try {
        const res = await apiFetch<{ success: boolean; data: any }>('/notifications/preferences')
        if (res.success && res.data) {
          setEmailNotifications(res.data.email_notifications ?? true)
          setPushNotifications(res.data.push_notifications ?? true)
          setBudgetAlerts(res.data.budget_alerts ?? true)
        }
      } catch {
        // Use default values silently
      }
    }
    fetchPreferences()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    try {
      const response = await apiFetch<{ success: boolean, data: Profile }>('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          full_name: fullName,
          currency: currency
        })
      })

      if (response.success) {
        setProfile(response.data)
        setGlobalCurrency(currency)
        toast.success('Profile updated successfully')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault()
    setPrefSaving(true)
    try {
      await apiFetch('/notifications/preferences', {
        method: 'PUT',
        body: JSON.stringify({
          email_notifications: emailNotifications,
          push_notifications: pushNotifications,
          budget_alerts: budgetAlerts,
        })
      })
      toast.success('Notification preferences saved')
    } catch (err: any) {
      toast.error(err.message || 'Failed to save preferences')
    } finally {
      setPrefSaving(false)
    }
  }

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPassword) {
      toast.error('Please enter a new password')
      return
    }
    if (newPassword.length < 6) {
      toast.error('Password must be at least 6 characters')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setPasswordSaving(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password: newPassword })
      if (error) {
        toast.error(error.message || 'Failed to update password')
      } else {
        setNewPassword('')
        setConfirmPassword('')
        toast.success('Password updated successfully')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update password')
    } finally {
      setPasswordSaving(false)
    }
  }

  const handleExportData = async () => {
    setExporting(true)
    try {
      const res = await apiFetch<{ success: boolean; data: any[] }>('/transactions')
      const transactions = res.data || []
      const csvHeader = 'ID,Date,Type,Amount,Category,Description,Merchant\n'
      const csvRows = transactions.map((t: any) => 
        `"${t.id}","${t.transaction_date || t.date || ''}","${t.type}","${t.amount}","${t.category?.name || ''}","${t.description || ''}","${t.merchant || ''}"`
      ).join('\n')
      
      const blob = new Blob([csvHeader + csvRows], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `transactions_export_${new Date().toISOString().split('T')[0]}.csv`
      a.click()
      window.URL.revokeObjectURL(url)
      toast.success('Transaction data exported successfully')
    } catch (err: any) {
      toast.error('Failed to export data')
    } finally {
      setExporting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="p-6 md:p-10 max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <header className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Profile & Settings</h1>
          <p className="text-muted-foreground mt-1">Manage your account and app preferences.</p>
        </div>
        <button 
          onClick={() => signOut()}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl transition-colors font-medium text-sm cursor-pointer"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Column: User Card & Navigation Tabs */}
        <div className="md:col-span-4 space-y-6">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User size={40} />}
            </div>
            <h2 className="font-semibold text-lg text-foreground">{profile?.full_name || user?.email || 'Expense Tracker User'}</h2>
            
            <div className="mt-6 w-full space-y-3">
              {(profile?.email || user?.email) && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
                  <Mail size={16} />
                  <span className="truncate">{profile?.email || user?.email}</span>
                </div>
              )}
              {profile?.phone && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
                  <Phone size={16} />
                  <span>{profile.phone}</span>
                </div>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-card border border-border shadow-sm">
            <nav className="space-y-1 text-sm font-medium">
              <button 
                onClick={() => setActiveTab('personal')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${activeTab === 'personal' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
              >
                <User size={18} />
                Personal Info
              </button>
              <button 
                onClick={() => setActiveTab('notifications')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${activeTab === 'notifications' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
              >
                <Bell size={18} />
                Notifications
              </button>
              <button 
                onClick={() => setActiveTab('security')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${activeTab === 'security' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
              >
                <Shield size={18} />
                Security
              </button>
              <button 
                onClick={() => setActiveTab('privacy')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${activeTab === 'privacy' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
              >
                <Lock size={18} />
                Privacy & Data
              </button>
              <button 
                onClick={() => setActiveTab('terms')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${activeTab === 'terms' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'}`}
              >
                <FileText size={18} />
                Terms of Service
              </button>
            </nav>
          </div>
        </div>

        {/* Right Column: Tab Content */}
        <div className="md:col-span-8 space-y-6">
          {activeTab === 'personal' && (
            <>
              <form onSubmit={handleSave} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
                <h3 className="font-semibold text-lg border-b border-border pb-4">Personal Information</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Full Name</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <User size={18} />
                      </span>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full pl-12 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Default Currency</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <CreditCard size={18} />
                      </span>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="w-full pl-12 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all appearance-none cursor-pointer"
                      >
                        <option value="USD">USD ($) - US Dollar</option>
                        <option value="EUR">EUR (€) - Euro</option>
                        <option value="GBP">GBP (£) - British Pound</option>
                        <option value="INR">INR (₹) - Indian Rupee</option>
                        <option value="JPY">JPY (¥) - Japanese Yen</option>
                        <option value="AUD">AUD ($) - Australian Dollar</option>
                        <option value="CAD">CAD ($) - Canadian Dollar</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-11 px-6 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                    ) : (
                      <><Save className="w-4 h-4" /> Save Changes</>
                    )}
                  </button>
                </div>
              </form>

              {/* Theme Settings */}
              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
                <h3 className="font-semibold text-lg border-b border-border pb-4">Appearance</h3>
                
                <div className="space-y-4">
                  <label className="text-sm font-medium mb-1.5 block text-foreground">Theme Mode</label>
                  {mounted && (
                    <div className="grid grid-cols-3 gap-3">
                      <button
                        onClick={() => setTheme('light')}
                        className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all cursor-pointer ${theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                      >
                        <Sun className="w-6 h-6 mb-2" />
                        <span className="text-sm font-medium">Light</span>
                      </button>
                      <button
                        onClick={() => setTheme('dark')}
                        className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all cursor-pointer ${theme === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                      >
                        <Moon className="w-6 h-6 mb-2" />
                        <span className="text-sm font-medium">Dark</span>
                      </button>
                      <button
                        onClick={() => setTheme('system')}
                        className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all cursor-pointer ${theme === 'system' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                      >
                        <Monitor className="w-6 h-6 mb-2" />
                        <span className="text-sm font-medium">System</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeTab === 'notifications' && (
            <form onSubmit={handleSavePreferences} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
              <h3 className="font-semibold text-lg border-b border-border pb-4">Notification Preferences</h3>
              
              <div className="space-y-5">
                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div>
                    <h4 className="font-medium text-foreground">Email Summaries</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">Receive monthly spending reports and AI insights via email.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={emailNotifications}
                    onChange={(e) => setEmailNotifications(e.target.checked)}
                    className="w-5 h-5 accent-primary cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div>
                    <h4 className="font-medium text-foreground">Push Notifications</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">Real-time alerts for transaction limits and anomaly detections.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={pushNotifications}
                    onChange={(e) => setPushNotifications(e.target.checked)}
                    className="w-5 h-5 accent-primary cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-background">
                  <div>
                    <h4 className="font-medium text-foreground">Budget Warnings</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">Alert when total expenses exceed 85% of monthly category budget.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={budgetAlerts}
                    onChange={(e) => setBudgetAlerts(e.target.checked)}
                    className="w-5 h-5 accent-primary cursor-pointer"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-end">
                <button
                  type="submit"
                  disabled={prefSaving}
                  className="h-11 px-6 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {prefSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : <><Save className="w-4 h-4" /> Save Preferences</>}
                </button>
              </div>
            </form>
          )}

          {activeTab === 'security' && (
            <div className="space-y-6">
              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
                <div className="flex items-center gap-3 border-b border-border pb-4">
                  <ShieldCheck className="w-6 h-6 text-emerald-500" />
                  <h3 className="font-semibold text-lg">Account Security Status</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-muted/40 border border-border">
                    <span className="text-xs text-muted-foreground uppercase font-semibold">Auth Provider</span>
                    <p className="font-medium text-foreground mt-1 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-500" /> Supabase Authentication
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-muted/40 border border-border">
                    <span className="text-xs text-muted-foreground uppercase font-semibold">User Session Token</span>
                    <p className="font-mono text-xs text-foreground mt-1 truncate">
                      {user?.id || profile?.id || 'Active Authenticated Session'}
                    </p>
                  </div>
                </div>
              </div>

              <form onSubmit={handlePasswordChange} className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
                <h3 className="font-semibold text-lg border-b border-border pb-4">Change Password</h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">New Password</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <Key size={18} />
                      </span>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Confirm New Password</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                        <Key size={18} />
                      </span>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-border flex justify-end">
                  <button
                    type="submit"
                    disabled={passwordSaving}
                    className="h-11 px-6 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {passwordSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Update Password
                  </button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
              <h3 className="font-semibold text-lg border-b border-border pb-4">Privacy & Data Controls</h3>
              
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-border bg-background space-y-3">
                  <h4 className="font-medium text-foreground">Export Account Data</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Download a full copy of your transaction history, categories, and financial logs in CSV format.
                  </p>
                  <button
                    onClick={handleExportData}
                    disabled={exporting}
                    className="h-10 px-4 bg-primary/10 text-primary font-medium text-sm rounded-lg hover:bg-primary/20 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                    Export CSV Data
                  </button>
                </div>

                <div className="p-4 rounded-xl border border-border bg-background space-y-2">
                  <h4 className="font-medium text-foreground">Row Level Security (RLS) Policy</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Your data is strictly isolated using Supabase PostgreSQL RLS. Only your authenticated user account can access or modify your transactions.
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-6">
              <h3 className="font-semibold text-lg border-b border-border pb-4">Terms of Service & Privacy Policy</h3>
              
              <div className="prose dark:prose-invert text-xs text-muted-foreground space-y-4 leading-relaxed max-h-[400px] overflow-y-auto pr-2">
                <p className="font-medium text-foreground">Last Updated: August 2026</p>
                <p>
                  Welcome to Smart AI Expense Tracker. By accessing or using our application across Web and Android platforms, you agree to be bound by these terms.
                </p>
                <h4 className="font-semibold text-foreground text-sm">1. Data Ownership</h4>
                <p>
                  All financial records, transaction receipts, and personal budget allocations created in your account remain strictly your personal property.
                </p>
                <h4 className="font-semibold text-foreground text-sm">2. AI Features & Security</h4>
                <p>
                  AI categorization and OCR features process transaction metadata securely via backend servers. Credentials and API keys are never stored on client devices.
                </p>
                <h4 className="font-semibold text-foreground text-sm">3. Platform Consistency</h4>
                <p>
                  Your data automatically synchronizes across all official clients using the unified REST backend and database services.
                </p>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
