import { fmtNum } from '../lib/utils'

export function LineChart({ points, height = 150, unit = '', color = 'var(--accent)', format }: {
  points: Array<{ x: number; y: number }>; height?: number; unit?: string; color?: string; format?: (x: number) => string
}) {
  if (points.length < 2) return <div className="muted small center" style={{ padding: '28px 0' }}>At least 2 data points are needed to show a chart.</div>
  const W = 320, H = height, pl = 8, pr = 8, pt = 14, pb = 22
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y)
  const x0 = Math.min(...xs), x1 = Math.max(...xs)
  let y0 = Math.min(...ys), y1 = Math.max(...ys)
  const padY = (y1 - y0) * 0.15 || 1; y0 -= padY; y1 += padY
  const sx = (x: number) => pl + ((x - x0) / (x1 - x0 || 1)) * (W - pl - pr)
  const sy = (y: number) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ')
  const area = `${d} L${sx(x1)},${H - pb} L${sx(x0)},${H - pb} Z`
  const last = points[points.length - 1]
  const fx = format ?? ((t: number) => new Date(t).toLocaleDateString('en-US', { day: 'numeric', month: 'short' }))
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Chart">
      <defs><linearGradient id="lg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      {[0, 0.5, 1].map((t) => <line key={t} x1={pl} x2={W - pr} y1={pt + t * (H - pt - pb)} y2={pt + t * (H - pt - pb)} stroke="var(--line)" strokeDasharray="3 4" />)}
      <path d={area} fill="url(#lg)" />
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={i === points.length - 1 ? 4.5 : 2.5} fill={color} />)}
      <text x={Math.min(W - 40, sx(last.x))} y={Math.max(10, sy(last.y) - 9)} fill="var(--text)" fontSize="11" fontWeight="700" textAnchor="middle">{fmtNum(last.y)}{unit}</text>
      <text x={pl} y={H - 6} fill="var(--muted)" fontSize="10">{fx(x0)}</text>
      <text x={W - pr} y={H - 6} fill="var(--muted)" fontSize="10" textAnchor="end">{fx(x1)}</text>
    </svg>
  )
}

export function BarChart({ data, height = 120, color = 'var(--accent)' }: { data: Array<{ label: string; value: number; hi?: boolean }>; height?: number; color?: string }) {
  const W = 320, H = height, pb = 20, pt = 16
  const max = Math.max(1, ...data.map((d) => d.value))
  const bw = (W - 16) / data.length
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Bar chart">
      {data.map((d, i) => {
        const h = (d.value / max) * (H - pb - pt), x = 8 + i * bw + bw * 0.18, w = bw * 0.64
        return (
          <g key={i}>
            <rect x={x} y={H - pb - h} width={w} height={Math.max(h, d.value ? 2 : 0)} rx="4" fill={d.hi ? color : '#e8dce5'} />
            {d.value > 0 && <text x={x + w / 2} y={H - pb - h - 4} fill="var(--muted)" fontSize="9.5" textAnchor="middle">{fmtNum(d.value, 0)}</text>}
            <text x={x + w / 2} y={H - 6} fill="var(--muted)" fontSize="9.5" textAnchor="middle">{d.label}</text>
          </g>
        )
      })}
    </svg>
  )
}
