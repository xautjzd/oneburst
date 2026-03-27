import type { ScoreGrade } from '../../types'

export function GradeBadge({ grade }: { grade: ScoreGrade }) {
  const colors: Record<ScoreGrade, string> = {
    S: 'var(--success)',
    A: 'var(--primary-500)',
    B: 'var(--warning)',
    C: 'var(--danger)',
  }
  return (
    <div
      className="flex items-center justify-center"
      style={{
        width: 44, height: 44,
        borderRadius: 'var(--radius-lg)',
        background: colors[grade],
      }}
    >
      <span style={{ fontSize: '1.125rem', fontWeight: 700, color: '#fff' }}>{grade}</span>
    </div>
  )
}
