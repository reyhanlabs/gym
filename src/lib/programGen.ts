import type { Equip, Exercise, Goal, Level, Pattern, PlanDay, PlanExercise, Profile, Program } from '../types'
import { EXERCISES, getEx } from '../data/exercises'
import { uid, clamp, startOfDay, DAY_MS } from './utils'

const LV: Record<Level, 1 | 2 | 3> = { beginner: 1, intermediate: 2, advanced: 3 }

export const isAvailable = (ex: Exercise, equip: Equip): boolean =>
  equip === 'gym' ? true : equip === 'dumbbell' ? ex.eq !== 'gym' : ex.eq === 'bw'

export const defaultWeekdays = (n: number): number[] =>
  ({ 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6] } as Record<number, number[]>)[clamp(n, 2, 6)]

type Slot = string // "pattern|fallback-pattern"
interface Template { name: string; focus: string; slots: Slot[] }

const T = {
  fbA: { name: 'Full Body A', focus: 'Legs • Chest • Back', slots: ['squat', 'hpush', 'hpull', 'hinge|glute', 'sidedelt', 'core', 'calves'] },
  fbB: { name: 'Full Body B', focus: 'Hips • Shoulders • Back', slots: ['hinge|glute', 'vpush', 'vpull|hpull', 'lunge|squat', 'incpush|chestiso|hpush', 'biceps', 'core'] },
  fbC: { name: 'Full Body C', focus: 'Legs • Upper chest • Back', slots: ['squat|lunge', 'incpush|hpush', 'vpull|hpull', 'hpull', 'glute|hamiso', 'triceps', 'core'] },
  upA: { name: 'Upper A', focus: 'Chest • Back • Shoulders • Arms', slots: ['hpush', 'hpull', 'vpush', 'vpull|hpull', 'sidedelt', 'biceps', 'triceps', 'reardelt|backiso'] },
  upB: { name: 'Upper B', focus: 'Back • Upper chest • Shoulders • Arms', slots: ['vpull|hpull', 'incpush|hpush', 'hpull', 'vpush', 'reardelt|backiso', 'triceps', 'biceps', 'sidedelt'] },
  loA: { name: 'Lower A', focus: 'Quads • Hamstrings • Calves • Core', slots: ['squat', 'hinge|glute', 'lunge', 'hamiso|glute', 'calves', 'core', 'quadiso|squat'] },
  loB: { name: 'Lower B', focus: 'Hips • Glutes • Thighs • Core', slots: ['hinge|glute', 'squat', 'glute|lunge', 'quadiso|lunge', 'hamiso|glute', 'calves', 'core'] },
  push: { name: 'Push', focus: 'Chest • Shoulders • Triceps', slots: ['hpush', 'vpush', 'incpush|hpush', 'sidedelt', 'triceps', 'chestiso|hpush', 'triceps'] },
  pull: { name: 'Pull', focus: 'Back • Biceps • Rear delts', slots: ['vpull|hpull', 'hpull', 'hpull|backiso', 'reardelt|backiso', 'biceps', 'biceps', 'core'] },
  legs: { name: 'Legs', focus: 'Legs • Glutes • Calves', slots: ['squat', 'hinge|glute', 'lunge', 'hamiso|glute', 'quadiso|squat', 'calves', 'core'] }
} satisfies Record<string, Template>

function templatesFor(days: number, level: Level): { split: string; list: Template[] } {
  if (days <= 2) return { split: 'Full Body 2×', list: [T.fbA, T.fbB] }
  if (days === 3) return level === 'advanced'
    ? { split: 'Push / Pull / Legs', list: [T.push, T.pull, T.legs] }
    : { split: 'Full Body 3×', list: [T.fbA, T.fbB, T.fbC] }
  if (days === 4) return { split: 'Upper / Lower', list: [T.upA, T.loA, T.upB, T.loB] }
  if (days === 5) return { split: 'Push / Pull / Legs + Upper / Lower', list: [T.push, T.pull, T.legs, T.upA, T.loA] }
  return { split: 'Push / Pull / Legs 2×', list: [T.push, T.pull, T.legs, T.push, T.pull, T.legs] }
}

