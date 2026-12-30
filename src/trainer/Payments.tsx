import { useState } from 'react'
import { longDate, shortDate, TODAY } from '../dates'
import { firstName, money, plural, receivedIn, receivedLabel } from '../logic'
import { useStore } from '../store'
import { Avatar, Back, Button, ClientSheet, FormSheet, IconButton, Lines, Section, TextAction, toast, TwoLines } from '../ui'

export function Payments() {
  const { clients, packages, payments, debts, remind, setPrice, recordPayment } = useStore()
  const [sheet, setSheet] = useState<'who' | 'prices'>()
  const [payer, setPayer] = useState<string>()
  const who = clients.find(c => c.id === payer)
  const pack = packages.find(p => p.id === who?.packageId)
  const history = [...payments].filter(p => p.date.slice(0, 7) === TODAY.slice(0, 7)).sort((a, b) => b.date.localeCompare(a.date))

  return (
    <main className="screen" style={{ gap: 26, paddingBottom: 60 }}>
      <header className="nav"><Back to="/trainer" /><h1 className="head">Payments</h1><IconButton icon="add" label="Record a payment" onClick={() => setSheet('who')} /></header>
      <div className="stack" style={{ gap: 2 }}><p className="c2">{receivedLabel}</p><p className="xl">{money(receivedIn(payments, TODAY))}</p></div>
      {debts.map(d => {
        const c = clients.find(x => x.id === d.clientId)!
        return (
          <div key={d.clientId} className="card row" style={{ flexDirection: 'row', gap: 12, padding: '14px 16px', background: 'var(--warn-tint)' }}>
            <Avatar who={c} /><TwoLines title={`${firstName(c.name)} owes ${money(d.amount)}`} detail={`Due ${longDate(d.due)}`} detailClass="sub cw" />
            <Button small kind="neutral" disabled={d.reminded} onClick={() => { remind(d.clientId); toast(`Reminder sent to ${firstName(c.name)}`) }}>{d.reminded ? 'Reminded' : 'Remind'}</Button>
          </div>
        )
      })}
      <Section title="Packages" action={<TextAction onClick={() => setSheet('prices')}>Edit</TextAction>}>
        <div className="card">
          <Lines items={packages.map(p => (
            <div key={p.id} className="row" style={{ gap: 12 }}><TwoLines title={p.name} detail={p.detail} />
              <span className="stack" style={{ gap: 2, alignItems: 'flex-end' }}><span className="num">{money(p.price)}</span><span className="foot c2">{plural(clients.filter(c => c.packageId === p.id).length, 'client')}</span></span></div>
          ))} />
        </div>
      </Section>
      <Section title="History">
        <div className="card">
          <Lines items={history.map(p => {
            const c = clients.find(x => x.id === p.clientId)!
            return <div key={p.id} className="row" style={{ gap: 12 }}><Avatar who={c} /><TwoLines title={c.name} detail={`${p.packageName}, ${shortDate(p.date)}`} /><span className="num">{money(p.amount)}</span></div>
          })} />
        </div>
      </Section>
      {sheet === 'who' && <ClientSheet title="Who paid?" onClose={() => setSheet(undefined)} onPick={setPayer} detail={c => packages.find(p => p.id === c.packageId)?.name ?? ''} />}
      {who && pack && <FormSheet title={`Payment from ${firstName(who.name)}`} submit="Record payment" onClose={() => setPayer(undefined)}
        fields={[{ label: 'Amount in dollars', type: 'number', value: String(debts.find(d => d.clientId === who.id)?.amount ?? pack.price) }]} onSubmit={([v]) => { recordPayment(who.id, pack.name, Number(v)); toast('Payment recorded') }} />}
      {sheet === 'prices' && <FormSheet title="Package prices" submit="Save prices" onClose={() => setSheet(undefined)} fields={packages.map(p => ({ label: p.name, type: 'number', value: String(p.price) }))} onSubmit={v => packages.forEach((p, i) => setPrice(p.id, Number(v[i])))} />}
    </main>
  )
}
