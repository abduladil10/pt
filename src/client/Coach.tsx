import portrait from '../assets/img/hero-coach.webp'
import { ME, TRAINER } from '../data'
import { longDate, NOW, relativeDay, TODAY, toMinutes } from '../dates'
import { firstName, money, plural } from '../logic'
import { useClient, useStore } from '../store'
import { Amount, Back, Button, Icon, IconButton, Lines, Photo, PickSheet, Section, TabBar, Tap, TextAction, toast, TwoLines } from '../ui'
import { useState } from 'react'
import { useNavigate } from 'react-router'

const coach = firstName(TRAINER.name)

export function Coach() {
  const me = useClient(ME)!
  const { sessions, messages, packages } = useStore()
  const next = sessions.filter(s => s.clientId === ME && s.date >= TODAY && s.status !== 'done').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  const latest = messages[ME]?.findLast(m => m.from === 'trainer' && m.text && !m.exercise)
  const pack = packages.find(p => p.id === me.packageId)

  return (
    <main className="screen" style={{ gap: 26 }}>
      <Photo src={portrait} />
      <div className="stack center" style={{ paddingTop: 116 }}><div className="stack center" style={{ gap: 2 }}><h1 className="t1">{TRAINER.name}</h1><p className="sub c2">Your trainer</p></div></div>
      <section className="card feature" aria-label="Next session">
        <div className="row" style={{ gap: 12 }}>
          <div className="stack grow" style={{ gap: 2 }}><p className="sub-b ct">Next session</p><p className="t2">{next ? `${relativeDay(next.date)} at ${next.start}` : 'Nothing booked'}</p>{next && <p className="sub ct">{next.title}, {next.place.toLowerCase()}</p>}</div>
          <Icon name="calendar_month" size={28} color="var(--on-tint)" />
        </div>
        <div className="row" style={{ gap: 10 }}><Button to="/client/book">{next ? 'Book another' : 'Book a session'}</Button>{next && <Button kind="neutral" to={`/client/book?move=${next.id}`}>Move</Button>}</div>
      </section>
      <Section title="Messages" action={<TextAction to="/client/chat">Open</TextAction>}>
        <Tap to="/client/chat" className="card" style={{ gap: 10 }}>
          {latest ? <><span>{latest.text}</span><span className="foot c2">{coach}, {latest.date === TODAY ? (toMinutes(NOW) - toMinutes(latest.time) < 10 ? 'just now' : latest.time) : relativeDay(latest.date).toLowerCase()}</span></> : <span className="empty">No messages yet.</span>}
          <span className="c2" style={{ background: 'var(--raised)', borderRadius: 999, padding: '12px 16px' }}>Message {coach}</span>
        </Tap>
      </Section>
      <Tap to="/client/membership" className="card">
        <span className="row" style={{ gap: 12 }}><Icon name="credit_card" color="var(--accent)" /><TwoLines title={pack?.name} detail={me.pack && me.packageId === 'pack-12' ? `${plural(me.pack.total - me.pack.used, 'session')} left` : pack?.detail} /><Icon name="chevron_right" size={22} color="var(--label-3)" /></span>
      </Tap>
      <TabBar role="client" />
    </main>
  )
}

export function Membership() {
  const me = useClient(ME)!
  const { packages, payments, setPackage } = useStore()
  const navigate = useNavigate()
  const [menu, setMenu] = useState(false)
  const pack = me.pack!
  const chosen = packages.find(p => p.id === me.packageId)!
  const mine = payments.filter(p => p.clientId === ME).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <main className="screen" style={{ gap: 26, paddingBottom: 60 }}>
      <header className="nav"><Back to="/client/coach" /><h1 className="head">Membership</h1><IconButton icon="more_horiz" label="More" onClick={() => setMenu(true)} /></header>
      <div className="card feature" style={{ gap: 18 }}>
        <div className="stack" style={{ gap: 2 }}><p className="sub c2">{pack.total}-session pack</p><p className="num-l big"><Amount>{`${pack.total - pack.used} left`}</Amount></p></div>
        <div className="row" style={{ gap: 6 }} aria-hidden>{Array.from({ length: pack.total }, (_, i) => <i key={i} className="grow" style={{ height: 30, borderRadius: 8, background: i < pack.used ? '#ffffff3d' : '#fff' }} />)}</div>
        <p className="sub c2">{pack.used} used. {chosen.id === 'pack-12' ? 'Renews' : `Changes to ${chosen.name.toLowerCase()}`} {longDate(pack.renews)} for {money(chosen.price)}.</p>
      </div>
      <Section title="Change package">
        <div className="card" role="radiogroup" aria-label="Package">
          <Lines items={packages.map(p => (
            <button key={p.id} type="button" role="radio" aria-checked={p.id === chosen.id} className="row" style={{ gap: 12 }} onClick={() => setPackage(ME, p.id)}>
              <span className="radio">{p.id === chosen.id && <Icon name="check" size={18} />}</span><TwoLines title={p.name} detail={p.detail} /><span className="num">{money(p.price)}</span>
            </button>
          ))} />
        </div>
      </Section>
      <Section title="Payments">
        <div className="card">
          <Lines items={mine.map(p => (
            <div key={p.id} className="row" style={{ gap: 12 }}><TwoLines title={longDate(p.date)} detail={p.packageName} /><span className="stack" style={{ gap: 2, alignItems: 'flex-end' }}><span className="num">{money(p.amount)}</span><span className="row foot cg" style={{ gap: 4 }}><Icon name="check" size={14} />Paid</span></span></div>
          ))} />
        </div>
      </Section>
      <div className="card"><div className="row" style={{ gap: 12 }}><Icon name="credit_card" color="var(--label-2)" /><TwoLines title="Card ending 4242" detail="Used for renewals" /><TextAction onClick={() => toast('Changing cards needs a payment service, which isn’t connected yet.')}>Change</TextAction></div></div>
      {menu && <PickSheet title="Membership" onClose={() => setMenu(false)} onPick={navigate} options={[{ key: '/client/book', label: 'Book a session' }, { key: '/client/chat', label: `Ask ${coach} a question` }]} />}
    </main>
  )
}
