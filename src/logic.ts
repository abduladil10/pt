import { addDays, monthName, toMinutes, TODAY, weekdayIndex, weekStart } from './dates'
import type { Client, ExerciseId, Payment, Plan, PlanDay, Session } from './types'

export const firstName = (name: string) => name.split(' ')[0]
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase()).join('')
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
export const money = (n: number) => '$' + n.toLocaleString('en-US')
/** Rounds away floating point noise from repeated 0.1 and 2.5 steps. */
export const tidy = (n: number) => Math.round(n * 100) / 100

export const daySets = (day: PlanDay) => day.items.reduce((n, i) => n + i.sets, 0)
/** 45 seconds a set plus its rest, and a minute to set up each exercise, to the nearest five minutes. */
export function dayMinutes(day: PlanDay) {
  const seconds = day.items.reduce((s, i) => s + i.sets * (45 + i.rest) + 60, 0)
  return Math.round(seconds / 300) * 5
}

/** Every exercise a plan uses, in the order it first appears. */
export const planExercises = (plan: Plan): ExerciseId[] =>
  [...new Set([...plan.days].sort((a, b) => b.items.length - a.items.length).flatMap(d => d.items.map(i => i.exercise)))]

export const sortDays = (days: PlanDay[]) => [...days].sort((a, b) => a.weekday - b.weekday)

export type DayState = 'done' | 'today' | 'missed' | 'next'
export function dayState(day: PlanDay, trained: string[], today = TODAY): DayState {
  const date = addDays(weekStart(today), day.weekday)
  if (trained.includes(date)) return 'done'
  if (date === today) return 'today'
  return date < today ? 'missed' : 'next'
}

/** Today's training day, or the next one in the week, or the first one of the plan. */
export function currentDay(plan: Plan, today = TODAY): PlanDay | undefined {
  const days = sortDays(plan.days.filter(d => d.items.length > 0))
  return days.find(d => d.weekday >= weekdayIndex(today)) ?? days[0]
}

export function clashes(sessions: Session[], date: string, start: string, minutes: number, ignoreId?: string) {
  const from = toMinutes(start)
  return sessions.some(s => {
    const other = toMinutes(s.start)
    return s.id !== ignoreId && s.date === date && from < other + s.minutes && other < from + minutes
  })
}

export const receivedIn = (payments: Payment[], iso: string) =>
  payments.filter(p => p.date.slice(0, 7) === iso.slice(0, 7)).reduce((n, p) => n + p.amount, 0)
export const receivedLabel = `Received in ${monthName(TODAY)}`

/** The best before this week's workout, and how much the new weight adds to it. */
export function newLiftBest(history: { date: string; kg: number }[], kg: number, today = TODAY) {
  const before = history.filter(h => h.date !== today).map(h => h.kg)
  const best = before.length ? Math.max(...before) : 0
  return kg > best ? { kg, gain: tidy(kg - best) } : null
}

export function planLine(client: Client, plan?: Plan) {
  return plan ? `${plan.name}, week ${plan.week} of ${plan.loads.length}` : client.warning ? '' : 'No plan yet'
}

/** Weeks that are lighter than the week before them. */
export const easyWeeks = (plan: Plan) => plan.loads.flatMap((l, i) => (i > 0 && l < plan.loads[i - 1] ? [i + 1] : []))

/** What the next weeks of a plan bring, in a few words each. */
export function comingUp(plan: Plan): { week: number; text: string }[] {
  const easy = easyWeeks(plan)
  const heaviest = plan.loads.indexOf(Math.max(...plan.loads)) + 1
  const growing = plan.days.flatMap(d => d.items).find(i => i.progress && i.weight !== null)
  return plan.loads.flatMap((_, i) => {
    const week = i + 1
    if (week <= plan.week) return []
    const text = easy.includes(week) ? (week === plan.loads.length ? 'Easy week, then a new plan' : 'Easy week')
      : week === heaviest ? 'Heaviest week'
      : growing ? `${growing.exercise === 'squat' ? 'Squats go' : 'Weight goes'} to ${tidy(growing.weight! + 2.5 * (week - plan.week))} kg` : 'Same exercises, a little more'
    return [{ week, text }]
  })
}
