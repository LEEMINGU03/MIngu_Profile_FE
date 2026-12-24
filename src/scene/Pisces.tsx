import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { app } from '../lib/store'

// Pisces (물고기자리, birthday 3/1), from real J2000 positions: [RA hours, Dec degrees, magnitude, spectral class]
type Cls = 'A' | 'F' | 'G' | 'K' | 'C'
const STARS: Record<string, [number, number, number, Cls]> = {
  gam: [23.286, 3.28, 3.7, 'G'], s7: [23.339, 5.38, 5.1, 'K'], the: [23.466, 6.38, 4.3, 'K'], iot: [23.666, 5.63, 4.1, 'F'],
  tx: [23.773, 3.49, 4.9, 'C'], lam: [23.701, 1.78, 4.5, 'A'], kap: [23.449, 1.26, 4.9, 'A'], ome: [23.989, 6.86, 4.0, 'F'],
  del: [0.811, 7.59, 4.4, 'K'], eps: [1.049, 7.89, 4.3, 'G'], zet: [1.229, 7.58, 5.2, 'F'], mu: [1.503, 6.14, 4.8, 'K'],
  nu: [1.691, 5.49, 4.4, 'K'], xi: [1.893, 3.19, 4.6, 'K'], alp: [2.034, 2.76, 3.8, 'A'], omi: [1.757, 9.16, 4.3, 'G'],
  eta: [1.525, 15.35, 3.6, 'G'], phi: [1.229, 24.58, 4.7, 'K'], ups: [1.324, 27.26, 4.8, 'A'], tau: [1.194, 30.09, 4.5, 'K'],
}
// star colour by spectral class (TX Psc is a red carbon star)
const TINT: Record<Cls, [number, number, number]> = { A: [.78, .87, 1], F: [1, .98, .94], G: [1, .92, .78], K: [1, .82, .64], C: [1, .58, .42] }
// the western fish's ring (Circlet), the cord to Alrescha (α), then up to the northern fish
const LINES = 'gam-s7 s7-the the-iot iot-tx tx-lam lam-kap kap-gam tx-ome ome-del del-eps eps-zet zet-mu mu-nu nu-xi xi-alp alp-omi omi-eta eta-phi phi-ups ups-tau tau-phi'
const RA0 = .66, DEC0 = 15.7, S = .16 // projection centre and units per degree (before the group's scale)

// small bright core + wide soft halo, so each vertex reads as a star rather than a dot
const VS = `attribute float size;attribute float phase;attribute vec3 tint;uniform float uTime;uniform float uPR;varying float vA;varying vec3 vC;
void main(){vA=.75+.25*sin(uTime*.9+phase);vC=tint;gl_PointSize=size*uPR*(.92+.16*vA);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const FS = `varying float vA;varying vec3 vC;void main(){vec2 p=gl_PointCoord-.5;float d2=dot(p,p);float a=exp(-d2*140.)+exp(-d2*22.)*.28;if(a<.01)discard;gl_FragColor=vec4(vC*(.75+.5*vA),a);}`

export function Pisces() {
  const s = useMemo(() => {
    const keys = Object.keys(STARS), pos: number[] = [], size: number[] = [], phase: number[] = [], tint: number[] = []
    const cos0 = Math.cos(DEC0 * Math.PI / 180)
    const xy = (k: string) => { const [ra, dec] = STARS[k]; const r = ra > 12 ? ra - 24 : ra; return [-(r - RA0) * 15 * cos0 * S, (dec - DEC0) * S, 0] } // east on the left, as seen from Earth
    keys.forEach(k => {
      const [, , mag, cls] = STARS[k]
      pos.push(...xy(k)); tint.push(...TINT[cls]); phase.push(Math.random() * 10)
      size.push((1.6 + Math.pow(5.5 - mag, 1.5) * 2.4) * 2.4) // brighter stars grow faster than linearly
    })
    const pts = new THREE.BufferGeometry()
    pts.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pts.setAttribute('size', new THREE.Float32BufferAttribute(size, 1))
    pts.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1)); pts.setAttribute('tint', new THREE.Float32BufferAttribute(tint, 3))
    const lines = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(LINES.split(' ').flatMap(p => p.split('-').flatMap(xy)), 3))
    const starMat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPR: { value: Math.min(window.devicePixelRatio, 2) } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8fb4ff, transparent: true, opacity: .03, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    // name label under the figure, drawn on a canvas (redrawn once the web fonts arrive)
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256
    const labelTex = new THREE.CanvasTexture(cv); labelTex.colorSpace = THREE.SRGBColorSpace
    const draw = () => {
      const g = cv.getContext('2d')!; g.clearRect(0, 0, 1024, 256); g.textAlign = 'center'
      g.fillStyle = '#cfdcff'; g.font = '500 64px "Noto Sans KR",sans-serif'; g.fillText('Pisces · 물고기자리', 512, 112)
      g.fillStyle = '#8e9ab8'; g.font = '38px "Noto Sans KR",sans-serif'; g.fillText('3월 1일 · 민구의 별자리', 512, 182)
      labelTex.needsUpdate = true
    }
    draw(); document.fonts?.ready.then(draw)
    const labelMat = new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, opacity: 0, depthWrite: false, fog: false })
    return { pts, lines, starMat, lineMat, labelMat }
  }, [])

  // easter egg: lines and name fade in while the mouse is over the figure, or for 4 s after a tap
  const show = useRef({ hover: false, until: 0, k: 0 })
  useFrame(({ clock }, dt) => {
    s.starMat.uniforms.uTime.value = clock.elapsedTime
    const h = show.current, on = app.get().mode === 'overview' && (h.hover || performance.now() < h.until)
    h.k += ((on ? 1 : 0) - h.k) * Math.min(1, dt * 5)
    s.lineMat.opacity = .03 + h.k * .22; s.labelMat.opacity = h.k
  })
  const move = (e: ThreeEvent<PointerEvent>) => { if (e.pointerType === 'mouse') show.current.hover = !e.buttons } // not while dragging to orbit
  const tap = (e: ThreeEvent<MouseEvent>) => { if (e.delta <= 6) show.current.until = performance.now() + 4000 }

  // same distance as the star dome (r≈38) so it moves with the stars when the camera orbits;
  // layer 1 like the galaxy: drawn by the main camera, left out of the floor reflection.
  // The hit plane is never drawn (visible=false; a drawn plane, even with colorWrite off, washed out the floor reflection)
  // but still catches the pointer: it stays on layer 0, the only layer the pointer raycaster tests.
  return (
    <group position={[7.6, 6.4, -37]} rotation={[.15, -.2, 0]} scale={1.8}>
      <lineSegments ref={o => { o?.layers.set(1) }} geometry={s.lines} material={s.lineMat} frustumCulled={false} />
      <points ref={o => { o?.layers.set(1) }} geometry={s.pts} material={s.starMat} frustumCulled={false} />
      <mesh ref={o => { o?.layers.set(1) }} position={[0, -2.9, 0]} material={s.labelMat}><planeGeometry args={[4.4, 1.1]} /></mesh>
      <mesh visible={false} position={[0, -.5, 0]} onPointerMove={move} onPointerOut={() => { show.current.hover = false }} onClick={tap}><planeGeometry args={[7.4, 6.8]} /></mesh>
    </group>
  )
}
