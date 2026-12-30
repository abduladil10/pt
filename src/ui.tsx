import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { create } from 'zustand'
import { EXERCISES, ME, musclesOf, TRAINER } from './data'
import { addDays, dayNumber, longDate, TODAY, weekday, weekDates } from './dates'
import { initials } from './logic'
import { useStore } from './store'
import type { Client, ExerciseId, Lift, PlanItem, Role } from './types'
import curl from './assets/img/curl.webp'
import lunge from './assets/img/lunge.webp'
import push from './assets/img/push-up.webp'
import press from './assets/img/shoulder-press.webp'
import squat from './assets/img/squat.webp'

const icons = import.meta.glob<string>('./assets/icons/*.svg', { eager: true, query: '?url', import: 'default' })

export function Icon({ name, size = 24, color }: { name: string; size?: number; color?: string }) {
  const url = icons[`./assets/icons/${name}.svg`]
  return <span className="icon" aria-hidden style={{ width: size, height: size, color, '--icon': `url("${url}")` } as CSSProperties} />
}

interface Tap { to?: string; onClick?: () => void; disabled?: boolean; label?: string; className?: string; style?: CSSProperties; children?: ReactNode }
/** A link when it goes somewhere, a button when it does something. */
export function Tap({ to, onClick, disabled, label, className, style, children }: Tap) {
  return to && !disabled
    ? <Link to={to} onClick={onClick} aria-label={label} className={className} style={style}>{children}</Link>
    : <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className={className} style={style}>{children}</button>
}
export const Button = ({ kind = 'primary', small, className = '', ...rest }: Tap & { kind?: 'primary' | 'tonal' | 'neutral'; small?: boolean }) =>
  <Tap {...rest} className={`btn ${kind} ${small ? 'small' : ''} ${className}`} />
export const IconButton = ({ icon, label, children, ...rest }: Tap & { icon: string; label: string }) =>
  <Tap {...rest} label={label} className="glass icon-btn"><Icon name={icon} />{children}</Tap>

/** Goes back in the app, or to `to` when this screen was opened directly. */
export function Back({ to, icon = 'chevron_left', label = 'Back' }: { to: string; icon?: string; label?: string }) {
  const navigate = useNavigate()
  return <IconButton icon={icon} label={label} onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate(to, { replace: true }))} />
}

export const Avatar = ({ who, size = 44 }: { who: Pick<Client, 'name' | 'bg' | 'fg'>; size?: number }) => (
  <span className="avatar" aria-hidden style={{ width: size, height: size, background: who.bg, color: who.fg, ...(size > 80 && { font: '500 34px/41px var(--display)' }) }}>{initials(who.name)}</span>
)

export function Section({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <div className="row between"><h2 className="t2">{title}</h2>{action}</div>
      {children}
    </section>
  )
}
export const TextAction = (props: Tap) => <Tap {...props} className="sub ca" style={{ padding: '10px 0 10px 16px', margin: '-10px 0' }} />

/** Rows separated by hairlines. */
export const Lines = ({ items }: { items: ReactNode[] }) => items.filter(Boolean).flatMap((x, i) => (i ? [<hr key={'l' + i} />, x] : [x]))

export const TwoLines = ({ title, detail, titleClass = 'head', detailClass = 'sub c2' }: { title: ReactNode; detail?: ReactNode; titleClass?: string; detailClass?: string }) => (
  <span className="stack grow" style={{ gap: 2 }}><span className={titleClass}>{title}</span>{detail && <span className={detailClass}>{detail}</span>}</span>
)

/** A photo behind the top of a screen, `y` below its top edge. */
export const Photo = ({ src, y = 0 }: { src: string; y?: number }) => <div className="backdrop" style={{ '--y': y + 'px' } as CSSProperties}><img src={src} alt="" /></div>
/** The dark stage an exercise is shown on. */
export const Stage = ({ height, children }: { height: number; children: ReactNode }) => <div className="backdrop stage" style={{ height }}>{children}</div>

/** A number with its unit set quieter: "60 kg". */
export function Amount({ children }: { children: string }) {
  const [, n, unit] = children.match(/^(\S+)( \S+)$/) ?? [null, children]
  return <>{n}{unit && <span className="unit">{unit}</span>}</>
}

/* ---- Exercise demo ---- */