const eqScore = (ex: Exercise, equip: Equip) =>
  equip === 'gym' ? { gym: 3, db: 2, bw: 1 }[ex.eq] : equip === 'dumbbell' ? { gym: 0, db: 2, bw: 1 }[ex.eq] : 1

function pick(slot: Slot, o: { equip: Equip; lvl: number; usedDay: Set<string>; usedProg: Set<string>; allowRepeat: boolean }): Exercise | null {
  for (const pat of slot.split('|') as Pattern[]) {
    const cands = EXERCISES.filter((e) => e.pattern === pat && isAvailable(e, o.equip) && e.lvl <= o.lvl && !o.usedDay.has(e.id))
    if (!cands.length) continue
    const fresh = cands.filter((e) => !o.usedProg.has(e.id))
    const pool = o.allowRepeat ? cands : fresh.length ? fresh : cands
    const sorted = [...pool].sort((a, b) =>
      (o.lvl > 1 ? b.lvl - a.lvl : 0) || eqScore(b, o.equip) - eqScore(a, o.equip))
    return sorted[0]
  }
  return null
}

export function prescribe(ex: Exercise, isMain: boolean, goal: Goal, level: Level): Pick<PlanExercise, 'sets' | 'repMin' | 'repMax' | 'restSec'> {
  const L = LV[level] - 1
  if (ex.timed) return { sets: 3, repMin: [20, 30, 45][L], repMax: [40, 45, 60][L], restSec: 45 }
  let r: Pick<PlanExercise, 'sets' | 'repMin' | 'repMax' | 'restSec'>
  if (goal === 'strength') {
    if (ex.compound) r = isMain
      ? [{ sets: 3, repMin: 5, repMax: 8, restSec: 150 }, { sets: 4, repMin: 4, repMax: 6, restSec: 180 }, { sets: 5, repMin: 3, repMax: 5, restSec: 210 }][L]
      : [{ sets: 3, repMin: 6, repMax: 10, restSec: 120 }, { sets: 3, repMin: 5, repMax: 8, restSec: 150 }, { sets: 4, repMin: 5, repMax: 8, restSec: 150 }][L]
    else r = { sets: [2, 3, 3][L], repMin: 8, repMax: 12, restSec: 75 }
  } else if (goal === 'muscle') {
    if (ex.compound) r = isMain
      ? [{ sets: 3, repMin: 8, repMax: 12, restSec: 120 }, { sets: 4, repMin: 6, repMax: 10, restSec: 120 }, { sets: 4, repMin: 6, repMax: 10, restSec: 150 }][L]
      : { sets: [3, 3, 4][L], repMin: 8, repMax: 12, restSec: 90 }
    else r = { sets: [2, 3, 4][L], repMin: 10, repMax: 15, restSec: 60 }
  } else if (goal === 'fatloss') {
    if (ex.compound) r = isMain ? { sets: 3, repMin: 8, repMax: 12, restSec: 75 } : { sets: 3, repMin: 10, repMax: 15, restSec: 60 }
    else r = { sets: [2, 3, 3][L], repMin: 12, repMax: 20, restSec: 45 }
  } else {
    if (ex.compound) r = { sets: 3, repMin: 8, repMax: 12, restSec: isMain ? 120 : 90 }
    else r = { sets: [2, 2, 3][L], repMin: 10, repMax: 15, restSec: 60 }
  }
  if (ex.eq === 'bw' && ex.compound) r = { ...r, repMin: goal === 'strength' ? 5 : Math.max(8, r.repMin), repMax: goal === 'strength' ? 10 : Math.max(15, r.repMax) }
  return r
}

