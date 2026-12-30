import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import chalk from '../assets/img/hero-done.webp'
import breathe from '../assets/img/hero-rest.webp'
import { NotFound } from '../App'
import { EXERCISES, musclesOf, TRAINER } from '../data'
import { clock, TODAY, weekDates } from '../dates'
import { firstName, plural } from '../logic'
import { usePlanOf, useStore } from '../store'
import { ME } from '../data'
import type { Effort, ExerciseId, Role } from '../types'
import { Amount, Back, Button, Choices, Demo, Dock, Icon, IconButton, Photo, PickSheet, Stage, toast } from '../ui'

const coach = firstName(TRAINER.name)

function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [])
  return now
}

/** The workout in progress, with its day and exercise looked up from the plan. */
export function useActive() {
  const { workout, plans } = useStore()
  const day = plans.find(p => p.id === workout?.planId)?.days.find(d => d.id === workout?.dayId)
  const item = workout && day?.items[workout.exercise]
  return workout && day && item ? { workout, day, item } : null
}

const Progress = ({ at, total }: { at: number; total: number }) => (
  <div className="ticks thin" role="img" aria-label={`Exercise ${at + 1} of ${total}`}>{Array.from({ length: total }, (_, i) => <i key={i} className={i < at ? 'on' : i === at ? 'now' : ''} />)}</div>
)

