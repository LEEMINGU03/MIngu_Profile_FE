import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { profile as site, type Note, type Project, type ProjectCard } from '../content/profile'
import { cardSrc } from '../content/api'
import { guestbook, hideGuestNotes, removeGuestNotes, BOARD_SLOTS } from '../content/guestbook'
import { Body } from '../desktop/apps/Study'
import { About } from '../desktop/apps/About'
import { Intro, Pocket } from '../desktop/apps/Explorer'
import { admin, statusOf, useAdmin, type Entry, type ProfileDoc, type Status } from './adminStore'
import { errorText, type Save } from './entryStore'
import { isDate, noteStore, useNotes } from './noteStore'
import { projectStore, useProjects } from './projectStore'
import { useSession } from './session'
import { LogoutButton } from './Login'

const STATUS: Record<Status, string> = { live: '게시됨', changed: '수정됨', draft: '임시저장' }
const MENU = [['notes', '공부 기록'], ['projects', '프로젝트'], ['profile', '프로필'], ['guestbook', '방명록']] as const

// Pages live in the hash: #/notes, #/notes/<id>, #/projects, #/projects/<id>, #/profile, #/guestbook
const read = () => location.hash.replace(/^#\/?/, '').split('/')
const go = (path: string) => { location.hash = '/' + path }
function useRoute() {
  const [r, setR] = useState(read)
  useEffect(() => { const f = () => { setR(read()); scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
}

export function Admin() {
  const s = useAdmin()
  const notes = useNotes(), projects = useProjects()
  const { status } = useSession()
  // also after logging in again: send what could not be saved while the session was gone
  useEffect(() => { if (status === 'in') for (const x of [noteStore, projectStore]) x.saveAll().then(x.load) }, [status])
  const guest = useSyncExternalStore(guestbook.subscribe, guestbook.get).notes
  const [page = '', id] = useRoute()
  const cur = MENU.some(m => m[0] === page) ? page : 'notes'
  const note = cur === 'notes' ? notes.items?.find(e => e.draft.id === id) : undefined
  const project = cur === 'projects' ? projects.items?.find(e => e.draft.id === id) : undefined
  const counts = { notes: notes.items?.length, projects: projects.items?.length, guestbook: guest.length }
  const left = (save?: Save) => save?.state === 'failed' || save?.state === 'held'
  const unsaved = [
    ...(notes.items || []).filter(e => left(notes.saves[e.draft.id]) && e !== note).map(e => ({ href: '#/notes/' + e.draft.id, name: e.draft.title })),
    ...(projects.items || []).filter(e => left(projects.saves[e.draft.id]) && e !== project).map(e => ({ href: '#/projects/' + e.draft.id, name: e.draft.name })),
  ]
  const list = cur === 'notes' ? { ...notes, title: '공부 기록', load: noteStore.load } : cur === 'projects' ? { ...projects, title: '프로젝트', load: projectStore.load } : undefined
  return (
    <div className="ad">
      <aside className="ad-side">
        <a className="ad-logo" href="#/notes"><img src={cardSrc(site.blogImage)} alt="" />mingu.cloud 관리자</a>
        <nav aria-label="관리 메뉴">
          {MENU.map(([k, label]) => <a key={k} href={'#/' + k} aria-current={cur === k ? 'page' : undefined}>{label}{k !== 'profile' && <small>{counts[k]}</small>}</a>)}
        </nav>
        <a className="ad-site" href="./" target="_blank" rel="noreferrer">공개 화면 열기 ↗</a>
        <LogoutButton />
      </aside>
      <div className="ad-page">
        {!list && <p className="ad-notice">{cur === 'guestbook'
          ? '지금은 샘플과 이 브라우저에서 쓴 글만 보여요. 여기서 바꾸면 이 브라우저의 책상에만 반영되고, 다른 방문자에게는 그대로예요.'
          : '지금은 화면만 있는 상태예요. 저장과 게시는 이 브라우저에만 남고, 공개 화면은 바뀌지 않아요.'}</p>}
        {unsaved.length > 0 && <p className="ad-notice err" role="alert">저장하지 못한 내용이 있어요: {unsaved.map(x => <a key={x.href} href={x.href}>{x.name || '제목 없음'}</a>)}</p>}
        {s.saveFailed && <p className="ad-notice err" role="alert">브라우저 저장 공간에 저장하지 못했어요. 새로고침하면 방금 고친 내용이 사라져요.</p>}
        {note ? <NoteEditor key={id} e={note} save={notes.saves[id]} cats={[...new Set(notes.items!.map(n => n.draft.category || '').filter(Boolean))]} />
          : project ? <ProjectEditor key={id} e={project} save={projects.saves[id]} />
          : list && !list.items ? <main><header className="ad-head"><h1>{list.title}</h1></header>
            {list.loadError ? <p className="ad-empty ad-none" role="alert">{list.title} 목록을 불러오지 못했어요. {list.loadError} <button className="ad-btn" onClick={list.load}>다시 시도</button></p> : <p className="ad-empty ad-none">불러오는 중이에요.</p>}</main>
          : cur === 'profile' ? <ProfileEditor e={s.profile} projects={(projects.items || []).flatMap(x => x.live || [])} />
          : cur === 'guestbook' ? <Guests />
          : <List key={cur} k={cur as 'notes' | 'projects'} />}
      </div>
    </div>
  )
}

const Badge = ({ s }: { s: Status }) => <span className={'ad-badge ' + s}>{STATUS[s]}</span>

/* ---------- list ---------- */
function List({ k }: { k: 'notes' | 'projects' }) {
  const notes = useNotes().items || [], projects = useProjects().items || []
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [q, setQ] = useState('')
  const [st, setSt] = useState<Status | 'all'>('all')
  const isNotes = k === 'notes'
  const all = isNotes
    ? [...notes].sort((a, b) => b.draft.date.localeCompare(a.draft.date)).map(e => ({ id: e.draft.id, name: e.draft.title, a: e.draft.category || '미분류', b: e.draft.date.replace(/-/g, '.'), s: statusOf(e) }))
    : projects.map(e => ({ id: e.draft.id, name: e.draft.name, a: e.draft.status, b: '', s: statusOf(e) }))
  const word = q.trim().toLowerCase()
  const shown = all.filter(x => (st === 'all' || x.s === st) && (!word || (x.name + ' ' + x.a).toLowerCase().includes(word)))
  const create = async () => {
    setBusy(true); setError('')
    try { go(`${k}/${await (isNotes ? noteStore : projectStore).create()}`) } catch (e) { setError((isNotes ? '새 글을' : '새 프로젝트를') + ' 만들지 못했어요. ' + errorText(e)) }
    setBusy(false)
  }
  const move = async (i: number, d: number) => {
    setError('')
    try { await projectStore.move(i, d) } catch { setError('순서를 바꾸지 못해서 목록을 다시 불러왔어요.'); projectStore.load() }
  }
  return (
    <main>
      <header className="ad-head"><h1>{isNotes ? '공부 기록' : '프로젝트'}</h1><button className="ad-btn pri" disabled={busy} onClick={create}>{isNotes ? '새 글 쓰기' : '새 프로젝트'}</button></header>
      {error && <p className="ad-notice err" role="alert">{error}</p>}
      <div className="ad-tools">
        <div className="ad-tabs" role="group" aria-label="상태로 거르기">
          {(['all', 'live', 'changed', 'draft'] as const).map(x => (
            <button key={x} aria-pressed={st === x} onClick={() => setSt(x)}>{x === 'all' ? '전체' : STATUS[x]} <small>{x === 'all' ? all.length : all.filter(i => i.s === x).length}</small></button>))}
        </div>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={isNotes ? '제목이나 카테고리 검색' : '이름이나 상태 검색'} aria-label="검색" />
      </div>
      <ul className="ad-list">
        {shown.map(x => (
          <li key={x.id}>
            <a href={`#/${k}/${x.id}`}><b>{x.name || '제목 없음'}</b><span>{x.a}</span><time>{x.b}</time><Badge s={x.s} /></a>
            {!isNotes && shown.length === all.length && <Mover i={all.indexOf(x)} n={all.length} move={d => move(all.indexOf(x), d)} name={x.name} />}
          </li>))}
        {!shown.length && <li className="ad-empty">{all.length ? '조건에 맞는 항목이 없어요.' : '아직 아무것도 없어요. 오른쪽 위 버튼으로 시작해 보세요.'}</li>}
      </ul>
    </main>
  )
}

function Mover({ i, n, move, name }: { i: number; n: number; move: (d: number) => void; name: string }) {
  return <span className="ad-move">
    <button disabled={i === 0} onClick={() => move(-1)} aria-label={`${name || i + 1} 위로`}>↑</button>
    <button disabled={i === n - 1} onClick={() => move(1)} aria-label={`${name || i + 1} 아래로`}>↓</button>
  </span>
}

/* ---------- guestbook ---------- */
function Guests() {
  const { notes } = useSyncExternalStore(guestbook.subscribe, guestbook.get)
  const [show, setShow] = useState<'all' | 'on' | 'off'>('all')
  const visible = notes.filter(n => !n.hidden), board = visible.slice(0, BOARD_SLOTS)
  const tabs = [['all', '전체', notes], ['on', '공개', visible], ['off', '숨김', notes.filter(n => n.hidden)]] as const
  const shown = tabs.find(t => t[0] === show)![2]
  // only notes on screen count as picked, so a bulk action never touches one hidden by the tab
  const [sel, setSel] = useState<string[]>([])
  const picked = shown.filter(n => sel.includes(n.id)), ids = picked.map(n => n.id)
  const all = shown.length > 0 && picked.length === shown.length
  const hide = (hidden: boolean) => { hideGuestNotes(ids, hidden); setSel([]) }
  return (
    <main>
      <header className="ad-head"><h1>방명록</h1></header>
      <div className="ad-tools">
        <div className="ad-tabs" role="group" aria-label="상태로 거르기">
          {tabs.map(([k, label, l]) => <button key={k} aria-pressed={show === k} onClick={() => { setShow(k); setSel([]) }}>{label} <small>{l.length}</small></button>)}
        </div>
        <small>공개한 글 중 최신 {BOARD_SLOTS}개가 책상에 붙어요.</small>
      </div>
      {shown.length > 0 && <div className="ad-bulk" role="group" aria-label="선택한 글 관리">
        <label><input type="checkbox" checked={all} ref={el => { if (el) el.indeterminate = !all && picked.length > 0 }} onChange={() => setSel(all ? [] : shown.map(n => n.id))} />전체 선택</label>
        <span aria-live="polite">{picked.length ? `${picked.length}개 선택` : '여러 글을 골라 한 번에 관리할 수 있어요.'}</span>
        {picked.length > 0 && <div>
          {picked.some(n => !n.hidden) && <button className="ad-btn" onClick={() => hide(true)}>숨기기</button>}
          {picked.some(n => n.hidden) && <button className="ad-btn" onClick={() => hide(false)}>다시 공개</button>}
          <Confirm label="삭제" ask={`${picked.length}개를 삭제하면 되살릴 수 없어요.`} onYes={() => { removeGuestNotes(ids); setSel([]) }} />
        </div>}
      </div>}
      <ul className="ad-notes">
        {shown.map(n => (
          <li key={n.id} className={(n.hidden ? 'off' : '') + (sel.includes(n.id) ? ' sel' : '')}>
            <label className="ad-paper" style={{ background: n.color }}>
              <input type="checkbox" checked={sel.includes(n.id)} onChange={() => setSel(sel.includes(n.id) ? sel.filter(x => x !== n.id) : [...sel, n.id])} />
              <span>{n.text}</span><b>- {n.name}</b></label>
            <div className="ad-meta"><small>{n.at ? new Date(n.at).toLocaleDateString('ko-KR') : '날짜 없음'}</small>
              <span className={'ad-badge ' + (n.hidden ? 'draft' : board.includes(n) ? 'live' : 'changed')}>{n.hidden ? '숨김' : board.includes(n) ? '책상에 붙음' : '공개, 자리 없음'}</span></div>
            <div className="ad-do">
              <button className="ad-btn" onClick={() => hideGuestNotes([n.id], !n.hidden)}>{n.hidden ? '다시 공개' : '숨기기'}</button>
              <Confirm label="삭제" ask="되살릴 수 없어요." onYes={() => removeGuestNotes([n.id])} />
            </div>
          </li>))}
      </ul>
      {!shown.length && <p className="ad-empty ad-none">{show === 'off' ? '숨긴 글이 없어요.' : '방명록에 글이 없어요.'}</p>}
    </main>
  )
}

/* ---------- editor parts ---------- */
// Asks once more in place before doing something that can't be undone.
function Confirm({ label, ask, onYes }: { label: string; ask: string; onYes: () => void }) {
  const [on, setOn] = useState(false)
  if (!on) return <button className="ad-btn txt" onClick={() => setOn(true)}>{label}</button>
  return <span className="ad-ask" role="alert">{ask}<button className="ad-btn" autoFocus onClick={() => setOn(false)}>취소</button><button className="ad-btn bad" onClick={() => { setOn(false); onYes() }}>{label}</button></span>
}

// What the top bar's buttons do. Notes and projects talk to the server, so these can take time and fail.
type Act = () => void | Promise<void>
type Acts = { publish: Act; revert: Act; unpublish?: Act; remove?: Act }
const localActs = <T,>(e: Entry<T>, set: (e: Entry<T>) => void): Acts => ({
  publish: () => set({ draft: e.draft, live: e.draft }), revert: () => set({ ...e, draft: e.live! }),
})

// Top bar + form + preview. Every change is saved as a draft; only 게시 updates `live`.
// save: what is not on the server yet · onSave: only for data kept on the server
function Shell<T>({ e, title, back, acts, save, onSave, missing, form, preview }: {
  e: Entry<T>; title: string; back?: string; acts: Acts; save?: Save; onSave?: () => Promise<void>; missing?: string; form: ReactNode; preview: ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (label: string, act: Act) => {
    setBusy(true); setError('')
    try { await act() } catch (x) { setError(`${label}하지 못했어요. ${errorText(x)}`) }
    setBusy(false)
  }
  const [view, setView] = useState<'edit' | 'preview'>('edit')
  const st = statusOf(e)
  return (
    <main>
      <header className="ad-bar">
        {back && <a className="ad-back" href={'#/' + back}>← 목록</a>}
        <h1>{title}</h1><Badge s={st} />
        <div className="ad-acts">
          {st === 'changed' && <Confirm label="되돌리기" ask="게시된 내용으로 되돌릴까요?" onYes={() => run('되돌리기를 ', acts.revert)} />}
          {acts.unpublish && e.live && <button className="ad-btn txt" disabled={busy} onClick={() => run('게시를 취소', acts.unpublish!)}>게시 취소</button>}
          {acts.remove && <Confirm label="삭제" ask="삭제하면 되살릴 수 없어요." onYes={() => run('삭제', acts.remove!)} />}
          <button className="ad-btn pri" disabled={busy || st === 'live' || !!missing} onClick={() => run('게시', acts.publish)}>{st === 'changed' ? '수정 내용 게시' : st === 'live' ? '게시됨' : '게시'}</button>
        </div>
        {error && <p className="ad-hint err" role="alert">{error}</p>}
        {save?.state === 'failed' && <p className="ad-hint err" role="alert">저장하지 못했어요. {save.message} 쓰던 내용은 이 화면에 남아 있어요. <button className="ad-btn" onClick={() => onSave!().catch(() => {})}>다시 저장</button></p>}
        <p className="ad-hint">{onSave && save?.state !== 'failed' && <span role="status">{save?.state === 'held' ? '아직 저장하지 않았어요' : save ? '저장하는 중' : '저장됨'} · </span>}{missing || (st === 'live' ? '게시된 내용과 같아요.' : '고친 내용은 자동으로 임시저장돼요.')}</p>
      </header>
      <div className="ad-tabs ad-view" role="group" aria-label="보기">
        <button aria-pressed={view === 'edit'} onClick={() => setView('edit')}>편집</button><button aria-pressed={view === 'preview'} onClick={() => setView('preview')}>미리보기</button>
      </div>
      <div className={'ad-split ' + view}>
        <div className="ad-form">{form}</div>
        <section className="ad-prev" aria-label="미리보기"><h2>미리보기</h2>{preview}</section>
      </div>
    </main>
  )
}

function Field({ label, value, onChange, hint, ...rest }: { label: string; value: string; onChange: (v: string) => void; hint?: string; placeholder?: string; type?: string; list?: string; big?: boolean }) {
  const { big, ...attrs } = rest
  return <label className={'ad-field' + (big ? ' big' : '')}><span>{label}</span><input {...attrs} value={value} onChange={e => onChange(e.target.value)} />{hint && <small>{hint}</small>}</label>
}

// Editable table: each row is a list of strings, one per column.
type Col = { label: string; placeholder?: string; type?: string }
function Rows({ title, hint, cols, rows, set, max = 99 }: { title: string; hint?: string; cols: Col[]; rows: string[][]; set: (r: string[][]) => void; max?: number }) {
  const swap = (i: number, d: number) => { const r = [...rows]; [r[i], r[i + d]] = [r[i + d], r[i]]; set(r) }
  return (
    <fieldset className="ad-rows">
      <legend>{title}</legend>
      {hint && <small>{hint}</small>}
      {rows.map((row, i) => (
        <div className="ad-row" key={i}>
          {cols.map((c, j) => <input key={j} type={c.type} className={c.type} value={row[j]} placeholder={c.placeholder || c.label} aria-label={`${title} ${i + 1} ${c.label}`}
            onChange={e => set(rows.map((r, n) => n === i ? r.map((v, m) => m === j ? e.target.value : v) : r))} />)}
          <Mover i={i} n={rows.length} move={d => swap(i, d)} name={`${title} ${i + 1}`} />
          <button className="ad-x" aria-label={`${title} ${i + 1} 빼기`} onClick={() => set(rows.filter((_, n) => n !== i))}>×</button>
        </div>))}
      {rows.length < max && <button className="ad-btn" onClick={() => set([...rows, cols.map(c => c.type === 'color' ? '#2f7bf0' : '')])}>추가</button>}
    </fieldset>
  )
}

// Body text with buttons for the site's own markup (listed next to `Note` in content/profile.ts).
type Mark = [string, string, string, string?] // label, before, sample text, after
const MARKS: Mark[] = [
  ['소제목', '## ', '소제목'], ['굵게', '**', '굵은 글자', '**'], ['목록', '- ', '항목'], ['핵심 요약', '! ', '핵심 내용'], ['인용', '> ', '인용구'],
  ['표', '| ', '제목 | 제목 |\n| 내용 | 내용', ' |'], ['코드', '```\n', '코드', '\n```'], ['사진', '![사진 설명](', 'projects/a.png', ')'], ['구분선', '---', ''],
]
// About Me's right side (listed next to `aboutText` in content/profile.ts)
const ABOUT_MARKS: Mark[] = [
  ['섹션 제목', '## ', 'CERTIFICATION'], ['항목', '- ', '준비 중 | 자격증 이름'], ['아이콘', '![Java](', 'skills/java.svg', ')'], ['굵게', '**', '굵은 글자', '**'],
  ['오른쪽 칸 시작', '---', ''], ['프로젝트 목록', '[프로젝트 목록]', ''],
]
function BodyField({ value, onChange, label: title = '본문', marks = MARKS, hint }: { value: string; onChange: (v: string) => void; label?: string; marks?: Mark[]; hint?: string }) {
  const ta = useRef<HTMLTextAreaElement>(null)
  const insert = ([label, before, sample, after = '']: Mark) => {
    const t = ta.current!, picked = value.slice(t.selectionStart, t.selectionEnd)
    let from = t.selectionStart, head = value.slice(0, from), tail = value.slice(t.selectionEnd)
    let text = picked || sample
    if (label !== '굵게') { // block marks need their own line
      if (head && !head.endsWith('\n')) head += '\n'
      if (tail && !tail.startsWith('\n')) tail = '\n' + tail
      if (['목록', '핵심 요약', '인용', '항목'].includes(label)) text = text.split('\n').join('\n' + before)
      if (!sample) text = picked && '\n' + picked
    }
    from = head.length + before.length
    onChange(head + before + text + after + tail)
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(from, from + text.length) })
  }
  return (
    <div className="ad-body">
      <label htmlFor="ad-body">{title}</label>
      <div className="ad-marks" role="toolbar" aria-label="본문 서식">{marks.map(m => <button key={m[0]} onClick={() => insert(m)}>{m[0]}</button>)}</div>
      <textarea id="ad-body" ref={ta} value={value} onChange={e => onChange(e.target.value)} placeholder="내용을 적어 보세요" />
      {hint && <small>{hint}</small>}
    </div>
  )
}

/* ---------- editors ---------- */
function NoteEditor({ e, save, cats }: { e: Entry<Note>; save?: Save; cats: string[] }) {
  const n = e.draft
  const up = (p: Partial<Note>) => noteStore.edit(n.id, { ...n, ...p })
  // Saved without outer spaces. Keep them on screen, or a save after "정보 " would eat the space while typing "정보 처리".
  const [typed, setTyped] = useState('')
  const category = n.category || ''
  return <Shell e={e} title={n.title || '새 글'} back="notes" save={save} onSave={() => noteStore.save(n.id)} missing={!isDate(n.date) ? '날짜를 2026-12 또는 2026-12-24처럼 적으면 저장돼요.' : !n.title.trim() ? '제목을 적으면 게시할 수 있어요.' : !n.date ? '날짜를 적으면 게시할 수 있어요.' : undefined}
    acts={{
      publish: () => noteStore.publish(n.id), revert: () => noteStore.revert(n.id), unpublish: () => noteStore.unpublish(n.id),
      remove: async () => { await noteStore.remove(n.id); go('notes') },
    }}
    form={<>
      <Field big label="제목" value={n.title} onChange={title => up({ title })} placeholder="제목을 적어 주세요" />
      <div className="ad-cols">
        <Field label="카테고리" list="ad-cats" value={typed.trim() === category ? typed : category} onChange={v => { setTyped(v); up({ category: v.trim() || undefined }) }} placeholder="비우면 미분류" />
        <datalist id="ad-cats">{cats.map(c => <option key={c} value={c} />)}</datalist>
        <Field label="날짜" value={n.date} onChange={date => up({ date })} placeholder="2026-12-24" hint="연-월-일로 쓰면 달력에 표시돼요" />
        <Field label="표시할 기간 (선택)" value={n.period || ''} onChange={v => up({ period: v || undefined })} placeholder="2026 2학기" hint="적으면 글 안에서 날짜 대신 보여요" />
        <Field label="진행 상태 (선택)" value={n.status || ''} onChange={v => up({ status: v || undefined })} placeholder="수강, 준비 중" />
      </div>
      <Field label="표지 이미지 주소 (선택)" value={n.imageUrl || ''} onChange={v => up({ imageUrl: v || undefined })} placeholder="notes/a.jpg 또는 https://..." />
      <BodyField value={n.body} onChange={body => up({ body })} />
    </>}
    preview={<article className="bl-post">
      <header>
        <small className="bl-pcat">{n.category?.trim() || '미분류'}</small>
        <h2>{n.title || '제목 없음'}</h2>
        <div className="bl-by"><img src={cardSrc(site.blogImage)} alt="" /><b>{site.nameKo}</b><span>{n.period || n.date.replace(/-/g, '.')}{n.status ? ` · ${n.status}` : ''}</span></div>
      </header>
      <div className="bl-body">{n.imageUrl && <figure><img src={cardSrc(n.imageUrl)} alt="" /></figure>}<Body text={n.body} /></div>
    </article>} />
}

function ProjectEditor({ e, save }: { e: Entry<Project>; save?: Save }) {
  const p = e.draft
  const up = (x: Partial<Project>) => projectStore.edit(p.id, { ...p, ...x })
  const toCard = ([imageUrl, label, color]: string[]): ProjectCard => imageUrl ? { imageUrl, ...(label && { label }) } : { label, color }
  return <Shell e={e} title={p.name || '새 프로젝트'} back="projects" save={save} onSave={() => projectStore.save(p.id)} missing={p.name.trim() ? undefined : '이름을 적으면 게시할 수 있어요.'}
    acts={{
      publish: () => projectStore.publish(p.id), revert: () => projectStore.revert(p.id), unpublish: () => projectStore.unpublish(p.id),
      remove: async () => { await projectStore.remove(p.id); go('projects') },
    }}
    form={<>
      <Field big label="이름" value={p.name} onChange={name => up({ name })} placeholder="프로젝트 이름" />
      <Field label="진행 상태" value={p.status} onChange={status => up({ status })} placeholder="기획 중, 운영 중" />
      <Field label="한 줄 소개" value={p.desc} onChange={desc => up({ desc })} />
      <Rows title="정보" hint="GitHub 링크는 표 대신 GitHub 버튼으로 보여요." cols={[{ label: '항목' }, { label: '내용' }, { label: '링크', placeholder: '링크 (선택)' }]}
        rows={p.rows.map(r => [r[0], r[1], r[2] || ''])} set={r => up({ rows: r.map(([a, b, c]) => c ? [a, b, c] : [a, b]) })} />
      <Rows title="카드" hint="폴더에서 보이는 카드예요. 최대 3장이고, 이미지가 없으면 글자와 색으로 보여요." max={3} cols={[{ label: '이미지 주소', placeholder: '이미지 주소 (선택)' }, { label: '글자' }, { label: '색', type: 'color' }]}
        rows={(p.cards || []).map(c => [c.imageUrl || '', c.label || '', c.color || '#7a8089'])} set={r => up({ cards: r.map(toCard) })} />
      <BodyField value={p.body || ''} onChange={v => up({ body: v || undefined })} />
    </>}
    preview={<><div className="ad-pocket"><Pocket p={p} /></div><Intro p={{ ...p, name: p.name || '이름 없음' }} /></>} />
}

function ProfileEditor({ e, projects }: { e: Entry<ProfileDoc>; projects: Project[] }) {
  const d = e.draft, me = d.profile
  const up = (p: Partial<ProfileDoc>) => admin.setProfile({ ...e, draft: { ...d, ...p } })
  const f = (k: 'nameKo' | 'nameEn' | 'role' | 'school' | 'interest' | 'github' | 'email' | 'blogImage', label: string, placeholder?: string) =>
    <Field label={label} value={me[k]} placeholder={placeholder} onChange={v => up({ profile: { ...me, [k]: v } })} />
  return <Shell e={e} title="프로필" acts={localActs(e, admin.setProfile)} missing={me.nameKo.trim() ? undefined : '이름을 적으면 게시할 수 있어요.'}
    form={<>
      <h2 className="ad-sub">왼쪽 프로필</h2>
      <div className="ad-cols">{f('nameKo', '이름')}{f('nameEn', '영문 이름')}{f('github', 'GitHub 아이디')}{f('email', '이메일', '아직 없어요')}</div>
      {f('role', '직무')}
      <label className="ad-field"><span>소개</span><textarea rows={3} value={me.intro.join('\n')} onChange={x => up({ profile: { ...me, intro: x.target.value.split('\n') } })} /></label>
      <h2 className="ad-sub">오른쪽 내용</h2>
      <BodyField label="학력, 자격증, 기술, 활동" marks={ABOUT_MARKS} value={d.text} onChange={text => up({ text })}
        hint="항목은 '- 라벨 | 내용'으로 적어요. --- 아래에 적은 내용은 오른쪽 칸에 보여요. [프로젝트 목록]에는 게시한 프로젝트가 자동으로 들어가요." />
      <h2 className="ad-sub">다른 화면에 쓰는 정보</h2>
      <div className="ad-cols">{f('school', '학교')}{f('interest', '관심 분야')}
        {f('blogImage', '공부 기록 프로필 사진 주소')}</div>
    </>}
    preview={<div className="ad-about"><About profile={me} text={d.text} projects={projects} /></div>} />
}
