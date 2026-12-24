import { useSyncExternalStore } from 'react'

// Tiny global store (no extra library). React components read it with useApp(),
// the 3D render loop reads it with app.get() every frame.
export type Mode = 'load' | 'intro' | 'overview' | 'guestbook' | 'console'
type State = { mode: Mode; failed: boolean; hint: boolean; powerT: number }

export function createStore<T extends object>(init: T) {
  let state = init
  const subs = new Set<() => void>()
  return {
    get: () => state,
    set(patch: Partial<T>) { state = { ...state, ...patch }; subs.forEach(f => f()) },
    subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  }
}

export const app = createStore<State>({ mode: 'load', failed: false, hint: false, powerT: -1 })
export const useApp = <K,>(sel: (s: State) => K) => useSyncExternalStore(app.subscribe, () => sel(app.get()))

export const tip = createStore<{ text: string; sub: string; x: number; y: number } | { text: '' }>({ text: '' })
export const useTip = () => useSyncExternalStore(tip.subscribe, tip.get)

export const actions = {
  enter() {
    app.set({ mode: 'intro', powerT: performance.now() })
    setTimeout(() => { app.set({ mode: 'overview', hint: true }); setTimeout(() => app.set({ hint: false }), 7000) }, 1800)
  },
  openGuestbook() { app.set({ mode: 'guestbook', hint: false }) },
  closeGuestbook() { app.set({ mode: 'overview' }) },
  enterConsole() { app.set({ mode: 'console', hint: false }); tip.set({ text: '' }) },
  leaveConsole() { app.set({ mode: 'overview' }) },
}
