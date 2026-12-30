import type { Client, Debt, Exercise, ExerciseId, Message, Notice, Package, Payment, Plan, PlanItem, Session } from './types'

export const TRAINER = { name: 'Arjun Menon', bg: 'var(--control)', fg: '#ffffff' }
/** The client whose side of the app you see when you open it as a client. */
export const ME = 'maya'

export const EXERCISES: Record<ExerciseId, Exercise> = {
  squat: {
    id: 'squat', name: 'Back squat', muscles: ['Quads', 'Glutes'], groups: ['Legs'], equipment: 'Barbell',
    steps: [
      'Rest the bar across your upper back. Feet shoulder width apart.',
      'Breathe in and brace. Sit down between your hips.',
      'Stop when your thighs are level with the floor.',
      'Push the floor away and stand tall. Breathe out.',
    ],
  },
  push: {
    id: 'push', name: 'Push-up', muscles: ['Chest', 'Triceps'], groups: ['Chest', 'Arms'], equipment: 'No equipment',
    steps: ['Hands just wider than your shoulders.', 'Keep one straight line, head to heels.', 'Lower until your chest is near the floor.', 'Press up without letting your hips drop.'],
  },
  curl: {
    id: 'curl', name: 'Dumbbell curl', muscles: ['Biceps'], groups: ['Arms'], equipment: 'Dumbbells',
    steps: ['Stand tall, arms straight at your sides.', 'Keep your elbows close to your body.', 'Curl up until the weights reach your shoulders.', 'Lower slowly, all the way down.'],
  },
  lunge: {
    id: 'lunge', name: 'Dumbbell lunge', muscles: ['Quads', 'Glutes'], groups: ['Legs'], equipment: 'Dumbbells',
    steps: ['Stand with one foot well in front.', 'Lower straight down, chest up.', 'Stop just before your back knee touches.', 'Push through your front heel to rise.'],
  },
  press: {
    id: 'press', name: 'Shoulder press', muscles: ['Shoulders'], groups: ['Shoulders'], equipment: 'Dumbbells',
    steps: ['Hold the weights at shoulder height.', 'Brace so your lower back stays still.', 'Press up until your arms are straight.', 'Lower with control to your shoulders.'],
  },
}
export const musclesOf = (id: ExerciseId) => {
  const [first, ...rest] = EXERCISES[id].muscles
  return [first, ...rest.map(m => m.toLowerCase())].join(', ')
}

const DEFAULTS: Record<ExerciseId, [reps: number, weight: number | null]> = { squat: [5, 60], lunge: [10, 12], press: [10, 12], push: [12, null], curl: [12, 8] }
export const planItem = (exercise: ExerciseId, sets = 3, weight = DEFAULTS[exercise][1]): PlanItem => ({
  exercise, sets, reps: DEFAULTS[exercise][0], weight, rest: 120, progress: false,
})

