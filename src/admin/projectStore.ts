import type { Project } from '../content/profile'
import { createEntryStore } from './entryStore'
import { adminApi } from './session'

const entries = createEntryStore<Project>('/admin/projects')
export const useProjects = entries.use

export const projectStore = {
  ...entries,
  move(i: number, d: number) {
    const { store, enqueue } = entries, items = [...store.get().items!];
    [items[i], items[i + d]] = [items[i + d], items[i]]
    store.set({ items })
    return enqueue('order', () => adminApi('PUT', '/admin/projects/order', { ids: store.get().items!.map(e => e.draft.id) }))
  },
}
