import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { NotFound } from '../App'
import { EXERCISES, ME, musclesOf } from '../data'
import { clock, TODAY, weekdayIndex, WEEKDAYS, weekRange } from '../dates'
import { dayMinutes, daySets, dayState, easyWeeks, firstName, planExercises, plural, sortDays, tidy } from '../logic'
import { useStore } from '../store'
import type { ExerciseId, PlanDay } from '../types'
import { Back, Button, ClientSheet, Demo, Demos, Dock, ExerciseRow, FormSheet, Icon, IconButton, Lines, PickSheet, SearchBox, Stepper, TabBar, Tap, toast, TwoLines } from '../ui'

export function Plans() {
  const { plans, clients, createPlan } = useStore()
  const navigate = useNavigate()
  const [picking, setPicking] = useState(false)
  const [forClient, setForClient] = useState<string>()
  return (
    <main className="screen" style={{ gap: 20 }}>
      <header className="nav"><h1 className="large">Plans</h1><IconButton icon="add" label="New plan" onClick={() => setPicking(true)} /></header>
      <div className="stack" style={{ gap: 12 }}>
        {plans.map(p => (
          <Tap key={p.id} to={`/trainer/plans/${p.id}`} className="card">
            <span className="row" style={{ gap: 12 }}>
              <TwoLines title={p.name} detail={`${plural(p.loads.length, 'week')}, ${plural(p.days.length, 'day')} a week`} />
              <span className="tag foot-b c2">With {firstName(clients.find(c => c.id === p.clientId)?.name ?? '')}</span>
            </span>
            {planExercises(p).length > 0 ? <Demos ids={planExercises(p)} /> : <span className="sub c2">No exercises yet</span>}
          </Tap>
        ))}
      </div>
      {picking && <ClientSheet title="Who is the plan for?" onClose={() => setPicking(false)} onPick={setForClient}
        detail={c => { const p = plans.find(x => x.clientId === c.id); return p ? `Replaces ${p.name}` : 'No plan yet' }} />}
      {forClient && <FormSheet title="New plan" submit="Create plan" fields={[{ label: 'Plan name' }]} onClose={() => setForClient(undefined)} onSubmit={([name]) => navigate(`/trainer/plans/${createPlan(forClient, name)}`)} />}
      <TabBar role="trainer" />
    </main>
  )
}

function usePlan() {
  const { planId, dayId } = useParams()
  const plan = useStore(s => s.plans.find(p => p.id === planId))
  return { plan, day: plan?.days.find(d => d.id === dayId) }
}

