import { useState } from 'react'
import { useNavigate } from 'react-router'
import rack from '../assets/img/dumbbell-rack.webp'
import { TRAINER } from '../data'
import { longDate, NOW, relativeDay, TODAY, toMinutes, weekday, weekdayIndex } from '../dates'
import { firstName, planLine } from '../logic'
import { useStore } from '../store'
import { Avatar, Backdrop, Button, ClientSheet, FormSheet, Icon, IconButton, Lines, SearchBox, Section, TabBar, Tap, TextAction, TwoLines } from '../ui'

export function Today() {
  const { clients, plans, sessions, week, notices, setSessionStatus } = useStore()
  const today = sessions.filter(s => s.date === TODAY).sort((a, b) => a.start.localeCompare(b.start))
  const next = today.find(s => s.status !== 'done')
  const who = clients.find(c => c.id === next?.clientId)
  const plan = plans.find(p => p.clientId === who?.id)
  const minutes = next ? toMinutes(next.start) - toMinutes(NOW) : 0
  const wait = minutes >= 60 ? `${Math.floor(minutes / 60)} h${minutes % 60 ? ` ${minutes % 60} min` : ''}` : `${minutes} minutes`
  const [done, planned] = week.reduce(([a, b], [d, p]) => [a + d, b + p], [0, 0])
  const needs = clients.filter(c => c.needs)
  const finished = today.findLast(s => s.status === 'done')
  const finisher = clients.find(c => c.id === finished?.clientId)
  const best = finisher?.lift?.history.at(-1)

  return (
    <main className="screen" style={{ gap: 28 }}>
      <Backdrop photo={rack} height={560} dim={0.15} />
      <header className="nav" style={{ position: 'relative', paddingBottom: 150, alignItems: 'center' }}>
        <div><p className="sub-b c2">{weekday(TODAY)} {longDate(TODAY)}</p><h1 className="large">Today</h1></div>
        <div className="row" style={{ gap: 10 }}>
          <IconButton icon="notifications" label="Notifications" to="/trainer/notifications">{notices.some(n => n.date === TODAY) && <b className="dot" />}</IconButton>
          <Tap to="/" label="Switch between trainer and client"><Avatar who={TRAINER} /></Tap>
        </div>
      </header>

      {next && who ? (
        <section className="glass stack" style={{ borderRadius: 32, padding: 20, gap: 16, background: '#2121249e' }} aria-label="Next session">
          <Tap to={`/trainer/clients/${who.id}`} className="row" style={{ gap: 14 }}>
            <Avatar who={who} size={56} />
            <span className="stack grow" style={{ gap: 2 }}>
              <span className="sub-b ct">{next.status === 'live' ? 'In session now' : minutes > 0 ? `Next, in ${wait}` : 'Now'}</span><span className="t1 cut">{who.name}</span>
            </span>
          </Tap>
          <dl className="row between" style={{ alignItems: 'flex-start', gap: 12 }}>
            {[['Time', next.start], ['Workout', next.title], ['Plan', plan ? `Week ${plan.week} of ${plan.loads.length}` : 'No plan yet']].map(([k, v]) => (
              <div key={k} className="stack" style={{ gap: 2 }}><dt className="foot c2">{k}</dt><dd className="head">{v}</dd></div>
            ))}
          </dl>
          <div className="row" style={{ gap: 10 }}>
            {next.status === 'live'
              ? <Button onClick={() => setSessionStatus(next.id, 'done')}>Finish session</Button>
              : <Button onClick={() => setSessionStatus(next.id, 'live')}>Start session</Button>}
            <Tap to={`/trainer/messages/${who.id}`} label={`Message ${firstName(who.name)}`} className="glass icon-btn" style={{ width: 50, height: 50 }}><Icon name="chat_bubble" /></Tap>
          </div>
        </section>
      ) : <section className="card" style={{ position: 'relative' }}><p className="head">No more sessions today</p><Button kind="tonal" to="/trainer/schedule">Open schedule</Button></section>}

      <Section title="This week">
        <div className="card" style={{ gap: 18 }}>
          <p className="row" style={{ gap: 8, alignItems: 'baseline' }}><span className="num-l">{done}</span><span className="c2">of {planned} workouts done</span></p>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            {week.map(([d, p], i) => (
              <div key={i} className="stack center" style={{ gap: 8 }} role="img" aria-label={`${d} of ${p} done`}>
                <div className="stack" style={{ gap: 3 }}>
                  {Array.from({ length: p }, (_, k) => <i key={k} style={{ width: 34, height: 10, borderRadius: 5, background: p - k <= d ? 'var(--accent)' : 'var(--control)' }} />)}
                </div>
                <span className={`cap ${i === weekdayIndex(TODAY) ? '' : 'c2'}`}>{'MTWTFSS'[i]}</span>
              </div>
            ))}
          </div>
          <div className="row foot c2" style={{ gap: 16 }}>
            {[['Done', 'var(--accent)'], ['Planned', 'var(--control)']].map(([t, c]) => <span key={t} className="row" style={{ gap: 6 }}><i style={{ width: 8, height: 8, borderRadius: 8, background: c }} />{t}</span>)}
          </div>
        </div>
      </Section>

      {needs.length > 0 && <Section title="Needs you">
        <div className="card">
          <Lines items={needs.map(c => (
            <div key={c.id} className="row" style={{ gap: 12 }}>
              <Avatar who={c} /><TwoLines title={c.name} detail={c.needs!.text} />
              {c.needs!.action === 'plan'
                ? <Button small kind="tonal" to={`/trainer/plans/${plans.find(p => p.clientId === c.id)?.id}`}>Plan</Button>
                : <Button small kind="tonal" to={`/trainer/messages/${c.id}`}>Message</Button>}
            </div>
          ))} />
        </div>
      </Section>}

      <Section title="Sessions" action={<TextAction to="/trainer/schedule">Schedule</TextAction>}>
        <div className="card">
          <Lines items={today.map(s => (
            <Tap key={s.id} to={`/trainer/clients/${s.clientId}`} className="row" style={{ gap: 16 }}>
              <span className={`num ${s.status === 'done' ? 'c2' : ''}`} style={{ width: 62 }}>{s.start}</span>
              <TwoLines title={clients.find(c => c.id === s.clientId)?.name} detail={`${s.title}, ${s.place === 'In person' ? 'in person' : 'video'}`} />
              {s.status === 'done' ? <Icon name="check" size={22} color="var(--good)" /> : <Icon name="chevron_right" size={22} color="var(--label-3)" />}
            </Tap>
          ))} />
        </div>
      </Section>

      {finished && finisher && <Section title="Just finished">
        <Tap to={`/trainer/clients/${finisher.id}`} className="card">
          <span className="row" style={{ gap: 12 }}><Avatar who={finisher} /><TwoLines title={finisher.name} detail={`${finished.title}, ${finished.took ?? finished.minutes} min`} /></span>
          {best?.date === TODAY && finisher.lift && (
            <span className="row sub-b" style={{ gap: 8, padding: '12px 14px', borderRadius: 16, background: 'var(--good-tint)' }}>
              <Icon name="trending_up" size={20} color="var(--good)" />New best: {finisher.lift.label.replace('Heaviest ', '')} {best.kg} kg
            </span>
          )}
        </Tap>
      </Section>}
      <TabBar role="trainer" />
    </main>
  )
}

