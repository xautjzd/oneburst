import { useGenerationStore } from '../../stores/generationStore'
import { ContentCard } from './ContentCard'
import {
  PLATFORM_LABELS,
  VERSION_LABELS,
  type Platform,
  type ContentVersion,
} from '../../types'
import { useState } from 'react'

export function ResultsPanel() {
  const { form, results, progress, isGenerating } = useGenerationStore()
  const [activePlatform, setActivePlatform] = useState<Platform | null>(null)

  const platforms = form.platforms
  const currentPlatform = activePlatform || platforms[0]
  const hasResults = Object.keys(results).length > 0

  if (!isGenerating && !hasResults) {
    return (
      <div className="flex items-center justify-center" style={{ minHeight: 'calc(100vh - 80px)' }}>
        <div className="text-center" style={{ maxWidth: 360 }}>
          <div
            className="flex items-center justify-center"
            style={{
              width: 72, height: 72,
              borderRadius: 'var(--radius-xl)',
              background: 'var(--primary-50)',
              border: '1px solid var(--primary-100)',
              margin: '0 auto var(--space-6)',
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--primary-200)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
          </div>
          <h3 style={{ fontSize: 'var(--text-section)', fontWeight: 600, color: 'var(--neutral-800)', marginBottom: 'var(--space-2)' }}>
            生成你的爆款内容
          </h3>
          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-400)', lineHeight: 1.7 }}>
            在左侧填写基本信息并点击「一键生成」，
            AI 将根据你的目标自动生成合适的内容
          </p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      <div className="flex items-center justify-between">
        <h3 style={{ fontSize: 'var(--text-page-title)', fontWeight: 700, color: 'var(--neutral-900)' }}>
          生成结果
        </h3>
        {isGenerating && (
          <span className="flex items-center" style={{ gap: 'var(--space-2)', fontSize: 'var(--text-sm)', color: 'var(--primary-500)' }}>
            <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.2"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            生成中
          </span>
        )}
      </div>

      {/* Platform Tabs */}
      {platforms.length > 1 && (
        <div
          className="flex"
          style={{
            gap: 2,
            padding: 4,
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--border)',
          }}
        >
          {platforms.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setActivePlatform(p)}
              className="flex-1"
              style={{
                padding: 'var(--space-3) 0',
                borderRadius: 'var(--radius-md)',
                fontSize: 'var(--text-sm)',
                fontWeight: currentPlatform === p ? 600 : 400,
                border: 'none',
                cursor: 'pointer',
                background: currentPlatform === p ? 'var(--neutral-900)' : 'transparent',
                color: currentPlatform === p ? '#fff' : 'var(--neutral-400)',
              }}
            >
              {PLATFORM_LABELS[p]}
            </button>
          ))}
        </div>
      )}

      {/* Version Cards */}
      {currentPlatform && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
          {Object.keys(results[currentPlatform] || {}).map((version) => {
            const result = results[currentPlatform]?.[version]
            const status = progress[currentPlatform]?.[version]
            return (
              <ContentCard
                key={`${currentPlatform}-${version}`}
                platform={currentPlatform}
                version={version as ContentVersion}
                versionLabel={VERSION_LABELS[version as ContentVersion]}
                result={result || null}
                status={status || (isGenerating ? 'pending' : undefined)}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
