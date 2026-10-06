'use client'

import { useEffect, useRef, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { useAuth } from '@/contexts/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'
import { Sparkles, Send, Loader2, Bot, User as UserIcon, Lightbulb, TrendingUp, AlertTriangle, Star } from 'lucide-react'
import { toast } from 'sonner'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}

interface Insight {
  id: string
  title: string
  message: string
  type: 'tip' | 'warning' | 'achievement' | 'anomaly'
}

const QUICK_QUESTIONS = [
  'Where did I spend the most this month?',
  'How can I improve my savings?',
  'What are my biggest expenses?',
  'Am I on track with my budget?',
  'How does my spending compare to last month?',
  'What subscriptions should I review?',
]

const typeIcon: Record<string, React.ElementType> = {
  tip: Lightbulb,
  warning: AlertTriangle,
  achievement: Star,
  anomaly: TrendingUp,
}

const typeColor: Record<string, string> = {
  tip: 'text-blue-500',
  warning: 'text-amber-500',
  achievement: 'text-emerald-500',
  anomaly: 'text-rose-500',
}

const typeBg: Record<string, string> = {
  tip: 'bg-blue-500/10 border-blue-500/20',
  warning: 'bg-amber-500/10 border-amber-500/20',
  achievement: 'bg-emerald-500/10 border-emerald-500/20',
  anomaly: 'bg-rose-500/10 border-rose-500/20',
}

export default function AICoachPage() {
  const { } = useAuth()
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hello! I'm your Smart AI Financial Coach. I have access to your real transaction data and can answer questions about your spending, suggest budgets, analyze your financial habits, and help you reach your goals. What would you like to know?",
      timestamp: new Date(),
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [insights, setInsights] = useState<Insight[]>([])
  const [insightsLoading, setInsightsLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    loadInsights()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const loadInsights = async () => {
    try {
      setInsightsLoading(true)
      const res = await apiFetch<{ success: boolean; data: Insight[] }>('/ai/insights')
      if (res.success && res.data) {
        setInsights(res.data)
      }
    } catch {
      // silently fail
    } finally {
      setInsightsLoading(false)
    }
  }

  const sendMessage = async (text?: string) => {
    const msg = (text || input).trim()
    if (!msg || loading) return

    const userMsg: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: msg,
      timestamp: new Date(),
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await apiFetch<{ success: boolean; data: { reply: string } }>('/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ message: msg }),
      })

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: res.data?.reply || 'I could not process that request.',
        timestamp: new Date(),
      }
      setMessages(prev => [...prev, assistantMsg])
    } catch (err: any) {
      toast.error('Failed to get AI response')
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'I encountered an error processing your request. Please try again.',
        timestamp: new Date(),
      }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="h-[calc(100vh-80px)] md:h-screen flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 p-6 border-b border-border bg-card/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-xl border border-purple-500/30">
            <Sparkles className="w-6 h-6 text-purple-500" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-foreground">AI Financial Coach</h1>
            <p className="text-sm text-muted-foreground">Powered by Gemini AI • Uses your real transaction data</p>
          </div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Chat Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0 mt-1">
                    <Bot className="w-4 h-4 text-purple-500" />
                  </div>
                )}
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-card border border-border text-foreground rounded-bl-sm'
                }`}>
                  {msg.content}
                </div>
                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-1">
                    <UserIcon className="w-4 h-4 text-primary" />
                  </div>
                )}
              </motion.div>
            ))}

            {loading && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500/20 to-blue-500/20 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                  <Bot className="w-4 h-4 text-purple-500" />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-bl-sm px-4 py-3">
                  <div className="flex gap-1">
                    {[0, 1, 2].map(i => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 rounded-full bg-muted-foreground"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Questions */}
          <div className="flex-shrink-0 px-4 pb-2">
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  disabled={loading}
                  className="flex-shrink-0 text-xs px-3 py-1.5 rounded-full border border-border text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="flex-shrink-0 p-4 border-t border-border bg-card/30">
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage() }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your finances..."
                disabled={loading}
                className="flex-1 px-4 py-3 bg-background border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary focus:outline-none transition-all disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-4 py-3 bg-primary text-primary-foreground rounded-xl hover:bg-primary/90 transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </div>
        </div>

        {/* Insights Panel (desktop only) */}
        <div className="hidden lg:flex w-80 flex-col border-l border-border bg-card/30">
          <div className="p-4 border-b border-border">
            <h2 className="font-semibold text-foreground flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-purple-500" />
              AI Insights
            </h2>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {insightsLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-24 rounded-xl bg-muted/30 animate-pulse" />
              ))
            ) : insights.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                Add more transactions to receive personalized insights.
              </p>
            ) : (
              insights.map((insight) => {
                const Icon = typeIcon[insight.type] || Lightbulb
                return (
                  <div
                    key={insight.id}
                    className={`p-4 rounded-xl border ${typeBg[insight.type] || 'bg-muted/30 border-border'}`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className={`w-4 h-4 ${typeColor[insight.type] || 'text-primary'}`} />
                      <h3 className="font-semibold text-sm text-foreground">{insight.title}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{insight.message}</p>
                  </div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
