// Lets apps (e.g. the file explorer's sidebar) open other windows.
export type AppKey = 'about' | 'projects' | 'study' | 'terminal' | 'credits'
export const APPS: Record<AppKey, { t: string; w: number; h: number }> = {
  about: { t: 'About Me', w: 900, h: 580 },
  projects: { t: 'Projects', w: 780, h: 500 },
  study: { t: 'Study Notes', w: 900, h: 580 },
  terminal: { t: 'AI Chat', w: 700, h: 470 },
  credits: { t: 'Credits', w: 480, h: 300 },
}
export const PINNED: AppKey[] = ['about', 'projects', 'study', 'terminal']
export const desktopApi = { open: (_k: AppKey) => {} }
export const coarse = typeof window !== 'undefined' && window.matchMedia('(pointer:coarse)').matches

// Where a window first opens on a desktop of vw×vh (virtual px): centred above the taskbar.
// At 1100 wide, app widths up to 900 leave the desktop icons (left 94px) and the window's right edge visible.
// The console screen's far-away painting (scene/screenPreview.ts) uses this too, so the zoom-in lines up.
export function winRect(k: AppKey, vw: number, vh: number) {
  const a = APPS[k], h = Math.min(a.h, vh - 90), w = Math.min(a.w, vw - 40)
  return { x: (vw - w) / 2, y: Math.max(8, (vh - 48 - h) / 2), w, h }
}
