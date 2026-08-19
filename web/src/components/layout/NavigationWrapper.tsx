'use client'

import { useAuth } from '@/contexts/AuthContext'
import { Sidebar } from './Sidebar'
import { BottomNav } from './BottomNav'
import { usePathname } from 'next/navigation'

export function NavigationWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const pathname = usePathname()

  if (loading) {
    return null // Loading spinner is handled by AuthProvider
  }

  const isAuthPage = pathname?.startsWith('/login') || pathname?.startsWith('/auth')

  // If not logged in or on auth pages, render children without navigation
  if (!user || isAuthPage) {
    return <main className="flex-1 w-full min-h-screen">{children}</main>
  }

  return (
    <div className="flex w-full min-h-screen">
      {/* Desktop Sidebar (hidden on mobile) */}
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 w-full md:pl-64 pb-16 md:pb-0">
        {children}
      </main>

      {/* Mobile Bottom Nav (hidden on desktop) */}
      <BottomNav />
    </div>
  )
}
