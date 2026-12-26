import type { Note } from '../content/profile'
import { createEntryStore } from './entryStore'

// Same rule as the server: empty, YYYY-MM or YYYY-MM-DD, and a date that exists.
export function isDate(s: string) {
  if (!s) return true
  if (!/^\d{4}-\d{2}(-\d{2})?$/.test(s)) return false
  const d = new Date(s.length === 7 ? s + '-01' : s)
  return !isNaN(+d) && d.toISOString().startsWith(s)
}

// A half-typed date (2026-1) is not sent until it is complete.
export const noteStore = createEntryStore<Note>('/admin/notes', { canSave: n => isDate(n.date) })
export const useNotes = noteStore.use