// Crop windows from the design, on a 360 square: window [x, y, w, h], figure [w, h, y or x], and the offset of each pose.
const TALL = (src: string, x: number, w: number, y: number, xs: number[]) => ({ src, win: [x, 0, w, 360], fig: [588.26, 392.17], at: xs.map(v => [v, y]) })
const FILM: Record<ExerciseId, { src: string; win: number[]; fig: number[]; at: number[][] }> = {
  squat: TALL(squat, 106.47, 147.06, 10.72, [-23.74, -212.17, -400.6]),
  curl: TALL(curl, 108.77, 142.47, -14.55, [-32.17, -222.89, -419.74]),
  lunge: TALL(lunge, 96.51, 166.98, 36.77, [-13.79, -195.32, -399.06]),
  press: TALL(press, 106.47, 147.06, -6.89, [-28.34, -219.83, -406.72]),
  push: { src: push, win: [0, 119.98, 360, 158.91], fig: [360, 540], at: [[0, -21.8], [0, -173.67], [0, -336.8]] },
}
const pct = (a: number, b: number) => `${(a / b) * 100}%`

export function Demo({ exercise, size, radius = 0, thumb, hold, paused, top }: {
  exercise: ExerciseId; size: number | string; radius?: number; thumb?: boolean; hold?: 2 | 3; paused?: boolean; top?: number
}) {
  const { src, win: [x, y, w, h], fig, at } = FILM[exercise]
  const box = { left: pct(x, 360), top: pct(y, 360), width: pct(w, 360), height: pct(h, 360) }
  return (
    <div role="img" aria-label={`${EXERCISES[exercise].name} demonstration`}
      className={`demo ${hold ? `hold-${hold}` : 'moving'} ${thumb ? 'thumb' : ''} ${paused ? 'paused' : ''}`}
      style={{ '--size': typeof size === 'number' ? size + 'px' : size, ...(typeof size === 'string' && { height: 'auto', aspectRatio: '1' }), '--radius': radius + 'px', top } as CSSProperties}>
      {at.map(([fx, fy], i) => (
        <span key={i} className={`p${i + 1}`} style={box}>
          <img src={src} alt="" style={{ left: pct(fx, w), top: pct(fy, h), width: pct(fig[0], w), height: pct(fig[1], h) }} />
        </span>
      ))}
    </div>
  )
}
export const Demos = ({ ids, size = 58 }: { ids: ExerciseId[]; size?: number }) => (
  <span className="demos" style={{ gap: size === 58 ? 9 : 8 }}>{ids.slice(0, 5).map((e, i) => <Demo key={i} exercise={e} size={size} radius={16} thumb />)}</span>
)
export const ExerciseRow = ({ item, ...tap }: { item: PlanItem } & Tap) => (
  <Tap {...tap} className="ex-row">
    <Demo exercise={item.exercise} size={64} radius={14} thumb />
    <TwoLines title={EXERCISES[item.exercise].name} detail={musclesOf(item.exercise) + (item.weight === null ? '' : `, ${item.weight} kg`)} />
    <span className="num">{item.sets} × {item.reps}</span>
  </Tap>
)

/* ---- Inputs ---- */

export function Stepper({ label, value, onStep, wide }: { label: string; value: string; onStep: (by: -1 | 1) => void; wide?: boolean }) {
  return (
    <div className="row between" style={{ padding: wide ? '9px 0' : '8px 0' }}>
      <span>{label}</span>
      <div className={`stepper ${wide ? 'wide' : ''}`} role="group" aria-label={label}>
        <button type="button" aria-label={`Less ${label.toLowerCase()}`} onClick={() => onStep(-1)}><Icon name="remove" size={22} /></button>
        <output className="num"><Amount>{value}</Amount></output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => onStep(1)}><Icon name="add" size={22} /></button>
      </div>
    </div>
  )
}
export function Choices<T extends string>({ label, options, value, onChange }: { label: string; options: readonly T[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="choices" role="radiogroup" aria-label={label}>
      {options.map(o => <button key={o} type="button" role="radio" aria-checked={o === value} className="chip" onClick={() => onChange(o)}>{o}</button>)}
    </div>
  )
}
export const SearchBox = ({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (v: string) => void }) => (
  <label className="search"><Icon name="search" size={22} /><input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} /></label>
)

