'use client'

import * as React from 'react'
import { ThemeProvider as NextThemesProvider } from 'next-themes'
import { Toaster } from 'sonner'

export function ThemeProvider({ children, ...props }: any) {
  return (
    <NextThemesProvider {...props}>
      {children}
      <Toaster position="bottom-right" richColors closeButton theme="system" />
    </NextThemesProvider>
  )
}
