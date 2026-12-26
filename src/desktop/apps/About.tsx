import { Fragment, useEffect, useState, type ReactNode } from 'react'
import { cardSrc, loadProjects, useProfile, type ProfileDoc } from '../../content/api'
import { inline } from './Study'

type Row = [string, string]
const Rows = ({ rows }: { rows: Row[] }) => <dl>{rows.map(([k, v], i) => <Fragment key={i}><dt>{k}</dt><dd>{inline(v)}</dd></Fragment>)}</dl>
const IMG = /^!\[(.*)\]\((.+)\)$/

// One column of the sheet. The markup is listed next to `aboutText` in content/profile.ts.
function Column({ text, projects }: { text: string; projects: Row[] }) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean)
  const secs: { t: string; body: ReactNode[] }[] = []
  let i = 0
  const run = (ok: (l: string) => boolean) => { const r: string[] = []; while (i < lines.length && ok(lines[i])) r.push(lines[i++]); return r }
  while (i < lines.length) {
    const l = lines[i], key = i
    if (l.startsWith('## ')) { i++; secs.push({ t: l.slice(3), body: [] }); continue }
    if (!secs.length) secs.push({ t: '', body: [] })
    const { body } = secs[secs.length - 1]
    if (l.startsWith('- ')) body.push(<Rows key={key} rows={run(x => x.startsWith('- ')).map((x): Row => {
      const t = x.slice(2), at = t.indexOf('|')
      return at < 0 ? ['', t] : [t.slice(0, at).trim(), t.slice(at + 1).trim()]
    })} />)
    else if (IMG.test(l)) body.push(<ul key={key} className="ab-skills">{run(x => IMG.test(x)).map((x, n) => { const [, name, src] = x.match(IMG)!; return <li key={n}><img src={cardSrc(src)} alt="" />{name}</li> })}</ul>)
    else if (l === '[프로젝트 목록]') { i++; body.push(<Rows key={key} rows={projects} />) }
    else { i++; body.push(<p key={key}>{inline(l)}</p>) }
  }
  return <div className="ab-col">{secs.map((s, n) => <section key={n}>{s.t && <h3>{s.t}</h3>}{s.body}</section>)}</div>
}

export function About() {
  const doc = useProfile()
  const [projects, setProjects] = useState<{ status: string; name: string }[]>([])
  useEffect(() => { let alive = true; loadProjects().then(l => { if (alive) setProjects(l) }, () => { if (alive) setProjects([{ status: '', name: '지금은 불러올 수 없어요' }]) }); return () => { alive = false } }, [])
  return <AboutSheet {...doc} projects={projects} />
}

// Also the admin preview, which passes its own drafts.
export function AboutSheet({ profile, text, projects }: ProfileDoc & { projects: { status: string; name: string }[] }) {
  return (
    <div className="ab">
      <aside className="ab-side">
        <h3>PROFILE</h3>
        <img src={import.meta.env.BASE_URL + 'avatar.png'} alt={`${profile.nameKo} 픽셀 아바타`} />
        <h2>{profile.nameKo}{profile.nameEn && ` / ${profile.nameEn}`}</h2>
        <p className="sub">{profile.role}</p>
        <p>{profile.intro.join(' ')}</p>
        {profile.github && <p>GitHub. <a href={`https://github.com/${profile.github}`} target="_blank" rel="noreferrer">{profile.github}</a></p>}
        {profile.email && <p>Email. {profile.email}</p>}
      </aside>
      <div className="ab-main">
        {text.split(/^\s*---\s*$/m).map((t, i) => <Column key={i} text={t} projects={projects.map(p => [p.status, p.name])} />)}
      </div>
    </div>
  )
}
