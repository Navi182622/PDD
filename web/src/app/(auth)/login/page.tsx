'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { Smartphone, Mail, Lock, User, ArrowRight, Loader2, Wallet, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react'

export default function LoginPage() {
  const [authMode, setAuthMode] = useState<'EMAIL' | 'PHONE'>('EMAIL')
  const [isSignUp, setIsSignUp] = useState(false)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [signupPhone, setSignupPhone] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [countryCode, setCountryCode] = useState('+91')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState<'INITIAL' | 'OTP'>('INITIAL')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [countdown, setCountdown] = useState(0)

  const router = useRouter()
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, signInWithPhone, verifyPhoneOtp } = useAuth()

  useEffect(() => {
    let timer: NodeJS.Timeout
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000)
    }
    return () => clearTimeout(timer)
  }, [countdown])

  const getFullPhoneNumber = () => {
    const raw = phoneNumber.trim().replace(/\D/g, '')
    const cleanCode = countryCode.trim()
    return `${cleanCode}${raw}`
  }

  const handleGoogleLogin = async () => {
    setLoading(true)
    setError(null)
    setSuccessMsg(null)
    const { error: authErr } = await signInWithGoogle()
    if (authErr) {
      setError(authErr.message)
      setLoading(false)
    }
  }

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim() || password.length < 6) {
      setError('Please enter a valid email and a password of at least 6 characters')
      return
    }
    setLoading(true)
    setError(null)
    setSuccessMsg(null)

    if (isSignUp) {
      if (!firstName.trim()) {
        setError('Please enter your first name')
        setLoading(false)
        return
      }
      const { error: signUpErr, needsConfirmation } = await signUpWithEmail(email, password, {
        firstName,
        lastName,
        phone: signupPhone,
      })
      if (signUpErr) {
        setError(signUpErr.message)
        setLoading(false)
      } else if (needsConfirmation) {
        setSuccessMsg('Account created! Check your email to confirm, then sign in.')
        setIsSignUp(false)
        setLoading(false)
      } else {
        router.push('/')
      }
    } else {
      const { error: signInErr } = await signInWithEmail(email, password)
      if (signInErr) {
        setError(signInErr.message)
        setLoading(false)
      } else {
        router.push('/')
      }
    }
  }

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    const fullPhone = getFullPhoneNumber()

    if (phoneNumber.trim().length < 7) {
      setError('Please enter a valid phone number')
      return
    }

    setLoading(true)
    setError(null)
    setSuccessMsg(null)

    const { error: sendErr } = await signInWithPhone(fullPhone)

    if (sendErr) {
      // Provide user-friendly guidance for Twilio SMS error
      let msg = sendErr.message
      if (msg.includes('No Twilio trial phone number') || msg.includes('verified recipient')) {
        msg = 'SMS Provider Notice: On trial accounts, SMS can only be sent to verified phone numbers.'
      }
      setError(msg)
      setLoading(false)
    } else {
      setSuccessMsg(`Verification code dispatched to ${fullPhone}`)
      setStep('OTP')
      setCountdown(30)
      setLoading(false)
    }
  }

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!otp || otp.trim().length < 6) {
      setError('Please enter the full 6-digit verification code')
      return
    }

    setLoading(true)
    setError(null)

    const fullPhone = getFullPhoneNumber()
    const { error: verifyErr } = await verifyPhoneOtp(fullPhone, otp.trim())

    if (verifyErr) {
      setError(verifyErr.message || 'Invalid verification code. Please check and try again.')
      setLoading(false)
    } else {
      router.push('/')
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-background relative overflow-hidden">
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="w-full max-w-md z-10"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 text-primary mb-4 shadow-sm border border-primary/20">
            <Wallet size={32} />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Smart AI Expense Tracker</h1>
          <p className="text-muted-foreground mt-2 text-sm">Secure, AI-powered financial management</p>
        </div>

        <div className="bg-card border border-border shadow-xl rounded-2xl p-6 md:p-8 backdrop-blur-sm">
          <AnimatePresence mode="wait">
            {error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 text-sm flex items-start gap-3"
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{error}</span>
              </motion.div>
            )}

            {successMsg && !error && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-sm flex items-start gap-3"
              >
                <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {step === 'INITIAL' ? (
            <div className="space-y-5">
              <button
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full flex items-center justify-center gap-3 bg-white text-gray-900 hover:bg-gray-50 h-12 rounded-xl font-medium transition-all disabled:opacity-50 border border-gray-300 shadow-sm cursor-pointer"
              >
                {loading ? <Loader2 className="animate-spin text-gray-700" size={20} /> : (
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      fill="#4285F4"
                    />
                    <path
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      fill="#34A853"
                    />
                    <path
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      fill="#FBBC05"
                    />
                    <path
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      fill="#EA4335"
                    />
                  </svg>
                )}
                Continue with Google
              </button>

              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-border"></div>
                <span className="flex-shrink-0 mx-4 text-muted-foreground text-xs uppercase tracking-wider font-semibold">Or sign in with</span>
                <div className="flex-grow border-t border-border"></div>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-muted/50 rounded-xl">
                <button
                  type="button"
                  onClick={() => { setAuthMode('EMAIL'); setError(null); setSuccessMsg(null) }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${authMode === 'EMAIL' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  Email & Password
                </button>
                <button
                  type="button"
                  onClick={() => { setAuthMode('PHONE'); setError(null); setSuccessMsg(null) }}
                  className={`py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${authMode === 'PHONE' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  Phone OTP
                </button>
              </div>

              {authMode === 'EMAIL' ? (
                <form onSubmit={handleEmailAuth} className="space-y-4">
                  {isSignUp && (
                    <>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block text-foreground">First Name</label>
                          <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                              <User className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <input
                              type="text"
                              value={firstName}
                              onChange={(e) => setFirstName(e.target.value)}
                              placeholder="First name"
                              className="w-full pl-9 pr-3 h-11 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                              required
                            />
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block text-foreground">Last Name</label>
                          <input
                            type="text"
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Last name"
                            className="w-full px-3 h-11 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium mb-1.5 block text-foreground">Phone Number</label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <Smartphone className="h-4 w-4 text-muted-foreground" />
                          </div>
                          <input
                            type="tel"
                            value={signupPhone}
                            onChange={(e) => setSignupPhone(e.target.value)}
                            placeholder="+91 98765 43210"
                            className="w-full pl-9 pr-4 h-11 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                          />
                        </div>
                      </div>
                    </>
                  )}
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Email</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Mail className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full pl-10 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-foreground">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Lock className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-10 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                        required
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-primary text-primary-foreground hover:bg-primary/90 h-12 rounded-xl font-medium transition-all disabled:opacity-50 shadow-sm cursor-pointer"
                  >
                    {loading ? <Loader2 className="animate-spin" size={20} /> : (
                      <>
                        {isSignUp ? 'Create Account' : 'Sign In'}
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setIsSignUp(!isSignUp); setError(null) }}
                    className="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    {isSignUp ? 'Already have an account? Sign In' : "Don't have an account? Create one"}
                  </button>
                </form>
              ) : (
              <form onSubmit={handleSendOtp} className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block text-foreground">Phone Number</label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="w-24 px-2 h-12 bg-background border border-border rounded-xl text-sm font-medium focus:ring-2 focus:ring-primary focus:outline-none transition-all cursor-pointer"
                    >
                      <option value="+91">🇮🇳 +91</option>
                      <option value="+1">🇺🇸 +1</option>
                      <option value="+44">🇬🇧 +44</option>
                      <option value="+61">🇦🇺 +61</option>
                      <option value="+81">🇯🇵 +81</option>
                    </select>

                    <div className="relative flex-1">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Smartphone className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <input
                        type="tel"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="98765 43210"
                        className="w-full pl-10 pr-4 h-12 bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all text-sm font-medium"
                        required
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || phoneNumber.trim().length < 7}
                  className="w-full h-12 bg-primary text-primary-foreground rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md cursor-pointer"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : (
                    <>
                      Send Real SMS OTP <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="text-center mb-4">
                <p className="text-sm text-muted-foreground">
                  Verification code dispatched to <span className="font-semibold text-foreground">{getFullPhoneNumber()}</span>
                </p>
                <button 
                  type="button"
                  onClick={() => {
                    setStep('INITIAL')
                    setError(null)
                    setSuccessMsg(null)
                  }}
                  className="text-xs text-primary mt-2 hover:underline cursor-pointer font-medium"
                >
                  Change phone number
                </button>
              </div>

              <div>
                <label className="text-sm font-medium mb-1.5 block text-foreground text-center">Enter 6-Digit Code</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-4 h-14 text-center text-2xl tracking-[0.5em] font-mono bg-background border border-border rounded-xl focus:ring-2 focus:ring-primary focus:outline-none transition-all shadow-inner"
                  maxLength={6}
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length < 6}
                className="w-full h-12 bg-primary text-primary-foreground rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50 shadow-md cursor-pointer"
              >
                {loading ? <Loader2 className="animate-spin" size={20} /> : 'Verify Code & Sign In'}
              </button>
              
              <div className="text-center pt-2">
                {countdown > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Resend code available in <span className="font-semibold text-foreground">{countdown}s</span>
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSendOtp()}
                    disabled={loading}
                    className="text-xs text-primary hover:underline font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw size={14} /> Resend SMS OTP
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-muted-foreground mt-6">
          Secured by Supabase Authentication & PostgreSQL Row Level Security
        </p>
      </motion.div>
    </div>
  )
}

