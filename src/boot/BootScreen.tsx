import { useEffect, useRef, useState } from 'react'
import { bootServices } from '../content/profile'
import { onMark, totalMs, RESOURCE_COUNT, type Mark } from '../lib/progress'
import { actions } from '../lib/store'

// BIOS-style boot screen: prints the visitor's real device info, the real loading
// steps with sizes and timings, then the developer's profile as Linux services.
function hostInfo(): [string, string][] {
  let gpu = 'unknown'
  try {
    const c = document.createElement('canvas').getContext('webgl')
    const e = c?.getExtension('WEBGL_debug_renderer_info')
    if (c) gpu = String((e ? c.getParameter(e.UNMASKED_RENDERER_WEBGL) : c.getParameter(c.RENDERER)) || 'unknown')
    c?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch { /* some browsers hide this */ }
  gpu = gpu.replace(/\s*\(0x[0-9a-f]+\)/gi, ''); if (gpu.length > 58) gpu = gpu.slice(0, 57) + '…'
  let tz = 'unknown'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone } catch { /* ignore */ }
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string } }
  const dpr = window.devicePixelRatio || 1
  return [
    ['CPU', nav.hardwareConcurrency ? `${nav.hardwareConcurrency} logical cores` : 'unknown'],
    ['Memory', nav.deviceMemory ? `≥ ${nav.deviceMemory} GB` : 'unknown'],
    ['GPU', gpu],
    ['Display', `${window.screen.width}x${window.screen.height} @${dpr.toFixed(dpr % 1 ? 1 : 0)}x`],
    ['Locale', `${nav.language || 'unknown'} · ${tz}`],
    ['Network', nav.connection?.effectiveType || 'unknown'],
  ]
}
const fmtMs = (ms: number) => (ms < 1 ? '<1 ms' : Math.round(ms) + ' ms')
const today = () => { const d = new Date(); const p = (n: number) => String(n).padStart(2, '0'); return `Boot: ${p(d.getMonth() + 1)}/${p(d.getDate())}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}` }

type Line = { kind: 'text' | 'host' | 'gap' | 'svc' | 'ok'; a?: string; b?: string; c?: 'ok' | 'wait' }

export function BootScreen({ gone }: { gone: boolean }) {
  const [lines, setLines] = useState<Line[]>([{ kind: 'text', a: 'SRV-PORTFOLIO  R1  2022-2026 Edition' }, { kind: 'gap' }])
  const [res, setRes] = useState<{ m: Mark; d: string }[]>([])
  const [phase, setPhase] = useState(0) // 0 host info, 1 resources, 2 services, 3 ready
  const [tail, setTail] = useState<Line[]>([])
  const queue = useRef<Mark[]>([])
  const box = useRef<HTMLDivElement>(null)
  const startBtn = useRef<HTMLButtonElement>(null)

  useEffect(() => onMark(m => queue.current.push(m)), [])
  useEffect(() => {
    const host = hostInfo(); let hi = 0, shown = 0; const svcs = [...bootServices]; let p = 0
    const iv = setInterval(() => {
      if (p === 0) { const [k, v] = host[hi++]; setLines(l => [...l, { kind: 'host', a: k, b: v }]); if (hi === host.length) { p = 1; setPhase(1) } return }
      if (p === 1) {
        const m = queue.current.shift(); if (!m) return; shown++
        const d = typeof m.detail === 'function' ? m.detail() : m.detail
        setRes(r => [...r, { m, d }])
        if (shown === RESOURCE_COUNT) { p = 2; setPhase(2) } return
      }
      if (p === 2) {
        const s = svcs.shift(); if (s) { setTail(t => [...t, { kind: 'svc', a: s[1], b: s[2], c: s[0] }]); return }
        p = 3; setTail(t => [...t, { kind: 'gap' }, { kind: 'ok', a: 'srv-portfolio' }]); setPhase(3); clearInterval(iv)
      }
    }, 95)
    return () => clearInterval(iv)
  }, [])
  useEffect(() => { box.current?.scrollTo({ top: 1e6 }) }, [lines, res, tail])
  useEffect(() => {
    if (phase !== 3) return
    startBtn.current?.focus({ preventScroll: true })
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); actions.enter() } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [phase])

  return (
    <div className={'boot' + (gone ? ' gone' : '')} ref={box} role="status" aria-live="polite">
      <div className="hd"><b>mingu.cloud{'\n'}Lee Mingu</b><span>Released: 03/01/2003{'\n'}MKBIOS (C)2003-2026 srv-portfolio{'\n'}<span className="dm">{today()}</span></span></div>
      {lines.map((l, i) => l.kind === 'gap' ? <div key={i} className="gap" /> : <div key={i}>{l.kind === 'host' ? `${l.a!.padEnd(8)}: ${l.b}` : l.a}</div>)}
      {phase >= 1 && <>
        <div className="gap" />
        <div>LOADING RESOURCES ({res.length}/{RESOURCE_COUNT}).</div>
        <div className="gap" style={{ height: 10 }} />
        {res.slice(-8).map(({ m, d }) => <div key={m.name} className="it"><i>Loaded {m.name}</i><u>{d}</u>... {fmtMs(m.ms)}</div>)}
        {phase >= 2 && <div className="dm it">{RESOURCE_COUNT} resources in {fmtMs(totalMs())}</div>}
      </>}
      {phase >= 2 && <div className="gap" />}
      {tail.map((l, i) => l.kind === 'gap' ? <div key={i} className="gap" />
        : l.kind === 'ok' ? <div key={i}><span className="ok">[  OK  ]</span> Reached target <b>{l.a}</b>.</div>
        : <div key={i}>{l.c === 'ok' ? <span className="ok">[  OK  ]</span> : <span className="wt">[ WAIT ]</span>} {l.a}  <span className="dm">— {l.b}</span></div>)}
      <div className="go"><button ref={startBtn} className={'start' + (phase === 3 ? ' on' : '')} onClick={() => actions.enter()}>▶ START</button><span>Enter ↵</span></div>
    </div>
  )
}
