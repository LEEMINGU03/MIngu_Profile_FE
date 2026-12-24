import { useEffect, useRef, useState } from 'react'
import { askMingu, AiError, type Turn } from '../../ai/minguAi'

type Ln = { id: number; t: string; c: 'me' | 'ai' | 'd' | 'a' }
let nextId = 1

// AI chat in a terminal look: every line typed is a question for mingu-ai.
export function Terminal() {
  const [lines, setLines] = useState<Ln[]>([])
  const [input, setInput] = useState('')
  const hist = useRef<string[]>([]), hi = useRef(-1)
  const ai = useRef<{ turns: Turn[]; busy: boolean }>({ turns: [], busy: false })
  const box = useRef<HTMLDivElement>(null), inp = useRef<HTMLInputElement>(null)

  const out = (t: string, c: Ln['c']) => { const id = nextId++; setLines(l => [...l, { id, t, c }]); return id }
  const update = (id: number, t: string, c?: Ln['c']) => setLines(l => l.map(x => x.id === id ? { ...x, t, c: c ?? x.c } : x))
  useEffect(() => { box.current?.scrollTo({ top: 1e6 }) }, [lines])
  useEffect(() => { setTimeout(() => inp.current?.focus({ preventScroll: true }), 50) }, [])

  async function askAI(q: string) {
    if (ai.current.busy) { out('mingu-ai가 아직 답하는 중이에요. 잠시만요.', 'd'); return }
    ai.current.busy = true
    const id = out('● 생각 중', 'ai'); let dots = 0, got = false
    const spin = setInterval(() => { if (!got) update(id, '● 생각 중' + '.'.repeat(++dots % 4)) }, 350)
    try {
      const t = await askMingu(q, ai.current.turns, text => { got = true; update(id, '● ' + text) })
      const ans = t || '답을 만들지 못했어요. 다시 물어봐 주세요.'
      update(id, '● ' + ans); ai.current.turns.push([q, ans])
    } catch (e) {
      const code = e instanceof AiError ? e.code : 'failed'
      update(id, code === 'unavailable' ? '● 지금은 AI를 쓸 수 없어요.'
        : code === 'rate_limited' ? '● 요청이 많아서 잠시 쉬는 중이에요. 조금 뒤에 다시 물어봐 주세요.'
        : '● 답하는 중에 문제가 생겼어요. 다시 물어봐 주세요.', 'a')
    } finally { clearInterval(spin); ai.current.busy = false }
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    e.stopPropagation()
    if (e.nativeEvent.isComposing) return
    if (e.key === 'Enter') {
      e.preventDefault(); const q = input.trim(); if (!q) return
      setInput(''); hist.current.push(q); hi.current = -1
      out('> ' + q, 'me'); askAI(q)
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); const H = hist.current; if (!H.length) return
      hi.current = e.key === 'ArrowUp' ? (hi.current < 0 ? H.length - 1 : Math.max(0, hi.current - 1)) : (hi.current < 0 ? -1 : hi.current + 1)
      if (hi.current >= H.length) hi.current = -1; setInput(hi.current < 0 ? '' : H[hi.current])
    }
  }

  return (
    <div className="term" onClick={() => inp.current?.focus({ preventScroll: true })}>
      <div className="log" ref={box}>
        <div className="sp">
          <img src={import.meta.env.BASE_URL + 'avatar.png'} alt="이민구 픽셀 아바타" />
          <div className="d"><b>mingu-ai</b> v1.0</div>
        </div>
        <div className="tip-l">민구에 대해 무엇이든 물어보세요</div>
        {lines.map(l => <div key={l.id} className={'l ' + l.c}>{l.t}</div>)}
      </div>
      <label><span>&gt; </span><input ref={inp} value={input} onChange={e => setInput(e.target.value)} onKeyDown={onKey} placeholder={'Try "자리있어는 어떤 서비스야?"'} autoComplete="off" autoCapitalize="off" spellCheck={false} aria-label="질문 입력" /></label>
      <div className="st"><b>▸▸ portfolio mode on</b> · ↑↓ 이전 입력</div>
    </div>
  )
}
