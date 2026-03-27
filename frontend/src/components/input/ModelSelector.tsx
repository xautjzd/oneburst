import { useEffect, useState } from 'react'
import { apiGet } from '../../api/client'
import { useGenerationStore } from '../../stores/generationStore'
import type { ModelInfo, LLMModel } from '../../types'

export function ModelSelector() {
  const { form, updateForm } = useGenerationStore()
  const [models, setModels] = useState<ModelInfo[]>([])

  useEffect(() => {
    apiGet<ModelInfo[]>('/models').then(setModels).catch(() => {})
  }, [])

  return (
    <div>
      <label style={{
        display: 'block',
        fontSize: 'var(--text-body)',
        fontWeight: 600,
        color: 'var(--neutral-800)',
        marginBottom: 'var(--space-3)',
      }}>
        AI 模型
      </label>
      <div style={{ position: 'relative' }}>
        <select
          value={form.llmModel || ''}
          onChange={(e) =>
            updateForm({ llmModel: (e.target.value || null) as LLMModel | null })
          }
          style={{
            width: '100%',
            height: 42,
            padding: '0 var(--space-10) 0 var(--space-4)',
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-body)',
            color: 'var(--neutral-700)',
            appearance: 'none' as const,
            cursor: 'pointer',
          }}
        >
          <option value="">智能推荐（根据内容自动匹配）</option>
          {models.map((m) => (
            <option key={m.id} value={m.id} disabled={!m.available}>
              {m.display_name} · {m.provider}
              {!m.available ? ' (未配置)' : ''}
            </option>
          ))}
        </select>
        <svg
          style={{
            position: 'absolute',
            right: 14,
            top: '50%',
            transform: 'translateY(-50%)',
            color: 'var(--neutral-400)',
            pointerEvents: 'none' as const,
          }}
          width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>
    </div>
  )
}
