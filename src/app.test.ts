import { beforeEach, expect, test } from 'vitest'
import { ME } from './data'
import { addDays, TODAY, weekStart } from './dates'
import { clashes, comingUp, currentDay, dayMinutes, dayState, easyWeeks, newLiftBest } from './logic'
import { useStore } from './store'

const s = () => useStore.getState()
const plan = () => s().plans.find(p => p.clientId === ME)!
const today = () => currentDay(plan())!
beforeEach(() => s().reset())

test('weeks start on Monday, also across a new year', () => {
  expect(weekStart('2027-01-03')).toBe('2026-12-28')
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
})

test('today is the full body day, about 50 minutes long', () => {
  expect(today().name).toBe('Full body')
  expect(dayMinutes(today())).toBe(50)
  expect(dayState(today(), s().trained)).toBe('today')
})

test('easy weeks and coming weeks follow from the plan', () => {
  expect(easyWeeks(plan())).toEqual([4, 8])
  expect(comingUp(plan()).map(w => w.text)).toEqual(['Squats go to 62.5 kg', 'Heaviest week', 'Easy week, then a new plan'])
})

test('sessions clash when they overlap, not when they touch', () => {
  const sessions = s().sessions.filter(x => x.date === TODAY)
  expect(clashes(sessions, TODAY, '10:30', 60)).toBe(true)
  expect(clashes(sessions, TODAY, '11:00', 60)).toBe(false)
})

test('a new best is compared with earlier days only', () => {
  const history = [{ date: '2026-12-23', kg: 57.5 }, { date: TODAY, kg: 60 }]
  expect(newLiftBest(history, 60)).toEqual({ kg: 60, gain: 2.5 })
  expect(newLiftBest(history, 57.5)).toBeNull()
})

test('finishing every set records the workout once and tells the trainer', () => {
  const day = today()
  const total = day.items.reduce((n, i) => n + i.sets, 0)
  const doneBefore = s().trained.length
  for (let round = 0; round < 2; round++) {
    s().startWorkout(plan().id, day.id)
    for (let i = 1; i < total; i++) expect(s().finishSet()).toBe('rest')
    expect(s().finishSet()).toBe('done')
  }
  expect(s().workout).toBeNull()
  expect(s().finished?.sets).toBe(total)
  expect(s().trained.length).toBe(doneBefore + 1)
  expect(s().notices[0].title).toContain('finished full body')
})

test('repeat bookings skip the weeks that clash', () => {
  const booking = { clientId: ME, start: '09:00', minutes: 60, place: 'In person' as const, reminder: 'None', title: 'Full body' }
  const first = addDays(TODAY, 1)
  expect(s().book({ ...booking, date: addDays(first, 7), weeks: 1 }, 'trainer')).toBe(1)
  expect(s().book({ ...booking, date: first, weeks: 4 }, 'client')).toBe(3)
})

test('a message counts as unread for the other side until it is opened', () => {
  s().markRead(ME, 'trainer')
  s().send(ME, 'client', { text: 'Hi' })
  expect(s().unread.trainer[ME]).toBe(1)
  s().markRead(ME, 'trainer')
  expect(s().unread.trainer[ME]).toBe(0)
})
