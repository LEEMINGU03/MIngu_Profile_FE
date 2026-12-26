import { useEffect, useState, type FormEvent } from 'react'
import { addGuestNote, NOTE_COLORS, NAME_MAX, TEXT_MAX } from '../content/guestbook'
import { actions, app, useApp } from '../lib/store'

// small hand-drawn marks
const Ink = ({ d, box = 24, className }: { d: string; box?: number; className?: string }) => (
  <svg className={className} viewBox={`0 0 ${box} ${box}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const PENCIL = 'M3.6 20.5l1.2-5.4L16.3 3.5c.9-.8 2-.7 2.8.1l1.4 1.5c.8.8.8 1.9 0 2.7L9 19.200l-5.400 1.300zM14.300 5.600l4.200 4.100M12.300 7.700l4.200 4.100M4.900 15.200c1.700.3 3.400 1.900 4 3.900M7 17l8-8'
const CROSS = 'M5 5.300c4.500 4.300 9.200 9 14 13.600M18.800 5c-4.700 4.500-9.300 9-13.700 14'
const SPARKS = 'M4 10.500L2.500 3.500M10 12l4.500-7.500M14.500 16.500l7-3.500'
const INFO = 'M12 2.800c5.200 0 9.200 4 9.200 9.200s-4 9.200-9.200 9.200S2.800 17.200 2.800 12 6.800 2.800 12 2.800zM12 11v5.500M12 7.500v.1'
const SPRIG = 'M4 21.500C8 17 12.500 11 16.500 4M16.500 4c2.500-.8 3.200-2 3-3.500-2.200.2-3.300 1.400-3 3.500zM13.800 8.500c-2.500-1.200-3-3-2.300-5 2.200.8 3 2.600 2.300 5zM13.500 9c2.300 1 4.300.6 5.800-1-1.800-1.500-4-1.300-5.800 1zM10 14.200c-2.600-.7-3.500-2.400-3.100-4.600 2.300.5 3.500 2.200 3.100 4.600zM9.700 14.700c2.200 1.400 4.300 1.300 6-.1-1.600-1.700-3.900-1.700-6 .1z'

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
      <button className="pclose" aria-label="닫기" onClick={actions.closeGuestbook}><Ink d={CROSS} /></button>
      <h2><Ink d={PENCIL} /><span>방명록</span></h2>
      <form onSubmit={submit}><fieldset className="gform" disabled>
        <input value={name} maxLength={NAME_MAX} placeholder="이름 (비우면 익명)" aria-label="이름" onChange={e => setName(e.target.value)} />
        <div className="gnote"><textarea value={text} maxLength={TEXT_MAX} rows={4} placeholder={'한마디 남겨 주세요 \u263a\ufe0e'} aria-label="내용" style={{ backgroundColor: color }} onChange={e => setText(e.target.value)} /></div>
        <div className="grow">
          {NOTE_COLORS.map((c, i) => <button key={c} type="button" className={'gcol' + (c === color ? ' sel' : '')} style={{ background: c }} aria-label={`색 ${i + 1}`} aria-pressed={c === color} onClick={() => setColor(c)} />)}
          <span className="gcount">{text.length}/{TEXT_MAX}</span>
          <button className="gsend" disabled={!text.trim()}>붙이기<Ink d={SPARKS} /></button>
        </div>
      </fieldset></form>
      <p className="gfoot"><Ink d={INFO} /><span>방명록은 준비 중이에요. 곧 글을 남길 수 있어요.</span><Ink d={SPRIG} /></p>
    </aside>
  )
}
