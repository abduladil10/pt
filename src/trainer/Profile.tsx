import { useParams } from 'react-router'
import maya from '../assets/img/hero-client-profile.webp'
import barbell from '../assets/img/hero-barbell.webp'
import { ME } from '../data'
import { longDate, shortDate } from '../dates'
import { money, plural, tidy } from '../logic'
import { useClient, usePlanOf, useStore } from '../store'
import type { Client } from '../types'
import { Amount, Avatar, Back, callsNotReady, Icon, IconButton, LiftChart, Lines, Photo, PickSheet, Section, TabBar, Tap, TextAction, TwoLines, WeekTicks } from '../ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { BuildPlan } from './Home'
import { NotFound } from '../App'

export function BodyRows({ body, footClass = 'c3' }: { body: NonNullable<Client['body']>; footClass?: string }) {
  return (
    <div className="card">
      <Lines items={(['Weight', 'Waist', 'Thigh'] as const).map(k => {
        const { now, start } = body.values[k]
        const unit = k === 'Weight' ? 'kg' : 'cm'
        const diff = tidy(now - start)
        return (
          <div key={k} className="row" style={{ gap: 12 }}>
            <span className="grow">{k}</span>
            <span className="sub c2">{diff ? `${Math.abs(diff)} ${unit} ${diff < 0 ? 'less' : 'more'}` : 'No change'}</span>
            <span className="num"><Amount>{`${now.toFixed(1).replace(/\.0$/, '')} ${unit}`}</Amount></span>
          </div>
        )
      })} />
      <p className={`foot ${footClass}`}>Since {longDate(body.since)}</p>
    </div>
  )
}

export function Profile() {
  const { id } = useParams()
  const c = useClient(id)
  const plan = usePlanOf(id)
  const { packages, payments } = useStore()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  if (!c) return <NotFound home="/trainer/clients" />
  const pack = packages.find(p => p.id === c.packageId)
  const paid = payments.filter(p => p.clientId === c.id).sort((a, b) => b.date.localeCompare(a.date))[0]
  const lift = c.lift
  const togo = lift && tidy(lift.target - lift.history.at(-1)!.kg)
  const photos = c.checkIns.slice(-3)
  const actions: [string, string, { to?: string; onClick?: () => void }][] = [
    ['Message', 'chat_bubble', { to: `/trainer/messages/${c.id}` }],
    ['Call', 'videocam', { onClick: callsNotReady }],
    ['Book', 'calendar_month', { to: `/trainer/schedule/new?client=${c.id}` }],
    ...(plan ? [['Workout', 'add', { to: `/trainer/plans/${plan.id}` }] as [string, string, { to: string }]] : []),
  ]

  return (
    <main className="screen" style={{ gap: 28 }}>
      <Photo src={c.id === ME ? maya : barbell} />
      <header className="nav" style={{ position: 'relative' }}><Back to="/trainer/clients" /><IconButton icon="more_horiz" label="More" onClick={() => setMenu(true)} /></header>
      <div className="stack center" style={{ gap: 14, position: 'relative' }}>
        {c.id === ME ? <div className="spacer" style={{ height: 96 }} /> : <Avatar who={c} size={96} />}
        <div className="stack center" style={{ gap: 4 }}><h1 className="large">{c.name}</h1><p className="c2">Goal: {c.goal.toLowerCase()}</p></div>
        <div className="row" style={{ gap: 8, width: '100%' }}>
          {actions.map(([label, icon, tap]) => (
            <Tap key={label} {...tap} className="stack center grow" style={{ gap: 4, padding: '12px 4px 10px', borderRadius: 20, background: '#2b2b2ecc' }}>
              <Icon name={icon} color="var(--accent)" /><span className="cap">{label}</span>
            </Tap>
          ))}
        </div>
      </div>

      {lift && <Section title="Goal">
        <div className="card feature" style={{ gap: 16 }}>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div><p className="sub c2">{lift.label}</p><p className="num-l"><Amount>{`${lift.history.at(-1)!.kg} kg`}</Amount></p></div>
            <span className="sub-b ct">{togo! > 0 ? `${togo} kg to go` : 'Goal reached'}</span>
          </div>
          <LiftChart lift={lift} height={132} goalY={22} floorY={110} bottom={130} />
          <div className="row between foot c2"><span>{shortDate(lift.start)}</span><span>Dashed line: {lift.target} kg goal</span><span>Today</span></div>
        </div>
      </Section>}

      <Section title="Plan" action={plan && <TextAction to={`/trainer/plans/${plan.id}`}>Edit</TextAction>}>
        {plan ? (
          <Tap to={`/trainer/plans/${plan.id}`} className="card">
            <span className="row"><TwoLines title={plan.name} detail={`${plural(plan.days.length, 'day')} a week, week ${plan.week} of ${plan.loads.length}`} /><Icon name="chevron_right" size={22} color="var(--label-3)" /></span>
            <WeekTicks week={plan.week} total={plan.loads.length} />
            {c.planned > 0 && <span className="sub c2">{c.done} of {c.planned} planned workouts done</span>}
          </Tap>
        ) : <div className="card"><p className="empty">No plan yet.</p><BuildPlan clientId={c.id} wide /></div>}
      </Section>

      <Section title="Body">
        {c.body ? <BodyRows body={c.body} /> : <div className="card"><p className="empty">Measurements show up after the first check-in.</p></div>}
        {photos.length > 0 && (
          <div className="row" style={{ gap: 10 }}>
            {photos.map(p => {
              const src = p.photos.Front ?? p.photos.Side ?? p.photos.Back
              return (
                <div key={p.date} className="photo-slot" style={{ height: 118, borderRadius: 20, gap: 6, cursor: 'default' }}>
                  {src ? <img src={src} alt={`Check-in photo, ${longDate(p.date)}`} /> : <Icon name="photo_camera" size={26} color="var(--label-3)" />}
                  <span className="foot c2" style={src ? { position: 'absolute', bottom: 8, padding: '2px 10px', borderRadius: 99, background: '#000a', color: '#fff' } : undefined}>{shortDate(p.date)}</span>
                </div>
              )
            })}
          </div>
        )}
      </Section>

      <Section title="Membership">
        <Tap to="/trainer/payments" className="card">
          <span className="row" style={{ gap: 12 }}>
            <Icon name="credit_card" size={26} color="var(--accent)" />
            <TwoLines title={pack?.name} detail={c.pack && c.packageId === 'pack-12' ? `${plural(c.pack.total - c.pack.used, 'session')} left, renews ${longDate(c.pack.renews)}` : pack?.detail} />
          </span>
          {paid && <><hr /><span className="row between"><span className="sub c2">Last payment, {longDate(paid.date)}</span><span className="sub-b cg">{money(paid.amount)} paid</span></span></>}
        </Tap>
      </Section>
      {menu && <PickSheet title={c.name} onClose={() => setMenu(false)} onPick={navigate} options={[
        { key: `/trainer/schedule/new?client=${c.id}`, label: 'Book a session' }, { key: '/trainer/payments', label: 'Payments' }, { key: `/trainer/messages/${c.id}`, label: 'Send a message' },
      ]} />}
      <TabBar role="trainer" />
    </main>
  )
}
