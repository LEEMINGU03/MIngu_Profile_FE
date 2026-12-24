import { createStore } from '../lib/store'

// Guestbook on the desk. SAMPLE: what a visitor writes is kept in this browser only (localStorage).
// With a backend: load the list from GET /guestbook and send new notes with POST /guestbook here.
export type GuestNote = { id: string; name: string; text: string; color: string; at?: number; hidden?: boolean } // at: when it was written · hidden: taken off the board by the admin
export const NOTE_COLORS = ['#ffe27a', '#ffb3c7', '#a9dcff', '#bdf0b4']
export const NAME_MAX = 10, TEXT_MAX = 50
export const BOARD_SLOTS = 6 // notes that fit on the clipboard; the newest are shown

const samples: GuestNote[] = [
  { id: 'sample-1', name: '샘플', text: '방문자가 남긴 글이 이렇게 보여요', color: NOTE_COLORS[0] },
  { id: 'sample-2', name: '샘플', text: '색은 네 가지 중에 골라요', color: NOTE_COLORS[2] },
  { id: 'sample-3', name: '샘플', text: '새 글은 맨 앞에 붙어요', color: NOTE_COLORS[1] },
]
const KEY = 'guestbook-sample'

// Saved as { notes }. Older visits saved a plain array of the visitor's own notes, without the samples.
function load(): GuestNote[] {
  let saved: { notes: GuestNote[] } | GuestNote[] | null = null
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null') } catch { /* unreadable: samples only */ }
  if (saved && !Array.isArray(saved)) return saved.notes
  return [...(saved || []).map((n, i) => ({ ...n, id: `old-${i}` })), ...samples]
}

export const guestbook = createStore({ notes: load() })
// a change made in another tab (site ↔ admin) shows up here right away
addEventListener('storage', e => { if (e.key === KEY || e.key === null) guestbook.set({ notes: load() }) })

function change(notes: GuestNote[]) {
  guestbook.set({ notes })
  try { localStorage.setItem(KEY, JSON.stringify({ notes })) } catch { /* private mode: keep it for this visit only */ }
}
export const addGuestNote = (note: Pick<GuestNote, 'name' | 'text' | 'color'>) =>
  change([{ ...note, id: Date.now().toString(36), at: Date.now() }, ...guestbook.get().notes])

// admin
export const hideGuestNotes = (ids: string[], hidden: boolean) => change(guestbook.get().notes.map(n => ids.includes(n.id) ? { ...n, hidden } : n))
export const removeGuestNotes = (ids: string[]) => change(guestbook.get().notes.filter(n => !ids.includes(n.id)))
