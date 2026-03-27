import { useGenerationStore } from '../../stores/generationStore'
import type { Platform } from '../../types'

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'xiaohongshu', label: '小红书' },
  { id: 'weibo', label: '微博' },
  { id: 'x', label: 'X (Twitter)' },
]

export function PlatformSelector() {
  const { form, updateForm } = useGenerationStore()

  const toggle = (p: Platform) => {
    const next = form.platforms.includes(p)
      ? form.platforms.filter((x) => x !== p)
      : [...form.platforms, p]
    updateForm({ platforms: next })
  }

  return (
    <div>
      <label style={{
        display: 'block',
        fontSize: 'var(--text-body)',
        fontWeight: 600,
        color: 'var(--neutral-800)',
        marginBottom: 'var(--space-3)',
      }}>
        生成平台<span style={{ color: 'var(--danger)', marginLeft: 2 }}>*</span>
        <span style={{ color: 'var(--neutral-400)', fontWeight: 400, marginLeft: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
          可多选
        </span>
      </label>
      <div className="grid grid-cols-3" style={{ gap: 'var(--space-3)' }}>
        {PLATFORMS.map(({ id, label }) => {
          const active = form.platforms.includes(id)
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggle(id)}
              className="flex flex-col items-center justify-center"
              style={{
                position: 'relative',
                height: 72,
                borderRadius: 'var(--radius-lg)',
                border: `1.5px solid ${active ? 'var(--primary-500)' : 'var(--border)'}`,
                background: active ? 'var(--primary-50)' : 'var(--bg-surface)',
                color: active ? 'var(--primary-600)' : 'var(--neutral-400)',
                fontSize: 'var(--text-sm)',
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
                gap: 'var(--space-2)',
              }}
            >
              {active && (
                <div style={{ position: 'absolute', top: 6, right: 6 }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary-500)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                </div>
              )}
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
