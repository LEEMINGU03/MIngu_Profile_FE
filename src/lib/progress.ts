// Real loading steps for the boot screen: each part of the scene calls mark()
// when it is actually ready, with a size/count and the time since the previous step.
export type Mark = { name: string; detail: string | (() => string); ms: number }

export const RESOURCE_COUNT = 11
const t0 = performance.now()
let last = t0
const marks: Mark[] = []
const subs = new Set<(m: Mark) => void>()

export function mark(name: string, detail: Mark['detail'] = '') {
  const now = performance.now()
  const m = { name, detail, ms: now - last }
  last = now
  marks.push(m)
  subs.forEach(f => f(m))
}
export function onMark(f: (m: Mark) => void) {
  marks.forEach(f) // replay what already happened
  subs.add(f)
  return () => { subs.delete(f) }
}
export const totalMs = () => last - t0