const plans: Plan[] = [
  {
    id: 'strength-base', name: 'Strength base', clientId: 'maya', week: 5, loads: [42, 50, 58, 40, 66, 72, 78, 46],
    days: [
      { id: 'sb-mon', weekday: 0, name: 'Lower body', items: [planItem('squat', 5, 55), planItem('lunge', 5), planItem('push', 5)] },
      {
        id: 'sb-wed', weekday: 2, name: 'Full body', items: [
          { ...planItem('squat', 4), progress: true, note: 'Stop one rep early if your form slips.' },
          planItem('press'), planItem('lunge'), planItem('push', 4), planItem('curl'),
        ],
      },
      { id: 'sb-fri', weekday: 4, name: 'Upper body', items: [planItem('press', 5), planItem('push', 4), planItem('curl', 4)] },
    ],
  },
  {
    id: 'upper-strength', name: 'Upper strength', clientId: 'omar', week: 3, loads: [44, 52, 60, 66, 72, 48],
    days: [
      { id: 'us-mon', weekday: 0, name: 'Push', items: [planItem('press', 5, 24), planItem('push', 4)] },
      { id: 'us-wed', weekday: 2, name: 'Upper strength', items: [planItem('press', 5, 26), planItem('push', 4), planItem('curl', 4, 14)] },
      { id: 'us-fri', weekday: 4, name: 'Arms', items: [planItem('press', 4, 22), planItem('curl', 5, 14)] },
    ],
  },
  {
    id: 'first-pull-up', name: 'First pull-up', clientId: 'lina', week: 4, loads: [36, 42, 48, 54, 58, 62, 66, 40],
    days: [
      { id: 'fp-mon', weekday: 0, name: 'Arms and back', items: [planItem('curl', 4), planItem('push', 4), planItem('press')] },
      { id: 'fp-wed', weekday: 2, name: 'Pull strength', items: [planItem('curl', 5), planItem('push', 3)] },
      { id: 'fp-sat', weekday: 5, name: 'Upper body', items: [planItem('press'), planItem('curl', 4)] },
    ],
  },
  {
    id: 'back-to-training', name: 'Back to training', clientId: 'jon', week: 2, loads: [30, 36, 42, 48],
    days: [
      { id: 'bt-tue', weekday: 1, name: 'Easy full body', items: [planItem('squat', 3, 30), planItem('push', 3)] },
      { id: 'bt-thu', weekday: 3, name: 'Easy full body', items: [planItem('squat', 3, 30), planItem('push', 3)] },
    ],
  },
  {
    id: 'base-fitness', name: 'Base fitness', clientId: 'dev', week: 2, loads: [34, 40, 46, 52],
    days: [
      { id: 'bf-mon', weekday: 0, name: 'Runner strength', items: [planItem('lunge', 4), planItem('push', 3), planItem('squat', 3, 40)] },
      { id: 'bf-wed', weekday: 2, name: 'Legs', items: [planItem('lunge', 4), planItem('squat', 4, 40)] },
      { id: 'bf-sat', weekday: 5, name: 'Core and arms', items: [planItem('push', 4), planItem('lunge', 3)] },
    ],
  },
]

const clients: Client[] = [
  {
    id: 'lina', name: 'Lina Thomas', goal: 'First pull-up', bg: '#3a2347', fg: '#e3b5f7', warning: 'Plan a lighter week',
    needs: { text: 'Back from a trip. Plan a lighter week', action: 'plan' }, done: 8, planned: 10, lastTrained: '2026-12-21',
    packageId: 'pack-12', pack: { used: 3, total: 12, renews: '2027-02-08' }, checkIns: [],
  },
  {
    id: 'jon', name: 'Jon Reyes', goal: 'Back to training', bg: '#1f3350', fg: '#a9cbff', warning: 'Missed 2 workouts',
    needs: { text: 'Missed 2 workouts', action: 'message' }, done: 4, planned: 8, lastTrained: '2026-12-16', packageId: 'monthly', checkIns: [],
  },
  {
    id: 'maya', name: 'Maya Nair', goal: 'Squat own bodyweight', bg: '#1b4527', fg: '#b4f5c0', done: 11, planned: 12, lastTrained: '2026-12-28',
    packageId: 'pack-12', pack: { used: 7, total: 12, renews: '2027-01-14' },
    lift: {
      label: 'Heaviest back squat', target: 66.5, min: 45, start: '2026-11-02',
      history: ([['11-02', 45], ['11-09', 47.5], ['11-16', 47.5], ['11-23', 50], ['11-30', 52.5], ['12-07', 50], ['12-14', 55], ['12-23', 57.5], ['12-30', 60]] as const)
        .map(([d, kg]) => ({ date: '2026-' + d, kg })),
    },
    body: { since: '2026-12-02', values: { Weight: { now: 66.5, start: 67.3 }, Waist: { now: 74.8, start: 76 }, Thigh: { now: 56.5, start: 56 } } },
    checkIns: [{ date: '2026-12-02', photos: {} }, { date: '2026-12-16', photos: {} }, { date: '2026-12-30', photos: {} }],
  },
  {
    id: 'omar', name: 'Omar Haddad', goal: 'Stronger upper body', bg: '#123b3a', fg: '#8fe3dc', done: 12, planned: 12, lastTrained: '2026-12-30', packageId: 'monthly',
    lift: {
      label: 'Heaviest shoulder press', target: 30, min: 18, start: '2026-12-02',
      history: [['12-02', 18], ['12-09', 20], ['12-16', 22], ['12-23', 24], ['12-30', 26]].map(([d, kg]) => ({ date: '2026-' + d, kg: Number(kg) })),
    },
    body: { since: '2026-12-02', values: { Weight: { now: 82.4, start: 81.6 }, Waist: { now: 86, start: 86.5 }, Thigh: { now: 59, start: 58.6 } } },
    checkIns: [{ date: '2026-12-30', photos: {} }],
  },
  { id: 'dev', name: 'Dev Patel', goal: 'Run 10 km', bg: '#2c3a17', fg: '#c6e48b', done: 9, planned: 12, lastTrained: '2026-12-28', packageId: 'monthly', checkIns: [] },
  { id: 'sara', name: 'Sara Kim', goal: 'Feel fit again', bg: '#46202b', fg: '#ffb1c1', done: 0, planned: 0, packageId: 'single', checkIns: [] },
]

