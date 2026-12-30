import { useNavigate, useParams } from 'react-router'
import bench from '../assets/img/dumbbells-bench.webp'
import { EXERCISES, ME, TRAINER } from '../data'
import { addDays, longDate, TODAY, weekday, WEEKDAYS, weekRange, weekStart } from '../dates'
import { comingUp, currentDay, dayMinutes, dayState, firstName, plural, sortDays } from '../logic'
import { useClient, usePlanOf, useStore } from '../store'
import type { Plan, PlanDay } from '../types'
import { Avatar, Back, Backdrop, Button, Demos, ExerciseRow, Icon, Lines, Section, TabBar, Tap, TwoLines, WeekTicks } from '../ui'
import { useActive } from './Workout'

function StartButton({ plan, day }: { plan: Plan; day: PlanDay }) {
  const startWorkout = useStore(s => s.startWorkout)
  const trained = useStore(s => s.trained)
  const active = useActive()
  const navigate = useNavigate()
  if (active) return <Button to={active.workout.rest ? '/client/workout/rest' : '/client/workout'}>Continue workout</Button>
  const done = dayState(day, trained) === 'done'
  return <Button kind={done ? 'tonal' : 'primary'} onClick={() => { startWorkout(plan.id, day.id); navigate('/client/workout') }}>{done ? 'Do it again' : 'Start workout'}</Button>
}

/** Today's workout, or the training day in the address. */
export function Today() {
  const { dayId } = useParams()
  const me = useClient(ME)!
  const plan = usePlanOf(ME)
  const { trained, dayMinutesDone } = useStore()
  const active = useActive()
  const day = plan?.days.find(d => d.id === dayId && d.items.length) ?? active?.day ?? (plan && currentDay(plan))
  const state = day && dayState(day, trained)
  const date = day && addDays(weekStart(TODAY), day.weekday)
  const took = date && dayMinutesDone[date]
  const lead = day?.items.find(i => i.exercise === 'squat')

  return (
    <main className="screen">
      <Backdrop photo={bench} height={560} crop={{ position: 'absolute', width: `${100 / 0.46}%`, height: `${100 / 0.96}%`, left: `${-42 / 0.46}%`, top: `${-2 / 0.96}%`, maxWidth: 'none' }} />
      <header className="nav" style={{ position: 'relative' }}>{dayId ? <Back to="/client/plan" /> : <p className="sub-b c2">{weekday(TODAY)} {longDate(TODAY)}</p>}<Tap to="/" label="Switch between trainer and client"><Avatar who={me} /></Tap></header>
      <div className="spacer" style={{ height: 190 }} />
      {plan && day ? (
        <>
          <div className="stack" style={{ gap: 18, position: 'relative' }}>
            <div className="stack" style={{ gap: 4 }}>
              <p className="sub-b ct">{plan.name}, week {plan.week} of {plan.loads.length}</p><h1 className="xl" style={{ fontSize: 60, lineHeight: '62px' }}>{day.name}</h1>
              <p className="c2">{state === 'done' ? `Done${took ? `, ${plural(took, 'minute')}` : ''}` : `${plural(day.items.length, 'exercise')}, about ${dayMinutes(day)} minutes${state === 'next' ? `, on ${WEEKDAYS[day.weekday]}` : ''}`}</p>
            </div>
            <StartButton plan={plan} day={day} />
          </div>
          {lead && state !== 'done' && (
            <div className="card" style={{ flexDirection: 'row', gap: 12, padding: '16px 18px' }}>
              <span style={{ fontSize: 13 }}><Avatar who={TRAINER} size={36} /></span>
              <div className="stack grow" style={{ gap: 2 }}><p className="foot-b c2">{firstName(TRAINER.name)}</p><p className="sub">{lead.progress && state === 'today' ? 'New high for squats today. ' : ''}Take the full {lead.rest % 60 ? `${lead.rest} seconds` : plural(lead.rest / 60, 'minute')} between sets.</p></div>
            </div>
          )}
          <div className="card lines" style={{ padding: '8px 18px', gap: 0 }}>
            <Lines items={day.items.map((it, i) => <ExerciseRow key={i} item={it} to={`/client/exercise/${it.exercise}`} label={`How to do a ${EXERCISES[it.exercise].name.toLowerCase()}, ${it.sets} sets of ${it.reps}`} />)} />
          </div>
        </>
      ) : <div className="card" style={{ position: 'relative' }}><h1 className="t2">No workout yet</h1><p className="empty">{firstName(TRAINER.name)} is still working on your plan.</p><Button kind="tonal" to="/client/chat">Message {firstName(TRAINER.name)}</Button></div>}
      <TabBar role="client" />
    </main>
  )
}

export function MyPlan() {
  const plan = usePlanOf(ME)
  const { trained, dayMinutesDone } = useStore()
  if (!plan) return <Today />
  const days = sortDays(plan.days)
  const focus = days.find(d => dayState(d, trained) === 'today' && d.items.length)
  const coming = comingUp(plan)

  return (
    <main className="screen" style={{ gap: 20 }}>
      <header><h1 className="large">{plan.name}</h1></header>
      <div className="stack" style={{ gap: 8 }}><WeekTicks week={plan.week} total={plan.loads.length} marker /><p className="sub c2">Week {plan.week} of {plan.loads.length}, {weekRange(TODAY)}</p></div>
      <div className="stack" style={{ gap: 12 }}>
        {days.map(d => {
          const state = dayState(d, trained)
          const today = d === focus
          const took = dayMinutesDone[addDays(weekStart(TODAY), d.weekday)]
          const about = `about ${dayMinutes(d)} minutes`
          const detail = !d.items.length ? 'No exercises yet' : state === 'done' ? `Done${took ? `, ${plural(took, 'minute')}` : ''}` : state === 'today' ? `Today, ${about}` : state === 'missed' ? `Missed, ${about}` : about[0].toUpperCase() + about.slice(1)
          return (
            <div key={d.id} className={`card ${today ? 'tint' : ''}`}>
              <Tap to={`/client/plan/${d.id}`} disabled={!d.items.length} className="row" style={{ gap: 14 }}>
                <span className={`num ${today ? 'ct' : state === 'done' ? 'c2' : 'ca'}`} style={{ width: 52 }}>{WEEKDAYS[d.weekday].slice(0, 3)}</span>
                <TwoLines title={d.name} detail={detail} detailClass={`sub ${today ? 'ct' : 'c2'}`} />
                {state === 'done' ? <Icon name="check" color="var(--good)" /> : <Icon name="chevron_right" size={22} color={today ? 'var(--on-tint)' : 'var(--label-3)'} />}
              </Tap>
              {d.items.length > 0 && <Demos ids={d.items.map(i => i.exercise)} />}
              {today && <StartButton plan={plan} day={d} />}
            </div>
          )
        })}
      </div>
      {coming.length > 0 && <Section title="Coming up"><div className="card"><Lines items={coming.map(c => <div key={c.week} className="row" style={{ gap: 12 }}><span className="head grow">Week {c.week}</span><span className="sub c2">{c.text}</span></div>)} /></div></Section>}
      <TabBar role="client" />
    </main>
  )
}
