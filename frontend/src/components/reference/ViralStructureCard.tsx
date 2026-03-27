import type { ViralStructureCard } from '../../types'

const FIELDS: { key: keyof ViralStructureCard; label: string }[] = [
  { key: 'title_structure', label: '标题结构' },
  { key: 'opening_hook', label: '开篇Hook' },
  { key: 'content_rhythm', label: '内容节奏' },
  { key: 'emotion_curve', label: '情绪曲线' },
  { key: 'cta_pattern', label: 'CTA模式' },
  { key: 'tag_strategy', label: '标签策略' },
  { key: 'platform_tone', label: '平台语态' },
]

export function ViralStructureCardView({ card }: { card: ViralStructureCard }) {
  const activeFields = FIELDS.filter(({ key }) => card[key])

  return (
    <div style={{
      borderRadius: 'var(--radius-lg)',
      border: '1px solid var(--primary-200)',
      background: 'var(--primary-50)',
      padding: 'var(--space-5)',
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--space-4)',
    }}>
      <h4 style={{ fontSize: 'var(--text-body)', fontWeight: 600, color: 'var(--primary-700)' }}>
        爆款结构分析
      </h4>

      {card.summary && (
        <p style={{
          fontSize: 'var(--text-sm)',
          color: 'var(--primary-600)',
          background: 'rgba(255,255,255,0.6)',
          borderRadius: 'var(--radius-md)',
          padding: 'var(--space-3) var(--space-4)',
          lineHeight: 1.7,
        }}>
          {card.summary}
        </p>
      )}

      <div className="grid grid-cols-2" style={{ gap: 'var(--space-3)' }}>
        {activeFields.map(({ key, label }) => (
          <div key={key} style={{
            background: 'var(--bg-surface)',
            borderRadius: 'var(--radius-md)',
            padding: 'var(--space-3) var(--space-4)',
            border: '1px solid var(--primary-100)',
          }}>
            <div style={{ fontSize: 'var(--text-xxs)', fontWeight: 600, color: 'var(--primary-500)', marginBottom: 'var(--space-1)' }}>
              {label}
            </div>
            <div className="line-clamp-3" style={{ fontSize: 'var(--text-xs)', color: 'var(--neutral-600)', lineHeight: 1.6 }}>
              {card[key]}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
