import { useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import { profile, activities, certs, skills, notes, projects, aboutText, type Note, type Project } from '../content/profile'

// Admin data. SAMPLE: everything is kept in this browser only (localStorage), so the public site does not change.
// With a backend: replace load() and persist() with API calls (and put a login in front of this page).
export type ProfileDoc = {
  profile: typeof profile
  text: string // the right side of About Me, see `aboutText`
}
// draft: what is being edited · live: what was last published (null = never published)
export type Entry<T> = { draft: T; live: T | null }
type State = { notes: Entry<Note>[]; projects: Entry<Project>[]; profile: Entry<ProfileDoc>; saveFailed: boolean }
export type ListKey = 'notes' | 'projects'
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
  return { notes: notes.map(published), projects: projects.map(published), profile: published({ profile, text: aboutText({ school: profile.school, certs, skills, activities }) }), saveFailed: false }
}

const store = createStore<State>(load())
export const useAdmin = () => useSyncExternalStore(store.subscribe, store.get)

function persist(patch: Partial<State>) {
  const { saveFailed: _, ...data } = { ...store.get(), ...patch }
  let saveFailed = false
  try { localStorage.setItem(KEY, JSON.stringify(data)) } catch { saveFailed = true }
  store.set({ ...patch, saveFailed })
}

type Item = Note | Project
const listOf = (k: ListKey) => store.get()[k] as Entry<Item>[]
const setList = (k: ListKey, l: Entry<Item>[]) => persist({ [k]: l } as Partial<State>)

export const admin = {
  add(k: ListKey, item: Item) { setList(k, [{ draft: item, live: null }, ...listOf(k)]) },
  update(k: ListKey, id: string, f: (e: Entry<Item>) => Entry<Item>) { setList(k, listOf(k).map(e => e.draft.id === id ? f(e) : e)) },
  remove(k: ListKey, id: string) { setList(k, listOf(k).filter(e => e.draft.id !== id)) },
  move(k: ListKey, i: number, d: number) {
    const l = [...listOf(k)]; [l[i], l[i + d]] = [l[i + d], l[i]]; setList(k, l)
  },
  setProfile(e: Entry<ProfileDoc>) { persist({ profile: e }) },
}
