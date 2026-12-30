import { useState, type ChangeEvent } from 'react'
import { useNavigate } from 'react-router'
import { EXERCISES, ME, TRAINER } from '../data'
import { addDays, dayNumber, longDate, monthName, shortDate, TODAY, weekStart } from '../dates'
import { firstName, tidy } from '../logic'
import { useClient, useStore } from '../store'
import { BodyRows } from '../trainer/Profile'
import type { CheckIn as Entry, ExerciseId, Feeling, MeasureKey } from '../types'
import { Amount, Button, Choices, Demo, Dock, Icon, IconButton, LiftChart, Lines, Section, Stepper, TabBar, TextAction, toast, TwoLines } from '../ui'

export function Progress() {
  const me = useClient(ME)!
  const { trained, missed, bests } = useStore()
  const [all, setAll] = useState(false)
  const { lift, body } = me
  const now = lift?.history.at(-1)?.kg ?? 0
  const togo = lift ? tidy(lift.target - now) : 0
  const month = TODAY.slice(0, 7)
  const first = weekStart(month + '-01')
  const weeks = Math.ceil((Date.parse(addDays(month + '-28', 4).slice(0, 7) + '-01') - Date.parse(first)) / (7 * 864e5))
  const best = (Object.entries(bests) as [ExerciseId, { kg: number; date: string }][]).sort((a, b) => b[1].date.localeCompare(a[1].date) || b[1].kg - a[1].kg)

  return (
    <main className="screen" style={{ gap: 26 }}>
      <header className="nav"><h1 className="large">Progress</h1><IconButton icon="add" label="New check-in" to="/client/check-in" /></header>
      {lift && (
        <div className="card feature" style={{ gap: 16 }}>
          <div className="row between" style={{ alignItems: 'flex-end' }}>
            <div><p className="sub c2">{lift.label}</p><p className="num-l big"><Amount>{`${now} kg`}</Amount></p></div>
            <span className="sub-b ct">{togo > 0 ? `${togo} kg to go` : 'Goal reached'}</span>
          </div>
          <LiftChart lift={lift} height={152} goalY={15} floorY={111} bottom={130}>
            <g fill="#fffffff5" fontSize="12" fontWeight="500"><text x="0" y="148">{shortDate(lift.start)}</text><text x="0" y="32">Goal, {lift.target} kg</text><text x="326" y="148" textAnchor="end">Today</text></g>
          </LiftChart>
        </div>
      )}
      <Section title={monthName(TODAY)}>
        <div className="card" style={{ gap: 8 }}>
          <div className="cal">
            {[...'MTWTFSS'].map((d, i) => <span key={i} className="cap c2">{d}</span>)}
            {Array.from({ length: weeks * 7 }, (_, i) => addDays(first, i)).map(d => {
              const did = trained.includes(d)
              const skip = missed.includes(d)
              return <span key={d} className={`sub ${did ? 'trained' : d > TODAY && d.slice(0, 7) !== month ? 'c3' : 'c2'} ${skip ? 'missed' : ''} ${d === TODAY ? 'now' : ''}`} aria-label={`${longDate(d)}${did ? ', trained' : skip ? ', missed' : ''}`}>{dayNumber(d)}</span>
            })}
          </div>
          <hr />
          <div className="row foot c2" style={{ gap: 16, paddingTop: 4 }}>{[['Trained', 'trained'], ['Missed', 'missed'], ['Today', 'now']].map(([t, c]) => <span key={t} className="row" style={{ gap: 6 }}><i className={`key ${c}`} />{t}</span>)}</div>
        </div>
      </Section>
      {body && <Section title="Body" action={<TextAction to="/client/check-in">Add</TextAction>}><BodyRows body={body} footClass="c2" /></Section>}
      <Section title="Personal bests" action={best.length > 3 && <TextAction onClick={() => setAll(!all)}>{all ? 'Show fewer' : 'See all'}</TextAction>}>
        <div className="card">
          <Lines items={best.slice(0, all ? undefined : 3).map(([id, b]) => <div key={id} className="row" style={{ gap: 12 }}><Demo exercise={id} size={56} radius={14} thumb /><TwoLines title={EXERCISES[id].name} detail={longDate(b.date)} /><span className="num"><Amount>{`${b.kg} kg`}</Amount></span></div>)} />
        </div>
      </Section>
      <TabBar role="client" />
    </main>
  )
}

/** Shrinks a photo so a few of them fit in the browser's storage. */
async function shrink(file: File) {
  const image = await createImageBitmap(file)
  const scale = Math.min(1, 640 / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/jpeg', 0.8)
}

const KEYS: MeasureKey[] = ['Weight', 'Waist', 'Thigh']
export function CheckIn() {
  const me = useClient(ME)!
  const checkIn = useStore(s => s.checkIn)
  const navigate = useNavigate()
  const coach = firstName(TRAINER.name)
  const [values, setValues] = useState<Record<MeasureKey, number>>({ Weight: me.body?.values.Weight.now ?? 70, Waist: me.body?.values.Waist.now ?? 80, Thigh: me.body?.values.Thigh.now ?? 55 })
  const [photos, setPhotos] = useState<Entry['photos']>({})
  const [feeling, setFeeling] = useState<Feeling>('Good')
  const pick = (side: keyof Entry['photos']) => async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const src = await shrink(file)
      setPhotos(p => ({ ...p, [side]: src }))
    } catch {
      toast('That photo could not be opened. Try a JPEG or PNG.')
    }
  }

  return (
    <main className="screen">
      <header className="nav"><h1 className="large">Check-in</h1><IconButton icon="close" label="Close" to="/client/progress" /></header>
      <Section title="Photos">
        <div className="row" style={{ gap: 10, height: 150, alignItems: 'stretch' }}>
          {(['Front', 'Side', 'Back'] as const).map(side => (
            <label key={side} className="photo-slot">
              <input type="file" accept="image/*" aria-label={`${side} photo`} onChange={pick(side)} />
              {photos[side] ? <img src={photos[side]} alt={`${side} photo`} /> : <><Icon name="photo_camera" size={28} color="var(--accent)" /><span className="sub-b">{side}</span></>}
            </label>
          ))}
        </div>
        <p className="foot c2">Only you and {coach} can see these.</p>
      </Section>
      <Section title="Measurements">
        <div className="card lines" style={{ padding: '8px 18px', gap: 0 }}>
          <Lines items={KEYS.map(k => <Stepper key={k} wide label={k} value={`${values[k].toFixed(1)} ${k === 'Weight' ? 'kg' : 'cm'}`} onStep={by => setValues(v => ({ ...v, [k]: Math.max(1, tidy(v[k] + by * 0.1)) }))} />)} />
        </div>
      </Section>
      <Section title="How do you feel?"><Choices label="How do you feel?" options={['Tired', 'OK', 'Good', 'Great']} value={feeling} onChange={setFeeling} /></Section>
      <Dock><Button onClick={() => { checkIn(values, photos, feeling); toast(`Sent to ${coach}`); navigate('/client/progress', { replace: true }) }}>Send to {coach}</Button></Dock>
    </main>
  )
}
