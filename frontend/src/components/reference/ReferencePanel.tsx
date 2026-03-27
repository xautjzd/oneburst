import { useReferenceStore } from '../../stores/referenceStore'
import { useGenerationStore } from '../../stores/generationStore'
import { useAnalyzeReference } from '../../hooks/useAnalyzeReference'
import { ViralStructureCardView } from './ViralStructureCard'
import type { AnalysisStrength } from '../../types'

const STRENGTHS: { value: AnalysisStrength; label: string; desc: string }[] = [
  { value: 'low', label: '轻度', desc: '参考框架' },
  { value: 'medium', label: '中度', desc: '结构借鉴' },
  { value: 'high', label: '深度', desc: '风格模仿' },
]

export function ReferencePanel() {
  const { text, strength, isAnalyzing, card, setText, setStrength } = useReferenceStore()
  const { updateForm } = useGenerationStore()
  const { analyze } = useAnalyzeReference()

  const handleTextChange = (val: string) => {
    setText(val)
    updateForm({ referenceText: val })
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <label style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--neutral-800)' }}>
          爆款参考内容
        </label>
        <span style={{
          fontSize: 'var(--text-xxs)',
          color: 'var(--neutral-400)',
          background: 'var(--neutral-100)',
          padding: '2px 10px',
          borderRadius: 20,
        }}>
          可选
        </span>
      </div>

      {/* Textarea */}
      <textarea
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        placeholder="粘贴你想参考的爆款内容...&#10;&#10;AI 将解析爆款结构要素，帮助生成同类风格内容"
        rows={5}
        style={{
          width: '100%',
          padding: 'var(--space-4)',
          background: 'var(--bg-input)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg)',
          fontSize: 'var(--text-body)',
          color: 'var(--neutral-800)',
          resize: 'none' as const,
          lineHeight: 1.8,
        }}
      />

      {text.trim().length >= 10 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {/* Strength selector */}
          <div>
            <label style={{
              display: 'block',
              fontSize: 'var(--text-xs)',
              fontWeight: 600,
              color: 'var(--neutral-400)',
              marginBottom: 'var(--space-2)',
              textTransform: 'uppercase' as const,
              letterSpacing: '0.05em',
            }}>
              解析强度
            </label>
            <div
              className="grid grid-cols-3"
              style={{
                gap: 2,
                padding: 3,
                background: 'var(--neutral-100)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              {STRENGTHS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    setStrength(s.value)
                    updateForm({ analysisStrength: s.value })
                  }}
                  className="text-center"
                  style={{
                    padding: 'var(--space-2) 0',
                    borderRadius: 'var(--radius-sm)',
                    border: 'none',
                    cursor: 'pointer',
                    background: strength === s.value ? 'var(--bg-surface)' : 'transparent',
                    color: strength === s.value ? 'var(--neutral-700)' : 'var(--neutral-400)',
                    boxShadow: strength === s.value ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                    fontSize: 'var(--text-sm)',
                    fontWeight: strength === s.value ? 500 : 400,
                  }}
                >
                  <div>{s.label}</div>
                  <div style={{ fontSize: 'var(--text-xxs)', opacity: 0.6, marginTop: 1 }}>{s.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Analyze button */}
          <button
            type="button"
            onClick={analyze}
            disabled={isAnalyzing}
            className="flex items-center justify-center w-full"
            style={{
              height: 40,
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              border: '1px solid var(--primary-200)',
              background: 'var(--primary-50)',
              color: 'var(--primary-600)',
              cursor: isAnalyzing ? 'wait' : 'pointer',
              opacity: isAnalyzing ? 0.6 : 1,
              gap: 'var(--space-2)',
            }}
          >
            {isAnalyzing ? (
              <>
                <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2"/>
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
                </svg>
                解析中...
              </>
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                解析爆款结构
              </>
            )}
          </button>
        </div>
      )}

      {card && <ViralStructureCardView card={card} />}
    </div>
  )
}
