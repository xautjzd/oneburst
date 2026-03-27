import {
  Radar,
  RadarChart as RechartsRadar,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts'
import type { ScoreDimension } from '../../types'

export function RadarChart({ dimensions }: { dimensions: ScoreDimension[] }) {
  const data = dimensions.map((d) => ({
    subject: d.label,
    score: d.score,
    fullMark: 100,
  }))

  return (
    <ResponsiveContainer width={240} height={200}>
      <RechartsRadar data={data} cx="50%" cy="50%" outerRadius="70%">
        <PolarGrid stroke="var(--neutral-200)" strokeWidth={0.5} />
        <PolarAngleAxis dataKey="subject" tick={{ fontSize: 11, fill: 'var(--neutral-400)' }} />
        <Radar dataKey="score" stroke="var(--primary-500)" fill="var(--primary-500)" fillOpacity={0.08} strokeWidth={1.5} dot={{ r: 2.5, fill: 'var(--primary-500)' }} />
      </RechartsRadar>
    </ResponsiveContainer>
  )
}
