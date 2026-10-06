import { useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { RealtimeChannel } from '@supabase/supabase-js'

export type RealtimeTable = 'transactions' | 'notifications' | 'goals' | 'budgets' | 'subscriptions'

interface UseRealtimeOptions {
  table: RealtimeTable
  userId?: string
  onDataChange: (payload: any) => void
  enabled?: boolean
}

/**
 * Custom hook for subscribing to Supabase Realtime table changes.
 * Cleanly subscribes on mount and unsubscribes on unmount to prevent memory leaks and duplicate connections.
 */
export function useRealtime({ table, userId, onDataChange, enabled = true }: UseRealtimeOptions) {
  const channelRef = useRef<RealtimeChannel | null>(null)
  const callbackRef = useRef(onDataChange)

  // Keep latest callback ref without triggering resubscriptions
  useEffect(() => {
    callbackRef.current = onDataChange
  }, [onDataChange])

  useEffect(() => {
    if (!enabled || !userId) return

    const supabase = createClient()
    const channelName = `realtime-${table}-${userId}`

    // Clean up existing channel before creating a new one
    if (channelRef.current) {
      supabase.removeChannel(channelRef.current)
    }

    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*', // Listen for INSERT, UPDATE, DELETE
          schema: 'public',
          table: table,
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (callbackRef.current) {
            callbackRef.current(payload)
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          console.log(`[Supabase Realtime] Subscribed to ${table} for user ${userId}`)
        }
      })

    channelRef.current = channel

    return () => {
      if (channelRef.current) {
        console.log(`[Supabase Realtime] Unsubscribing from ${table}`)
        supabase.removeChannel(channelRef.current)
        channelRef.current = null
      }
    }
  }, [table, userId, enabled])
}