export function PlanWeek() {
  const { plan } = usePlan()
  const { clients, trained, copyWeek, addDay, editDay, removeDay, send } = useStore()
  const navigate = useNavigate()
  const [editing, setEditing] = useState<PlanDay>()
  const [sheet, setSheet] = useState<'add' | 'rename' | 'move'>()
  if (!plan) return <NotFound home="/trainer/plans" />
  const client = clients.find(c => c.id === plan.clientId)!
  const name = firstName(client.name)
  const easy = easyWeeks(plan)
  const free = WEEKDAYS.map((label, i) => ({ key: String(i), label, disabled: plan.days.some(d => d.weekday === i) }))

  return (
    <main className="screen">
      <header className="nav"><Back to="/trainer/plans" /><div className="center"><p className="head">{plan.name}</p><p className="foot c2">For {client.name}</p></div>
        <IconButton icon="more_horiz" label="Open client" to={`/trainer/clients/${client.id}`} /></header>
      <div className="section">
        <div className="row between" style={{ alignItems: 'flex-end' }}>
          <div><h1 className="large">Week {plan.week}</h1><p className="sub c2">{weekRange(TODAY)}</p></div>
          <Button small kind="neutral" onClick={() => { copyWeek(plan.id); toast(`Week ${plan.week} added again as week ${plan.loads.length + 1}`) }}>Copy week</Button>
        </div>
        <div className="card" style={{ gap: 12 }}>
          <p className="sub c2">Weight lifted each week</p>
          <div className="bars">
            {plan.loads.map((h, i) => <div key={i} className={i + 1 === plan.week ? 'now' : ''}><i className={i < plan.week ? 'on' : ''} style={{ height: h }} /><span className={`cap ${i + 1 === plan.week ? '' : 'c2'}`}>{i + 1}</span></div>)}
          </div>
          {easy.length > 0 && <p className="foot c2">{easy.length > 1 ? `Weeks ${easy.join(' and ')} are easy weeks` : `Week ${easy[0]} is an easy week`}</p>}
        </div>
      </div>
      <section className="section">
        <div className="row between"><h2 className="t2">Training days</h2><span className="sub c2">{plan.days.length} a week</span></div>
        {sortDays(plan.days).map(d => {
          const state = client.id === ME ? dayState(d, trained) : d.weekday < weekdayIndex(TODAY) ? 'done' : 'next'
          return (
            <div key={d.id} className="card">
              <div className="row" style={{ gap: 14 }}>
                <Tap to={`/trainer/plans/${plan.id}/${d.id}`} className="row grow" style={{ gap: 14 }}>
                  <span className={`num ${state === 'done' ? 'c2' : 'ca'}`} style={{ width: 50 }}>{WEEKDAYS[d.weekday].slice(0, 3)}</span>
                  <TwoLines title={d.name} detail={d.items.length ? `${plural(d.items.length, 'exercise')}, ${dayMinutes(d)} min` : 'No exercises yet'} />
                </Tap>
                {state === 'done' ? <Icon name="check" size={22} color="var(--good)" />
                  : <button type="button" aria-label={`Change ${d.name}`} style={{ padding: 11, margin: -11 }} onClick={() => setEditing(d)}><Icon name="drag_indicator" size={22} color="var(--label-3)" /></button>}
              </div>
              {d.items.length > 0 && <Tap to={`/trainer/plans/${plan.id}/${d.id}`} label={`Edit ${d.name}`}><Demos ids={d.items.map(i => i.exercise)} size={d.items.length > 4 ? 58 : 68} /></Tap>}
            </div>
          )
        })}
        {plan.days.length < 7 && <button type="button" className="dashed head" style={{ padding: 17 }} onClick={() => setSheet('add')}><Icon name="add" size={22} />Add a training day</button>}
      </section>

      {sheet === 'add' && <PickSheet title="Which day?" onClose={() => setSheet(undefined)} options={free} onPick={k => navigate(`/trainer/plans/${plan.id}/${addDay(plan.id, Number(k), 'New workout')}`)} />}
      {editing && !sheet && <PickSheet title={editing.name} onClose={() => setEditing(undefined)} options={[{ key: 'move', label: 'Move to another day' }, { key: 'rename', label: 'Rename' }, { key: 'remove', label: 'Remove', danger: true }]}
        onPick={k => { if (k === 'remove') removeDay(plan.id, editing.id); else { setEditing(editing); setSheet(k as 'move' | 'rename') } }} />}
      {editing && sheet === 'move' && <PickSheet title={`Move ${editing.name} to`} onClose={() => { setSheet(undefined); setEditing(undefined) }} options={free} onPick={k => editDay(plan.id, editing.id, d => ({ ...d, weekday: Number(k) }))} />}
      {editing && sheet === 'rename' && <FormSheet title="Rename workout" submit="Save" fields={[{ label: 'Name', value: editing.name }]} onClose={() => { setSheet(undefined); setEditing(undefined) }} onSubmit={([v]) => editDay(plan.id, editing.id, d => ({ ...d, name: v }))} />}
      <Dock><Button onClick={() => { send(client.id, 'trainer', { text: `I updated your plan, ${plan.name}. Have a look at week ${plan.week}.` }); toast(`Sent to ${name}`); navigate(`/trainer/clients/${client.id}`) }}>Send to {name}</Button></Dock>
    </main>
  )
}

