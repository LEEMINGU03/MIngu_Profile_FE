import { Fragment, type ReactNode } from 'react'
import { profile as siteProfile, activities, certs, skills, projects as siteProjects, aboutText } from '../../content/profile'
import { cardSrc } from '../../content/api'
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

const siteText = aboutText({ school: siteProfile.school, certs, skills, activities })

// The admin preview passes its own drafts; the site uses content/profile.ts.
export function About({ profile = siteProfile, text = siteText, projects = siteProjects }: { profile?: typeof siteProfile; text?: string; projects?: { status: string; name: string }[] }) {
  return (
    <div className="ab">
      <aside className="ab-side">
        <h3>PROFILE</h3>
        <img src={import.meta.env.BASE_URL + 'avatar.png'} alt="이민구 픽셀 아바타" />
        <h2>{profile.nameKo} / {profile.nameEn}</h2>
        <p className="sub">{profile.role}</p>
        <p>{profile.intro.join(' ')}</p>
        <p>GitHub. <a href={`https://github.com/${profile.github}`} target="_blank" rel="noreferrer">{profile.github}</a></p>
        <p>Email. {profile.email || <span className="muted">이메일 주소를 넣어 주세요</span>}</p>
      </aside>
      <div className="ab-main">
        {text.split(/^\s*---\s*$/m).map((t, i) => <Column key={i} text={t} projects={projects.map(p => [p.status, p.name])} />)}
      </div>
    </div>
  )
}
