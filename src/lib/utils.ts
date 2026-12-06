import { getUnit, kgToU } from './units'
export const uid = (): string =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 20)
    : Math.random().toString(36).slice(2) + Date.now().toString(36)

export const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n))
export const roundTo = (n: number, step: number) => Math.round(n / step) * step
export const DAY_MS = 86_400_000

export const startOfDay = (t: number | Date = Date.now()): number => {
  const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime()
}
/** Start of week (Monday) */
export const startOfWeek = (t: number | Date = Date.now()): number => {
  const d = new Date(startOfDay(t))
  const dow = (d.getDay() + 6) % 7 // Monday=0
  d.setDate(d.getDate() - dow)
  return d.getTime()
}
export const sameDay = (a: number, b: number) => startOfDay(a) === startOfDay(b)

export const fmtNum = (n: number, digits = 1): string => {
  if (!isFinite(n)) return '0'
  const s = n.toFixed(digits)
  return s.replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
}
export const fmtDuration = (sec: number): string => {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60
  if (h > 0) return `${h}h ${m}m`
  return `${m}:${String(r).padStart(2, '0')}`
}
export const fmtClock = (sec: number): string => {
  const s = Math.max(0, Math.round(sec))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
export const fmtDate = (t: number, opts?: Intl.DateTimeFormatOptions): string =>
  new Date(t).toLocaleDateString('en-US', opts ?? { day: 'numeric', month: 'short' })
export const fmtDateLong = (t: number): string =>
  new Date(t).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
export const fmtVol = (v: number): string =>
  getUnit() === 'kg' && v >= 10000 ? `${fmtNum(v / 1000, 1)} t` : `${Math.round(kgToU(v, 0)).toLocaleString('en-US')} ${getUnit()}`

export const cx = (...a: Array<string | false | null | undefined>) => a.filter(Boolean).join(' ')

export function download(filename: string, content: string, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export const dateInputValue = (t: number): string => {
  const d = new Date(t)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const parseDateInput = (v: string): number => {
  const [y, m, d] = v.split('-').map(Number)
  return new Date(y, (m || 1) - 1, d || 1, 12).getTime()
}
