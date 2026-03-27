import { useState } from 'react'
import { ScorePanel } from '../scoring/ScorePanel'
import { useUIStore } from '../../stores/uiStore'
import type { Platform, ContentVersion, GeneratedContent, QualityScore } from '../../types'

interface StreamingContent {
  title: string
  body: string
  tags: string
  cta: string
}

interface ContentResult {
  content: GeneratedContent
  score: QualityScore
  streaming: StreamingContent
}

interface Props {
  platform: Platform
  version: ContentVersion
  versionLabel: string
  result: ContentResult | null
  status?: string
}

export function ContentCard({ platform, version, versionLabel, result, status }: Props) {
  const [showScore, setShowScore] = useState(false)
  const { openEditor, addToast } = useUIStore()

  const hasStreamingContent = result?.streaming && (
    result.streaming.title || 
    result.streaming.body || 
    result.streaming.tags || 
    result.streaming.cta
  )
  const isStreaming = status === 'generating' && hasStreamingContent
  const isComplete = !!(result?.content && result.content.body)
  const isPending = status === 'pending' || (status === 'generating' && !hasStreamingContent)

  const copyContent = () => {
    if (!result?.content) return
    const { title, body, tags, cta } = result.content
    const text = [title, '', body, '', cta, '', tags.map((t) => `#${t.replace(/^#/, '')}`).join(' ')].join('\n')
    navigator.clipboard.writeText(text)
    addToast('已复制到剪贴板', 'success')
  }

  return (
    <div
      style={{
        background: 'var(--bg-surface)',
        borderRadius: 'var(--radius-lg)',
        border: '1px solid var(--border)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between"
        style={{
          padding: 'var(--space-4) var(--space-5)',
          borderBottom: '1px solid var(--border-light)',
        }}
      >
        <div className="flex items-center" style={{ gap: 'var(--space-3)' }}>
          <span style={{
            display: 'inline-block',
            padding: '3px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: 'var(--text-xs)',
            fontWeight: 600,
            background: 'var(--primary-50)',
            color: 'var(--primary-600)',
            border: '1px solid var(--primary-100)',
          }}>
            {versionLabel}
          </span>
        </div>

        <div className="flex items-center" style={{ gap: 'var(--space-3)' }}>
          {isPending && (
            <span className="flex items-center" style={{ gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--neutral-400)' }}>
              <span
                className="animate-spin"
                style={{ display: 'inline-block', width: 12, height: 12, border: '1.5px solid var(--neutral-200)', borderTopColor: 'var(--neutral-400)', borderRadius: '50%' }}
              />
              {status === 'generating' ? '生成中' : '等待中'}
            </span>
          )}
          {isComplete && result?.score && (
            <button
              type="button"
              onClick={() => setShowScore(!showScore)}
              className="flex items-center"
              style={{ gap: 'var(--space-1)', fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', cursor: 'pointer', border: 'none', background: 'none' }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
              {showScore ? '收起评分' : '查看评分'}
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 'var(--space-6)' }}>
        {isStreaming && !isComplete ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            {result?.streaming.title && (
              <h4 style={{ fontSize: 'var(--text-section)', fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1.4 }}>
                {result.streaming.title}
              </h4>
            )}
            <div style={{ fontSize: 'var(--text-body)', color: 'var(--neutral-600)', whiteSpace: 'pre-wrap', lineHeight: 1.8 }}>
              {result?.streaming.body}
              <span className="animate-pulse" style={{ display: 'inline-block', width: 2, height: 18, background: 'var(--primary-500)', marginLeft: 2, verticalAlign: 'text-bottom' }} />
            </div>
            {result?.streaming.tags && (
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)' }}>
                标签: {result.streaming.tags}
              </div>
            )}
            {result?.streaming.cta && (
              <div style={{ fontSize: 'var(--text-sm)', color: 'var(--primary-600)', fontWeight: 500 }}>
                {result.streaming.cta}
              </div>
            )}
          </div>
        ) : isComplete && result?.content ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
            {result.content.title && (
              <h4 style={{ fontSize: 'var(--text-section)', fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1.4 }}>
                {result.content.title}
              </h4>
            )}
            <div style={{ fontSize: 'var(--text-body)', color: 'var(--neutral-600)', whiteSpace: 'pre-wrap', lineHeight: 2 }}>
              {result.content.body}
            </div>
            {result.content.cta && (
              <p style={{
                fontSize: 'var(--text-body)',
                fontWeight: 500,
                color: 'var(--primary-600)',
                background: 'var(--primary-50)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-3) var(--space-4)',
              }}>
                {result.content.cta}
              </p>
            )}
            {result.content.tags.length > 0 && (
              <div className="flex flex-wrap" style={{ gap: 'var(--space-2)' }}>
                {result.content.tags.map((tag, i) => (
                  <span
                    key={i}
                    style={{
                      padding: '2px 10px',
                      background: 'var(--neutral-50)',
                      border: '1px solid var(--neutral-100)',
                      borderRadius: 'var(--radius-sm)',
                      fontSize: 'var(--text-xs)',
                      color: 'var(--neutral-500)',
                    }}
                  >
                    #{tag.replace(/^#/, '')}
                  </span>
                ))}
              </div>
            )}

            {/* Actions */}
            <div
              className="flex items-center"
              style={{
                gap: 'var(--space-3)',
                paddingTop: 'var(--space-5)',
                borderTop: '1px solid var(--border-light)',
              }}
            >
              <button
                type="button"
                onClick={copyContent}
                className="flex items-center"
                style={{
                  gap: 'var(--space-2)',
                  height: 32,
                  padding: '0 var(--space-4)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 500,
                  color: 'var(--neutral-500)',
                  background: 'var(--neutral-50)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                复制
              </button>
              <button
                type="button"
                onClick={() => openEditor(platform, version)}
                className="flex items-center"
                style={{
                  gap: 'var(--space-2)',
                  height: 32,
                  padding: '0 var(--space-4)',
                  fontSize: 'var(--text-xs)',
                  fontWeight: 500,
                  color: 'var(--neutral-500)',
                  background: 'var(--neutral-50)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                编辑
              </button>
              {result.content.model_used && (
                <span className="ml-auto" style={{ fontSize: 'var(--text-xxs)', color: 'var(--neutral-300)' }}>
                  {result.content.model_used}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center" style={{ height: 80 }}>
            <div className="flex items-center" style={{ gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--neutral-300)' }}>
              <div className="animate-pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--neutral-200)' }} />
              等待生成
            </div>
          </div>
        )}
      </div>

      {/* Score Panel */}
      {showScore && result?.score && (
        <div style={{ padding: 'var(--space-6)', borderTop: '1px solid var(--border-light)', background: 'var(--neutral-50)' }}>
          <ScorePanel score={result.score} />
        </div>
      )}
    </div>
  )
}