const session = (id: string, clientId: string, date: string, start: string, title: string, extra: Partial<Session> = {}): Session => ({
  id, clientId, date, start, title, minutes: 60, place: 'In person', status: 'booked', ...extra,
})
const sessions: Session[] = [
  session('s1', 'maya', '2026-12-28', '10:00', 'Lower body', { status: 'done' }),
  session('s2', 'dev', '2026-12-29', '17:00', 'Runner strength', { status: 'done' }),
  session('s3', 'omar', '2026-12-30', '07:30', 'Upper strength', { status: 'done', took: 48 }),
  session('s4', 'maya', '2026-12-30', '10:00', 'Full body'),
  session('s5', 'lina', '2026-12-30', '12:00', 'Check-in call', { minutes: 30, place: 'Video call' }),
  session('s6', 'sara', '2026-12-30', '18:00', 'First session'),
  session('s7', 'omar', '2026-12-31', '07:00', 'Arms'),
  session('s8', 'maya', '2027-01-01', '10:00', 'Upper body'),
  session('s9', 'dev', '2027-01-02', '10:00', 'Core and arms'),
]

const D = '2026-12-'
const messages: Record<string, Message[]> = {
  maya: [
    { id: 'm1', from: 'trainer', date: D + '29', time: '19:10', text: 'Squats go to 60 kg tomorrow. Sleep well tonight.' },
    { id: 'm2', from: 'client', date: D + '29', time: '19:14', text: 'Exciting! I will be ready.' },
    { id: 'm3', from: 'client', date: D + '30', time: '09:31', text: 'Can you check my squat depth?', clip: { exercise: 'squat', length: '0:14' } },
    { id: 'm4', from: 'trainer', date: D + '30', time: '09:32', text: 'Good and steady. Go a little lower, thighs level with the floor.' },
    { id: 'm5', from: 'trainer', date: D + '30', time: '09:32', text: 'Here is the end position:', exercise: 'squat' },
  ],
  jon: [
    { id: 'j1', from: 'trainer', date: D + '28', time: '18:20', text: 'Missed you today. How is the knee?' },
    { id: 'j2', from: 'client', date: D + '29', time: '20:05', text: 'Knee is still a bit sore, sorry' },
  ],
  lina: [
    { id: 'l1', from: 'trainer', date: D + '29', time: '11:00', text: 'How was the trip?' },
    { id: 'l2', from: 'client', date: D + '29', time: '15:42', text: 'Back on Monday, hotel had no gym' },
  ],
  omar: [
    { id: 'o1', from: 'client', date: D + '28', time: '08:40', text: 'That last set was heavy' },
    { id: 'o2', from: 'trainer', date: D + '28', time: '08:52', text: 'That press was strong' },
  ],
  sara: [
    { id: 's1', from: 'trainer', date: D + '28', time: '08:45', text: 'See you Wednesday at 18:00. Bring water and flat shoes.' },
    { id: 's2', from: 'client', date: D + '28', time: '08:50', text: 'Looking forward to it' },
  ],
  dev: [
    { id: 'd1', from: 'client', date: D + '27', time: '09:10', text: 'What should I run today?' },
    { id: 'd2', from: 'trainer', date: D + '27', time: '09:25', text: 'Easy 3 km, then stretch' },
  ],
}

