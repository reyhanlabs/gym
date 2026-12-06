import type { BodyLog, ExLog, Level, Muscle, Profile, Program, SetLog, Workout } from '../types'
import { MUSCLE_LABEL } from '../types'
import { getEx } from '../data/exercises'
import { e1rm } from './calc'
import { mesoWeek } from './programGen'
import { DAY_MS, fmtNum, roundTo, startOfDay, startOfWeek } from './utils'
import { wFmt } from './units'

export const workingSets = (l: ExLog): SetLog[] => l.sets.filter((s) => s.done && !s.warm && s.r > 0)

export function volumeOf(exs: ExLog[]): number {
  let v = 0
  for (const l of exs) for (const s of workingSets(l)) v += s.w * s.r
  return Math.round(v)
}

export function history(workouts: Workout[], exId: string): Array<{ date: number; sets: SetLog[] }> {
  return workouts
    .filter((w) => w.exercises.some((e) => e.exId === exId && workingSets(e).length))
    .sort((a, b) => b.date - a.date)
    .map((w) => ({ date: w.date, sets: workingSets(w.exercises.find((e) => e.exId === exId)!) }))
}

export const bestE1 = (sets: SetLog[]) => Math.max(0, ...sets.map((s) => e1rm(s.w, s.r)))
export const maxWeight = (sets: SetLog[]) => Math.max(0, ...sets.map((s) => s.w))

function increment(exId: string): number {
  const ex = getEx(exId)
  if (ex.eq === 'db') return ex.compound ? 2 : 1
  if (ex.eq === 'bw') return 0
  const lower = ['squat', 'hinge', 'glute', 'lunge'].includes(ex.pattern)
  return ex.compound && lower ? 5 : 2.5
}

export interface Suggestion { weight: number; reps: number; kind: 'new' | 'up' | 'keep' | 'down'; reason: string }

export function suggestNext(exId: string, repMin: number, repMax: number, workouts: Workout[]): Suggestion | null {
  const h = history(workouts, exId)
  if (!h.length) return null
  const last = h[0].sets
  const top = maxWeight(last)
  const atTop = last.filter((s) => s.w === top)
  const rpeVals = atTop.map((s) => s.rpe).filter((x): x is number => typeof x === 'number')
  const avgRpe = rpeVals.length ? rpeVals.reduce((a, b) => a + b, 0) / rpeVals.length : 8
  const allMax = atTop.every((s) => s.r >= repMax)
  const inc = increment(exId)
  if (top === 0) {
    const reps = Math.max(...last.map((s) => s.r))
    return { weight: 0, reps: reps + 1, kind: 'up', reason: `Last time: ${reps} reps. Try ${reps + 1} (or add external weight once you reach ${repMax}).` }
  }
  if (allMax && avgRpe <= 9) {
    const w = roundTo(top + inc, inc >= 2.5 ? 2.5 : 1)
    return { weight: w, reps: repMin, kind: 'up', reason: `All sets reached ${repMax} reps. Go up to ${wFmt(w)}.` }
  }
  const fails = atTop.filter((s) => s.r < repMin).length
  const prev = h[1]?.sets
  const prevFail = prev ? prev.filter((s) => s.w === maxWeight(prev) && s.r < repMin).length >= 2 : false
  if (fails >= 2 && prevFail) {
    const w = Math.max(0, roundTo(top * 0.92, inc >= 2.5 ? 2.5 : 1))
    return { weight: w, reps: repMin + 1, kind: 'down', reason: `Two sessions in a row below ${repMin} reps. Drop to ${wFmt(w)} and build back up.` }
  }
  const best = Math.max(...atTop.map((s) => s.r))
  return { weight: top, reps: Math.min(repMax, best + 1), kind: 'keep', reason: `Stay at ${wFmt(top)} and aim for ${Math.min(repMax, best + 1)} reps per set.` }
}

