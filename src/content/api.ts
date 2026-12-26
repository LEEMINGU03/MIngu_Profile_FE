import { useEffect, useSyncExternalStore } from 'react'
import { createStore } from '../lib/store'
import { profile, activities, certs, skills, aboutText, type Project, type Note, type NoteCategory } from './profile'

// Where the desktop apps get their lists.
// VITE_API_URL (e.g. https://api.mingu.cloud) serves these as JSON:
//   GET /projects         → Project[]
//   GET /notes            → Note[]
//   GET /note-categories  → NoteCategory[]
//   GET /profile          → ProfileDoc
// Without VITE_API_URL, or if a request fails or takes longer than 5 seconds, the screen says it can't load the list.
// Only the profile has static data (profile.ts) to show instead.
const API = import.meta.env.VITE_API_URL as string | undefined

async function get<T>(path: string): Promise<T> {
  if (!API) throw new Error('VITE_API_URL is not set')
  const res = await fetch(API + path, { signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(String(res.status))
  return await res.json() as T
}

export const loadProjects = () => get<Project[]>('/projects')
export const loadNotes = () => get<Note[]>('/notes')
export const loadNoteCategories = () => get<NoteCategory[]>('/note-categories')

// The owner's profile, shared by every screen that shows it. Asked for once, by the first screen that needs it.
export type ProfileDoc = {
  profile: typeof profile
  text: string // the right side of About Me, see `aboutText`
}
const staticDoc: ProfileDoc = { profile, text: aboutText({ school: profile.school, certs, skills, activities }) }
// Blank until the first answer, so the static data is not shown for a moment and then replaced.
const blank: ProfileDoc = { profile: { nameKo: '', nameEn: '', role: '', school: '', intro: [], interest: '', github: '', blogImage: profile.blogImage, email: '' }, text: '' }
export const siteProfile = createStore<ProfileDoc>(blank)
export async function loadProfile() {
  const d = await get<ProfileDoc>('/profile').catch(() => siteProfile.get() === blank ? staticDoc : siteProfile.get())
  siteProfile.set({ ...d, profile: { ...d.profile, blogImage: d.profile.blogImage || profile.blogImage } })
}
let asked = false
export function useProfile() {
  useEffect(() => { if (!asked) { asked = true; loadProfile() } }, [])
  return useSyncExternalStore(siteProfile.subscribe, siteProfile.get)
}

// card image: relative paths are files in public/, absolute URLs (DB / storage) are used as-is
export const cardSrc = (url: string) => /^(https?:)?\/\//.test(url) || url.startsWith('/') ? url : import.meta.env.BASE_URL + url
