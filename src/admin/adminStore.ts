// draft: what is being edited · live: what was last published (null = never published)
export type Entry<T> = { draft: T; live: T | null }
export type Status = 'live' | 'changed' | 'draft'

export const statusOf = (e: Entry<unknown>): Status =>
  !e.live ? 'draft' : JSON.stringify(e.live) === JSON.stringify(e.draft) ? 'live' : 'changed'
