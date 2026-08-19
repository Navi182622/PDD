'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { useTheme } from 'next-themes'
import { Loader2, LogOut, User, Mail, Phone, Save, CreditCard, Moon, Sun, Monitor, Bell, Shield, Lock, FileText } from 'lucide-react'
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
  const { signOut } = useAuth()
  const { theme, setTheme } = useTheme()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form states
  const [fullName, setFullName] = useState('')
  const [currency, setCurrency] = useState('USD')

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
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load profile')
        toast.error('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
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
        toast.success('Profile updated successfully')
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update profile')
    } finally {
      setSaving(false)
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
          className="flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-xl transition-colors font-medium text-sm"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </header>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Left Column: User Card & Quick Links */}
        <div className="md:col-span-4 space-y-6">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-primary to-accent flex items-center justify-center text-white text-3xl font-bold mb-4 shadow-lg">
              {profile?.full_name ? profile.full_name.charAt(0).toUpperCase() : <User size={40} />}
            </div>
            <h2 className="font-semibold text-lg text-foreground">{profile?.full_name || 'Anonymous User'}</h2>
            
            <div className="mt-6 w-full space-y-3">
              {profile?.email && (
                <div className="flex items-center gap-3 text-sm text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
                  <Mail size={16} />
                  <span className="truncate">{profile.email}</span>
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
              <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-primary/10 text-primary transition-colors">
                <User size={18} />
                Personal Info
              </button>
              <button onClick={() => toast.info('Coming soon!')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
                <Bell size={18} />
                Notifications
              </button>
              <button onClick={() => toast.info('Coming soon!')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
                <Shield size={18} />
                Security
              </button>
              <button onClick={() => toast.info('Coming soon!')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
                <Lock size={18} />
                Privacy
              </button>
              <button onClick={() => toast.info('Coming soon!')} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors">
                <FileText size={18} />
                Terms of Service
              </button>
            </nav>
          </div>
        </div>

        {/* Right Column: Edit Forms */}
        <div className="md:col-span-8 space-y-6">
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
                className="h-11 px-6 bg-primary text-primary-foreground font-medium rounded-xl hover:bg-primary/90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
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
              <label className="text-sm font-medium mb-1.5 block text-foreground">Theme</label>
              {mounted && (
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setTheme('light')}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${theme === 'light' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                  >
                    <Sun className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">Light</span>
                  </button>
                  <button
                    onClick={() => setTheme('dark')}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${theme === 'dark' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                  >
                    <Moon className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">Dark</span>
                  </button>
                  <button
                    onClick={() => setTheme('system')}
                    className={`flex flex-col items-center justify-center p-4 rounded-xl border-2 transition-all ${theme === 'system' ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:bg-muted'}`}
                  >
                    <Monitor className="w-6 h-6 mb-2" />
                    <span className="text-sm font-medium">System</span>
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
