import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { ME, planItem, seed } from './data'
import { addDays, NOW, TODAY, weekday, weekdayIndex } from './dates'
import { clashes, daySets, firstName, newLiftBest, plural } from './logic'
import type { ActiveWorkout, CheckIn, Effort, ExerciseId, Feeling, FinishedWorkout, MeasureKey, Message, Notice, Plan, PlanDay, PlanItem, Role, Session } from './types'

type Data = ReturnType<typeof seed> & { workout: ActiveWorkout | null; finished: FinishedWorkout | null }
export interface Booking { clientId: string; date: string; start: string; minutes: number; place: Session['place']; reminder: string; title: string; weeks: number }

interface Actions {
  send(clientId: string, from: Role, message: Pick<Message, 'text' | 'exercise'>): void
  markRead(clientId: string, role: Role): void
  addClient(name: string, goal: string): string
  createPlan(clientId: string, name: string): string
  copyWeek(planId: string): void
  addDay(planId: string, weekday: number, name: string): string
  removeDay(planId: string, dayId: string): void
  editDay(planId: string, dayId: string, edit: (day: PlanDay) => PlanDay): void
  editItem(planId: string, dayId: string, index: number, patch: Partial<PlanItem>): void
  moveItem(planId: string, dayId: string, index: number, by: -1 | 1): void
  addExercises(planId: string, dayId: string, ids: ExerciseId[]): void
  /** Returns how many sessions were booked. Repeats that clash are left out. */
  book(booking: Booking, by: Role): number
  moveSession(id: string, to: Pick<Session, 'date' | 'start' | 'minutes' | 'place' | 'reminder'>): boolean
  setSessionStatus(id: string, status: Session['status']): void
  setPrice(packageId: string, price: number): void
  recordPayment(clientId: string, packageName: string, amount: number): void
  remind(clientId: string): void
  setPackage(clientId: string, packageId: string): void
  startWorkout(planId: string, dayId: string): void
  finishSet(): 'rest' | 'done'
  startRest(): void
  changeRest(seconds: number): void
  endRest(): void
  endWorkout(): void
  sendFeedback(effort: Effort, note: string): void
  checkIn(values: Record<MeasureKey, number>, photos: CheckIn['photos'], feeling: Feeling): void
  reset(): void
}

