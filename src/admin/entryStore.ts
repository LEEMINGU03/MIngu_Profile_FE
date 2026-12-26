import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import type { Entry } from './adminStore'
import { adminApi, ApiError } from './session'

// A list of drafts kept on the server at `path` (e.g. /admin/projects).
// Typing changes `draft` here at once and is sent after a 1 second pause.
// saves: only items with something the server does not have yet.
// held: not sent because `canSave` said the draft is still being typed.
export type Save = { state: 'waiting' | 'saving' | 'held' } | { state: 'failed'; message: string }

export function errorText(e: unknown) {
  if (!(e instanceof ApiError)) return '서버에 연결하지 못했어요.'
  if (e.errors.length) return e.errors.map(x => x.message).join(' ')
  if (e.status === 401) return '로그인 시간이 끝났어요.'
  if (e.status === 404) return '이미 삭제된 항목이에요.'
  return '서버에 문제가 생겼어요.'
}

type Options<T> = { canSave?: (draft: T) => boolean; idOf?: (draft: T) => string; fetchAll?: () => Promise<Entry<T>[]> }

export function createEntryStore<T>(path: string, {
  canSave = () => true, idOf = d => (d as { id: string }).id, fetchAll = () => adminApi<Entry<T>[]>('GET', path),
}: Options<T> = {}) {
  type State = { items: Entry<T>[] | null; loadError: string; saves: Record<string, Save> }
  const EMPTY: State = { items: null, loadError: '', saves: {} }
  const store = createStore<State>(EMPTY)

  const find = (id: string) => store.get().items?.find(e => idOf(e.draft) === id)
  const replace = (id: string, entry: Entry<T>) => store.set({ items: store.get().items!.map(e => idOf(e.draft) === id ? entry : e) })
  function setSave(id: string, save?: Save) {
    const { [id]: _, ...saves } = store.get().saves
    store.set({ saves: save ? { ...saves, [id]: save } : saves })
  }

  // Requests for one item run one at a time, so a slow save can never land after a later publish.
  const queues = new Map<string, Promise<unknown>>()
  function enqueue<R>(key: string, job: () => Promise<R>): Promise<R> {
    const p = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(job)
    queues.set(key, p)
    return p
  }

  // Takes the server's answer, but keeps anything typed since the request was sent. Returns whether nothing was.
  function accept(id: string, sent: T, e: Entry<T>) {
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
    if (!e || !store.get().saves[id] || !canSave(e.draft)) return
    setSave(id, { state: 'saving' })
    try {
      if (accept(id, e.draft, await adminApi<Entry<T>>('PUT', `${path}/${id}`, e.draft))) setSave(id)
    } catch (x) {
      setSave(id, { state: 'failed', message: errorText(x) })
      throw x
    }
  }

  function edit(id: string, draft: T) {
    replace(id, { ...find(id)!, draft })
    clearTimeout(timers.get(id))
    if (!canSave(draft)) return setSave(id, { state: 'held' })
    setSave(id, { state: 'waiting' })
    timers.set(id, window.setTimeout(() => save(id).catch(() => {}), 1000)) // a failure is shown from `saves`
  }
  const save = (id: string) => enqueue(id, () => send(id))
  const hasUnsaved = () => Object.keys(store.get().saves).length > 0
  addEventListener('beforeunload', e => { if (hasUnsaved()) e.preventDefault() })

  return {
    store, enqueue, edit, save, hasUnsaved,
    use: () => useSyncExternalStore(store.subscribe, store.get),
    // Resolves once every pending save has succeeded or failed.
    saveAll: () => Promise.allSettled(Object.keys(store.get().saves).map(save)),
    async load() {
      store.set({ loadError: '' })
      try {
        const items = await fetchAll()
        const { saves } = store.get()
        store.set({ items: items.map(e => saves[idOf(e.draft)] ? { ...e, draft: find(idOf(e.draft))!.draft } : e) })
      } catch (e) { store.set({ loadError: errorText(e) }) }
    },
    async create() {
      const e = await adminApi<Entry<T>>('POST', path)
      store.set({ items: [e, ...store.get().items!] })
      return idOf(e.draft)
    },
    publish: (id: string) => enqueue(id, async () => {
      await send(id)
      const { draft } = find(id)!
      accept(id, draft, await adminApi<Entry<T>>('POST', `${path}/${id}/publish`))
    }),
    unpublish: (id: string) => enqueue(id, async () => {
      const { live } = await adminApi<Entry<T>>('DELETE', `${path}/${id}/publish`)
      replace(id, { ...find(id)!, live })
    }),
    revert(id: string) {
      edit(id, find(id)!.live!)
      return save(id)
    },
    remove: (id: string) => enqueue(id, async () => {
      await adminApi('DELETE', `${path}/${id}`)
      store.set({ items: store.get().items!.filter(e => idOf(e.draft) !== id) })
      setSave(id)
    }),
    clear() { store.set(EMPTY) },
  }
}
