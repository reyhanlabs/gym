export type Goal = 'fatloss' | 'muscle' | 'strength' | 'general'
export type Level = 'beginner' | 'intermediate' | 'advanced'
export type Equip = 'gym' | 'dumbbell' | 'bodyweight'
export type Muscle =
  | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps'
  | 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'core'

export type Pattern =
  | 'squat' | 'lunge' | 'hinge' | 'glute' | 'hamiso' | 'quadiso'
  | 'hpush' | 'incpush' | 'vpush' | 'chestiso' | 'sidedelt' | 'reardelt'
  | 'hpull' | 'vpull' | 'backiso' | 'biceps' | 'triceps' | 'calves' | 'core'

export interface Exercise {
  id: string
  name: string
  muscle: Muscle
  secondary: Muscle[]
  eq: 'bw' | 'db' | 'gym' // minimum equipment
  lvl: 1 | 2 | 3
  pattern: Pattern
  compound: boolean
  timed: boolean // reps are counted as seconds
  steps: string[]
  tip: string
}

export interface Profile {
  name: string
  goal: Goal
  level: Level
  daysPerWeek: number
  equipment: Equip
  sessionMin: number
  weekdays: number[] // 0=Sun … 6=Sat
  weightKg?: number
  heightCm?: number
  age?: number
  sex?: 'male' | 'female'
  activity?: number
  reminderTime?: string // "HH:MM"
  reminderOn?: boolean
  createdAt: number
}

export interface PlanExercise {
  exId: string
  sets: number
  repMin: number
  repMax: number
  restSec: number
}
export interface PlanDay {
  id: string
  name: string
  focus: string
  exercises: PlanExercise[]
  cardio?: string
}
export interface Program {
  id: string
  name: string
  split: string
  days: PlanDay[]
  schedule: Record<string, string> // weekday(0-6) -> PlanDay.id
  startedAt: number
  createdAt: number
}

export interface SetLog { w: number; r: number; rpe?: number; done: boolean; warm?: boolean }
export interface ExLog { exId: string; sets: SetLog[]; restSec: number; repMin: number; repMax: number }
export interface Workout {
  id: string
  date: number
  durationSec: number
  dayId?: string
  name: string
  exercises: ExLog[]
  volume: number
  prs: string[]
  notes?: string
  createdAt: number
}
export interface BodyLog { id: string; date: number; weightKg: number; createdAt: number }

export interface UserDoc {
  profile?: Profile
  program?: Program | null
  updatedAt?: number
  schemaVersion?: number
}

export const MUSCLE_LABEL: Record<Muscle, string> = {
  chest: 'Chest', back: 'Back', shoulders: 'Shoulders', biceps: 'Biceps', triceps: 'Triceps',
  quads: 'Quads', hamstrings: 'Hamstrings', glutes: 'Glutes', calves: 'Calves', core: 'Core'
}
export const GOAL_LABEL: Record<Goal, string> = {
  fatloss: 'Lose fat', muscle: 'Build muscle', strength: 'Get stronger', general: 'General fitness'
}
export const LEVEL_LABEL: Record<Level, string> = {
  beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced / Pro'
}
export const EQUIP_LABEL: Record<Equip, string> = {
  gym: 'Full gym', dumbbell: 'Home dumbbells', bodyweight: 'No equipment'
}
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
