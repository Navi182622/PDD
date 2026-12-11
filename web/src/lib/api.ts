import { createClient } from '@/lib/supabase/client'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'

async function getValidAccessToken(): Promise<string | null> {
  const supabase = createClient()
  const { data: { session } } = await supabase.auth.getSession()
  return session?.access_token || null
}

export async function apiFetch<T>(endpoint: string, options: RequestInit = {}, isRetry = false): Promise<T> {
  const supabase = createClient()
  let token = await getValidAccessToken()

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response: globalThis.Response
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    })
  } catch (err: any) {
    throw new Error(err.message || 'Network request failed')
  }

  // Handle 401 Unauthorized by attempting session refresh once
  if (response.status === 401 && !isRetry) {
    const { data: refreshData, error: refreshErr } = await supabase.auth.refreshSession()
    if (!refreshErr && refreshData.session?.access_token) {
      return apiFetch<T>(endpoint, options, true)
    }

    // If refresh failed, redirect to login
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      await supabase.auth.signOut()
      window.location.href = '/login'
    }
  }

  let data: any
  const contentType = response.headers.get('content-type')
  if (contentType && contentType.includes('application/json')) {
    data = await response.json()
  } else {
    data = await response.text()
  }

  if (!response.ok) {
    throw new Error(data?.message || (typeof data === 'string' ? data : 'API Error') || `HTTP Error ${response.status}`)
  }

  return data as T
}

/**
 * Upload a file (FormData) to the API — does NOT set Content-Type (browser sets it with boundary)
 */
export async function apiUpload<T>(endpoint: string, formData: FormData, isRetry = false): Promise<T> {
  const supabase = createClient()
  let token = await getValidAccessToken()

  const headers: Record<string, string> = {}

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  let response: globalThis.Response
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers,
      body: formData,
    })
  } catch (err: any) {
    throw new Error(err.message || 'Network upload failed')
  }

  if (response.status === 401 && !isRetry) {
    const { data: refreshData, error: refreshErr } = await supabase.auth.refreshSession()
    if (!refreshErr && refreshData.session?.access_token) {
      return apiUpload<T>(endpoint, formData, true)
    }

    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      await supabase.auth.signOut()
      window.location.href = '/login'
    }
  }

  let data: any
  const contentType = response.headers.get('content-type')
  if (contentType && contentType.includes('application/json')) {
    data = await response.json()
  } else {
    data = await response.text()
  }

  if (!response.ok) {
    throw new Error(data?.message || `HTTP Error ${response.status}`)
  }

  return data as T
}