function cardioFor(goal: Goal, level: Level): string | undefined {
  if (goal === 'fatloss') return level === 'advanced'
    ? 'Finisher: HIIT 8 × (30 s hard / 60 s easy) — bike, rower, or running.'
    : 'Finisher: 15–25 minutes of zone 2 cardio (incline walk or bike). You should still be able to talk.'
  if (goal === 'general') return 'Cool-down: easy walk for 5–10 minutes, then light stretching.'
  return undefined
}

export function generateProgram(p: Profile): Program {
  const lvl = LV[p.level]
  const n = clamp(Math.round(p.sessionMin / 9), 4, 9)
  const { split, list } = templatesFor(p.daysPerWeek, p.level)
  const usedProg = new Set<string>()
  const days: PlanDay[] = list.map((t, i) => {
    const usedDay = new Set<string>()
    const exercises: PlanExercise[] = []
    for (let s = 0; s < t.slots.length && exercises.length < n; s++) {
      const ex = pick(t.slots[s], {
        equip: p.equipment, lvl, usedDay, usedProg,
        allowRepeat: p.goal === 'strength' && s < 2
      })
      if (!ex) continue
      usedDay.add(ex.id); usedProg.add(ex.id)
      exercises.push({ exId: ex.id, ...prescribe(ex, exercises.length === 0 && ex.compound, p.goal, p.level) })
    }
    const total = list.filter((x) => x.name === t.name).length
    const idx = list.slice(0, i + 1).filter((x) => x.name === t.name).length
    return { id: uid(), name: total > 1 ? `${t.name} ${idx}` : t.name, focus: t.focus, exercises, cardio: cardioFor(p.goal, p.level) }
  })
  const weekdays = [...p.weekdays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).slice(0, days.length)
  const schedule: Record<string, string> = {}
  weekdays.forEach((wd, i) => { schedule[String(wd)] = days[i % days.length].id })
  const goalName = { fatloss: 'Fat Loss', muscle: 'Muscle Building', strength: 'Strength', general: 'General Fitness' }[p.goal]
  const lvlName = { beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced' }[p.level]
  return {
    id: uid(),
    name: `${split} — ${goalName} (${lvlName})`,
    split,
    days,
    schedule,
    startedAt: startOfDay(),
    createdAt: Date.now()
  }
}

/** 4-week cycle: adapt → build → push → deload */
export function mesoWeek(program: Program, now = Date.now()) {
  const wk = Math.max(0, Math.floor((startOfDay(now) - startOfDay(program.startedAt)) / (7 * DAY_MS)))
  const n = (wk % 4) + 1
  const info = [
    { label: 'Adapt', rpe: 7, mult: 1, note: 'Leave about 3 reps in the tank. Focus on technique and consistency.' },
    { label: 'Build', rpe: 8, mult: 1, note: 'Add weight or reps when every set hits the top of the range.' },
    { label: 'Push', rpe: 9, mult: 1, note: 'Hardest week. Leave about 1 rep in the tank; sleep and eat well.' },
    { label: 'Deload', rpe: 6, mult: 0.6, note: 'Volume drops about 40% so your body recovers and can climb again.' }
  ][n - 1]
  return { week: n, cycle: Math.floor(wk / 4) + 1, absWeek: wk + 1, ...info }
}
export const adjSets = (sets: number, mult: number) => (mult < 1 ? Math.max(2, Math.round(sets * mult)) : sets)

export function alternatives(exId: string, equip: Equip, level: Level, limit = 8): Exercise[] {
  const base = getEx(exId)
  return EXERCISES.filter((e) => e.id !== exId && isAvailable(e, equip) && e.lvl <= LV[level] &&
    (e.pattern === base.pattern || (e.muscle === base.muscle && e.compound === base.compound))).slice(0, limit)
}
export const dayMuscles = (d: PlanDay) => [...new Set(d.exercises.map((e) => getEx(e.exId).muscle))]
