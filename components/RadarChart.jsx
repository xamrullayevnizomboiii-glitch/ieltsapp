import { Radar, RadarChart as RechartsRadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts'

export default function RadarChart({ scores }) {
  const data = [
    { subject: 'Fluency', A: scores.fluency_score, fullMark: 9 },
    { subject: 'Lexical', A: scores.lexical_resource_score, fullMark: 9 },
    { subject: 'Grammar', A: scores.grammatical_range_score, fullMark: 9 },
    { subject: 'Pronunciation', A: scores.pronunciation_score, fullMark: 9 },
  ]

  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsRadarChart cx="50%" cy="50%" outerRadius="70%" data={data}>
          <PolarGrid stroke="var(--border)" />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} 
          />
          <Radar
            name="Score"
            dataKey="A"
            stroke="var(--accent-purple)"
            fill="var(--accent-purple)"
            fillOpacity={0.4}
          />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  )
}
