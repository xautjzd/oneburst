import { useState, useEffect } from 'react'
import { useGenerationStore } from '../../stores/generationStore'
import { useUIStore } from '../../stores/uiStore'
import { PLATFORM_LABELS, type Platform } from '../../types'

const PLATFORM_LIMITS: Record<Platform, number> = {
  xiaohongshu: 1000,
  weibo: 2000,
  x: 280,
}

export function ContentEditor() {
  const { editorModal, closeEditor, addToast } = useUIStore()
  const { results } = useGenerationStore()
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [cta, setCta] = useState('')

  const platform = editorModal?.platform as Platform
  const version = editorModal?.version

  useEffect(() => {
    if (platform && version) {
      const result = results[platform]?.[version]
      if (result?.content) {
        setTitle(result.content.title || '')
        setBody(result.content.body || '')
        setCta(result.content.cta || '')
      }
    }
  }, [platform, version, results])

  if (!editorModal) return null

  const charLimit = PLATFORM_LIMITS[platform] || 2000
  const charCount = body.length
  const overLimit = charCount > charLimit

  const copyAll = () => {
    const text = [title, '', body, '', cta].filter(Boolean).join('\n')
    navigator.clipboard.writeText(text)
    addToast('已复制到剪贴板', 'success')
  }

  const exportTxt = () => {
    const r = results[platform]?.[version!]
    const tags = r?.content.tags || []
    const text = [title, '', body, '', cta, '', tags.map((t) => `#${t.replace(/^#/, '')}`).join(' ')].join('\n')
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${platform}_${version}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: 42,
    padding: '0 var(--space-4)',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: 'var(--text-body)',
    color: 'var(--neutral-800)',
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(4px)' }}>
      <div className="flex flex-col overflow-hidden" style={{
        width: 640,
        maxHeight: '85vh',
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-xl)',
        boxShadow: '0 24px 48px rgba(0,0,0,0.12)',
      }}>
        {/* Header */}
        <div className="flex items-center justify-between" style={{ padding: 'var(--space-5) var(--space-6)', borderBottom: '1px solid var(--border-light)' }}>
          <div className="flex items-center" style={{ gap: 'var(--space-3)' }}>
            <h3 style={{ fontSize: 'var(--text-section)', fontWeight: 600, color: 'var(--neutral-900)' }}>编辑内容</h3>
            <span style={{
              fontSize: 'var(--text-xxs)',
              color: 'var(--neutral-400)',
              background: 'var(--neutral-100)',
              padding: '2px 10px',
              borderRadius: 20,
            }}>
              {PLATFORM_LABELS[platform]}
            </span>
          </div>
          <button
            type="button"
            onClick={closeEditor}
            className="flex items-center justify-center"
            style={{ width: 32, height: 32, borderRadius: 'var(--radius-md)', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--neutral-400)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto" style={{ padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--neutral-400)', marginBottom: 'var(--space-2)', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>标题</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} style={inputStyle} />
          </div>
          <div>
            <div className="flex justify-between" style={{ marginBottom: 'var(--space-2)' }}>
              <label style={{ fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--neutral-400)', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>正文</label>
              <span style={{ fontSize: 'var(--text-xs)', fontWeight: 500, color: overLimit ? 'var(--danger)' : 'var(--neutral-300)' }}>{charCount} / {charLimit}</span>
            </div>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={14}
              style={{
                width: '100%',
                padding: 'var(--space-4)',
                background: 'var(--bg-input)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
                fontSize: 'var(--text-body)',
                color: 'var(--neutral-800)',
                resize: 'none' as const,
                lineHeight: 2,
              }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 'var(--text-xs)', fontWeight: 600, color: 'var(--neutral-400)', marginBottom: 'var(--space-2)', textTransform: 'uppercase' as const, letterSpacing: '0.05em' }}>互动引导 (CTA)</label>
            <input value={cta} onChange={(e) => setCta(e.target.value)} style={inputStyle} />
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between" style={{ padding: 'var(--space-4) var(--space-6)', borderTop: '1px solid var(--border-light)', background: 'var(--neutral-50)' }}>
          <button
            type="button"
            onClick={exportTxt}
            className="flex items-center"
            style={{
              gap: 'var(--space-2)',
              height: 36,
              padding: '0 var(--space-5)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--neutral-500)',
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
            </svg>
            导出 TXT
          </button>
          <button
            type="button"
            onClick={copyAll}
            className="flex items-center"
            style={{
              gap: 'var(--space-2)',
              height: 36,
              padding: '0 var(--space-6)',
              fontSize: 'var(--text-sm)',
              fontWeight: 600,
              background: 'var(--primary-600)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              cursor: 'pointer',
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
            </svg>
            复制全部
          </button>
        </div>
      </div>
    </div>
  )
}