export function PlanDayEditor() {
  const { plan, day } = usePlan()
  const { editItem, editDay, moveItem } = useStore()
  const [open, setOpen] = useState(0)
  const [menu, setMenu] = useState(false)
  const [renaming, setRenaming] = useState(false)
  if (!plan || !day) return <NotFound home="/trainer/plans" />
  const index = Math.min(open, day.items.length - 1)
  const item = day.items[index]
  const patch = (p: Parameters<typeof editItem>[3]) => editItem(plan.id, day.id, index, p)
  const weightStep = item?.exercise === 'squat' ? 2.5 : 1

  return (
    <main className="screen">
      <header className="nav"><Back to={`/trainer/plans/${plan.id}`} /><div className="center"><h1 className="head">{day.name}</h1><p className="foot c2">{WEEKDAYS[day.weekday]}, week {plan.week}</p></div>
        <IconButton icon="more_horiz" label="Rename workout" onClick={() => setRenaming(true)} /></header>
      <div className="row" style={{ gap: 10 }}>
        {[[day.items.length, day.items.length === 1 ? 'exercise' : 'exercises'], [daySets(day), 'sets'], [dayMinutes(day), 'minutes']].map(([n, l]) => (
          <div key={l} className="stack grow" style={{ padding: '12px 14px', borderRadius: 20, background: 'var(--elevated)' }}><span className="num">{n}</span><span className="foot c2">{l}</span></div>
        ))}
      </div>
      {item && (
        <section className="stack" style={{ background: 'var(--elevated)', borderRadius: 32, overflow: 'hidden', paddingBottom: 18, gap: 18 }}>
          <div style={{ background: 'var(--stage)', display: 'flex', justifyContent: 'center' }}><Demo key={item.exercise} exercise={item.exercise} size={250} /></div>
          <div style={{ padding: '0 18px' }}>
            <div className="row"><TwoLines title={EXERCISES[item.exercise].name} titleClass="t2" detail={musclesOf(item.exercise)} />
              <button type="button" aria-label="Move or remove exercise" style={{ padding: 10, margin: -10 }} onClick={() => setMenu(true)}><Icon name="drag_indicator" color="var(--label-3)" /></button></div>
            <div className="lines" style={{ padding: '14px 0 4px', display: 'flex', flexDirection: 'column' }}>
              <Lines items={[
                <Stepper key="s" label="Sets" value={String(item.sets)} onStep={by => patch({ sets: Math.min(10, Math.max(1, item.sets + by)) })} />,
                <Stepper key="r" label="Reps" value={String(item.reps)} onStep={by => patch({ reps: Math.min(50, Math.max(1, item.reps + by)) })} />,
                item.weight !== null && <Stepper key="w" label="Weight" value={`${item.weight} kg`} onStep={by => patch({ weight: Math.max(weightStep, tidy(item.weight! + by * weightStep)) })} />,
                <Stepper key="t" label="Rest" value={clock(item.rest)} onStep={by => patch({ rest: Math.min(600, Math.max(15, item.rest + by * 15)) })} />,
              ]} />
            </div>
            {item.weight !== null && (
              <div className="row" style={{ gap: 10, padding: '13px 14px', borderRadius: 16, background: 'var(--tint)', color: 'var(--on-tint)' }}>
                <Icon name="trending_up" size={20} /><span id="progress" className="sub-b grow">Add 2.5 kg every week</span>
                <button type="button" role="switch" aria-checked={item.progress} aria-labelledby="progress" className="switch" onClick={() => patch({ progress: !item.progress })}><i /></button>
              </div>
            )}
          </div>
        </section>
      )}
      {day.items.length > 1 && (
        <div className="card lines" style={{ padding: '8px 18px', gap: 0 }}>
          <Lines items={day.items.map((it, i) => i === index ? null : <ExerciseRow key={i} item={it} label={`Edit ${EXERCISES[it.exercise].name}`} onClick={() => { setOpen(i); window.scrollTo({ top: 0, behavior: 'smooth' }) }} />)} />
        </div>
      )}
      <Button kind="tonal" to={`/trainer/plans/${plan.id}/${day.id}/add`}>Add an exercise</Button>
      {menu && item && <PickSheet title={EXERCISES[item.exercise].name} onClose={() => setMenu(false)}
        options={[{ key: 'up', label: 'Do it earlier', disabled: index === 0 }, { key: 'down', label: 'Do it later', disabled: index === day.items.length - 1 }, { key: 'remove', label: 'Remove', danger: true }]}
        onPick={k => {
          if (k === 'remove') { editDay(plan.id, day.id, d => ({ ...d, items: d.items.filter((_, i) => i !== index) })); setOpen(0); return }
          const by = k === 'up' ? -1 : 1
          moveItem(plan.id, day.id, index, by); setOpen(index + by)
          toast(`Now exercise ${index + by + 1} of ${day.items.length}`)
        }} />}
      {renaming && <FormSheet title="Rename workout" submit="Save" fields={[{ label: 'Name', value: day.name }]} onClose={() => setRenaming(false)} onSubmit={([v]) => editDay(plan.id, day.id, d => ({ ...d, name: v }))} />}
      <Dock><Button to={`/trainer/plans/${plan.id}`}>Done</Button></Dock>
    </main>
  )
}

const GROUPS = ['All', 'Legs', 'Chest', 'Shoulders', 'Arms'] as const
export function ExercisePicker() {
  const { plan, day } = usePlan()
  const addExercises = useStore(s => s.addExercises)
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<(typeof GROUPS)[number]>('All')
  const [picked, setPicked] = useState<ExerciseId[]>([])
  if (!plan || !day) return <NotFound home="/trainer/plans" />
  const back = `/trainer/plans/${plan.id}/${day.id}`
  const shown = Object.values(EXERCISES).filter(e => (group === 'All' || e.groups.includes(group)) && (e.name + ' ' + e.muscles.join(' ')).toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <main className="screen" style={{ gap: 18 }}>
      <header className="nav"><h1 className="large">Exercises</h1><IconButton icon="close" label="Close" to={back} /></header>
      <SearchBox placeholder="Exercise or muscle" value={query} onChange={setQuery} />
      <div className="chips">{GROUPS.map(g => <button key={g} className="chip" aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}</div>
      {shown.length === 0 && <p className="empty">No exercises match.</p>}
      <div className="lib">
        {shown.map(e => {
          const on = picked.includes(e.id)
          return (
            <button key={e.id} type="button" aria-pressed={on} onClick={() => setPicked(on ? picked.filter(x => x !== e.id) : [...picked, e.id])}>
              <Demo exercise={e.id} size="100%" />
              <span className="row" style={{ padding: '12px 10px 14px 14px', width: '100%' }}><TwoLines title={e.name} titleClass="sub-b" detail={musclesOf(e.id)} detailClass="foot c2" /><span className="mark"><Icon name={on ? 'check' : 'add'} size={20} /></span></span>
            </button>
          )
        })}
        <button type="button" className="dashed sub-b" style={{ minHeight: 200 }} onClick={() => toast('Filming your own exercises needs video storage, which isn’t connected yet.')}><Icon name="add" size={28} />Film your own</button>
      </div>
      <Dock><Button disabled={!picked.length} onClick={() => { addExercises(plan.id, day.id, picked); navigate(back, { replace: true }) }}>{picked.length ? `Add ${plural(picked.length, 'exercise')}` : 'Choose exercises'}</Button></Dock>
    </main>
  )
}
