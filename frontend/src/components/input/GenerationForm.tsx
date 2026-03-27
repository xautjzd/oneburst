import { useGenerationStore } from '../../stores/generationStore'
import { PlatformSelector } from './PlatformSelector'
import { ModelSelector } from './ModelSelector'
import { useGenerate } from '../../hooks/useGenerate'
import {
  GOAL_LABELS,
  type ContentGoal,
} from '../../types'

const GOALS = Object.entries(GOAL_LABELS) as [ContentGoal, string][]

function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  return (
    <label style={{
      display: 'block',
      fontSize: 'var(--text-body)',
      fontWeight: 600,
      color: 'var(--neutral-800)',
      marginBottom: 'var(--space-3)',
    }}>
      {children}
      {required && <span style={{ color: 'var(--danger)', marginLeft: 2 }}>*</span>}
    </label>
  )
}

export function GenerationForm() {
  const { form, updateForm, addSellingPoint, removeSellingPoint } =
    useGenerationStore()
  const { generate, isGenerating } = useGenerate()

  const canGenerate =
    form.topic.trim().length > 0 && form.goal !== null && form.platforms.length > 0

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: 42,
    padding: '0 var(--space-4)',
    background: 'var(--bg-input)',
    border: '1px solid var(--border)',
    borderRadius: 'var(--radius-md)',
    fontSize: 'var(--text-body)',
    color: 'var(--neutral-800)',
    lineHeight: '42px',
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>

      {/* Topic */}
      <div>
        <FieldLabel required>主题 / 产品名称</FieldLabel>
        <input
          type="text"
          value={form.topic}
          onChange={(e) => updateForm({ topic: e.target.value })}
          placeholder="例如：防晒霜、年终复盘、副业教程"
          style={inputStyle}
        />
      </div>

      {/* Goal */}
      <div>
        <FieldLabel required>内容目标</FieldLabel>
        <div className="flex flex-wrap" style={{ gap: 'var(--space-2)' }}>
          {GOALS.map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => updateForm({ goal: value })}
              style={{
                height: 36,
                padding: '0 var(--space-5)',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)',
                fontWeight: 500,
                border: '1px solid',
                cursor: 'pointer',
                borderColor: form.goal === value ? 'var(--primary-500)' : 'var(--border)',
                background: form.goal === value ? 'var(--primary-50)' : 'var(--bg-surface)',
                color: form.goal === value ? 'var(--primary-600)' : 'var(--neutral-500)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform */}
      <PlatformSelector />

      {/* Audience */}
      <div>
        <FieldLabel>目标受众</FieldLabel>
        <input
          type="text"
          value={form.audience}
          onChange={(e) => updateForm({ audience: e.target.value })}
          placeholder="例如：25-35岁职场女性"
          style={inputStyle}
        />
      </div>

      {/* Selling Points */}
      <div>
        <FieldLabel>
          核心卖点
          <span style={{ color: 'var(--neutral-400)', fontWeight: 400, marginLeft: 'var(--space-2)', fontSize: 'var(--text-sm)' }}>
            最多5条
          </span>
        </FieldLabel>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          {form.sellingPoints.map((point, i) => (
            <div
              key={i}
              className="flex items-center"
              style={{
                gap: 'var(--space-2)',
                height: 38,
                padding: '0 var(--space-4)',
                background: 'var(--primary-50)',
                border: '1px solid var(--primary-100)',
                borderRadius: 'var(--radius-md)',
              }}
            >
              <span className="flex-1 truncate" style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-700)' }}>
                {point}
              </span>
              <button
                type="button"
                onClick={() => removeSellingPoint(i)}
                style={{ color: 'var(--neutral-300)', cursor: 'pointer', border: 'none', background: 'none', fontSize: 18 }}
              >
                ×
              </button>
            </div>
          ))}
          {form.sellingPoints.length < 5 && (
            <input
              type="text"
              placeholder="输入卖点后按回车添加"
              style={inputStyle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const val = (e.target as HTMLInputElement).value.trim()
                  if (val) {
                    addSellingPoint(val)
                    ;(e.target as HTMLInputElement).value = ''
                  }
                }
              }}
            />
          )}
        </div>
      </div>

      {/* LLM Model */}
      <ModelSelector />

      {/* Validation hint */}
      {!canGenerate && (
        <div className="flex items-center" style={{ gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--warning)' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <span>
            请完成：
            {!form.topic.trim() && ' 输入主题'}
            {!form.goal && ' / 选择目标'}
            {form.platforms.length === 0 && ' / 选择平台'}
          </span>
        </div>
      )}

      {/* Generate Button */}
      <button
        type="button"
        onClick={generate}
        disabled={!canGenerate || isGenerating}
        style={{
          width: '100%',
          height: 48,
          borderRadius: 'var(--radius-lg)',
          fontSize: 'var(--text-body)',
          fontWeight: 600,
          border: 'none',
          cursor: canGenerate && !isGenerating ? 'pointer' : 'not-allowed',
          background: canGenerate && !isGenerating
            ? 'linear-gradient(135deg, var(--primary-500), var(--primary-600))'
            : 'var(--neutral-100)',
          color: canGenerate && !isGenerating ? '#fff' : 'var(--neutral-300)',
          boxShadow: canGenerate && !isGenerating ? '0 4px 12px rgba(99, 102, 241, 0.25)' : 'none',
        }}
      >
        {isGenerating ? (
          <span className="flex items-center justify-center" style={{ gap: 'var(--space-2)' }}>
            <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            生成中...
          </span>
        ) : (
          <span className="flex items-center justify-center" style={{ gap: 'var(--space-2)' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
            一键生成
          </span>
        )}
      </button>
    </div>
  )
}