export function detectPRs(logs: ExLog[], prior: Workout[]): string[] {
  const out: string[] = []
  for (const l of logs) {
    const ws = workingSets(l); if (!ws.length) continue
    const h = history(prior, l.exId); if (!h.length) continue
    const pMaxW = Math.max(...h.map((x) => maxWeight(x.sets)))
    const pE1 = Math.max(...h.map((x) => bestE1(x.sets)))
    const cW = maxWeight(ws), cE = bestE1(ws)
    const name = getEx(l.exId).name
    if (cW > pMaxW && pMaxW > 0) out.push(`${name}: heaviest weight ${wFmt(cW)}`)
    else if (cE > pE1 * 1.005 && pE1 > 0) out.push(`${name}: estimated 1RM ${wFmt(cE)}`)
  }
  return out
}

export function weeklyMuscleSets(workouts: Workout[], since: number): Record<Muscle, number> {
  const r = Object.fromEntries(Object.keys(MUSCLE_LABEL).map((k) => [k, 0])) as Record<Muscle, number>
  for (const w of workouts) {
    if (w.date < since) continue
    for (const l of w.exercises) {
      const n = workingSets(l).length; if (!n) continue
      const ex = getEx(l.exId)
      r[ex.muscle] += n
      for (const m of ex.secondary) if (m in r) r[m] += n * 0.5
    }
  }
  return r
}

export const sessionsInWeek = (workouts: Workout[], weekStart: number) =>
  workouts.filter((w) => w.date >= weekStart && w.date < weekStart + 7 * DAY_MS).length

export function streakWeeks(workouts: Workout[], threshold: number, now = Date.now()): number {
  let ws = startOfWeek(now), streak = 0
  if (sessionsInWeek(workouts, ws) < threshold) ws -= 7 * DAY_MS
  for (let i = 0; i < 104; i++) {
    if (sessionsInWeek(workouts, ws) >= threshold) { streak++; ws -= 7 * DAY_MS } else break
  }
  return streak
}

export interface WeekDay { wd: number; date: number; dayId?: string; done: boolean; today: boolean; past: boolean; missed: boolean }
export function weekStatus(program: Program | null | undefined, workouts: Workout[], now = Date.now()): WeekDay[] {
  const ws = startOfWeek(now), today = startOfDay(now)
  return [1, 2, 3, 4, 5, 6, 0].map((wd, i) => {
    const date = ws + i * DAY_MS
    const dayId = program?.schedule[String(wd)]
    const done = workouts.some((w) => w.date >= date && w.date < date + DAY_MS)
    return { wd, date, dayId, done, today: date === today, past: date < today, missed: !!dayId && date < today && !done && date >= startOfDay(program?.startedAt ?? 0) }
  })
}

export interface Insight { id: string; kind: 'good' | 'tip' | 'warn'; title: string; body: string; link?: string }

const TARGET: Record<Level, [number, number]> = { beginner: [6, 12], intermediate: [10, 16], advanced: [12, 20] }
const GENERAL_TIPS = [
  ['Sleep is the best supplement', 'Aim for 7–9 hours. Muscle grows while you rest, not while you train.'],
  ['Protein at every meal', 'Spread protein over 3–4 meals (about 20–40 g each) to keep muscle protein synthesis going.'],
  ['Warm up for 5–8 minutes', 'Start with light mobility, then 2–3 warm-up sets on your first lift.'],
  ['Log everything', 'Weight, reps and RPE are the basis of progressive overload. What you do not track is hard to improve.'],
  ['Technique first, load second', 'Film your lifts from the side every few weeks to check your form.'],
  ['Drink enough water', 'Even 2% dehydration can hurt performance. Bring a bottle to the gym.'],
  ['Soreness is not the goal', 'Progress shows in numbers going up, not in how sore you are tomorrow.']
]

