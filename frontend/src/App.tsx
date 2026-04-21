import { AppShell } from './components/layout/AppShell'
import { GeneratePage } from './pages/GeneratePage'
import { HistoryPage } from './pages/HistoryPage'
import { LoginPage } from './pages/LoginPage'
import { SettingsPage } from './pages/SettingsPage'
import { useAuthStore } from './stores/authStore'
import { useUIStore } from './stores/uiStore'

function App() {
  const { activePage, toasts, dismissToast } = useUIStore()
  const { isAuthenticated } = useAuthStore()

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <AppShell>
      {activePage === 'generate' && <GeneratePage />}
      {activePage === 'history' && <HistoryPage />}
      {activePage === 'settings' && <SettingsPage />}

      {/* Toast notifications */}
      <div className="fixed bottom-5 right-5 space-y-2 z-50">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast-enter flex items-center gap-2 px-4 py-2.5 rounded-xl shadow-lg text-[12px] font-medium text-white backdrop-blur-sm ${
              toast.type === 'success'
                ? 'bg-emerald-600/90'
                : toast.type === 'error'
                ? 'bg-red-600/90'
                : 'bg-gray-800/90'
            }`}
          >
            {toast.type === 'success' && (
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            )}
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-white/50 hover:text-white ml-1"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </AppShell>
  )
}

export default App
