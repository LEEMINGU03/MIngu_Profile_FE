import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { noteStore } from './noteStore'
import { profileStore } from './profileStore'
import { projectStore } from './projectStore'
import { ApiError, checkSession, login, logout, retryCheck, useSession } from './session'

const stores = [noteStore, projectStore, profileStore]

// Shows the admin page only while logged in.
export function Gate({ children }: { children: ReactNode }) {
  const { status } = useSession()
  useEffect(() => {
    checkSession()
    // coming back to the tab is when a session is most likely to have ended
    const f = () => { if (!document.hidden) checkSession() }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [])
  if (status === 'checking') return null
  if (status === 'down') return (
    <main className="ad-down"><p role="alert">서버에 연결하지 못했어요.</p><button className="ad-btn" onClick={retryCheck}>다시 시도</button></main>
  )
  return <>{status !== 'out' && children}{status !== 'in' && <Login expired={status === 'expired'} />}</>
}

const message = (e: unknown) => {
  if (!(e instanceof ApiError)) return '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.'
  if (e.code === 'LOGIN_FAILED') return '아이디 또는 비밀번호가 맞지 않아요.'
  if (e.status === 429) return `여러 번 틀려서 잠시 막혔어요. ${Math.ceil(e.retryAfter / 60)}분 뒤에 다시 시도해 주세요.`
  return '로그인하지 못했어요. 잠시 후 다시 시도해 주세요.'
}

function Login({ expired }: { expired: boolean }) {
  const box = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { box.current!.showModal() }, []) // a modal also blocks the editor behind it
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget, data = new FormData(form)
    setBusy(true); setError('')
    try { await login(String(data.get('username')), String(data.get('password'))) } catch (x) {
      setError(message(x)); setBusy(false)
      const pw = form.elements.namedItem('password') as HTMLInputElement
      pw.value = ''; pw.focus()
    }
  }
  return (
    <dialog className="ad ad-login" ref={box} aria-labelledby="ad-login" onCancel={e => e.preventDefault()} onClose={() => box.current?.showModal()}>
      <form onSubmit={submit}>
        <h1 id="ad-login">{expired ? '다시 로그인해 주세요' : 'mingu.cloud 관리자'}</h1>
        {expired && <p>로그인 시간이 끝났어요. 쓰던 내용은 그대로 있어요.</p>}
        <label className="ad-field"><span>아이디</span><input name="username" autoComplete="username" autoFocus required /></label>
        <label className="ad-field"><span>비밀번호</span><input name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p className="ad-err" role="alert">{error}</p>}
        <button className="ad-btn pri" disabled={busy}>{busy ? '확인하는 중' : '로그인'}</button>
      </form>
    </dialog>
  )
}

export function LogoutButton() {
  const [failed, setFailed] = useState(false)
  const leave = async () => {
    setFailed(false)
    await Promise.all(stores.map(s => s.saveAll()))
    if (stores.some(s => s.hasUnsaved()) && !confirm('저장하지 못한 내용이 있어요. 로그아웃하면 그 내용은 사라져요. 로그아웃할까요?')) return
    try { await logout(); stores.forEach(s => s.clear()) } catch { setFailed(true) }
  }
  return <button className="ad-btn" onClick={leave}>{failed ? '로그아웃 실패, 다시 시도' : '로그아웃'}</button>
}