export function buildInsights(profile: Profile, program: Program | null | undefined, workouts: Workout[], bodylogs: BodyLog[], now = Date.now()): Insight[] {
  const out: Insight[] = []
  const sorted = [...workouts].sort((a, b) => b.date - a.date)
  const week = weekStatus(program, sorted, now)
  const target = profile.daysPerWeek
  const thisWeek = sessionsInWeek(sorted, startOfWeek(now))

  if (!sorted.length) {
    out.push({
      id: 'first', kind: 'tip', title: 'Start your first session',
      body: profile.level === 'beginner'
        ? 'Pick a light weight that leaves 3–4 reps before failure (RPE 6–7). For the first two weeks focus on technique, not numbers.'
        : 'Log your first session with RPE so the coach can calculate the right weight progression for you.'
    })
  }

  const missed = week.filter((d) => d.missed).length
  if (missed > 0) out.push({
    id: 'missed', kind: 'warn', title: `${missed} session${missed > 1 ? 's' : ''} missed this week`,
    body: 'Do not double up to "catch up". Continue with your next scheduled session, or move one session to the nearest free day so each muscle is still trained at least twice a week.', link: '/program'
  })
  const todayPlan = week.find((d) => d.today && d.dayId && !d.done)
  if (todayPlan && program) {
    const d = program.days.find((x) => x.id === todayPlan.dayId)
    if (d) out.push({ id: 'today', kind: 'tip', title: `Today: ${d.name}`, body: `${d.focus}. About ${profile.sessionMin} minutes — ready?` })
  }

  const fourWk = [0, 1, 2, 3].map((i) => sessionsInWeek(sorted, startOfWeek(now) - i * 7 * DAY_MS))
  const doneWeeks = fourWk.slice(1)
  if (sorted.length >= 3) {
    const avg = doneWeeks.reduce((a, b) => a + b, 0) / 3
    if (avg >= target * 0.85) out.push({ id: 'consist', kind: 'good', title: 'Your consistency is strong', body: `Average ${fmtNum(avg)} sessions/week over the last 3 weeks (target ${target}). This is the biggest driver of results.` })
    else if (avg < target * 0.6) out.push({ id: 'consist-low', kind: 'warn', title: 'Schedule too packed?', body: `Average ${fmtNum(avg)} of ${target} sessions per week. 3 consistent days beat 5 patchy ones — change your training days in Profile.`, link: '/profile' })
  }

  if (profile.level === 'beginner' && target >= 5) out.push({
    id: 'overtrain', kind: 'tip', title: 'Beginner: consider 3–4 days', body: 'Beginner muscles and tendons need time to adapt. 3–4 days/week usually gives the same progress with less injury risk.', link: '/profile'
  })

  // weekly volume per muscle (last 7 days)
  const recent = sorted.filter((w) => w.date >= now - 7 * DAY_MS)
  if (recent.length >= 2) {
    const sets = weeklyMuscleSets(sorted, now - 7 * DAY_MS)
    const [lo, hi] = TARGET[profile.level]
    const inProgram = new Set<Muscle>()
    program?.days.forEach((d) => d.exercises.forEach((e) => inProgram.add(getEx(e.exId).muscle)))
    const low = (Object.keys(sets) as Muscle[]).filter((m) => inProgram.has(m) && m !== 'calves' && m !== 'core' && sets[m] < lo * 0.6).sort((a, b) => sets[a] - sets[b])
    if (low.length) out.push({ id: 'low-vol', kind: 'tip', title: `Low volume: ${low.slice(0, 2).map((m) => MUSCLE_LABEL[m]).join(', ')}`, body: `Only ${low.slice(0, 2).map((m) => fmtNum(sets[m])).join(' and ')} sets in 7 days. A healthy target is about ${lo}–${hi} sets per muscle per week.` })
    const high = (Object.keys(sets) as Muscle[]).filter((m) => sets[m] > hi * 1.5)
    if (high.length) out.push({ id: 'high-vol', kind: 'warn', title: `High volume: ${MUSCLE_LABEL[high[0]]}`, body: `${fmtNum(sets[high[0]])} sets in 7 days exceeds what most ${profile.level} lifters can recover from. Cut 2–4 sets if you feel worn out or performance drops.` })
    const push = sets.chest + sets.shoulders * 0.5 + sets.triceps * 0.5
    const pull = sets.back + sets.biceps * 0.5
    if (pull > 0 && push / pull > 1.5) out.push({ id: 'balance', kind: 'tip', title: 'More pushing than pulling', body: 'Add 2–4 sets of pulling (rows, face pulls, pulldowns) per week to protect your posture and shoulders.' })
    else if (push > 0 && pull / push > 1.8) out.push({ id: 'balance2', kind: 'tip', title: 'More pulling than pushing', body: 'Balance it with an extra 2–4 sets of chest/shoulders this week.' })
  }

  // stalls
  const ids = new Set<string>(); sorted.slice(0, 12).forEach((w) => w.exercises.forEach((e) => ids.add(e.exId)))
  const stalled: string[] = []
  for (const id of ids) {
    const h = history(sorted, id).slice(0, 3)
    if (h.length === 3 && getEx(id).compound && !getEx(id).timed) {
      const [a, , c] = h.map((x) => bestE1(x.sets))
      if (a > 0 && a <= c * 1.0) stalled.push(getEx(id).name)
    }
  }
  if (stalled.length) out.push({ id: 'stall', kind: 'tip', title: `Stalled: ${stalled[0]}`, body: 'No 1RM increase in the last three sessions. Try: better sleep/food, drop the weight 10% and rebuild, change the rep range, or switch to a variation.', link: '/program' })

  // fatigue & deload
  const last3 = sorted.slice(0, 3)
  const rpes = last3.flatMap((w) => w.exercises.flatMap((e) => workingSets(e).map((s) => s.rpe).filter((x): x is number => typeof x === 'number')))
  if (last3.length === 3 && rpes.length >= 6 && rpes.reduce((a, b) => a + b, 0) / rpes.length >= 9.3) out.push({ id: 'fatigue', kind: 'warn', title: 'Fatigue is building up', body: 'Average RPE ≥ 9 over the last 3 sessions. Take a deload week (volume −40%) or sleep more before adding weight.' })
  if (program) {
    const m = mesoWeek(program, now)
    if (m.week === 4) out.push({ id: 'deload', kind: 'tip', title: 'Deload week', body: 'Cut sets by about 40% and keep RPE around 6. This is not time off — it is an investment so the next cycle is stronger.' })
  }

  // body weight
  const bl = bodylogs.filter((b) => b.date >= now - 28 * DAY_MS).sort((a, b) => a.date - b.date)
  if (bl.length >= 3 && bl[bl.length - 1].date - bl[0].date >= 10 * DAY_MS) {
    const spanW = (bl[bl.length - 1].date - bl[0].date) / (7 * DAY_MS)
    const rate = ((bl[bl.length - 1].weightKg - bl[0].weightKg) / bl[0].weightKg / spanW) * 100
    if (profile.goal === 'fatloss') {
      if (rate > -0.2) out.push({ id: 'bw-slow', kind: 'tip', title: 'Weight is not dropping yet', body: `Trend ${fmtNum(rate, 2)}%/week. Cut about 150–250 kcal/day or add 2–3k daily steps, wait 2 weeks, then reassess.` })
      else if (rate < -1.2) out.push({ id: 'bw-fast', kind: 'warn', title: 'Losing too fast', body: `Trend ${fmtNum(rate, 2)}%/week. Losing more than 1%/week raises the risk of muscle loss. Add 150–250 kcal and keep protein high.` })
      else out.push({ id: 'bw-ok', kind: 'good', title: 'Ideal rate of loss', body: `Trend ${fmtNum(rate, 2)}%/week — a safe pace to lose fat while keeping muscle.` })
    } else if (profile.goal === 'muscle') {
      if (rate < 0.05) out.push({ id: 'bw-gain', kind: 'tip', title: 'Weight is not rising yet', body: 'To build muscle, aim to gain about 0.25–0.5%/week. Add 150–250 kcal/day, prioritizing carbs and protein.' })
      else if (rate > 0.7) out.push({ id: 'bw-fastgain', kind: 'warn', title: 'Gaining too fast', body: 'Gaining more than 0.7%/week tends to add fat. Reduce the surplus by about 150–200 kcal.' })
    }
  }

  if (profile.level === 'beginner' && sorted.length >= 24) out.push({ id: 'levelup', kind: 'good', title: 'Ready to level up?', body: `${sorted.length} sessions logged. Switch to Intermediate in Profile so volume and exercise choices grow with you.`, link: '/profile' })
  if (profile.level === 'intermediate' && sorted.length >= 80) out.push({ id: 'levelup2', kind: 'good', title: 'Consider the Advanced level', body: 'A long training history is logged. Advanced adds heavier lifts and more volume.', link: '/profile' })

  const tip = GENERAL_TIPS[Math.floor(startOfDay(now) / DAY_MS) % GENERAL_TIPS.length]
  out.push({ id: 'daily', kind: 'tip', title: tip[0], body: tip[1] })
  void thisWeek
  return out
}