/** Swipe sideways for the next weeks. */
export function WeekPicker({ value, onChange, noPast }: { value: string; onChange: (iso: string) => void; noPast?: boolean }) {
  const sessions = useStore(s => s.sessions)
  const busy = new Set(sessions.map(s => s.date))
  return (
    <div className="week-scroll" tabIndex={-1}>
      {[0, 1, 2, 3].map(w => (
        <div key={w}>
          {weekDates(addDays(TODAY, w * 7)).map(d => (
            <button key={d} type="button" className="day" aria-pressed={d === value} disabled={noPast && d < TODAY} aria-label={`${weekday(d)} ${longDate(d)}${busy.has(d) ? ', has sessions' : ''}`} onClick={() => onChange(d)}>
              <span className="cap c2">{weekday(d)[0]}</span><span className="num">{dayNumber(d)}</span><i style={{ opacity: busy.has(d) ? 1 : 0 }} />
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}

/* ---- Charts ---- */

export function LiftChart({ lift, height, goalY, floorY, bottom, children }: { lift: Lift; height: number; goalY: number; floorY: number; bottom: number; children?: ReactNode }) {
  const span = lift.target - lift.min
  const points = lift.history.map(({ kg }, i) => [
    4 + (lift.history.length > 1 ? i / (lift.history.length - 1) : 1) * 314,
    Math.min(bottom, goalY + ((lift.target - kg) / span) * (floorY - goalY)),
  ])
  const line = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('')
  const last = points[points.length - 1]
  const now = lift.history[lift.history.length - 1].kg
  return (
    <svg viewBox={`0 0 326 ${height}`} width="100%" role="img" aria-label={`${lift.label}, from ${lift.history[0].kg} kg to ${now} kg. The goal is ${lift.target} kg.`}>
      <defs><linearGradient id="lift" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#fff" stopOpacity=".38" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient></defs>
      <path d={`M0 ${goalY}H326`} stroke="var(--label-2)" strokeWidth="1.5" strokeDasharray="3 4" />
      <path d={`${line}L${last[0]} ${bottom}L4 ${bottom}Z`} fill="url(#lift)" />
      <path d={line} fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={last[0]} cy={last[1]} r="6" fill="#fff" stroke="var(--elevated)" strokeWidth="2.5" />
      {children}
    </svg>
  )
}

export const WeekTicks = ({ week, total, marker }: { week: number; total: number; marker?: boolean }) => (
  <div className="ticks" role="img" aria-label={`Week ${week} of ${total}`} style={{ gap: marker ? 5 : 4 }}>
    {Array.from({ length: total }, (_, i) => <i key={i} className={i + 1 === week && marker ? 'now' : i < week ? 'on' : ''} />)}
  </div>
)

/* ---- Bars at the bottom ---- */

const TABS = {
  trainer: [['Today', '/trainer', 'home'], ['Clients', '/trainer/clients', 'group'], ['Plans', '/trainer/plans', 'fitness_center'], ['Schedule', '/trainer/schedule', 'calendar_month'], ['Messages', '/trainer/messages', 'chat_bubble']],
  client: [['Today', '/client', 'home'], ['Plan', '/client/plan', 'fitness_center'], ['Progress', '/client/progress', 'show_chart'], ['Coach', '/client/coach', 'chat_bubble']],
}
export function TabBar({ role }: { role: 'trainer' | 'client' }) {
  const unread = useStore(s => (role === 'client' ? s.unread.client : Object.values(s.unread.trainer).reduce((a, b) => a + b, 0)))
  return (
    <>
      <div className="fade" />
      <nav className="tabs glass" aria-label="Main" style={{ position: 'fixed' }}>
        {TABS[role].map(([name, to, icon]) => (
          <NavLink key={to} to={to} end={to === '/' + role}>
            <Icon name={icon} size={26} /><span>{name}</span>
            {icon === 'chat_bubble' && unread > 0 && <b className="dot" role="status" aria-label={`${unread} unread`} />}
          </NavLink>
        ))}
      </nav>
    </>
  )
}
export const Dock = ({ children }: { children: ReactNode }) => <><div className="fade" /><div className="dock">{children}</div></>

/* ---- Sheets and toasts ---- */

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={e => e.target === ref.current && onClose()}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="row between"><h2 className="t2">{title}</h2>
          <button type="button" className="mark" aria-label="Close" onClick={onClose}><Icon name="close" size={20} /></button></div>
        {children}
      </div>
    </dialog>
  )
}
export function PickSheet({ title, options, onPick, onClose }: { title: string; options: { key: string; label: string; detail?: string; lead?: ReactNode; danger?: boolean; disabled?: boolean }[]; onPick: (key: string) => void; onClose: () => void }) {
  return (
    <Sheet title={title} onClose={onClose}>
      <div>{options.map(o => (
        <button key={o.key} type="button" className="sheet-row" disabled={o.disabled} onClick={() => { onClose(); onPick(o.key) }} style={o.danger ? { color: 'var(--now)' } : undefined}>
          {o.lead}<TwoLines title={o.label} titleClass={o.detail ? 'head' : ''} detail={o.detail} />
        </button>
      ))}</div>
    </Sheet>
  )
}
/** The picture that opens the switch between the trainer's and the client's side. Stands in for accounts. */
export function RoleSwitch({ role }: { role: Role }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const reset = useStore(s => s.reset)
  const sides = { trainer: TRAINER, client: useStore(s => s.clients.find(c => c.id === ME)!) }
  return (
    <>
      <Tap label="Switch between trainer and client" onClick={() => setOpen(true)}><Avatar who={sides[role]} /></Tap>
      {open && (
        <Sheet title="View the app as" onClose={() => setOpen(false)}>
          <div role="radiogroup" aria-label="View the app as">{(['trainer', 'client'] as const).map(r => (
            <button key={r} type="button" role="radio" aria-checked={r === role} className="sheet-row" onClick={() => { setOpen(false); if (r !== role) navigate('/' + r) }}>
              <Avatar who={sides[r]} /><TwoLines title={r === 'trainer' ? 'Trainer' : 'Client'} detail={sides[r].name} /><span className="radio">{r === role && <Icon name="check" size={18} />}</span>
            </button>
          ))}</div>
          <button type="button" className="sub c2" style={{ padding: 12, textAlign: 'center' }} onClick={() => { reset(); setOpen(false); toast('Sample data restored') }}>Restore sample data</button>
        </Sheet>
      )}
    </>
  )
}
/** One or two text fields and a button. */
export function FormSheet({ title, fields, submit, onSubmit, onClose }: {
  title: string; submit: string; onClose: () => void; onSubmit: (values: string[]) => void
  fields: { label: string; value?: string; type?: 'text' | 'number'; optional?: boolean }[]
}) {
  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    onSubmit(fields.map((_, i) => String(data.get('f' + i)).trim()))
    onClose()
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="stack" style={{ gap: 14 }} onSubmit={send}>
        {fields.map((f, i) => (
          <label key={f.label} className="stack sub c2" style={{ gap: 6 }}>{f.label}
            <input className="input" name={'f' + i} type={f.type ?? 'text'} min={f.type === 'number' ? 1 : undefined} pattern={f.type || f.optional ? undefined : '.*\\S.*'} required={!f.optional} defaultValue={f.value} autoComplete="off" maxLength={60} style={{ fontSize: 17, color: 'var(--label)' }} />
          </label>
        ))}
        <button className="btn primary">{submit}</button>
      </form>
    </Sheet>
  )
}
export function ClientSheet({ title, onPick, onClose, detail }: { title: string; onPick: (id: string) => void; onClose: () => void; detail?: (c: Client) => string }) {
  const clients = useStore(s => s.clients)
  return <PickSheet title={title} onClose={onClose} onPick={onPick} options={clients.map(c => ({ key: c.id, label: c.name, detail: detail?.(c) ?? c.goal, lead: <Avatar who={c} /> }))} />
}

const useToast = create<{ text: string; n: number }>(() => ({ text: '', n: 0 }))
export const toast = (text: string) => useToast.setState(s => ({ text, n: s.n + 1 }))
export function Toast() {
  const { text, n } = useToast()
  const [shown, setShown] = useState(0)
  useEffect(() => {
    const t = setTimeout(() => setShown(n), 3000)
    return () => clearTimeout(t)
  }, [n])
  return <div className="toast" role="status">{text && shown !== n && <div>{text}</div>}</div>
}
export const callsNotReady = () => toast('Video calls need a calling service, which isn’t connected yet.')
