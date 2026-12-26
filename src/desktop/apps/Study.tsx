import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { Note, NoteCategory } from '../../content/profile'
import { loadNotes, loadNoteCategories, cardSrc, useProfile } from '../../content/api'
import { Line } from '../icons'

type Filter = { k: 'all' } | { k: 'cat'; v: string } | { k: 'day'; v: string }

const NONE = '미분류'
const catOf = (n: Note) => n.category?.trim() || NONE
const dot = (d: string) => d.replace(/-/g, '.') // '2026-12-13' → '2026.12.13'
const when = (n: Note) => n.period || dot(n.date)
const pad = (x: number) => String(x).padStart(2, '0')
const newestMonth = (list: Note[]) => ([...list].sort((a, b) => b.date.localeCompare(a.date))[0]?.date || new Date().toISOString()).slice(0, 7)

// Category order: `cats` first (if given), then the rest A→Z, '미분류' last.
function categoryList(list: Note[], cats: NoteCategory[]) {
  const order = cats.map(c => c.name), rank = (k: string) => k === NONE ? 2e9 : order.includes(k) ? order.indexOf(k) : 1e9
  return [...new Set(list.map(catOf))].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ko'))
}

// Cover colour when a note has no image: the category's colour, else one picked from the name.
const PALETTE = ['#2f7bf0', '#25b36b', '#f0a91e', '#7a5cff', '#e5534b', '#1d9bb5', '#5b6b82']
function coverColor(cat: string, cats: NoteCategory[]) {
  const c = cats.find(x => x.name === cat)?.color
  if (c) return c
  let h = 0; for (const ch of cat) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return PALETTE[h % PALETTE.length]
}

// **bold** inside a line
export const inline = (t: string) => t.split('**').map((x, i) => i % 2 ? <b key={i}>{x}</b> : x)
const cellsOf = (row: string) => row.replace(/^\||\|$/g, '').split('|').map(c => c.trim())

// Post body. The markup is listed next to `Note` in content/profile.ts.
// Neighbouring lines of the same kind (list, summary, quote, table) become one block.
export function Body({ text }: { text: string }) {
  const out: ReactNode[] = [], lines = text.split('\n')
  let i = 0
  const run = (mark: string) => { const r: string[] = []; while (i < lines.length && lines[i].trim().startsWith(mark)) r.push(lines[i++].trim().slice(mark.length)); return r }
  while (i < lines.length) {
    const t = lines[i].trim(), key = i
    const img = t.match(/^!\[(.*)\]\((.+)\)$/)
    if (t.startsWith('```')) {
      const code: string[] = []; i++
      while (i < lines.length && !lines[i].trim().startsWith('```')) code.push(lines[i++])
      i++; out.push(<pre key={key}><code>{code.join('\n')}</code></pre>)
    }
    else if (img) { i++; out.push(<figure key={key}><img src={cardSrc(img[2])} alt={img[1]} />{img[1] && <figcaption>{img[1]}</figcaption>}</figure>) }
    else if (t.startsWith('## ')) { i++; out.push(<h3 key={key}>{inline(t.slice(3))}</h3>) }
    else if (t === '---') { i++; out.push(<hr key={key} />) }
    else if (t.startsWith('- ')) out.push(<ul key={key}>{run('- ').map((x, n) => <li key={n}>{inline(x)}</li>)}</ul>)
    else if (t.startsWith('! ')) out.push(<ul key={key} className="sum">{run('! ').map((x, n) => <li key={n}>{inline(x)}</li>)}</ul>)
    else if (t.startsWith('> ')) out.push(<blockquote key={key}>{run('> ').map((x, n) => <p key={n}>{inline(x)}</p>)}</blockquote>)
    else if (t.startsWith('|')) {
      const [head, ...rows] = run('|').map(cellsOf)
      out.push(<table key={key}><thead><tr>{head.map((c, n) => <th key={n}>{inline(c)}</th>)}</tr></thead><tbody>{rows.map((r, m) => <tr key={m}>{r.map((c, n) => <td key={n}>{inline(c)}</td>)}</tr>)}</tbody></table>)
    }
    else { i++; if (t) out.push(<p key={key}>{inline(t)}</p>) }
  }
  return <>{out}</>
}

