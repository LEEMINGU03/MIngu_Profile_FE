import { useEffect, useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import { projects, notes, noteCategories, profile, activities, certs, skills, aboutText, type Project, type Note, type NoteCategory } from './profile'

// Where the desktop apps get their lists.
// Now: the static data in profile.ts.
// With a backend: set VITE_API_URL (e.g. https://api.mingu.cloud) and serve these as JSON in the same shapes:
//   GET /projects         → Project[]
//   GET /notes            → Note[]
//   GET /note-categories  → NoteCategory[]
//   GET /profile          → ProfileDoc
// If a request fails or takes longer than 5 seconds, the static data is used instead.
const API = import.meta.env.VITE_API_URL as string | undefined

async function get<T>(path: string, fallback: T): Promise<T> {
  if (!API) return fallback
  try {
    const res = await fetch(API + path, { signal: AbortSignal.timeout(5000) })
    if (!res.ok) throw new Error(String(res.status))
    return await res.json() as T
  } catch {
    return fallback
  }
}

export const loadProjects = () => get<Project[]>('/projects', projects)
export const loadNotes = () => get<Note[]>('/notes', notes)
export const loadNoteCategories = () => get<NoteCategory[]>('/note-categories', noteCategories)

// The owner's profile, shared by every screen that shows it. Asked for once, by the first screen that needs it.
export type ProfileDoc = {
  profile: typeof profile
  text: string // the right side of About Me, see `aboutText`
}
export const siteProfile = createStore<ProfileDoc>({ profile, text: aboutText({ school: profile.school, certs, skills, activities }) })
export async function loadProfile() {
  const d = await get<ProfileDoc>('/profile', siteProfile.get())
  siteProfile.set({ ...d, profile: { ...d.profile, blogImage: d.profile.blogImage || profile.blogImage } })
}
let asked = false
export function useProfile() {
  useEffect(() => { if (!asked) { asked = true; loadProfile() } }, [])
  return useSyncExternalStore(siteProfile.subscribe, siteProfile.get)
}

// card image: relative paths are files in public/, absolute URLs (DB / storage) are used as-is
export const cardSrc = (url: string) => /^(https?:)?\/\//.test(url) || url.startsWith('/') ? url : import.meta.env.BASE_URL + url
