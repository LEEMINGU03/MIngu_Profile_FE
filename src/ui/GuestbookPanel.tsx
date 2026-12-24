import { useEffect, useState, type FormEvent } from 'react'
import { addGuestNote, NOTE_COLORS, NAME_MAX, TEXT_MAX } from '../content/guestbook'
import { actions, app, useApp } from '../lib/store'

export function GuestbookPanel() {
  const on = useApp(s => s.mode === 'guestbook')
  const [name, setName] = useState(''), [text, setText] = useState(''), [color, setColor] = useState(NOTE_COLORS[0])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && app.get().mode === 'guestbook') actions.closeGuestbook() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    addGuestNote({ name: name.trim() || '익명', text: text.trim(), color }); setText('')
  }
  return (
    <aside className={'panel' + (on ? ' on' : '')} aria-hidden={!on}>
      <button className="pclose" aria-label="닫기" onClick={actions.closeGuestbook}>×</button>
      <h2>방명록</h2>
      <form className="gform" onSubmit={submit}>
        <input value={name} maxLength={NAME_MAX} placeholder="이름 (비우면 익명)" aria-label="이름" onChange={e => setName(e.target.value)} />
        <textarea value={text} maxLength={TEXT_MAX} rows={3} placeholder="한마디 남겨 주세요" aria-label="내용" style={{ background: color }} onChange={e => setText(e.target.value)} />
        <div className="grow">
          {NOTE_COLORS.map((c, i) => <button key={c} type="button" className={'gcol' + (c === color ? ' sel' : '')} style={{ background: c }} aria-label={`색 ${i + 1}`} aria-pressed={c === color} onClick={() => setColor(c)} />)}
          <span className="note">{text.length}/{TEXT_MAX}</span>
          <button className="gsend" disabled={!text.trim()}>붙이기</button>
        </div>
      </form>
      <p className="note">샘플이에요. 지금 쓴 글은 이 브라우저에만 저장돼요.</p>
    </aside>
  )
}
