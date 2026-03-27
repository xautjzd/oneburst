import { useEffect, useState } from 'react'
import { apiGet, apiPost, apiDelete } from '../api/client'
import type { ModelInfo } from '../types'

interface LLMConfig {
  model: string
  api_key_set: boolean
  base_url: string
  model_id: string
}

const MODEL_LABELS: Record<string, { name: string; provider: string }> = {
  gpt: { name: 'GPT', provider: 'OpenAI' },
  claude: { name: 'Claude', provider: 'Anthropic' },
  deepseek: { name: 'DeepSeek', provider: 'DeepSeek' },
  qwen: { name: 'Qwen', provider: '阿里云' },
  kimi: { name: 'Kimi', provider: '月之暗面' },
  glm: { name: 'GLM', provider: '智谱AI' },
}

export function SettingsPage() {
  const [models, setModels] = useState<ModelInfo[]>([])
  const [configs, setConfigs] = useState<LLMConfig[]>([])
  const [editingModel, setEditingModel] = useState<string | null>(null)
  const [formData, setFormData] = useState({ api_key: '', base_url: '', model_id: '' })
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  useEffect(() => {
    apiGet<ModelInfo[]>('/models').then(setModels).catch(() => {})
    apiGet<LLMConfig[]>('/config/llm').then(setConfigs).catch(() => {})
  }, [])

  const handleEdit = (model: string, config: LLMConfig) => {
    setEditingModel(model)
    setFormData({
      api_key: '',
      base_url: config.base_url || '',
      model_id: config.model_id || '',
    })
    setMessage(null)
  }

  const handleSave = async () => {
    if (!editingModel) return
    
    setSaving(true)
    setMessage(null)
    
    try {
      await apiPost<{ success: boolean }>('/config/llm', {
        model: editingModel,
        api_key: formData.api_key,
        base_url: formData.base_url,
        model_id: formData.model_id,
      })
      
      const newConfigs = await apiGet<LLMConfig[]>('/config/llm')
      setConfigs(newConfigs)
      const newModels = await apiGet<ModelInfo[]>('/models')
      setModels(newModels)
      
      setMessage({ type: 'success', text: '保存成功' })
      setEditingModel(null)
    } catch (e) {
      setMessage({ type: 'error', text: String(e) })
    } finally {
      setSaving(false)
    }
  }

  const handleReset = async (model: string) => {
    if (!confirm(`确定要重置 ${MODEL_LABELS[model]?.name || model} 的配置吗？`)) return
    
    try {
      await apiDelete<{ success: boolean }>(`/config/llm/${model}`)
      const newConfigs = await apiGet<LLMConfig[]>('/config/llm')
      setConfigs(newConfigs)
      const newModels = await apiGet<ModelInfo[]>('/models')
      setModels(newModels)
      setMessage({ type: 'success', text: '已重置为默认值' })
    } catch (e) {
      setMessage({ type: 'error', text: String(e) })
    }
  }

  const handleCancel = () => {
    setEditingModel(null)
    setFormData({ api_key: '', base_url: '', model_id: '' })
    setMessage(null)
  }

  const getConfig = (modelId: string) => {
    return configs.find(c => c.model === modelId)
  }

  return (
    <div style={{ padding: 'var(--space-10)', maxWidth: 640, margin: '0 auto' }}>
      <div style={{ marginBottom: 'var(--space-10)' }}>
        <h2 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)' }}>设置</h2>
        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)', marginTop: 'var(--space-2)' }}>管理 AI 模型和 API Key 配置</p>
      </div>

      {message && (
        <div style={{
          padding: 'var(--space-4)',
          borderRadius: 'var(--radius-md)',
          marginBottom: 'var(--space-6)',
          background: message.type === 'success' ? '#ecfdf5' : '#fef2f2',
          color: message.type === 'success' ? '#059669' : '#dc2626',
          fontSize: 'var(--text-sm)',
        }}>
          {message.text}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
        {models.map((m) => {
          const config = getConfig(m.id)
          const isEditing = editingModel === m.id
          const label = MODEL_LABELS[m.id] || { name: m.id, provider: '' }
          
          return (
            <div
              key={m.id}
              style={{
                padding: 'var(--space-6)',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              {isEditing ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <div className="flex items-center" style={{ gap: 'var(--space-3)' }}>
                    <div
                      style={{
                        width: 40, height: 40,
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 700,
                        background: 'var(--primary-50)',
                        color: 'var(--primary-500)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {label.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--neutral-800)' }}>
                        {label.name}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>
                        {label.provider}
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                      API Key {config?.api_key_set && <span style={{ color: 'var(--success)' }}>(已设置)</span>}
                    </label>
                    <input
                      type="password"
                      value={formData.api_key}
                      onChange={e => setFormData({ ...formData, api_key: e.target.value })}
                      placeholder={config?.api_key_set ? '已设置 (留空保持不变)' : '请输入 API Key'}
                      style={{
                        width: '100%',
                        padding: 'var(--space-3)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        outline: 'none',
                      }}
                    />
                  </div>
                  
                  <div>
                    <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                      Base URL
                    </label>
                    <input
                      type="text"
                      value={formData.base_url}
                      onChange={e => setFormData({ ...formData, base_url: e.target.value })}
                      placeholder="自定义 endpoint (可选)"
                      style={{
                        width: '100%',
                        padding: 'var(--space-3)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        outline: 'none',
                      }}
                    />
                  </div>
                  
                  <div>
                    <label style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)', display: 'block', marginBottom: 'var(--space-2)' }}>
                      Model ID
                    </label>
                    <input
                      type="text"
                      value={formData.model_id}
                      onChange={e => setFormData({ ...formData, model_id: e.target.value })}
                      placeholder="自定义模型 (可选)"
                      style={{
                        width: '100%',
                        padding: 'var(--space-3)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        outline: 'none',
                      }}
                    />
                  </div>
                  
                  <div className="flex items-center" style={{ gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        padding: 'var(--space-2) var(--space-5)',
                        background: 'var(--primary-500)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 500,
                        cursor: saving ? 'not-allowed' : 'pointer',
                        opacity: saving ? 0.7 : 1,
                      }}
                    >
                      {saving ? '保存中...' : '保存'}
                    </button>
                    <button
                      onClick={handleCancel}
                      style={{
                        padding: 'var(--space-2) var(--space-5)',
                        background: 'white',
                        color: 'var(--neutral-600)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <div className="flex items-center" style={{ gap: 'var(--space-4)' }}>
                    <div
                      style={{
                        width: 40, height: 40,
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-sm)',
                        fontWeight: 700,
                        background: m.available ? 'var(--primary-50)' : 'var(--neutral-50)',
                        color: m.available ? 'var(--primary-500)' : 'var(--neutral-300)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {label.name.charAt(0)}
                    </div>
                    <div>
                      <div style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--neutral-800)' }}>
                        {label.name}
                      </div>
                      <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', marginTop: 2 }}>
                        {label.provider} · {m.advantage}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center" style={{ gap: 'var(--space-3)' }}>
                    {m.available ? (
                      <span className="flex items-center" style={{
                        gap: 'var(--space-2)',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 500,
                        color: 'var(--success)',
                        background: '#ecfdf5',
                        padding: '4px 12px',
                        borderRadius: 20,
                      }}>
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--success)' }} />
                        已配置
                      </span>
                    ) : (
                      <span style={{
                        fontSize: 'var(--text-xs)',
                        color: 'var(--neutral-300)',
                        background: 'var(--neutral-50)',
                        padding: '4px 12px',
                        borderRadius: 20,
                      }}>
                        未配置
                      </span>
                    )}
                    
                    <button
                      onClick={() => handleEdit(m.id, config || { model: m.id, api_key_set: false, base_url: '', model_id: '' })}
                      style={{
                        padding: 'var(--space-2) var(--space-4)',
                        background: 'white',
                        color: 'var(--primary-600)',
                        border: '1px solid var(--primary-200)',
                        borderRadius: 'var(--radius-md)',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {m.available ? '修改' : '配置'}
                    </button>
                    
                    {config?.api_key_set && (
                      <button
                        onClick={() => handleReset(m.id)}
                        style={{
                          padding: 'var(--space-2) var(--space-3)',
                          background: 'transparent',
                          color: 'var(--neutral-400)',
                          border: 'none',
                          fontSize: 'var(--text-xs)',
                          cursor: 'pointer',
                        }}
                        title="重置为默认值"
                      >
                        重置
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
