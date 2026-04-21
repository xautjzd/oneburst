import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface User {
  id: string
  email?: string
  phone?: string
  username?: string
  avatar_url?: string
}

interface AuthState {
  user: User | null
  accessToken: string | null
  refreshToken: string | null
  isAuthenticated: boolean
  isLoading: boolean

  loginWithEmail: (email: string, password: string) => Promise<void>
  loginWithPhone: (phone: string, password: string) => Promise<void>
  registerWithEmail: (email: string, password: string, username?: string) => Promise<void>
  registerWithPhone: (phone: string, password: string, username?: string) => Promise<void>
  sendOtp: (phone: string) => Promise<void>
  verifyOtp: (phone: string, token: string) => Promise<void>
  logout: () => Promise<void>
  refreshSession: () => Promise<void>
  setUser: (user: User | null) => void
}

const API_BASE = '/api'

async function apiPost<T>(path: string, body: unknown, token?: string): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  
  if (!res.ok) {
    const err = await res.text()
    try {
      const json = JSON.parse(err)
      throw new Error(json.detail || 'Request failed')
    } catch {
      throw new Error(`API Error ${res.status}: ${err}`)
    }
  }
  return res.json()
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: { id: 'guest', username: '访客' },
      accessToken: 'guest-token',
      refreshToken: null,
      isAuthenticated: true,
      isLoading: false,

      loginWithEmail: async (email, password) => {
        set({ isLoading: true })
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string; user: User }>(
            '/auth/login/email',
            { email, password }
          )
          set({
            user: res.user,
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (e) {
          set({ isLoading: false })
          throw e
        }
      },

      loginWithPhone: async (phone, password) => {
        set({ isLoading: true })
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string; user: User }>(
            '/auth/login/phone',
            { phone, password }
          )
          set({
            user: res.user,
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (e) {
          set({ isLoading: false })
          throw e
        }
      },

      registerWithEmail: async (email, password, username) => {
        set({ isLoading: true })
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string; user: User; message?: string }>(
            '/auth/register/email',
            { email, password, username }
          )
          if (res.message) {
            set({ isLoading: false })
            return { needsEmailVerification: true, message: res.message }
          }
          set({
            user: res.user,
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (e) {
          set({ isLoading: false })
          throw e
        }
      },

      registerWithPhone: async (phone, password, username) => {
        set({ isLoading: true })
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string; user: User }>(
            '/auth/register/phone',
            { phone, password, username }
          )
          set({
            user: res.user,
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (e) {
          set({ isLoading: false })
          throw e
        }
      },

      sendOtp: async (phone) => {
        await apiPost('/auth/otp/send', { phone })
      },

      verifyOtp: async (phone, token) => {
        set({ isLoading: true })
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string; user: User }>(
            '/auth/otp/verify',
            { phone, token }
          )
          set({
            user: res.user,
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
            isAuthenticated: true,
            isLoading: false,
          })
        } catch (e) {
          set({ isLoading: false })
          throw e
        }
      },

      logout: async () => {
        const { accessToken } = get()
        try {
          if (accessToken) {
            await fetch(`${API_BASE}/auth/logout`, {
              method: 'POST',
              headers: { 'Authorization': `Bearer ${accessToken}` },
            })
          }
        } catch {
          // Ignore logout errors
        }
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
        })
      },

      refreshSession: async () => {
        const { refreshToken } = get()
        if (!refreshToken) {
          throw new Error('No refresh token')
        }
        
        try {
          const res = await apiPost<{ access_token: string; refresh_token: string }>(
            '/auth/refresh',
            { refresh_token: refreshToken }
          )
          set({
            accessToken: res.access_token,
            refreshToken: res.refresh_token,
          })
        } catch {
          // Refresh failed, logout
          get().logout()
          throw new Error('Session expired')
        }
      },

      setUser: (user) => set({ user, isAuthenticated: !!user }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...(persistedState as object),
        // 强制覆盖为已登录状态
        isAuthenticated: true,
        user: { id: 'guest', username: '访客' },
      }),
    }
  )
)

// Helper to get auth header
export function getAuthHeader(): string | null {
  const state = useAuthStore.getState()
  return state.accessToken ? `Bearer ${state.accessToken}` : null
}
