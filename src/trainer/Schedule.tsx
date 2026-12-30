import { useState } from 'react'
import { useStore } from '../store'
import { NOW, relativeDay, TODAY, toMinutes } from '../dates'
import { plural } from '../logic'
import { IconButton, TabBar, Tap, WeekPicker } from '../ui'

const FROM = 7
const HOUR = 58
const at = (hhmm: string) => 10 + (toMinutes(hhmm) / 60 - FROM) * HOUR

export function Schedule() {
  const { sessions, clients, openHours } = useStore()
  const [date, setDate] = useState(TODAY)
  const list = sessions.filter(s => s.date === date).sort((a, b) => a.start.localeCompare(b.start))
  const hours = list.reduce((n, s) => n + s.minutes, 0) / 60
  const [openFrom, openTo] = openHours
  const open = !list.some(s => toMinutes(s.start) < toMinutes(openTo) && toMinutes(s.start) + s.minutes > toMinutes(openFrom))
  const next = date === TODAY ? list.find(s => s.status !== 'done')?.id : undefined

  return (
    <main className="screen" style={{ gap: 20 }}>
      <header className="nav"><h1 className="large">Schedule</h1><IconButton icon="add" label="New session" to={`/trainer/schedule/new?date=${date}`} /></header>
      <WeekPicker value={date} onChange={setDate} />
      <div className="row between"><h2 className="t2">{relativeDay(date)}</h2><span className="sub c2">{list.length ? `${plural(list.length, 'session')}, ${plural(Math.round(hours * 10) / 10, 'hour')}` : 'No sessions'}</span></div>
      <div className="timeline" style={{ height: 719 }}>
        {Array.from({ length: 13 }, (_, i) => (
          <div key={i} style={{ top: 2 + i * HOUR, left: 0, right: 0, height: 16 }}>
            <span className="cap c3" style={{ display: 'block' }}>{String(FROM + i).padStart(2, '0')}:00</span>
            <i style={{ position: 'absolute', left: 52, right: 0, top: 8, height: 0.5, background: 'var(--separator)' }} />
          </div>
        ))}
        {open && <Tap to={`/trainer/schedule/new?date=${date}&time=${openFrom}`} className="event dashed sub c2" style={{ top: at(openFrom) + 2, height: at(openTo) - at(openFrom) - 3, borderRadius: 16, background: '#000', color: 'var(--label-2)' }}>Open for booking, {openFrom} to {openTo}</Tap>}
        {list.map(s => {
          const c = clients.find(x => x.id === s.clientId)!
          const short = s.minutes < 45
          return (
            <Tap key={s.id} to={`/trainer/clients/${c.id}`} className="event" style={{ top: at(s.start) + (short ? 0 : 2), height: Math.max(29, (s.minutes / 60) * HOUR - 3), background: s.id === next ? 'var(--accent)' : c.bg, color: s.id === next ? 'var(--on-accent)' : c.fg }}>
              {short ? <span className="foot-b cut">{c.name}, {s.title === 'Check-in call' ? 'call' : s.title.toLowerCase()}</span>
                : <><span className="sub-b cut">{c.name}</span><span className="foot cut">{s.title}, {s.status === 'done' ? 'done' : s.place.toLowerCase()}</span></>}
            </Tap>
          )
        })}
        {date === TODAY && <div aria-label={`Now, ${NOW}`} role="img" style={{ top: at(NOW), left: 47, right: 0, height: 2, background: 'var(--now)', borderRadius: 1 }}><i style={{ position: 'absolute', width: 10, height: 10, borderRadius: 10, top: -4, background: 'var(--now)' }} /></div>}
      </div>
      <TabBar role="trainer" />
    </main>
  )
}