const FILTERS = ['All', 'Needs you', 'No plan'] as const
export function Clients() {
  const { clients, plans, addClient } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('All')
  const [adding, setAdding] = useState(false)
  const planOf = (id: string) => plans.find(p => p.clientId === id)
  const match = { All: () => true, 'Needs you': (id: string) => !!clients.find(c => c.id === id)?.needs, 'No plan': (id: string) => !planOf(id) }
  const shown = clients.filter(c => match[filter](c.id) && (c.name + ' ' + c.goal).toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <main className="screen" style={{ gap: 20 }}>
      <header className="nav"><h1 className="large">Clients</h1><IconButton icon="add" label="Add a client" onClick={() => setAdding(true)} /></header>
      <SearchBox placeholder="Name or goal" value={query} onChange={setQuery} />
      <div className="chips">{FILTERS.map(f => <button key={f} className="chip" aria-pressed={f === filter} onClick={() => setFilter(f)}>{f} {clients.filter(c => match[f](c.id)).length}</button>)}</div>
      <div className="card">
        {shown.length === 0 && <p className="empty">No clients match.</p>}
        <Lines items={shown.map(c => {
          const plan = planOf(c.id)
          const percent = c.planned ? Math.round((c.done / c.planned) * 100) : 0
          return (
            <div key={c.id} className="row" style={{ gap: 14 }}>
              <Tap to={`/trainer/clients/${c.id}`} className="row grow" style={{ gap: 14 }}>
                <Avatar who={c} size={52} />
                <span className="stack grow" style={{ gap: 3 }}>
                  <span className="head cut">{c.name}</span><span className="sub c2 cut">{c.goal}</span>
                  {c.warning ? <span className="row foot cw" style={{ gap: 4 }}><Icon name="warning" size={16} />{c.warning}</span> : <span className="foot c3 cut">{planLine(c, plan)}</span>}
                </span>
                {plan && c.planned > 0 && (
                  <span className="stack center" style={{ gap: 4 }}>
                    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden>
                      <circle cx="18" cy="18" r="16.2" fill="none" stroke="#3a3a3c" strokeWidth="3.6" />
                      <circle cx="18" cy="18" r="16.2" fill="none" stroke="#ff8a3d" strokeWidth="3.6" pathLength="100" strokeDasharray={`${percent} 100`} transform="rotate(-90 18 18)" />
                    </svg>
                    <span className="cap c2">{percent}%</span>
                  </span>
                )}
              </Tap>
              {!plan && <BuildPlan clientId={c.id} />}
            </div>
          )
        })} />
      </div>
      <p className="foot c3">Rings show planned workouts finished in the last 4 weeks.</p>
      {adding && <FormSheet title="New client" submit="Add client" onClose={() => setAdding(false)} fields={[{ label: 'Name' }, { label: 'Goal' }]}
        onSubmit={([name, goal]) => navigate(`/trainer/clients/${addClient(name, goal)}`)} />}
      <TabBar role="trainer" />
    </main>
  )
}

