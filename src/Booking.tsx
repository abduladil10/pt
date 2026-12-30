import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { ME, TRAINER } from './data'
import { addDays, NOW, shortDate, TODAY, weekday, weekdayIndex } from './dates'
import { clashes, plural } from './logic'
import { useStore } from './store'
import type { Role, Session } from './types'
import { Avatar, Button, ClientSheet, Dock, Icon, IconButton, Lines, PickSheet, toast, TwoLines, WeekPicker } from './ui'

const TIMES = ['08:00', '09:00', '11:00', '14:00', '15:00', '17:00']

/** Books a session, from either side. With `?move=<session id>` it moves that session instead. */
export function Booking({ role }: { role: Role }) {
  const { clients, sessions, plans, book, moveSession } = useStore()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const moving = sessions.find(s => s.id === params.get('move'))
  const [clientId, setClientId] = useState(role === 'client' ? ME : params.get('client') ?? 'jon')
  const asked = params.get('date')
  const [date, setDate] = useState(asked && asked >= TODAY && role === 'trainer' ? asked : addDays(TODAY, 1))
  const [start, setStart] = useState(params.get('time') ?? '09:00')
  const [details, setDetails] = useState({ Length: `${moving?.minutes ?? 60} minutes`, Where: moving?.place ?? 'In person', Repeat: role === 'trainer' ? 'Every week' : 'Just once', Reminder: moving?.reminder ?? 'The day before' })
  const [sheet, setSheet] = useState<keyof typeof details | 'client'>()

  const home = role === 'trainer' ? '/trainer/schedule' : '/client/coach'
  const client = clients.find(c => c.id === clientId) ?? clients[0]
  const minutes = parseInt(details.Length)
  const taken = (t: string) => (date === TODAY && t <= NOW) || clashes(sessions, date, t, minutes, moving?.id)
  const time = taken(start) ? TIMES.find(t => !taken(t)) : start
  const every = `Every ${weekday(date)}`
  const repeats = details.Repeat !== 'Just once'
  const options = { Length: ['30 minutes', '45 minutes', '60 minutes', '90 minutes'], Where: ['In person', 'Video call'], Repeat: ['Just once', every], Reminder: ['The day before', 'One hour before', 'No reminder'] }
  const left = client.pack && client.pack.total - client.pack.used

  function submit() {
    if (!time) return
    const place = details.Where as Session['place']
    if (moving) {
      if (moveSession(moving.id, { date, start: time, minutes, place, reminder: details.Reminder })) toast(`Moved to ${weekday(date)} ${time}`)
    } else {
      const title = plans.find(p => p.clientId === client.id)?.days.find(d => d.weekday === weekdayIndex(date))?.name ?? 'Training session'
      const weeks = repeats ? 4 : 1
      const booked = book({ clientId: client.id, date, start: time, minutes, place, reminder: details.Reminder, title, weeks }, role)
      toast(weeks > 1 ? `Booked ${plural(booked, 'session')}, ${every.toLowerCase().replace(weekday(date).toLowerCase(), weekday(date))}` : `Booked for ${weekday(date)} ${time}`)
    }
    navigate(home, { replace: true })
  }

  return (
    <main className="screen" style={{ gap: 22 }}>
      <header className="nav"><h1 className="large">{moving ? 'Move session' : role === 'trainer' ? 'New session' : 'Book a session'}</h1><IconButton icon="close" label="Close" to={home} /></header>
      <div className="card">
        {role === 'trainer' ? (
          <div className="row" style={{ gap: 12 }}><Avatar who={client} size={52} /><TwoLines title={client.name} detail={client.lastTrained ? `Last trained ${shortDate(client.lastTrained)}` : 'Not trained yet'} />
            <Button small kind="neutral" onClick={() => setSheet('client')}>Change</Button></div>
        ) : (
          <div className="row" style={{ gap: 12 }}><Avatar who={TRAINER} size={52} /><TwoLines title={TRAINER.name} detail={client.packageId === 'pack-12' && left !== undefined ? `${plural(left, 'session')} left in your pack` : 'Your trainer'} /></div>
        )}
      </div>
      <section className="section"><h2 className="t3">Day</h2><WeekPicker value={date} onChange={setDate} noPast /></section>
      <section className="section"><h2 className="t3">Time</h2>
        <div className="times" role="radiogroup" aria-label="Time">{TIMES.map(t => <button key={t} type="button" role="radio" aria-checked={t === time} disabled={taken(t)} className="chip" onClick={() => setStart(t)}>{t}</button>)}</div>
      </section>
      <div className="card">
        <Lines items={(Object.keys(details) as (keyof typeof details)[]).filter(k => !(moving && k === 'Repeat')).map(k => (
          <button key={k} type="button" className="row" style={{ gap: 12, margin: '-11px 0', padding: '11px 0' }} onClick={() => setSheet(k)}>
            <span className="grow">{k}</span><span className="c2">{k === 'Repeat' && repeats ? every : details[k]}</span><Icon name="chevron_right" size={20} color="var(--label-3)" />
          </button>
        ))} />
      </div>
      {sheet === 'client' && <ClientSheet title="Who is it for?" onClose={() => setSheet(undefined)} onPick={setClientId} />}
      {sheet && sheet !== 'client' && <PickSheet title={sheet} onClose={() => setSheet(undefined)} options={options[sheet].map(o => ({ key: o, label: o }))} onPick={v => setDetails({ ...details, [sheet]: v })} />}
      <Dock><Button disabled={!time} onClick={submit}>{time ? `${moving ? 'Move to' : 'Book'} ${weekday(date)} ${time}` : 'No free times this day'}</Button></Dock>
    </main>
  )
}
