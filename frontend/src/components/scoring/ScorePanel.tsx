import { RadarChart } from './RadarChart'
import { GradeBadge } from './GradeBadge'
import type { QualityScore } from '../../types'

export function ScorePanel({ score }: { score: QualityScore }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
      {/* Score header */}
      <div className="flex items-center" style={{ gap: 'var(--space-4)' }}>
        <GradeBadge grade={score.grade} />
        <div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--neutral-900)', lineHeight: 1 }}>
            {score.total}
            <span style={{ fontSize: 'var(--text-xs)', fontWeight: 400, color: 'var(--neutral-300)', marginLeft: 4 }}>/ 100</span>
          </div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-400)', marginTop: 4 }}>综合评分</div>
        </div>
      </div>

      {/* Radar Chart */}
      <div className="flex justify-center" style={{ padding: 'var(--space-2) 0' }}>
        <RadarChart dimensions={score.dimensions} />
      </div>

      {/* Dimension Breakdown */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {score.dimensions.map((dim) => (
          <div key={dim.name}>
            <div className="flex items-center justify-between" style={{ marginBottom: 'var(--space-2)' }}>
              <span style={{ fontSize: 'var(--text-sm)', color: 'var(--neutral-600)' }}>{dim.label}</span>
              <span style={{
                fontSize: 'var(--text-sm)',
                fontWeight: 600,
                color: dim.score >= 75 ? 'var(--success)' : dim.score >= 60 ? 'var(--warning)' : 'var(--danger)',
              }}>
                {dim.score}
              </span>
            </div>
            <div style={{ width: '100%', height: 4, background: 'var(--neutral-100)', borderRadius: 2, overflow: 'hidden' }}>
              <div
                style={{
                  height: '100%',
                  borderRadius: 2,
                  width: `${dim.score}%`,
                  background: dim.score >= 75 ? 'var(--success)' : dim.score >= 60 ? 'var(--warning)' : 'var(--danger)',
                  transition: 'width 0.5s ease',
                }}
              />
            </div>
            {dim.suggestions.length > 0 && (
              <div style={{ marginTop: 'var(--space-2)', display: 'flex', flexDirection: 'column', gap: 2 }}>
                {dim.suggestions.map((s, i) => (
                  <p key={i} className="flex items-start" style={{ gap: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--warning)' }}>
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" style={{ marginTop: 1 }}>
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    {s}
                  </p>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
