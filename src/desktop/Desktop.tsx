import { useEffect, useRef, useState, type ReactNode } from 'react'
import { actions, app, useApp } from '../lib/store'
import { reg, DESKTOP_VW } from '../scene/registry'
import { Icon, Line } from './icons'
import { APPS, PINNED, desktopApi, coarse, winRect, type AppKey } from './desktopApi'
import { About } from './apps/About'
import { Explorer } from './apps/Explorer'
import { Study } from './apps/Study'
import { Terminal } from './apps/Terminal'
import { credits } from '../content/profile'
import { useProfile } from '../content/api'
import { mark } from '../lib/progress'

type Win = { k: AppKey; x: number; y: number; w: number; h: number; z: number; min: boolean; max: boolean }

const body = (k: AppKey): ReactNode =>
  k === 'about' ? <About /> : k === 'projects' ? <Explorer /> : k === 'study' ? <Study /> : k === 'terminal' ? <Terminal /> : <div className="pad"><p className="note">{credits.inspiration} Built with React Three Fiber.</p></div>

// A Windows-11-style desktop drawn over the monitor screen.
// The outer element is positioned/scaled every frame by the camera rig; React never changes its className.
export function Desktop() {
  const { profile } = useProfile()
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [wins, setWins] = useState<Win[]>([])
  const [start, setStart] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<AppKey | null>(null)
  const [now, setNow] = useState(new Date())
  const z = useRef(10)
  const mode = useApp(s => s.mode)

  useEffect(() => { reg.desktopEl = outer.current; mark('desktop.os', `${Object.keys(APPS).length} apps`); mark('terminal', 'mingu-ai ready'); return () => { reg.desktopEl = null } }, [])
  useEffect(() => { const iv = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(iv) }, [])
  // first visit: open the profile
  useEffect(() => { if (mode === 'console' && !wins.length) open('about'); if (mode !== 'console') setStart(false) }, [mode])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key !== 'Escape' || app.get().mode !== 'console') return; if (start) setStart(false); else actions.leaveConsole() }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [start])

  const vsize = () => { const el = inner.current; return { vw: el?.offsetWidth || DESKTOP_VW, vh: el?.offsetHeight || (reg.screen ? DESKTOP_VW * reg.screen.H / reg.screen.W : 690) } }
  function open(k: AppKey) {
    setStart(false)
    setWins(ws => {
      const ex = ws.find(w => w.k === k)
      if (ex) return ws.map(w => w.k === k ? { ...w, min: false, z: ++z.current } : w)
      const { vw, vh } = vsize()
      return [...ws, { k, ...winRect(k, vw, vh), z: ++z.current, min: false, max: false }]
    })
  }
  const close = (k: AppKey) => setWins(ws => ws.filter(w => w.k !== k))
  const patch = (k: AppKey, p: Partial<Win>) => setWins(ws => ws.map(w => w.k === k ? { ...w, ...p } : w))
  desktopApi.open = open

  const visible = wins.filter(w => !w.min)
  const top = visible.length ? visible.reduce((a, b) => (a.z > b.z ? a : b)).k : null
  const focus = (k: AppKey) => { if (k !== top) patch(k, { z: ++z.current }) }

  function drag(e: React.PointerEvent, w: Win, kind: 'move' | 'size') {
    if ((e.target as HTMLElement).closest('button') || outer.current?.classList.contains('full')) return
    e.preventDefault(); focus(w.k)
    const s = reg.desktopScale || 1, sx = e.clientX, sy = e.clientY, st = { ...w }, el = e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    const { vw, vh } = vsize()
    const mv = (ev: PointerEvent) => {
      const dx = (ev.clientX - sx) / s, dy = (ev.clientY - sy) / s
      if (kind === 'move') patch(w.k, { max: false, x: Math.min(vw - 80, Math.max(-st.w + 100, st.x + dx)), y: Math.min(vh - 90, Math.max(0, st.y + dy)) })
      else patch(w.k, { w: Math.max(360, st.w + dx), h: Math.max(220, st.h + dy) })
    }
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up) }
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up)
  }

  const taskKeys = [...PINNED, ...wins.map(w => w.k).filter(k => !PINNED.includes(k))]
  const pad = (n: number) => String(n).padStart(2, '0')
  const startList = (Object.keys(APPS) as AppKey[]).filter(k => APPS[k].t.toLowerCase().includes(q.toLowerCase()) || k.includes(q.toLowerCase()))

  return (
    <div className="os" ref={outer} role="application" aria-label="모니터 화면 데스크톱">
      <div className="osv" ref={inner} onClick={e => { const t = e.target as HTMLElement; if (start && !t.closest('.startm') && !t.closest('[data-start]')) setStart(false); if (!t.closest('.dicon') && !t.closest('.win')) setSel(null) }}>
        <div className="desk">{PINNED.map(k => (
          <button key={k} className={'dicon' + (sel === k ? ' sel' : '')} onClick={e => { setSel(k); if (coarse || e.detail === 0) open(k) }} onDoubleClick={() => open(k)}>
            <Icon k={k} size={42} /><span>{APPS[k].t}</span></button>))}</div>

        <div className="wins">{wins.map(w => (
          <div key={w.k} className={'win' + (w.k === top ? ' focus' : '') + (w.max ? ' max' : '')} onPointerDown={() => focus(w.k)}
            style={{ left: w.x, top: w.y, width: w.w, height: w.h, zIndex: w.z, display: w.min ? 'none' : 'flex' }}>
            <div className="tb" onPointerDown={e => drag(e, w, 'move')} onDoubleClick={e => { if (!(e.target as HTMLElement).closest('button')) patch(w.k, { max: !w.max }) }}>
              <Icon k={w.k} size={16} /><b>{APPS[w.k].t}</b>
              <button aria-label="최소화" onClick={() => patch(w.k, { min: true })}>{Line.min}</button>
              <button aria-label="최대화" onClick={() => patch(w.k, { max: !w.max })}>{Line.max}</button>
              <button className="x" aria-label="닫기" onClick={() => close(w.k)}>{Line.close}</button>
            </div>
            <div className="app">{body(w.k)}</div>
            <div className="grip" onPointerDown={e => drag(e, w, 'size')} />
          </div>))}</div>

        <div className={'startm' + (start ? ' on' : '')} role="dialog" aria-label="시작 메뉴">
          <div className="srch">{Line.search}<input placeholder="앱 검색" value={q} aria-label="앱 검색" onChange={e => setQ(e.target.value)}
            onKeyDown={e => { e.stopPropagation(); if (e.key === 'Enter' && startList[0]) open(startList[0]); if (e.key === 'Escape') setStart(false) }} /></div>
          <h4>고정됨</h4>
          <div className="grid">{startList.length ? startList.map(k => <button key={k} onClick={() => open(k)}><Icon k={k} size={34} /><span>{APPS[k].t}</span></button>) : <p className="muted">검색 결과가 없어요</p>}</div>
          <div className="foot"><div className="me"><div className="av">{profile.nameKo.slice(1, 2) || profile.nameKo}</div>{profile.nameKo}</div><button title="나가기" aria-label="데스크톱 나가기" onClick={() => { setStart(false); actions.leaveConsole() }}>{Line.power}</button></div>
        </div>

        <div className="tbar">
          <div className="mid">
            <button className={'tbtn' + (start ? ' act' : '')} data-start aria-label="시작" onClick={() => { setQ(''); setStart(s => !s) }}><Icon k="start" size={26} /></button>
            {taskKeys.map(k => { const w = wins.find(x => x.k === k); return (
              <button key={k} className={'tbtn' + (w ? ' run' : '') + (k === top ? ' act' : '')} title={APPS[k].t} aria-label={APPS[k].t}
                onClick={() => { if (w && !w.min && k === top) patch(k, { min: true }); else open(k) }}><Icon k={k} size={26} /></button>) })}
          </div>
          <div className="tray">
            <div className="sys" title="네트워크 · 소리">{Line.wifi}{Line.vol}</div>
            <div className="clk">{pad(now.getHours())}:{pad(now.getMinutes())}<span className="dt">{now.getFullYear()}-{pad(now.getMonth() + 1)}-{pad(now.getDate())}</span></div>
            <button className="pw" title="나가기 (Esc)" aria-label="데스크톱 나가기" onClick={actions.leaveConsole}>{Line.power}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
