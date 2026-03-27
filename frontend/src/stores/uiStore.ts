import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface UIState {
  activePage: 'generate' | 'history' | 'settings'
  sidebarCollapsed: boolean
  editorModal: { platform: string; version: string } | null
  toasts: { id: string; message: string; type: 'success' | 'error' | 'info' }[]

  setActivePage: (page: UIState['activePage']) => void
  toggleSidebar: () => void
  openEditor: (platform: string, version: string) => void
  closeEditor: () => void
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void
  dismissToast: (id: string) => void
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      activePage: 'generate',
      sidebarCollapsed: false,
      editorModal: null,
      toasts: [],

      setActivePage: (page) => set({ activePage: page }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      openEditor: (platform, version) => set({ editorModal: { platform, version } }),
      closeEditor: () => set({ editorModal: null }),
      addToast: (message, type = 'info') =>
        set((s) => ({
          toasts: [...s.toasts, { id: Date.now().toString(), message, type }],
        })),
      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'ui-storage',
      partialize: (state) => ({ activePage: state.activePage, sidebarCollapsed: state.sidebarCollapsed }),
    }
  )
)
