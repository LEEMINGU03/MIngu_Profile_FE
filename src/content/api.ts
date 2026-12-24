import { projects, notes, noteCategories, type Project, type Note, type NoteCategory } from './profile'

// Where the desktop apps get their lists.
// Now: the static data in profile.ts.
// With a backend: set VITE_API_URL (e.g. https://api.mingu.cloud) and serve these as JSON in the same shapes:
//   GET /projects         → Project[]
//   GET /notes            → Note[]
//   GET /note-categories  → NoteCategory[]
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

// card image: relative paths are files in public/, absolute URLs (DB / storage) are used as-is
export const cardSrc = (url: string) => /^(https?:)?\/\//.test(url) || url.startsWith('/') ? url : import.meta.env.BASE_URL + url