export function WorkoutSet() {
  const active = useActive()
  const { finishSet, startRest, finished } = useStore()
  const navigate = useNavigate()
  const now = useNow()
  // Finishing the last set clears the workout, which renders this once more before leaving.
  if (!active) return <Navigate to={finished && !finished.sent ? '/client/workout/done' : '/client'} replace />
  const { workout, day, item } = active
  // These figures fill their frame to the top, so they sit lower to clear the progress bar.
  const tall = item.exercise === 'curl' || item.exercise === 'press'
  const last = workout.setsDone + 1 === item.sets
  const label = last && workout.exercise + 1 === day.items.length ? 'Finish workout' : `Finish set ${workout.setsDone + 1}`
  const finish = () => navigate(finishSet() === 'done' ? '/client/workout/done' : '/client/workout/rest', { replace: true })

  return (
    <main className="screen" style={{ gap: 18 }}>
      <Stage height={470}><Demo key={item.exercise} exercise={item.exercise} size={tall ? 326 : 370} top={tall ? 134 : 100} /></Stage>
      <header className="nav" style={{ position: 'relative' }}><IconButton icon="close" label="Leave workout" to="/client" />
        <div className="center"><p className="head">{workout.exercise + 1} of {day.items.length}</p><p className="foot c2">{clock(Math.max(0, now - workout.startedAt) / 1000)}</p></div>
        <IconButton icon="timer" label="Start the rest timer" onClick={() => { startRest(); navigate('/client/workout/rest', { replace: true }) }} /></header>
      <div style={{ position: 'relative' }}><Progress at={workout.exercise} total={day.items.length} /></div>
      <div className="spacer" style={{ height: 322 }} />
      <div className="row" style={{ alignItems: 'flex-end', position: 'relative' }}>
        <div className="stack grow" style={{ gap: 2 }}><h1 className="t1">{EXERCISES[item.exercise].name}</h1><p className="c2">{musclesOf(item.exercise)}</p></div>
        <Button small kind="neutral" to={`/client/exercise/${item.exercise}`}>How to</Button>
      </div>
      <ol className="card" style={{ padding: 10, gap: 6 }}>
        {Array.from({ length: item.sets }, (_, i) => {
          const state = i < workout.setsDone ? 'done' : i === workout.setsDone ? 'now' : ''
          return (
            <li key={i}>
              <button type="button" className={`set ${state}`} disabled={state !== 'now'} onClick={finish} style={{ opacity: 1 }} aria-label={`Set ${i + 1}, ${item.weight === null ? '' : item.weight + ' kg, '}${plural(item.reps, 'rep')}${state === 'done' ? ', done' : state === 'now' ? ', finish it' : ''}`}>
                <span className={`sub-b grow ${state === 'done' ? 'c2' : ''}`}>Set {i + 1}</span>
                {item.weight !== null && <span className={`num ${state === 'done' ? 'c2' : ''}`}><Amount>{`${item.weight} kg`}</Amount></span>}
                <span className={`num ${state === 'done' ? 'c2' : ''}`} style={{ minWidth: 92, textAlign: 'right' }}>{item.reps} reps</span>
                <span className="tick">{state === 'done' && <Icon name="check" size={20} />}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <Dock><Button onClick={finish}>{label}</Button></Dock>
    </main>
  )
}

export function Rest() {
  const active = useActive()
  const { changeRest, endRest, endWorkout } = useStore()
  const navigate = useNavigate()
  const now = useNow()
  const [menu, setMenu] = useState(false)
  const rest = active?.workout.rest
  const left = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0
  useEffect(() => {
    if (rest && rest.endsAt <= now) {
      endRest()
      navigator.vibrate?.(200)
    }
  }, [rest, now, endRest])
  if (!active) return <Navigate to="/client" replace />
  if (!rest) return <Navigate to="/client/workout" replace />
  const { workout, day, item } = active
  const before = workout.setsDone > 0 ? `After set ${workout.setsDone} of ${item.sets}` : workout.exercise > 0 ? `After ${EXERCISES[day.items[workout.exercise - 1].exercise].name.toLowerCase()}` : 'Before set 1'
  const R = 147.25

  return (
    <main className="screen" style={{ gap: 28 }}>
      <Photo src={breathe} y={56} />
      <header className="nav"><IconButton icon="close" label="Leave workout" to="/client" /><div className="center"><h1 className="head">Rest</h1><p className="foot c2">{before}</p></div>
        <IconButton icon="more_horiz" label="More" onClick={() => setMenu(true)} /></header>
      <Progress at={workout.exercise} total={day.items.length} />
      <div style={{ position: 'relative', height: 330, display: 'grid', placeItems: 'center' }}>
        <svg width="310" height="310" viewBox="0 0 310 310" aria-hidden style={{ position: 'absolute' }}>
          {/* The arc is drawn from the top by turning it, so its gradient is turned back. */}
          <defs><linearGradient id="ring" gradientUnits="userSpaceOnUse" x1="310" y1="0" x2="0" y2="310"><stop stopColor="#8cf29a" /><stop offset=".5" stopColor="#62e07a" /><stop offset="1" stopColor="#3dc45a" /></linearGradient></defs>
          <circle cx="155" cy="155" r={R} fill="none" stroke="var(--elevated)" strokeWidth="15.5" />
          <circle cx="155" cy="155" r={R} fill="none" stroke="url(#ring)" strokeWidth="15.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${Math.min(100, Math.max(0, (rest.endsAt - now) / rest.total / 10))} 200`} transform="rotate(-90 155 155)" />
        </svg>
        <div className="center" style={{ position: 'relative' }}><p role="timer" style={{ font: '300 84px/88px var(--display)', letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>{clock(left)}</p><p className="c2">of {clock(rest.total)}</p></div>
      </div>
      <div className="row" style={{ gap: 12 }}><Button kind="neutral" onClick={() => changeRest(-15)}>− 15 s</Button><Button kind="neutral" onClick={() => changeRest(15)}>+ 15 s</Button></div>
      <div className="card row" style={{ flexDirection: 'row' }}>
        <Demo exercise={item.exercise} size={76} radius={18} hold={2} />
        <div className="stack grow" style={{ gap: 2 }}><p className="sub-b ct">Next, set {workout.setsDone + 1}</p><p className="t3">{EXERCISES[item.exercise].name}</p><p className="sub c2">{item.weight === null ? plural(item.reps, 'rep') : `${item.weight} kg for ${plural(item.reps, 'rep')}`}</p></div>
      </div>
      {menu && <PickSheet title="Workout" onClose={() => setMenu(false)} options={[{ key: 'how', label: `How to do a ${EXERCISES[item.exercise].name.toLowerCase()}` }, { key: 'end', label: 'End workout without saving', danger: true }]}
        onPick={k => { if (k === 'how') navigate(`/client/exercise/${item.exercise}`); else { endWorkout(); navigate('/client', { replace: true }) } }} />}
      <Dock><Button onClick={endRest}>Skip rest</Button></Dock>
    </main>
  )
}

export function HowTo({ role }: { role: Role }) {
  const { id } = useParams()
  const active = useActive()
  const plan = usePlanOf(ME)
  const navigate = useNavigate()
  const [paused, setPaused] = useState(false)
  const e = EXERCISES[id as ExerciseId]
  if (!e) return <NotFound home={'/' + role} />
  const inWorkout = role === 'client' && active?.item.exercise === e.id
  const note = role === 'client' && plan?.days.flatMap(d => d.items).find(i => i.exercise === e.id && i.note)?.note

  return (
    <main className="screen" style={{ gap: 20, paddingBottom: inWorkout ? 130 : 60 }}>
      <Stage height={440}><Demo exercise={e.id} size={360} top={76} thumb paused={paused} /></Stage>
      <header className="nav" style={{ position: 'relative' }}><Back to={'/' + role} /><IconButton icon={paused ? 'play_arrow' : 'pause'} label={paused ? 'Play demo' : 'Pause demo'} onClick={() => setPaused(!paused)} /></header>
      <div className="spacer" style={{ height: 308 }} />
      <div className="section" style={{ position: 'relative' }}><h1 className="large">{e.name}</h1>
        <div className="row" style={{ gap: 8 }}>{e.muscles.map(m => <span key={m} className="muscle on sub-b">{m}</span>)}<span className="muscle sub-b">{e.equipment}</span></div></div>
      <section className="section"><h2 className="t2">How to do it</h2>
        <ol className="card" style={{ gap: 16 }}>{e.steps.map((s, i) => <li key={s} className="row" style={{ gap: 14, alignItems: 'flex-start' }}><span className="num ca" aria-hidden style={{ width: 16, lineHeight: '24px' }}>{i + 1}</span><span className="grow">{s}</span></li>)}</ol>
      </section>
      {note && <div className="card quiet" style={{ padding: '16px 18px', gap: 2 }}><p className="foot-b ct">Note from {coach}</p><p>{note}</p></div>}
      {inWorkout && <Dock><Button onClick={() => navigate(active.workout.rest ? '/client/workout/rest' : '/client/workout', { replace: true })}>{active.workout.rest ? 'Back to rest' : `Back to set ${active.workout.setsDone + 1}`}</Button></Dock>}
    </main>
  )
}

export function Done() {
  const { finished, trained, sendFeedback } = useStore()
  const plan = usePlanOf(ME)
  const navigate = useNavigate()
  const [effort, setEffort] = useState<Effort>('Good')
  const [note, setNote] = useState('')
  if (!finished) return <Navigate to="/client" replace />
  const count = weekDates(TODAY).filter(d => trained.includes(d)).length
  const { best } = finished

  return (
    <main className="screen" style={{ gap: 22 }}>
      <Photo src={chalk} />
      <header className="nav" style={{ position: 'relative', justifyContent: 'flex-end' }}><IconButton icon="close" label="Close" to="/client" /></header>
      <div className="spacer" style={{ height: 150 }} />
      <div className="stack" style={{ gap: 4, position: 'relative' }}><h1 className="large">{finished.name} done</h1><p className="c2">{plural(finished.minutes, 'minute')}, {plural(finished.sets, 'set')}, {count} of {plan?.days.length ?? count} workouts this week</p></div>
      {best && (
        <div className="card feature" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, position: 'relative' }}>
          <Demo exercise={best.exercise} size={84} radius={20} />
          <div><p className="sub-b ct">Heaviest {EXERCISES[best.exercise].name.toLowerCase()} yet</p><p className="num-l"><Amount>{`${best.kg} kg`}</Amount></p><p className="sub ct">{best.gain} kg more than {best.exercise === 'squat' ? 'last week' : 'before'}</p></div>
        </div>
      )}
      {!finished.sent && (
        <div className="card">
          <p className="head">How hard was it?</p>
          <Choices label="How hard was it?" options={['Easy', 'Good', 'Hard', 'Too much']} value={effort} onChange={setEffort} />
          <hr /><input className="note" aria-label={`Add a note for ${coach}`} placeholder={`Add a note for ${coach}`} value={note} onChange={e => setNote(e.target.value)} maxLength={300} />
        </div>
      )}
      <Dock>{finished.sent ? <Button to="/client">Back to today</Button>
        : <Button onClick={() => { sendFeedback(effort, note.trim()); toast(`Sent to ${coach}`); navigate('/client', { replace: true }) }}>Send to {coach}</Button>}</Dock>
    </main>
  )
}