// Plain-text start of a post for the phone feed: no code, images, headings, tables or markup.
const excerpt = (body: string) => body.replace(/```[\s\S]*?(```|$)/g, '').split('\n').map(l => l.trim())
  .filter(l => l && l !== '---' && !/^(!\[|## |\|)/.test(l)).map(l => l.replace(/^[-!>] /, '').replace(/\*\*/g, '')).join(' ').slice(0, 160)

// Without a cover image: a colour tile, or on phones the first image in the post (.bl-phimg).
function Cover({ n, cats }: { n: Note; cats: NoteCategory[] }) {
  if (n.imageUrl) return <div className="bl-cover"><img src={cardSrc(n.imageUrl)} alt="" /></div>
  const img = n.body.match(/^\s*!\[.*\]\((.+)\)\s*$/m)?.[1]
  return <div className={'bl-cover auto' + (img ? ' has' : '')} style={{ background: coverColor(catOf(n), cats) }}>{img && <img className="bl-phimg" src={cardSrc(img)} alt="" loading="lazy" />}<b>{n.title}</b></div>
}

// Month calendar. Days with a note ('YYYY-MM-DD' dates) are links that filter to that day.
function Calendar({ month, setMonth, days, sel, pick }: { month: string; setMonth: (m: string) => void; days: Set<string>; sel?: string; pick: (d: string) => void }) {
  const [y, m] = month.split('-').map(Number)
  const shift = (d: number) => { const t = new Date(y, m - 1 + d, 1); setMonth(`${t.getFullYear()}-${pad(t.getMonth() + 1)}`) }
  const first = new Date(y, m - 1, 1).getDay(), count = new Date(y, m, 0).getDate()
  const cells = [...Array(first).fill(0), ...Array.from({ length: count }, (_, i) => i + 1)]
  return (
    <div className="bl-box bl-cal">
      <div className="bl-calh"><button onClick={() => shift(-1)} aria-label="이전 달">◀</button><b>{y}.{pad(m)}</b><button onClick={() => shift(1)} aria-label="다음 달">▶</button></div>
      <div className="bl-calg">
        {['일', '월', '화', '수', '목', '금', '토'].map(d => <span key={d} className="wd">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />
          const key = `${month}-${pad(d)}`
          return days.has(key)
            ? <button key={key} className={'has' + (sel === key ? ' on' : '')} onClick={() => pick(key)}>{d}</button>
            : <span key={key}>{d}</span>
        })}
      </div>
    </div>
  )
}

export function Study() {
  const { profile } = useProfile()
  const [list, setList] = useState<Note[]>([])
  const [cats, setCats] = useState<NoteCategory[]>([])
  const [state, setState] = useState<'loading' | 'failed' | 'ready'>('loading')
  const [filter, setFilter] = useState<Filter>({ k: 'all' })
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [month, setMonth] = useState(() => newestMonth(list))
  useEffect(() => {
    let alive = true
    Promise.all([loadNotes(), loadNoteCategories()]).then(([n, c]) => { if (alive) { setList(n); setCats(c); setMonth(newestMonth(n)); setState('ready') } }, () => { if (alive) setState('failed') })
    return () => { alive = false }
  }, [])

  const s = q.trim().toLowerCase()
  const shown = list
    .filter(n => filter.k === 'all' || (filter.k === 'cat' ? catOf(n) === filter.v : n.date === filter.v))
    .filter(n => !s || [n.title, n.body, catOf(n), n.status || ''].join(' ').toLowerCase().includes(s))
    .sort((a, b) => b.date.localeCompare(a.date))
  const title = filter.k === 'all' ? '전체보기' : filter.k === 'cat' ? filter.v : dot(filter.v)
  const go = (f: Filter) => { setFilter(f); setOpenId(null) }
  const open = list.find(x => x.id === openId)
  const others = open ? list.filter(n => n !== open && catOf(n) === catOf(open)).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5) : []
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => { root.current?.scrollTo(0, 0) }, [openId, filter])
  const isCat = (c: string) => filter.k === 'cat' && filter.v === c

  return (
    <div className="bl" ref={root}>
      <div className="bl-wrap">
        <div className="bl-box bl-head">
          <span><b>{title}</b> {shown.length}개의 글</span>
        </div>
        <aside className="bl-side">
          <div className="bl-box bl-prof">
            <img src={cardSrc(profile.blogImage)} alt="블로그 프로필 사진" />
            <b>{profile.nameKo}</b>
            <small>{profile.github}</small>
            <p>{profile.intro.join(' ')}</p>
          </div>
          <details className="bl-box bl-cat" open>
            <summary>category</summary>
            <button className={filter.k === 'all' ? 'on' : ''} onClick={() => go({ k: 'all' })}>전체보기 <small>({list.length})</small></button>
            {categoryList(list, cats).map(c => (
              <button key={c} className={isCat(c) ? 'on' : ''} onClick={() => go({ k: 'cat', v: c })}>
                {c} <small>({list.filter(n => catOf(n) === c).length})</small></button>))}
          </details>
          <Calendar month={month} setMonth={setMonth} days={new Set(list.map(n => n.date))} sel={filter.k === 'day' ? filter.v : undefined} pick={d => go({ k: 'day', v: d })} />
          <div className="bl-box"><div className="nt-srch">{Line.search}<input value={q} placeholder="기록 검색" aria-label="기록 검색" onChange={e => { setQ(e.target.value); setOpenId(null) }} onKeyDown={e => e.stopPropagation()} /></div></div>
        </aside>
        <main className="bl-main">
          {open ? (
            <article className="bl-box bl-post">
              <button className="bl-back" aria-label="목록으로" title="목록으로" onClick={() => setOpenId(null)}>{Line.back}</button>
              <header>
                <button className="bl-pcat" onClick={() => go({ k: 'cat', v: catOf(open) })}>{catOf(open)}</button>
                <h2>{open.title}</h2>
                <div className="bl-by">
                  <img src={cardSrc(profile.blogImage)} alt="" />
                  <b>{profile.nameKo}</b><span>{when(open)}{open.status ? ` · ${open.status}` : ''}</span>
                  {profile.github && <a href={`https://github.com/${profile.github}`} target="_blank" rel="noreferrer">GitHub</a>}
                </div>
              </header>
              <div className="bl-body">
                {open.imageUrl && <figure><img src={cardSrc(open.imageUrl)} alt="" /></figure>}
                <Body text={open.body} />
              </div>
              {others.length > 0 && <footer>
                <h4><b>{catOf(open)}</b> 카테고리의 다른 글</h4>
                {others.map(n => <button key={n.id} onClick={() => setOpenId(n.id)}><span>{n.title}</span><small>{when(n)}</small></button>)}
              </footer>}
            </article>
          ) : (<>
            <div className="bl-box bl-grid">
              {shown.map(n => (
                <button key={n.id} className="bl-card" onClick={() => setOpenId(n.id)}>
                  <Cover n={n} cats={cats} />
                  <span>{n.title}</span>
                  <div className="bl-ex">{excerpt(n.body)}</div>
                  <small>{dot(n.date)}</small>
                </button>))}
              {!shown.length && <p className="muted">{state === 'loading' ? '불러오는 중이에요' : state === 'failed' ? '지금은 기록을 불러올 수 없어요. 잠시 뒤에 다시 열어 주세요.' : s ? '검색 결과가 없어요' : '기록이 없어요'}</p>}
            </div>
          </>)}
        </main>
      </div>
    </div>
  )
}
