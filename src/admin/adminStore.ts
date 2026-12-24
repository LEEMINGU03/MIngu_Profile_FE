import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import { profile, activities, certs, skills, notes, aboutText, type Note } from '../content/profile'

// Notes and profile. SAMPLE: kept in this browser only (localStorage), so the public site does not change.
// Projects are already on the server: see projectStore.ts.
export type ProfileDoc = {
  profile: typeof profile
  text: string // the right side of About Me, see `aboutText`
}
// draft: what is being edited · live: what was last published (null = never published)
export type Entry<T> = { draft: T; live: T | null }
type State = { notes: Entry<Note>[]; profile: Entry<ProfileDoc>; saveFailed: boolean }
export type Status = 'live' | 'changed' | 'draft'

export const statusOf = (e: Entry<unknown>): Status =>
  !e.live ? 'draft' : JSON.stringify(e.live) === JSON.stringify(e.draft) ? 'live' : 'changed'

const KEY = 'admin-sample'
const published = <T,>(x: T): Entry<T> => ({ draft: x, live: x })

// Saved before `text` existed: build it from the old separate lists.
type OldDoc = ProfileDoc & { certs: typeof certs; skills: typeof skills; activities: typeof activities }
const upgrade = (d: ProfileDoc): ProfileDoc => typeof d.text === 'string' ? d : { profile: d.profile, text: aboutText({ ...(d as OldDoc), school: d.profile.school }) }

function load(): State {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved) {
      const s = JSON.parse(saved) as State
      return { ...s, profile: { draft: upgrade(s.profile.draft), live: s.profile.live && upgrade(s.profile.live) }, saveFailed: false }
    }
  } catch { /* unreadable: start from the site's content */ }
  return { notes: notes.map(published), profile: published({ profile, text: aboutText({ school: profile.school, certs, skills, activities }) }), saveFailed: false }
}

const store = createStore<State>(load())
export const useAdmin = () => useSyncExternalStore(store.subscribe, store.get)

function persist(patch: Partial<State>) {
  const { saveFailed: _, ...data } = { ...store.get(), ...patch }
  let saveFailed = false
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { saveFailed = true }
  store.set({ ...patch, saveFailed })
}

export const admin = {
  add(note: Note) { persist({ notes: [{ draft: note, live: null }, ...store.get().notes] }) },
  update(id: string, e: Entry<Note>) { persist({ notes: store.get().notes.map(n => n.draft.id === id ? e : n) }) },
  remove(id: string) { persist({ notes: store.get().notes.filter(e => e.draft.id !== id) }) },
  setProfile(e: Entry<ProfileDoc>) { persist({ profile: e }) },
}
