import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import type { Project } from '../content/profile'
import type { Entry } from './adminStore'
import { adminApi, ApiError } from './session'

// Projects on the server. Typing changes `draft` here at once and is sent after a 1 second pause.
// saves: only projects with something the server does not have yet.
export type Save = { state: 'waiting' | 'saving' } | { state: 'failed'; message: string }
type State = { items: Entry<Project>[] | null; loadError: string; saves: Record<string, Save> }

const EMPTY: State = { items: null, loadError: '', saves: {} }
const store = createStore<State>(EMPTY)
export const useProjects = () => useSyncExternalStore(store.subscribe, store.get)

export function errorText(e: unknown) {
  if (!(e instanceof ApiError)) return '서버에 연결하지 못했어요.'
  if (e.errors.length) return e.errors.map(x => x.message).join(' ')
  if (e.status === 401) return '로그인 시간이 끝났어요.'
  if (e.status === 404) return '이미 삭제된 프로젝트예요.'
  return '서버에 문제가 생겼어요.'
}

const find = (id: string) => store.get().items?.find(e => e.draft.id === id)
const replace = (id: string, entry: Entry<Project>) => store.set({ items: store.get().items!.map(e => e.draft.id === id ? entry : e) })
function setSave(id: string, save?: Save) {
  const { [id]: _, ...saves } = store.get().saves
  store.set({ saves: save ? { ...saves, [id]: save } : saves })
}

// Requests for one project run one at a time, so a slow save can never land after a later publish.
const queues = new Map<string, Promise<unknown>>()
function enqueue<T>(key: string, job: () => Promise<T>): Promise<T> {
  const p = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(job)
  queues.set(key, p)
  return p
}

// Takes the server's answer, but keeps anything typed since the request was sent. Returns whether nothing was.
function accept(id: string, sent: Project, e: Entry<Project>) {
  const now = find(id)
  if (!now) return true
  const same = now.draft === sent
  replace(id, same ? e : { draft: now.draft, live: e.live })
  return same
}

const timers = new Map<string, number>()
async function send(id: string) {
  clearTimeout(timers.get(id))
  const e = find(id)
  if (!e || !store.get().saves[id]) return
  setSave(id, { state: 'saving' })
  try {
    if (accept(id, e.draft, await adminApi<Entry<Project>>('PUT', `/admin/projects/${id}`, e.draft))) setSave(id)
  } catch (x) {
    setSave(id, { state: 'failed', message: errorText(x) })
    throw x
  }
}

export async function loadProjects() {
  store.set({ loadError: '' })
  try {
    const items = await adminApi<Entry<Project>[]>('GET', '/admin/projects')
    const { saves } = store.get()
    store.set({ items: items.map(e => saves[e.draft.id] ? { ...e, draft: find(e.draft.id)!.draft } : e) })
  } catch (e) { store.set({ loadError: errorText(e) }) }
}

export const projectStore = {
  edit(id: string, draft: Project) {
    replace(id, { ...find(id)!, draft })
    setSave(id, { state: 'waiting' })
    clearTimeout(timers.get(id))
    timers.set(id, window.setTimeout(() => projectStore.save(id).catch(() => {}), 1000)) // a failure is shown from `saves`
  },
  save: (id: string) => enqueue(id, () => send(id)),
  // Resolves once every pending save has succeeded or failed.
  saveAll: () => Promise.allSettled(Object.keys(store.get().saves).map(projectStore.save)),
  hasUnsaved: () => Object.keys(store.get().saves).length > 0,

  async create() {
    const e = await adminApi<Entry<Project>>('POST', '/admin/projects')
    store.set({ items: [e, ...store.get().items!] })
    return e.draft.id
  },
  publish: (id: string) => enqueue(id, async () => {
    await send(id)
    const { draft } = find(id)!
    accept(id, draft, await adminApi<Entry<Project>>('POST', `/admin/projects/${id}/publish`))
  }),
  unpublish: (id: string) => enqueue(id, async () => {
    const { live } = await adminApi<Entry<Project>>('DELETE', `/admin/projects/${id}/publish`)
    replace(id, { ...find(id)!, live })
  }),
  revert(id: string) {
    projectStore.edit(id, find(id)!.live!)
    return projectStore.save(id)
  },
  remove: (id: string) => enqueue(id, async () => {
    await adminApi('DELETE', `/admin/projects/${id}`)
    store.set({ items: store.get().items!.filter(e => e.draft.id !== id) })
    setSave(id)
  }),
  move(i: number, d: number) {
    const items = [...store.get().items!];
    [items[i], items[i + d]] = [items[i + d], items[i]]
    store.set({ items })
    return enqueue('order', () => adminApi('PUT', '/admin/projects/order', { ids: store.get().items!.map(e => e.draft.id) }))
  },
  clear() { store.set(EMPTY) },
}

addEventListener('beforeunload', e => { if (projectStore.hasUnsaved()) e.preventDefault() })
