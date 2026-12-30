export type ExerciseId = 'squat' | 'lunge' | 'press' | 'push' | 'curl'
export type Role = 'trainer' | 'client'
export type Feeling = 'Tired' | 'OK' | 'Good' | 'Great'
export type Effort = 'Easy' | 'Good' | 'Hard' | 'Too much'

export interface Exercise {
  id: ExerciseId
  name: string
  muscles: string[]
  groups: ('Legs' | 'Chest' | 'Shoulders' | 'Arms')[]
  equipment: string
  steps: string[]
}
export interface PlanItem {
  exercise: ExerciseId
  sets: number
  reps: number
  /** null for bodyweight exercises */
  weight: number | null
  /** seconds */
  rest: number
  /** add 2.5 kg every week */
  progress: boolean
  note?: string
}
export interface PlanDay { id: string; weekday: number; name: string; items: PlanItem[] }
export interface Plan {
  id: string
  name: string
  clientId: string
  week: number
  /** total weight lifted per week, one entry for each week of the plan */
  loads: number[]
  days: PlanDay[]
}
export interface Lift { label: string; target: number; min: number; start: string; history: { date: string; kg: number }[] }
export type MeasureKey = 'Weight' | 'Waist' | 'Thigh'
export interface CheckIn { date: string; photos: { Front?: string; Side?: string; Back?: string }; feeling?: Feeling }
export interface Client {
  id: string
  name: string
  goal: string
  bg: string
  fg: string
  warning?: string
  /** what the warning asks the trainer to do, shown on Today */
  needs?: { text: string; action: 'plan' | 'message' }
  /** planned workouts over the last four weeks */
  done: number
  planned: number
  lastTrained?: string
  packageId: string
  pack?: { used: number; total: number; renews: string }
  lift?: Lift
  body?: { since: string; values: Record<MeasureKey, { now: number; start: number }> }
  checkIns: CheckIn[]
}
export interface Session {
  id: string
  clientId: string
  date: string
  start: string
  minutes: number
  title: string
  place: 'In person' | 'Video call'
  status: 'booked' | 'live' | 'done'
  reminder?: string
  /** how long it really took, once done */
  took?: number
}
export interface Message {
  id: string
  from: Role
  date: string
  time: string
  text?: string
  clip?: { exercise: ExerciseId; length: string }
  exercise?: ExerciseId
}
export interface Package { id: string; name: string; detail: string; price: number }
export interface Payment { id: string; clientId: string; packageName: string; amount: number; date: string }
export interface Debt { clientId: string; packageName: string; amount: number; due: string; reminded: boolean }
export interface Notice {
  id: string
  date: string
  time: string
  icon: string
  tone: 'accent' | 'good' | 'warn'
  title: string
  detail: string
  link: string
}
export interface ActiveWorkout {
  planId: string
  dayId: string
  exercise: number
  setsDone: number
  startedAt: number
  rest: { endsAt: number; total: number } | null
}
export interface FinishedWorkout {
  name: string
  date: string
  minutes: number
  sets: number
  best: { exercise: ExerciseId; kg: number; gain: number } | null
  sent: boolean
}
