import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { app, tip } from '../lib/store'
import { reg, DESKTOP_VW } from './registry'

// Camera: slow idle drift, drag to orbit (sideways ±29°, and up/down), wheel/pinch to zoom,
// and smooth moves to the guestbook or into the monitor screen.
export function CameraRig() {
  const { camera, gl, size } = useThree()
  const pose = useRef({ pos: new THREE.Vector3(1.6, 2.6, 9), look: new THREE.Vector3(0, 1.2, 0) })
  const goal = useRef({ pos: pose.current.pos.clone(), look: pose.current.look.clone() })
  const ov = useRef({ yaw: .12, target: .12, MAX: .5, pitch: .126, pt: .126, zoom: 1, zt: 1 })
  const arrived = useRef(0)
  const narrow = () => size.width < 700

  useEffect(() => { camera.layers.enable(1) }, [camera])

  useEffect(() => {
    const el = gl.domElement, o = ov.current
    let drag: { x: number; y: number } | null = null, moved = 0, pinch0 = 0, pinchZ = 1
    const touches = new Map<number, [number, number]>()
    const zoomTo = (z: number) => { o.zt = Math.max(.36, Math.min(1.3, z)) }
    const onWheel = (e: WheelEvent) => { if (app.get().mode !== 'overview') return; e.preventDefault(); tip.set({ text: '' }); zoomTo(o.zt * Math.exp(e.deltaY * (e.deltaMode ? .05 : .0012))) }
    const onDown = (e: PointerEvent) => {
      touches.set(e.pointerId, [e.clientX, e.clientY])
      if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); pinchZ = o.zt; drag = null } else { drag = { x: e.clientX, y: e.clientY }; moved = 0 }
    }
    const onMove = (e: PointerEvent) => {
      if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY])
      if (pinch0 && touches.size === 2) { if (app.get().mode === 'overview') { const [a, b] = [...touches.values()]; zoomTo(pinchZ * pinch0 / Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))) } return }
      if (drag && app.get().mode === 'overview') { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy); o.pt = Math.max(-.1, Math.min(.9, o.pt + dy * .005)); o.target = Math.max(-o.MAX, Math.min(o.MAX, o.target - dx * .005)); if (moved > 6) { el.style.cursor = 'grabbing'; tip.set({ text: '' }) } }
    }
    const onUp = (e: PointerEvent) => { touches.delete(e.pointerId); if (touches.size < 2) pinch0 = 0; drag = null; el.style.cursor = '' }
    el.addEventListener('wheel', onWheel, { passive: false }); el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp)
    return () => { el.removeEventListener('wheel', onWheel); el.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp) }
  }, [gl])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime, s = app.get(), o = ov.current, cam = camera as THREE.PerspectiveCamera
    o.yaw += (o.target - o.yaw) * Math.min(1, dt * 5); o.pitch += (o.pt - o.pitch) * Math.min(1, dt * 5); o.zoom += (o.zt - o.zoom) * Math.min(1, dt * 6)
    const g = goal.current, p = pose.current
    if (s.mode === 'overview' || s.mode === 'intro' || s.mode === 'load') {
      if (s.mode !== 'load') {
        const r = (narrow() ? 7.3 : 5.7) * o.zoom, h = r * Math.cos(o.pitch), y = o.yaw + Math.sin(t * .13) * .05
        g.look.set(0, .88, 0); g.pos.set(Math.sin(y) * h, Math.max(.15, .88 + r * Math.sin(o.pitch) + Math.sin(t * .21) * .04), Math.cos(y) * h)
      }
    } else if (s.mode === 'guestbook' && reg.board) {
      // keep the board clear of the form: right of it on wide screens, above it on phones
      const { c, nor, W, H, wa, ha } = reg.board, tan = Math.tan(cam.fov * Math.PI / 360), nw = size.width <= 640 // same breakpoint as .panel in app.css
      const seen = nw ? Math.max(H * 1.9, W * 1.15 / cam.aspect) : H * 1.25
      g.look.copy(c); if (nw) g.look.addScaledVector(ha, -seen * .2); else g.look.addScaledVector(wa, -seen * cam.aspect * .13)
      g.pos.copy(g.look).addScaledVector(nor, seen / 2 / tan)
    } else if (s.mode === 'console' && reg.screen) {
      const { c, nor, W, H } = reg.screen, fov = cam.fov * Math.PI / 180
      // small margin: only a thin bezel shows around the desktop
      const need = Math.max(H * 1.02, (W * 1.01) / cam.aspect), dist = need / 2 / Math.tan(fov / 2)
      g.pos.copy(c).addScaledVector(nor, dist); g.look.copy(c)
    }
    const k = 1 - Math.pow(s.mode === 'intro' ? .12 : .03, dt)
    p.pos.lerp(g.pos, k); p.look.lerp(g.look, k)

    // desktop overlay: once the camera has reached the screen, pin the DOM desktop exactly over it
    const el = reg.desktopEl
    if (s.mode === 'console') {
      if (!arrived.current) arrived.current = performance.now() + 1100
      if (performance.now() > arrived.current) { p.pos.copy(g.pos); p.look.copy(g.look) }
    } else arrived.current = 0
    cam.position.copy(p.pos); cam.lookAt(p.look); cam.updateMatrixWorld()
    if (el) {
      const on = s.mode === 'console' && arrived.current && performance.now() > arrived.current
      if (on && reg.screen) placeDesktop(el, cam, size.width, size.height)
      el.classList.toggle('on', !!on)
    }
  })
  return null
}

function placeDesktop(el: HTMLDivElement, cam: THREE.Camera, vw: number, vh: number) {
  const inner = el.firstElementChild as HTMLDivElement
  // phones, upright or sideways: fill the screen instead of shrinking the desktop onto the monitor
  if (vw < 700 || vh < 500) { el.classList.add('full'); Object.assign(el.style, { left: '0', top: '0', width: vw + 'px', height: vh + 'px', borderRadius: '0' }); Object.assign(inner.style, { width: vw + 'px', height: vh + 'px', transform: 'none' }); reg.desktopScale = 1; return }
  el.classList.remove('full')
  const { c, W, H, wa, ha } = reg.screen!
  const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => c.clone().addScaledVector(wa, x * W / 2).addScaledVector(ha, y * H / 2).project(cam))
  const xs = pts.map(p => (p.x + 1) / 2 * vw), ys = pts.map(p => (1 - p.y) / 2 * vh)
  const L = Math.min(...xs), T = Math.min(...ys), Wd = Math.max(...xs) - L, Hd = Math.max(...ys) - T
  Object.assign(el.style, { left: L + 'px', top: T + 'px', width: Wd + 'px', height: Hd + 'px', borderRadius: '3px' })
  const s = Wd / DESKTOP_VW
  Object.assign(inner.style, { width: DESKTOP_VW + 'px', height: DESKTOP_VW * Hd / Wd + 'px', transform: `scale(${s})` })
  reg.desktopScale = s
}
