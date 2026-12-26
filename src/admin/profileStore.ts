import { loadProfile, type ProfileDoc } from '../content/api'
import type { Entry } from './adminStore'
import { createEntryStore } from './entryStore'
import { adminApi } from './session'

// There is one profile, so it is a list of one: '/admin' + '/profile'.
export const PROFILE = 'profile'
const entries = createEntryStore<ProfileDoc>('/admin', {
  idOf: () => PROFILE,
  fetchAll: async () => [await adminApi<Entry<ProfileDoc>>('GET', '/admin/profile')],
})
export const useProfileEntry = entries.use

export const profileStore = {
  ...entries,
  async publish() {
    await entries.publish(PROFILE)
    loadProfile() // the name and photo shown around the admin page
  },
}
