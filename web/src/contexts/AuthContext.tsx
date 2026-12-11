'use client'

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { User, Session } from '@supabase/supabase-js'
import { useRouter, usePathname } from 'next/navigation'

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  currency: string
  setCurrency: (c: string) => void
  refreshProfile: () => Promise<void>
  signInWithGoogle: () => Promise<{ error: Error | null }>
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>
  signUpWithEmail: (email: string, password: string, details?: { firstName?: string; lastName?: string; phone?: string }) => Promise<{ error: Error | null; needsConfirmation?: boolean }>
  signInWithPhone: (phone: string) => Promise<{ error: Error | null }>
  verifyPhoneOtp: (phone: string, token: string) => Promise<{ error: Error | null; session: Session | null }>
  signOut: () => Promise<void>
  refreshSession: () => Promise<Session | null>
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  currency: 'USD',
  setCurrency: () => {},
  refreshProfile: async () => {},
  signInWithGoogle: async () => ({ error: null }),
  signInWithEmail: async () => ({ error: null }),
  signUpWithEmail: async () => ({ error: null }),
  signInWithPhone: async () => ({ error: null }),
  verifyPhoneOtp: async () => ({ error: null, session: null }),
  signOut: async () => {},
  refreshSession: async () => null,
})

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [currency, setCurrencyState] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('app_currency') || 'USD'
    }
    return 'USD'
  })
  const supabase = createClient()
  const router = useRouter()
  const pathname = usePathname()

  const setCurrency = (newCurrency: string) => {
    setCurrencyState(newCurrency)
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_currency', newCurrency)
    }
  }

  const refreshProfile = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getSession()
      const token = data.session?.access_token
      if (!token) return

      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'
      const res = await fetch(`${apiUrl}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })
      const json = await res.json()
      if (json.success && json.data?.currency) {
        setCurrency(json.data.currency)
      }
    } catch {
      // Ignore background profile sync error
    }
  }, [supabase])

  const refreshSession = useCallback(async (): Promise<Session | null> => {
    try {
      const { data, error } = await supabase.auth.refreshSession()
      if (error || !data.session) {
        return null
      }
      setSession(data.session)
      setUser(data.session.user)
      return data.session
    } catch {
      return null
    }
  }, [supabase])

  const signInWithGoogle = async (): Promise<{ error: Error | null }> => {
    try {
      const redirectTo = typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback`
        : '/auth/callback'

      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          }
        }
      })
      return { error: error ? new Error(error.message) : null }
    } catch (err: any) {
      return { error: err }
    }
  }

  const signInWithEmail = async (email: string, password: string): Promise<{ error: Error | null }> => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        return { error: new Error(error.message) }
      }
      if (data.session) {
        setSession(data.session)
        setUser(data.session.user)
      }
      return { error: null }
    } catch (err: any) {
      return { error: err }
    }
  }

  const signUpWithEmail = async (
    email: string,
    password: string,
    details?: { firstName?: string; lastName?: string; phone?: string }
  ): Promise<{ error: Error | null; needsConfirmation?: boolean }> => {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'
      const regRes = await fetch(`${apiUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          password,
          first_name: details?.firstName?.trim() || '',
          last_name: details?.lastName?.trim() || '',
          phone: details?.phone?.trim() || '',
        }),
      })
      const regJson = await regRes.json().catch(() => ({}))
      if (!regRes.ok || !regJson.success) {
        return { error: new Error(regJson.message || 'Failed to create account') }
      }

      // Immediately sign in with the newly confirmed account
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        return { error: new Error(error.message) }
      }
      if (data.session) {
        setSession(data.session)
        setUser(data.session.user)
        return { error: null, needsConfirmation: false }
      }
      return { error: null, needsConfirmation: false }
    } catch (err: any) {
      return { error: err }
    }
  }

  const signInWithPhone = async (phone: string): Promise<{ error: Error | null }> => {
    try {
      const formattedPhone = phone.startsWith('+') ? phone.trim() : `+${phone.trim()}`
      const { error } = await supabase.auth.signInWithOtp({
        phone: formattedPhone,
      })
      return { error: error ? new Error(error.message) : null }
    } catch (err: any) {
      return { error: err }
    }
  }

  const verifyPhoneOtp = async (phone: string, token: string): Promise<{ error: Error | null; session: Session | null }> => {
    try {
      const formattedPhone = phone.startsWith('+') ? phone.trim() : `+${phone.trim()}`
      const { data, error } = await supabase.auth.verifyOtp({
        phone: formattedPhone,
        token: token.trim(),
        type: 'sms',
      })

      if (error) {
        return { error: new Error(error.message), session: null }
      }

      if (data.session) {
        setSession(data.session)
        setUser(data.session.user)
      }
      return { error: null, session: data.session }
    } catch (err: any) {
      return { error: err, session: null }
    }
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch (e) {
      console.error('Error during signOut:', e)
    } finally {
      setUser(null)
      setSession(null)
      router.push('/login')
    }
  }

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (session?.user) {
          setSession(session)
          setUser(session.user)
        } else {
          setSession(null)
          setUser(null)
        }
      } catch (err) {
        console.error('Failed to get initial session:', err)
        setSession(null)
        setUser(null)
      } finally {
        setLoading(false)
      }
    }

    initializeAuth()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, updatedSession) => {
        if (updatedSession?.user) {
          setSession(updatedSession)
          setUser(updatedSession.user)
        } else {
          setSession(null)
          setUser(null)
        }
        setLoading(false)

        if (_event === 'SIGNED_OUT') {
          router.push('/login')
        }
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [supabase, router])

  useEffect(() => {
    if (!loading) {
      const isAuthPage = pathname?.startsWith('/login') || pathname?.startsWith('/auth')
      if (!user && !isAuthPage) {
        router.push('/login')
      } else if (user && isAuthPage) {
        router.push('/')
      }
    }
  }, [user, loading, pathname, router])

  useEffect(() => {
    if (user) {
      refreshProfile()
    }
  }, [user, refreshProfile])

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        currency,
        setCurrency,
        refreshProfile,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signInWithPhone,
        verifyPhoneOtp,
        signOut,
        refreshSession,
      }}
    >
      {loading ? (
        <div className="flex h-screen items-center justify-center bg-background">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        </div>
      ) : (
        <div className="flex min-h-screen w-full">
          {children}
        </div>
      )}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)

