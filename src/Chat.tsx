import { Fragment, useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { NotFound } from './App'
import { EXERCISES, ME, musclesOf, TRAINER } from './data'
import { relativeDay, TODAY } from './dates'
import { firstName } from './logic'
import { useClient, useStore } from './store'
import type { ExerciseId, Message, Role } from './types'
import { Avatar, Back, callsNotReady, Demo, Icon, IconButton, PickSheet, Tap, TwoLines } from './ui'

const NONE: Message[] = []
export function Chat({ role }: { role: Role }) {
  const params = useParams()
  const clientId = role === 'client' ? ME : params.id
  const client = useClient(clientId)
  const messages = useStore(s => s.messages[clientId ?? '']) ?? NONE
  const { sessions, send, markRead } = useStore()
  const [text, setText] = useState('')
  const [sharing, setSharing] = useState(false)
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (clientId) markRead(clientId, role)
    end.current?.scrollIntoView({ block: 'end' })
  }, [messages.length, clientId, role, markRead])
  if (!client || !clientId) return <NotFound home={role === 'trainer' ? '/trainer/messages' : '/client'} />

  const other = role === 'trainer' ? client : TRAINER
  const next = sessions.filter(s => s.clientId === clientId && s.date >= TODAY && s.status !== 'done').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))[0]
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) return
    send(clientId, role, { text: text.trim() })
    setText('')
  }

  return (
    <main className="screen" style={{ gap: 14, paddingBottom: 110 }}>
      <header className="nav" style={{ gap: 12 }}>
        <Back to={role === 'trainer' ? '/trainer/messages' : '/client/coach'} />
        <Tap to={role === 'trainer' ? `/trainer/clients/${clientId}` : '/client/coach'} className="row grow" style={{ gap: 12 }}>
          <Avatar who={other} /><TwoLines title={other.name} detail={next ? `Session ${relativeDay(next.date).toLowerCase().replace(/^\d.*|^[a-z]{3}$/, () => relativeDay(next.date))} at ${next.start}` : 'No session booked'} />
        </Tap>
        <IconButton icon="videocam" label="Video call" onClick={callsNotReady} />
      </header>
      {messages.length === 0 && <p className="empty center" style={{ paddingTop: 40 }}>Say hello to {firstName(other.name)}.</p>}
      {messages.map((m, i) => (
        <Fragment key={m.id}>
          {m.date !== messages[i - 1]?.date && <p className="foot c3 center">{relativeDay(m.date)}{m.date === TODAY ? ` ${m.time}` : ''}</p>}
          <div className={`bubble ${m.from === role ? 'mine' : ''}`} style={{ alignSelf: m.from === role ? 'flex-end' : 'flex-start' }}>
            {m.clip && <Clip {...m.clip} />}
            {m.text && <p>{m.text}</p>}
            {m.exercise && (
              <Tap to={`/${role}/exercise/${m.exercise}`} className="row" style={{ gap: 10, padding: '6px 14px 6px 6px', borderRadius: 14, background: m.from === role ? 'var(--on-accent)' : 'var(--bg)', color: '#fff' }}>
                <Demo exercise={m.exercise} size={64} radius={10} hold={3} />
                <span><span className="sub-b" style={{ display: 'block' }}>{EXERCISES[m.exercise].name}</span><span className="foot c2" style={{ display: 'block' }}>See how to</span></span>
              </Tap>
            )}
          </div>
        </Fragment>
      ))}
      <div ref={end} style={{ scrollMarginBottom: 110 }} />
      <form className="composer" onSubmit={submit}>
        <IconButton icon="add" label="Share an exercise" onClick={() => setSharing(true)} />
        <div className="field">
          <input aria-label={`Message ${firstName(other.name)}`} placeholder={`Message ${firstName(other.name)}`} value={text} onChange={e => setText(e.target.value)} autoComplete="off" enterKeyHint="send" />
          {text.trim() && <button className="sub-b ca" style={{ padding: '12px 14px' }}>Send</button>}
        </div>
      </form>
      {sharing && <PickSheet title="Share an exercise" onClose={() => setSharing(false)} onPick={k => send(clientId, role, { exercise: k as ExerciseId })}
        options={Object.values(EXERCISES).map(e => ({ key: e.id, label: e.name, detail: musclesOf(e.id), lead: <Demo exercise={e.id} size={56} radius={14} thumb /> }))} />}
    </main>
  )
}

function Clip({ exercise, length }: { exercise: ExerciseId; length: string }) {
  const [playing, setPlaying] = useState(false)
  return (
    <button type="button" aria-label={playing ? 'Pause clip' : 'Play clip'} onClick={() => setPlaying(!playing)} style={{ position: 'relative', width: 240, maxWidth: '100%', height: 210, borderRadius: 14, background: 'var(--stage)', overflow: 'hidden', display: 'flex', justifyContent: 'center' }}>
      <Demo key={String(playing)} exercise={exercise} size={210} hold={playing ? undefined : 2} />
      <span className="row foot-b" style={{ position: 'absolute', left: 10, bottom: 12, gap: 2, padding: '4px 10px 4px 6px', borderRadius: 99, background: '#000000a6', color: '#fff' }}><Icon name={playing ? 'pause' : 'play_arrow'} size={18} />{length}</span>
    </button>
  )
}
