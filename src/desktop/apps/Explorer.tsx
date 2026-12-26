import { useEffect, useState } from 'react'
import type { Project } from '../../content/profile'
import { loadProjects, cardSrc, useProfile } from '../../content/api'
import { Icon, Line } from '../icons'
import { desktopApi, coarse } from '../desktopApi'
import { Body } from './Study'

// A frosted-glass pocket with up to three cards peeking out (images, or colour + label).
export function Pocket({ p }: { p: Project }) {
  const cards = (p.cards || []).slice(0, 3)
  return (
    <div className="pk">
      {cards.map((c, i) => (
        <div key={i} className={'pk-card c' + i} style={c.imageUrl ? undefined : { background: c.color || '#7a8089' }}>
          {c.imageUrl ? <img src={cardSrc(c.imageUrl)} alt="" loading="lazy" draggable={false} /> : <span>{c.label}</span>}
        </div>)).reverse()}
      <div className="pk-glass" />
    </div>
  )
}

// Project intro, laid out like a Study Notes post. A GitHub link in `rows` becomes the button instead of a table row.
export function Intro({ p }: { p: Project }) {
  const { profile } = useProfile()
  const repo = p.rows.find(r => r[2]?.startsWith('https://github.com/'))
  const cover = p.cards?.find(c => c.imageUrl)?.imageUrl
  return (
    <article className="bl-post">
      <header>
        <small className="bl-pcat">{p.status}</small>
        <h2>{p.name}</h2>
        <div className="bl-by">
          <img src={cardSrc(profile.blogImage)} alt="" /><b>{profile.nameKo}</b>
          {repo && <a href={repo[2]} target="_blank" rel="noreferrer">GitHub</a>}
        </div>
      </header>
      <div className="bl-body">
        {cover && <figure><img src={cardSrc(cover)} alt="" /></figure>}
        <p>{p.desc}</p>
        <table className="info"><tbody>{p.rows.filter(r => r !== repo).map(([k, v, href]) => <tr key={k}><td>{k}</td><td>{href ? <a href={href} target="_blank" rel="noreferrer">{v}</a> : v}</td></tr>)}</tbody></table>
        {p.body && <Body text={p.body} />}
      </div>
    </article>
  )
}

// File-explorer style project browser: pockets → double-click (tap on touch) opens a project.
export function Explorer() {
  const [projects, setProjects] = useState<Project[] | null>(null) // null: not loaded
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => { let alive = true; loadProjects().then(l => { if (alive) setProjects(l) }, () => { if (alive) setFailed(true) }); return () => { alive = false } }, [])
  const p = projects?.find(x => x.id === open)
  return (
    <div className="ex">
      <div className="ex-bar">
        <button aria-label="뒤로" disabled={!p} onClick={() => setOpen(null)}>{Line.back}</button>
        <button aria-label="위로" disabled={!p} onClick={() => setOpen(null)}>{Line.up}</button>
        <div className="ex-addr">내 PC  ›  Projects{p ? `  ›  ${p.name}` : ''}</div>
      </div>
      <div className="ex-main">
        <nav className="ex-nav">
          <button onClick={() => desktopApi.open('about')}><Icon k="about" size={18} />About Me</button>
          <button className="on" onClick={() => setOpen(null)}><Icon k="projects" size={18} />Projects</button>
          <button onClick={() => desktopApi.open('study')}><Icon k="study" size={18} />Study Notes</button>
        </nav>
        <div className="ex-view">
          {!projects ? <p className="muted">{failed ? '지금은 프로젝트를 불러올 수 없어요. 잠시 뒤에 다시 열어 주세요.' : '불러오는 중이에요'}</p> : !p ? (
            <div className="fgrid">{projects.map(x => (
              <button key={x.id} className={'fitem pkitem' + (sel === x.id ? ' sel' : '')}
                onClick={e => { setSel(x.id); if (coarse || e.detail === 0) setOpen(x.id) }} onDoubleClick={() => setOpen(x.id)}>
                <Pocket p={x} /><span>{x.name}</span><small>{x.status}</small>
              </button>))}</div>
          ) : (
            <Intro p={p} />
          )}
        </div>
      </div>
      <div className="ex-status">{p ? p.name : sel ? '1개 항목 선택' : projects ? `${projects.length}개 항목` : ''}</div>
    </div>
  )
}