const id = () => crypto.randomUUID()
const COLORS = [['#3a2347', '#e3b5f7'], ['#1f3350', '#a9cbff'], ['#123b3a', '#8fe3dc'], ['#2c3a17', '#c6e48b'], ['#46202b', '#ffb1c1']]
const initial = (): Data => ({ ...seed(), workout: null, finished: null })

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => {
      const editPlan = (planId: string, edit: (p: Plan) => Plan) =>
        set(s => ({ plans: s.plans.map(p => (p.id === planId ? edit(p) : p)) }))
      const notify = (n: Omit<Notice, 'id' | 'date' | 'time'>) =>
        set(s => ({ notices: [{ id: id(), date: TODAY, time: NOW, ...n }, ...s.notices] }))
      const me = () => get().clients.find(c => c.id === ME)!

      return {
        ...initial(),

        send(clientId, from, message) {
          set(s => ({
            messages: { ...s.messages, [clientId]: [...(s.messages[clientId] ?? []), { id: id(), from, date: TODAY, time: NOW, ...message }] },
            unread: from === 'client'
              ? { ...s.unread, trainer: { ...s.unread.trainer, [clientId]: (s.unread.trainer[clientId] ?? 0) + 1 } }
              : clientId === ME ? { ...s.unread, client: s.unread.client + 1 } : s.unread,
          }))
        },
        markRead(clientId, role) {
          set(s => ({ unread: role === 'client' ? { ...s.unread, client: 0 } : { ...s.unread, trainer: { ...s.unread.trainer, [clientId]: 0 } } }))
        },

        addClient(name, goal) {
          const clientId = id()
          const [bg, fg] = COLORS[get().clients.length % COLORS.length]
          set(s => ({ clients: [...s.clients, { id: clientId, name, goal, bg, fg, done: 0, planned: 0, packageId: 'single', checkIns: [] }] }))
          return clientId
        },
        createPlan(clientId, name) {
          const planId = id()
          set(s => ({ plans: [...s.plans.filter(p => p.clientId !== clientId), { id: planId, name, clientId, week: 1, loads: [40, 46, 52, 36], days: [] }] }))
          return planId
        },
        copyWeek: planId => editPlan(planId, p => ({ ...p, loads: [...p.loads, p.loads[p.week - 1]] })),
        addDay(planId, day, name) {
          const dayId = id()
          editPlan(planId, p => ({ ...p, days: [...p.days, { id: dayId, weekday: day, name, items: [] }] }))
          return dayId
        },
        removeDay: (planId, dayId) => editPlan(planId, p => ({ ...p, days: p.days.filter(d => d.id !== dayId) })),
        editDay: (planId, dayId, edit) => editPlan(planId, p => ({ ...p, days: p.days.map(d => (d.id === dayId ? edit(d) : d)) })),
        editItem: (planId, dayId, index, patch) =>
          get().editDay(planId, dayId, d => ({ ...d, items: d.items.map((it, i) => (i === index ? { ...it, ...patch } : it)) })),
        moveItem: (planId, dayId, index, by) =>
          get().editDay(planId, dayId, d => {
            const items = [...d.items]
            const to = index + by
            if (to < 0 || to >= items.length) return d
            ;[items[index], items[to]] = [items[to], items[index]]
            return { ...d, items }
          }),
        addExercises: (planId, dayId, ids) => get().editDay(planId, dayId, d => ({ ...d, items: [...d.items, ...ids.map(e => planItem(e))] })),

        book({ weeks, ...booking }, by) {
          const added: Session[] = []
          for (let w = 0; w < weeks; w++) {
            const date = addDays(booking.date, w * 7)
            if (!clashes(get().sessions, date, booking.start, booking.minutes)) added.push({ ...booking, id: id(), date, status: 'booked' })
          }
          if (!added.length) return 0
          set(s => ({ sessions: [...s.sessions, ...added] }))
          if (by === 'client') {
            const name = firstName(get().clients.find(c => c.id === booking.clientId)!.name)
            notify({ icon: 'calendar_month', tone: 'accent', title: `${name} booked a session`, detail: `${weekday(booking.date)} at ${booking.start}`, link: '/trainer/schedule' })
          }
          return added.length
        },
        moveSession(sessionId, to) {
          if (clashes(get().sessions, to.date, to.start, to.minutes, sessionId)) return false
          set(s => ({ sessions: s.sessions.map(x => (x.id === sessionId ? { ...x, ...to } : x)) }))
          notify({ icon: 'calendar_month', tone: 'accent', title: `${firstName(me().name)} moved a session`, detail: `Now ${weekday(to.date)} at ${to.start}`, link: '/trainer/schedule' })
          return true
        },
        setSessionStatus: (sessionId, status) => set(s => ({ sessions: s.sessions.map(x => (x.id === sessionId ? { ...x, status } : x)) })),

        setPrice: (packageId, price) => set(s => ({
          packages: s.packages.map(p => (p.id === packageId ? { ...p, price, detail: p.id === 'pack-12' ? `$${Math.round(price / 12)} a session` : p.detail } : p)),
        })),
        recordPayment: (clientId, packageName, amount) => set(s => ({
          payments: [{ id: id(), clientId, packageName, amount, date: TODAY }, ...s.payments],
          debts: s.debts.flatMap(d => (d.clientId !== clientId ? [d] : d.amount > amount ? [{ ...d, amount: d.amount - amount }] : [])),
        })),
        remind(clientId) {
          const debt = get().debts.find(d => d.clientId === clientId)
          if (!debt || debt.reminded) return
          get().send(clientId, 'trainer', { text: `A quick reminder: $${debt.amount} for ${debt.packageName.toLowerCase()} is due.` })
          set(s => ({ debts: s.debts.map(d => (d.clientId === clientId ? { ...d, reminded: true } : d)) }))
        },
        setPackage: (clientId, packageId) => set(s => ({ clients: s.clients.map(c => (c.id === clientId ? { ...c, packageId } : c)) })),

        startWorkout: (planId, dayId) => set({ workout: { planId, dayId, exercise: 0, setsDone: 0, startedAt: Date.now(), rest: null } }),
        finishSet() {
          const w = get().workout!
          const day = get().plans.find(p => p.id === w.planId)!.days.find(d => d.id === w.dayId)!
          const item = day.items[w.exercise]
          const rest = { endsAt: Date.now() + item.rest * 1000, total: item.rest }
          if (w.setsDone + 1 < item.sets) {
            set({ workout: { ...w, setsDone: w.setsDone + 1, rest } })
            return 'rest'
          }
          if (w.exercise + 1 < day.items.length) {
            set({ workout: { ...w, exercise: w.exercise + 1, setsDone: 0, rest } })
            return 'rest'
          }

          // That was the last set of the workout: record it.
          const minutes = Math.max(1, Math.round((Date.now() - w.startedAt) / 60000))
          const repeat = get().trained.includes(TODAY)
          const client = me()
          const weighted = day.items.filter((i): i is PlanItem & { weight: number } => i.weight !== null)
          let best: FinishedWorkout['best'] = null
          for (const i of weighted) {
            const old = get().bests[i.exercise]
            const found = i.exercise === 'squat' && client.lift
              ? newLiftBest(client.lift.history, i.weight)
              : !old || i.weight > old.kg ? { kg: i.weight, gain: i.weight - (old?.kg ?? 0) } : null
            if (found && !best) best = { exercise: i.exercise, ...found }
          }
          const squat = weighted.find(i => i.exercise === 'squat')?.weight
          set(s => ({
            workout: null,
            finished: { name: day.name, date: TODAY, minutes, sets: daySets(day), best, sent: false },
            trained: repeat ? s.trained : [...s.trained, TODAY],
            dayMinutesDone: { ...s.dayMinutesDone, [TODAY]: minutes },
            week: repeat ? s.week : s.week.map(([done, planned], i) => (i === weekdayIndex(TODAY) ? [done + 1, Math.max(planned, done + 1)] : [done, planned])),
            bests: weighted.reduce((b, i) => (!b[i.exercise] || i.weight > b[i.exercise]!.kg ? { ...b, [i.exercise]: { kg: i.weight, date: TODAY } } : b), s.bests),
            clients: s.clients.map(c => c.id !== ME ? c : {
              ...c,
              lastTrained: TODAY,
              done: c.done + (repeat ? 0 : 1),
              planned: c.planned + (repeat ? 0 : 1),
              lift: c.lift && squat ? { ...c.lift, history: [...c.lift.history.filter(h => h.date !== TODAY), { date: TODAY, kg: squat }] } : c.lift,
            }),
          }))
          notify({ icon: best ? 'trending_up' : 'check', tone: 'good', title: `${firstName(client.name)} finished ${day.name.toLowerCase()}`, detail: `${minutes} min, ${plural(daySets(day), 'set')}`, link: `/trainer/clients/${ME}` })
          return 'done'
        },
        startRest() {
          const w = get().workout
          const item = w && get().plans.find(p => p.id === w.planId)?.days.find(d => d.id === w.dayId)?.items[w.exercise]
          if (w && item) set({ workout: { ...w, rest: { endsAt: Date.now() + item.rest * 1000, total: item.rest } } })
        },
        changeRest: seconds => set(s => s.workout?.rest
          ? { workout: { ...s.workout, rest: { endsAt: s.workout.rest.endsAt + seconds * 1000, total: Math.max(15, s.workout.rest.total + seconds) } } }
          : s),
        endRest: () => set(s => (s.workout ? { workout: { ...s.workout, rest: null } } : s)),
        endWorkout: () => set({ workout: null }),
        sendFeedback(effort, note) {
          const f = get().finished
          if (!f) return
          get().send(ME, 'client', { text: `${f.name} done. It felt ${effort.toLowerCase()}.${note ? ' ' + note : ''}` })
          set({ finished: { ...f, sent: true } })
        },

        checkIn(values, photos, feeling) {
          const count = Object.keys(photos).length
          set(s => ({
            clients: s.clients.map(c => c.id !== ME || !c.body ? c : {
              ...c,
              body: {
                ...c.body,
                values: {
                  Weight: { ...c.body.values.Weight, now: values.Weight },
                  Waist: { ...c.body.values.Waist, now: values.Waist },
                  Thigh: { ...c.body.values.Thigh, now: values.Thigh },
                },
              },
              checkIns: [...c.checkIns.filter(x => x.date !== TODAY), { date: TODAY, photos, feeling }],
            }),
          }))
          notify({ icon: 'photo_camera', tone: 'accent', title: `${firstName(me().name)} sent a check-in`, detail: `${count ? plural(count, 'photo') + ', ' : ''}3 measurements, feels ${feeling === 'OK' ? 'OK' : feeling.toLowerCase()}`, link: `/trainer/clients/${ME}` })
        },

        reset: () => set(initial()),
      }
    },
    {
      name: 'gym-pt', version: 2,
      // Version 2 only recoloured Maya's picture, so what people entered is kept.
      migrate: old => {
        const { bg, fg } = initial().clients.find(c => c.id === ME)!
        const state = old as Data
        return { ...state, clients: state.clients.map(c => (c.id === ME ? { ...c, bg, fg } : c)) }
      },
    },
  ),
)

/** Selectors shared by several screens. */
export const useClient = (clientId: string | undefined) => useStore(s => s.clients.find(c => c.id === clientId))
export const usePlanOf = (clientId: string | undefined) => useStore(s => s.plans.find(p => p.clientId === clientId))
