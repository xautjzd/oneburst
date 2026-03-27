import { useUIStore } from '../../stores/uiStore'

const NAV_ITEMS = [
  { id: 'generate' as const, label: '内容生成', icon: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  )},
  { id: 'history' as const, label: '历史记录', icon: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  )},
  { id: 'settings' as const, label: '设置', icon: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
    </svg>
  )},
]

const ChevronIcon = ({ collapsed }: { collapsed: boolean }) => (
  <svg 
    width="16" 
    height="16" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round"
    style={{ transform: collapsed ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }}
  >
    <polyline points="15 18 9 12 15 6"/>
  </svg>
)

export function Sidebar() {
  const { activePage, setActivePage, sidebarCollapsed, toggleSidebar } = useUIStore()

  return (
    <aside
      className="flex flex-col shrink-0 relative"
      style={{
        width: sidebarCollapsed ? 'var(--sidebar-collapsed-w)' : 'var(--sidebar-w)',
        background: 'var(--bg-surface)',
        borderRight: '1px solid var(--border)',
        transition: 'width 0.2s ease',
      }}
    >
      {/* Toggle Button */}
      <button
        onClick={toggleSidebar}
        className="absolute -right-3 top-20 flex items-center justify-center"
        style={{
          width: 24,
          height: 24,
          borderRadius: '50%',
          background: 'var(--bg-surface)',
          border: '1px solid var(--border)',
          cursor: 'pointer',
          zIndex: 10,
          boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
        }}
      >
        <ChevronIcon collapsed={sidebarCollapsed} />
      </button>

      {/* Logo */}
      <div style={{ padding: sidebarCollapsed ? 'var(--space-5) var(--space-3)' : 'var(--space-8) var(--space-6)' }}>
        <div 
          className="flex items-center" 
          style={{ 
            gap: 'var(--space-3)',
            justifyContent: sidebarCollapsed ? 'center' : 'flex-start'
          }}
        >
          <div
            className="flex items-center justify-center"
            style={{
              width: 36, height: 36,
              borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, var(--primary-500), var(--primary-700))',
              flexShrink: 0,
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
          </div>
          {!sidebarCollapsed && (
            <div>
              <h1 style={{ fontSize: 'var(--text-section)', fontWeight: 600, color: 'var(--neutral-900)', lineHeight: 1.2 }}>
                OneBurst
              </h1>
              <p style={{ fontSize: 'var(--text-xxs)', color: 'var(--neutral-400)', lineHeight: 1.2, marginTop: 2 }}>
                一键生成爆款内容
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1" style={{ padding: sidebarCollapsed ? '0 var(--space-2)' : '0 var(--space-3)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
          {NAV_ITEMS.map((item) => {
            const active = activePage === item.id
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className="flex items-center w-full"
                title={sidebarCollapsed ? item.label : undefined}
                style={{
                  gap: 'var(--space-3)',
                  padding: sidebarCollapsed ? 'var(--space-3)' : 'var(--space-3) var(--space-4)',
                  borderRadius: 'var(--radius-md)',
                  fontSize: 'var(--text-body)',
                  fontWeight: active ? 500 : 400,
                  color: active ? 'var(--primary-600)' : 'var(--neutral-500)',
                  background: active ? 'var(--primary-50)' : 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
                }}
              >
                <span style={{ color: active ? 'var(--primary-500)' : 'var(--neutral-400)', flexShrink: 0 }}>
                  {item.icon}
                </span>
                {!sidebarCollapsed && item.label}
              </button>
            )
          })}
        </div>
      </nav>

      {/* Footer */}
      <div style={{ 
        padding: sidebarCollapsed ? 'var(--space-5) var(--space-2)' : 'var(--space-5) var(--space-6)', 
        borderTop: '1px solid var(--border-light)',
        display: 'flex',
        justifyContent: sidebarCollapsed ? 'center' : 'flex-start',
      }}>
        <div className="flex items-center" style={{ gap: 'var(--space-2)' }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)', animation: 'pulse-dot 2s infinite' }} />
          {!sidebarCollapsed && (
            <span style={{ fontSize: 'var(--text-xxs)', color: 'var(--neutral-400)' }}>v1.0</span>
          )}
        </div>
      </div>
    </aside>
  )
}
