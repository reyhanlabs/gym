import type { ExLog, Program, Workout } from '../types'
import type { Draft } from './draft'
import { adjSets, mesoWeek } from './programGen'
import { suggestNext } from './coach'
import { getEx } from '../data/exercises'
import { uid } from './utils'

export function makeExLog(exId: string, sets: number, repMin: number, repMax: number, restSec: number, workouts: Workout[], mult = 1): ExLog {
  const sug = suggestNext(exId, repMin, repMax, workouts)
  const ex = getEx(exId)
  const n = adjSets(sets, mult)
  return {
    exId, repMin, repMax, restSec,
    sets: Array.from({ length: n }, () => ({ w: sug?.weight ?? 0, r: ex.timed ? repMin : sug?.reps ?? repMin, done: false }))
  }
}

export function buildDraft(program: Program | null, dayId: string | undefined, workouts: Workout[]): Draft {
  const day = program?.days.find((d) => d.id === dayId)
  const mult = program ? mesoWeek(program).mult : 1
  return {
    id: uid(),
    startedAt: Date.now(),
    dayId: day?.id,
    name: day?.name ?? 'Latihan Bebas',
    exercises: (day?.exercises ?? []).map((pe) => makeExLog(pe.exId, pe.sets, pe.repMin, pe.repMax, pe.restSec, workouts, mult))
  }
}
