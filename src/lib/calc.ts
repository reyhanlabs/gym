import type { Profile, Goal, Program } from '../types'
import { DAY_NAMES } from '../types'
import { getEx } from '../data/exercises'
import { roundTo, clamp } from './utils'

/** Estimated 1RM (average of Epley & Brzycki), accurate for ≤ 10 reps */
export function e1rm(w: number, r: number): number {
  if (w <= 0 || r <= 0) return 0
  if (r === 1) return w
  const rr = Math.min(r, 12)
  const epley = w * (1 + rr / 30)
  const brzycki = rr < 37 ? (w * 36) / (37 - rr) : epley
  return (epley + brzycki) / 2
}
export const pctTable = [
  [100, 1], [95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [65, 15]
] as const

export function bmr(p: Pick<Profile, 'weightKg' | 'heightCm' | 'age' | 'sex'>): number | null {
  if (!p.weightKg || !p.heightCm || !p.age) return null
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age
  return p.sex === 'female' ? base - 161 : base + 5
}
export function tdee(p: Profile): number | null {
  const b = bmr(p); if (b == null) return null
  return b * (p.activity ?? 1.55)
}
export function macros(p: Profile): { kcal: number; protein: number; fat: number; carb: number; tdee: number } | null {
  const t = tdee(p); if (t == null || !p.weightKg) return null
  const adj: Record<Goal, number> = { fatloss: -0.18, muscle: 0.08, strength: 0.05, general: 0 }
  const kcal = Math.round((t * (1 + adj[p.goal])) / 10) * 10
  const protein = Math.round(p.weightKg * (p.goal === 'fatloss' ? 2.1 : 1.8))
  const fat = Math.round((kcal * 0.27) / 9)
  const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4))
  return { kcal, protein, fat, carb, tdee: Math.round(t) }
}

export function plateBreakdown(target: number, bar = 20, plates = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (target - bar) / 2
  if (side < 0) return { plates: [] as number[], rest: 0, valid: false }
  const out: number[] = []
  for (const p of plates) while (side + 1e-9 >= p) { out.push(p); side -= p }
  return { plates: out, rest: Math.round(side * 100) / 100, valid: true }
}

export function warmupSets(work: number, barOrMin = 20, inc = 2.5): Array<{ w: number; r: number }> {
  if (work <= barOrMin * 1.3) return [{ w: Math.round(work * 0.6), r: 8 }]
  const step = (x: number) => Math.max(barOrMin, roundTo(x, inc))
  return [
    { w: step(work * 0.4), r: 8 },
    { w: step(work * 0.6), r: 5 },
    { w: step(work * 0.8), r: 3 }
  ]
}

// ====== ICS (calendar export) ======
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const fold = (line: string): string => {
  const out: string[] = []
  let l = line
  while (l.length > 74) { out.push(l.slice(0, 74)); l = ' ' + l.slice(74) }
  out.push(l)
  return out.join('\r\n')
}
const pad = (n: number) => String(n).padStart(2, '0')
const stamp = (d: Date) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`

export function buildICS(program: Program, profile: Profile, weeks = 12): string {
  const [hh, mm] = (profile.reminderTime || '18:00').split(':').map(Number)
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Gofitly//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Gofitly Workout Schedule']
  const now = new Date()
  for (const [wd, dayId] of Object.entries(program.schedule)) {
    const day = program.days.find((d) => d.id === dayId); if (!day) continue
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh || 18, mm || 0)
    const target = Number(wd)
    d.setDate(d.getDate() + ((target - d.getDay() + 7) % 7))
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 7)
    const end = new Date(d.getTime() + profile.sessionMin * 60000)
    const desc = day.exercises.map((e, i) => `${i + 1}. ${getEx(e.exId).name} — ${e.sets}×${e.repMin}-${e.repMax}`).join('\n')
    lines.push(
      'BEGIN:VEVENT',
      `UID:gofitly-${program.id}-${wd}@gofitly`,
      `DTSTAMP:${stamp(new Date()).replace(/T\d+$/, 'T000000')}Z`,
      `DTSTART:${stamp(d)}`,
      `DTEND:${stamp(end)}`,
      `RRULE:FREQ=WEEKLY;COUNT=${clamp(weeks, 1, 52)}`,
      fold(`SUMMARY:${esc(`Gym — ${day.name}`)}`),
      fold(`DESCRIPTION:${esc(`${day.focus}\n\n${desc}`)}`),
      'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Time to train', 'END:VALARM',
      'END:VEVENT'
    )
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n')
}
export const weekdayName = (n: number) => DAY_NAMES[n]
