import { useEffect } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router'
import bench from './assets/img/dumbbells-bench.webp'
import { Booking } from './Booking'
import { Chat } from './Chat'
import { CheckIn, Progress } from './client/Progress'
import { Coach, Membership } from './client/Coach'
import { MyPlan, Today as ClientToday } from './client/Home'
import { Done, HowTo, Rest, WorkoutSet } from './client/Workout'
import { ME, TRAINER } from './data'
import { useClient, useStore } from './store'
import { Clients, Messages, Notifications, Today } from './trainer/Home'
import { Payments } from './trainer/Payments'
import { ExercisePicker, PlanDayEditor, Plans, PlanWeek } from './trainer/Plans'
import { Profile } from './trainer/Profile'
import { Schedule } from './trainer/Schedule'
import { Avatar, Backdrop, Button, Icon, Tap, Toast, toast, TwoLines } from './ui'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { if (!pathname.includes('/chat') && !pathname.includes('/messages/')) window.scrollTo(0, 0) }, [pathname])
  return null
}

/** Stands in for signing in, until there are accounts. */
function Welcome() {
  const me = useClient(ME)!
  const reset = useStore(s => s.reset)
  return (
    <main className="screen" style={{ minHeight: '100dvh', justifyContent: 'flex-end', paddingBottom: 40, gap: 12 }}>
      <Backdrop photo={bench} height={560} />
      <h1 className="xl" style={{ position: 'relative' }}>Gym PT</h1>
      <p className="c2" style={{ position: 'relative', marginBottom: 12 }}>Open the app as the trainer or as a client. Both sides share the same sample data.</p>
      {[{ to: '/trainer', who: TRAINER, detail: 'Trainer' }, { to: '/client', who: me, detail: 'Client' }].map(o => (
        <Tap key={o.to} to={o.to} className="card" style={{ position: 'relative' }}><span className="row" style={{ gap: 12 }}><Avatar who={o.who} size={52} /><TwoLines title={o.who.name} detail={o.detail} /><Icon name="chevron_right" size={22} color="var(--label-3)" /></span></Tap>
      ))}
      <button type="button" className="sub c2" style={{ padding: 12, textAlign: 'center' }} onClick={() => { reset(); toast('Sample data restored') }}>Restore sample data</button>
    </main>
  )
}

export const NotFound = ({ home }: { home: string }) => (
  <main className="screen" style={{ minHeight: '100dvh', justifyContent: 'center' }}><h1 className="t1">This page is gone</h1><p className="c2">It may have been removed or replaced.</p><Button to={home}>Go back</Button></main>
)

export const App = () => (
  <HashRouter>
    <ScrollToTop />
    <div className="app">
      <Routes>
        <Route path="/" element={<Welcome />} />
        <Route path="/trainer">
          <Route index element={<Today />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="clients" element={<Clients />} />
          <Route path="clients/:id" element={<Profile />} />
          <Route path="plans" element={<Plans />} />
          <Route path="plans/:planId" element={<PlanWeek />} />
          <Route path="plans/:planId/:dayId" element={<PlanDayEditor />} />
          <Route path="plans/:planId/:dayId/add" element={<ExercisePicker />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="schedule/new" element={<Booking role="trainer" />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:id" element={<Chat role="trainer" />} />
          <Route path="payments" element={<Payments />} />
          <Route path="exercise/:id" element={<HowTo role="trainer" />} />
        </Route>
        <Route path="/client">
          <Route index element={<ClientToday />} />
          <Route path="plan" element={<MyPlan />} />
          <Route path="plan/:dayId" element={<ClientToday />} />
          <Route path="workout" element={<WorkoutSet />} />
          <Route path="workout/rest" element={<Rest />} />
          <Route path="workout/done" element={<Done />} />
          <Route path="exercise/:id" element={<HowTo role="client" />} />
          <Route path="progress" element={<Progress />} />
          <Route path="check-in" element={<CheckIn />} />
          <Route path="coach" element={<Coach />} />
          <Route path="chat" element={<Chat role="client" />} />
          <Route path="book" element={<Booking role="client" />} />
          <Route path="membership" element={<Membership />} />
        </Route>
        <Route path="*" element={<NotFound home="/" />} />
      </Routes>
      <Toast />
    </div>
  </HashRouter>
)
