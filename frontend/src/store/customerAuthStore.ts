import { useEffect, useState } from 'react'
import { apiUrl } from '../services/api-client'

export interface CustomerSavedAddress {
  id: string
  label: string
  fullName: string
  phoneNumber: string
  addressLine1: string
  district?: string
  city?: string
  isDefault?: boolean
}

export interface CustomerNotificationPreferences {
  orderUpdates: boolean
  quotations: boolean
  promotions: boolean
}

export interface CustomerUser {
  id: string
  name: string
  email: string
  phone: string
  branchId?: string | null
  branchName?: string | null
  savedAddresses: CustomerSavedAddress[]
  notificationPreferences: CustomerNotificationPreferences
}

const TOKEN_KEY = 'dubazaar_customer_token'
const USER_KEY = 'dubazaar_customer_user'

let currentToken: string | null = null
let currentUser: CustomerUser | null = null
const listeners = new Set<() => void>()

function notify() {
  listeners.forEach((listener) => listener())
}

function initStorage() {
  if (typeof window === 'undefined') return
  try {
    const storedToken = localStorage.getItem(TOKEN_KEY)
    const storedUser = localStorage.getItem(USER_KEY)
    if (storedToken && storedUser) {
      currentToken = storedToken
      currentUser = JSON.parse(storedUser) as CustomerUser
    }
  } catch {
    // Ignore storage parse error
  }
}

initStorage()

export function setCustomerSession(token: string, user: CustomerUser) {
  currentToken = token
  currentUser = user
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
    } catch {
      // Ignore storage errors
    }
  }
  notify()
}

export function clearCustomerSession() {
  currentToken = null
  currentUser = null
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    } catch {
      // Ignore storage errors
    }
  }
  notify()
}

export function getCustomerToken(): string | null {
  return currentToken
}

export function getCustomerUser(): CustomerUser | null {
  return currentUser
}

export async function customerApiFetch(endpoint: string, options: RequestInit = {}): Promise<Response> {
  const token = getCustomerToken()
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(apiUrl(endpoint), {
    ...options,
    headers,
  })

  if (response.status === 401) {
    clearCustomerSession()
  }

  return response
}

export async function loginCustomer(
  email: string,
  pass: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(apiUrl('/customer/auth/login'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password: pass }),
    })
    const data = await res.json()
    if (!res.ok || !data.token || !data.customer) {
      return { success: false, error: data.message || 'Invalid email or password.' }
    }
    setCustomerSession(data.token, data.customer)
    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to connect to login server.',
    }
  }
}

export async function registerCustomer(params: {
  name: string
  email: string
  phone: string
  password: string
  branchId?: string
}): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch(apiUrl('/customer/auth/register'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: params.name.trim(),
        email: params.email.trim().toLowerCase(),
        phone: params.phone.trim(),
        password: params.password,
        branchId: params.branchId || undefined,
      }),
    })
    const data = await res.json()
    if (!res.ok || !data.token || !data.customer) {
      return { success: false, error: data.message || 'Registration failed.' }
    }
    setCustomerSession(data.token, data.customer)
    return { success: true }
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Unable to connect to registration server.',
    }
  }
}

export async function refreshCustomerProfile(): Promise<CustomerUser | null> {
  try {
    const res = await customerApiFetch('/customer/auth/me')
    if (!res.ok) return null
    const data = await res.json()
    if (data.customer && currentToken) {
      setCustomerSession(currentToken, data.customer)
      return data.customer
    }
    return null
  } catch {
    return null
  }
}

export function useCustomerAuth() {
  const [user, setUser] = useState<CustomerUser | null>(currentUser)
  const [token, setToken] = useState<string | null>(currentToken)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    initStorage()
    setUser(currentUser)
    setToken(currentToken)
    setIsReady(true)

    const update = () => {
      setUser(currentUser)
      setToken(currentToken)
    }
    listeners.add(update)
    return () => {
      listeners.delete(update)
    }
  }, [])

  return {
    user,
    customer: user,
    token,
    isAuthenticated: Boolean(token && user),
    isReady,
    logout: clearCustomerSession,
  }
}
