import { useProfile } from '../content/api'
import { useApp, useTip } from '../lib/store'
import { coarse } from '../desktop/desktopApi'

export function Hud() {
  const { profile } = useProfile()
  const mode = useApp(s => s.mode), hint = useApp(s => s.hint)
  return (<>
    <header className="hud" style={{ opacity: mode === 'console' || mode === 'guestbook' ? 0 : 1 }}>
      <div className="me"><b>{profile.nameKo}</b><span>{profile.role}</span></div>
    </header>
    <div className="hint" style={{ opacity: hint ? 1 : 0 }}>{coarse ? '드래그로 둘러보기 · 두 손가락으로 확대 · 모니터나 방명록을 탭' : '드래그로 둘러보기 · 스크롤로 확대 · 모니터나 방명록을 클릭'}</div>
  </>)
}

export function Tooltip() {
  const t = useTip()
  if (!t.text) return <div className="tip" />
  const { x, y, sub } = t as { text: string; sub: string; x: number; y: number }
  return <div className="tip on" style={{ left: Math.min(x + 16, window.innerWidth - 200), top: y + 14 }}><b>{t.text}</b>  {sub}</div>
}

// Shown when the 3D models can't be loaded (see ModelBoundary in Scene.tsx).
export function LoadError() {
  const on = useApp(s => s.failed)
  if (!on) return null
  return <div className="lerr" role="alert"><p>3D 화면을 불러오지 못했어요.</p><button onClick={() => location.reload()}>새로고침</button></div>
}