const packages: Package[] = [
  { id: 'pack-12', name: '12-session pack', detail: '$40 a session', price: 480 },
  { id: 'monthly', name: 'Monthly coaching', detail: 'Plan, chat and check-ins', price: 220 },
  { id: 'single', name: 'Single session', detail: '60 minutes', price: 50 },
]
const payments: Payment[] = [
  { id: 'p1', clientId: 'omar', packageName: 'Monthly coaching', amount: 220, date: D + '28' },
  { id: 'p2', clientId: 'lina', packageName: '12-session pack', amount: 480, date: D + '14' },
  { id: 'p3', clientId: 'dev', packageName: 'Monthly coaching', amount: 220, date: D + '05' },
  { id: 'p4', clientId: 'maya', packageName: '12-session pack', amount: 480, date: D + '02' },
  { id: 'p5', clientId: 'maya', packageName: '12-session pack', amount: 480, date: '2026-11-03' },
]
const debts: Debt[] = [{ clientId: 'jon', packageName: 'Monthly coaching', amount: 220, due: D + '27', reminded: false }]

const notices: Notice[] = [
  { id: 'n1', date: D + '30', time: '09:31', icon: 'chat_bubble', tone: 'accent', title: 'Maya sent a clip', detail: 'Back squat, 14 seconds', link: '/trainer/messages/maya' },
  { id: 'n2', date: D + '30', time: '08:26', icon: 'trending_up', tone: 'good', title: 'Omar set a new best', detail: 'Shoulder press, 26 kg', link: '/trainer/clients/omar' },
  { id: 'n3', date: D + '30', time: '07:12', icon: 'photo_camera', tone: 'accent', title: 'Omar sent a check-in', detail: '2 photos, 3 measurements', link: '/trainer/clients/omar' },
  { id: 'n4', date: D + '29', time: '20:00', icon: 'warning', tone: 'warn', title: 'Jon missed a workout', detail: 'Second one in a row', link: '/trainer/clients/jon' },
  { id: 'n5', date: D + '29', time: '09:00', icon: 'credit_card', tone: 'warn', title: 'Jon has a payment due', detail: 'Monthly coaching, $220', link: '/trainer/payments' },
  { id: 'n6', date: D + '29', time: '08:40', icon: 'calendar_month', tone: 'accent', title: 'Sara booked a session', detail: 'Wednesday at 18:00', link: '/trainer/schedule' },
]

export const seed = () => structuredClone({
  clients, plans, sessions, messages, packages, payments, debts, notices,
  unread: { trainer: { maya: 2, jon: 1 } as Record<string, number>, client: 0 },
  /** This week's workouts across all clients, Monday first. */
  week: [[5, 5], [4, 4], [3, 4], [0, 2], [0, 2], [0, 1], [0, 1]] as [done: number, planned: number][],
  /** Dates the signed-in client trained and missed. */
  trained: ['2026-11-30', ...['02', '04', '07', '09', '11', '14', '16', '18', '21', '23', '28'].map(d => D + d)],
  missed: [D + '25'],
  dayMinutesDone: { [D + '28']: 44 } as Record<string, number>,
  bests: {
    squat: { kg: 60, date: D + '30' }, lunge: { kg: 12, date: D + '28' }, press: { kg: 12, date: D + '18' }, curl: { kg: 8, date: D + '18' },
  } as Partial<Record<ExerciseId, { kg: number; date: string }>>,
  openHours: ['14:00', '16:00'] as [string, string],
})