export function BuildPlan({ clientId, wide }: { clientId: string; wide?: boolean }) {
  const createPlan = useStore(s => s.createPlan)
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button kind="tonal" small={!wide} onClick={() => setOpen(true)}>{wide ? 'Build a plan' : 'Build'}</Button>
      {open && <FormSheet title="New plan" submit="Create plan" fields={[{ label: 'Plan name', value: 'Getting started' }]} onClose={() => setOpen(false)} onSubmit={([name]) => navigate(`/trainer/plans/${createPlan(clientId, name)}`)} />}
    </>
  )
}

export function Messages() {
  const { clients, messages, unread } = useStore()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [picking, setPicking] = useState(false)
  const threads = clients.flatMap(c => {
    const all = messages[c.id] ?? []
    const count = unread.trainer[c.id] ?? 0
    const last = all.at(-1)
    // An unread thread shows what the client said, not our own later reply.
    const shown = count ? all.findLast(m => m.from === 'client') ?? last : last
    return last && shown ? [{ c, all, count, last, shown }] : []
  }).sort((a, b) => (b.last.date + b.last.time).localeCompare(a.last.date + a.last.time))
    .filter(t => (t.c.name + ' ' + t.all.map(m => m.text).join(' ')).toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <main className="screen" style={{ gap: 20 }}>
      <header className="nav"><h1 className="large">Messages</h1><IconButton icon="add" label="New message" onClick={() => setPicking(true)} /></header>
      <SearchBox placeholder="Search messages" value={query} onChange={setQuery} />
      <div className="card">
        {threads.length === 0 && <p className="empty">No messages match.</p>}
        <Lines items={threads.map(({ c, count, last, shown }) => (
          <Tap key={c.id} to={`/trainer/messages/${c.id}`} className="row" style={{ gap: 12 }}>
            <Avatar who={c} size={52} />
            <span className="stack grow" style={{ gap: 3 }}><span className="head cut">{c.name}</span><span className={`sub cut ${count ? '' : 'c2'}`}>{shown.from === 'trainer' ? 'You: ' : ''}{shown.text}</span></span>
            <span className="stack" style={{ gap: 6, alignItems: 'flex-end', alignSelf: count ? 'flex-start' : 'center', paddingTop: count ? 3 : 0 }}>
              <span className="foot c2">{last.date === TODAY ? last.time : relativeDay(last.date)}</span>
              {count > 0 && <span className="cap" aria-label={`${count} unread`} style={{ minWidth: 22, height: 22, borderRadius: 99, display: 'grid', placeItems: 'center', background: 'var(--accent)', color: 'var(--on-accent)' }}>{count}</span>}
            </span>
          </Tap>
        ))} />
      </div>
      {picking && <ClientSheet title="Message a client" onClose={() => setPicking(false)} onPick={id => navigate(`/trainer/messages/${id}`)} />}
      <TabBar role="trainer" />
    </main>
  )
}

const TONES = { accent: 'var(--accent)', good: 'var(--good)', warn: 'var(--warn)' }
export function Notifications() {
  const notices = useStore(s => s.notices)
  const days = [...new Set(notices.map(n => n.date))]
  return (
    <main className="screen" style={{ gap: 22 }}>
      <header className="nav"><h1 className="large">Notifications</h1><IconButton icon="close" label="Close" to="/trainer" /></header>
      {days.map(d => (
        <Section key={d} title={relativeDay(d)}>
          <div className="card">
            <Lines items={notices.filter(n => n.date === d).map(n => (
              <Tap key={n.id} to={n.link} className="row" style={{ gap: 12 }}>
                <span className="avatar" style={{ width: 44, height: 44, background: 'var(--raised)' }}><Icon name={n.icon} size={22} color={TONES[n.tone]} /></span>
                <TwoLines title={n.title} detail={n.detail} /><span className="foot c2">{n.time}</span>
              </Tap>
            ))} />
          </div>
        </Section>
      ))}
    </main>
  )
}
