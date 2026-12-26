import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { useLoader, type ThreeEvent } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { guestbook, BOARD_SLOTS, type GuestNote } from '../content/guestbook'
import { app, actions, tip } from '../lib/store'
import { reg } from './registry'
import { withMeshopt } from './Desk'

const MODEL_URL = import.meta.env.BASE_URL + 'models/guestbook.glb'
const FONT = '"Nanum Pen Script","Noto Sans KR",cursive'
const PAPER = .078, PX = 384

// Clipboard (lying flat in its own space: x right, -z towards the clip, y out of the board)
const TILT = 1.2 // how far it is stood up
const slot = (i: number) => ({ x: (i % 2 ? 1 : -1) * .046, z: -.06 + Math.floor(i / 2) * .08, r: [.05, -.04, -.03, .06, .04, -.05][i] })

// a sheet whose lower edge curls away from the board
function paperGeometry() {
  const g = new THREE.PlaneGeometry(PAPER, PAPER, 1, 8), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const k = .5 - p.getY(i) / PAPER; p.setZ(i, k * k * .009) }
  g.computeVertexNormals(); return g
}

function drawNote(g: CanvasRenderingContext2D, n: GuestNote) {
  g.fillStyle = n.color; g.fillRect(0, 0, PX, PX)
  g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(0, 0, PX, 46)
  g.fillStyle = '#2b2a33'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'
  // wrap by word (long words by character), shrinking until it fits above the name
  const fits = (t: string) => g.measureText(t).width <= PX - 48
  for (let size = 84; ; size -= 4) {
    g.font = `${size}px ${FONT}`
    const lines: string[] = []
    for (const para of n.text.split('\n')) {
      let cur = ''
      for (const word of para.split(' ')) {
        if (cur && fits(cur + ' ' + word)) { cur += ' ' + word; continue }
        if (cur) lines.push(cur)
        cur = ''
        for (const ch of word) { if (cur && !fits(cur + ch)) { lines.push(cur); cur = '' } cur += ch }
      }
      lines.push(cur)
    }
    if (lines.length * size * .92 > 262 && size > 28) continue
    lines.forEach((l, i) => g.fillText(l, 24, 48 + size * .8 + i * size * .92)); break
  }
  g.font = `46px ${FONT}`; g.textAlign = 'right'; g.fillStyle = '#2b2a33cc'; g.fillText('- ' + n.name, PX - 24, PX - 22)
}

export function Guestbook() {
  const gltf = useLoader(GLTFLoader, MODEL_URL, withMeshopt)
  const { notes: all } = useSyncExternalStore(guestbook.subscribe, guestbook.get)
  const notes = useMemo(() => all.filter(n => !n.hidden), [all])
  const board = useRef<THREE.Group>(null!)
  const paper = useMemo(paperGeometry, [])

  const model = useMemo(() => {
    gltf.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; (m.material as THREE.MeshStandardMaterial).envMapIntensity = .5 } })
    return { clipboard: gltf.scene.getObjectByName('clipboard')!, cup: gltf.scene.getObjectByName('cup')! }
  }, [gltf])

  // one canvas per place on the board, repainted when the notes change
  const sheets = useMemo(() => Array.from({ length: BOARD_SLOTS }, () => {
    const cv = document.createElement('canvas'); cv.width = cv.height = PX
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
    // slightly self-lit so the writing stays readable in the dark scene
    const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .22, roughness: .95, envMapIntensity: .3, side: THREE.DoubleSide })
    return { g: cv.getContext('2d')!, tex, mat }
  }), [])
  useEffect(() => {
    const shown = notes.slice(0, BOARD_SLOTS)
    const draw = () => shown.forEach((n, i) => { drawNote(sheets[i].g, n); sheets[i].tex.needsUpdate = true })
    draw()
    // the pen font is only used on canvas, so ask for exactly the letters needed
    let live = true
    document.fonts?.load(`40px "Nanum Pen Script"`, shown.map(n => n.text + n.name).join('') + '-').then(() => { if (live) draw() }, () => {})
    return () => { live = false }
  }, [notes, sheets])

  // where the camera looks when the guestbook is open
  useLayoutEffect(() => {
    const b = board.current; b.updateWorldMatrix(true, false)
    const q = b.getWorldQuaternion(new THREE.Quaternion()), s = b.getWorldScale(new THREE.Vector3()).x
    reg.board = { c: b.localToWorld(new THREE.Vector3(0, 0, -.01)), nor: new THREE.Vector3(0, 1, 0).applyQuaternion(q), wa: new THREE.Vector3(1, 0, 0).applyQuaternion(q), ha: new THREE.Vector3(0, 0, -1).applyQuaternion(q), W: .228 * s, H: .34 * s }
  }, [])

  const usable = () => app.get().mode === 'overview'
  function onMove(e: ThreeEvent<PointerEvent>) {
    if (!usable()) return
    e.stopPropagation(); document.body.style.cursor = 'pointer'
    tip.set({ text: 'guestbook', sub: '방명록 (준비 중)', x: e.clientX, y: e.clientY })
  }
  function onOut() { document.body.style.cursor = ''; tip.set({ text: '' }) }
  function onClick(e: ThreeEvent<MouseEvent>) {
    if (!usable() || e.delta > 6) return
    e.stopPropagation(); onOut(); actions.openGuestbook()
  }

  // stands on the left of the desk top (y=.943), turned towards the visitor
  return (
    <group position={[-.56, .943, -.02]} rotation-y={.32}>
      <group ref={board} position={[0, .196, 0]} rotation-x={TILT} scale={1.3} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick}>
        <primitive object={model.clipboard} />
        {notes.slice(0, BOARD_SLOTS).map((_, i) => { const p = slot(i); return (
          <mesh key={i} geometry={paper} material={sheets[i].mat} position={[p.x, .0045 + i * .0004, p.z]} rotation={[-Math.PI / 2, 0, p.r]} castShadow receiveShadow />) })}
      </group>
      <mesh position={[0, .13, -.1]} rotation-x={-.32} castShadow receiveShadow>
        <boxGeometry args={[.07, .275, .008]} /><meshStandardMaterial color={0x15171a} roughness={.6} metalness={.3} envMapIntensity={.5} />
      </mesh>
      <primitive object={model.cup} position={[-.22, 0, .02]} scale={1.15} />
    </group>
  )
}

useLoader.preload(GLTFLoader, MODEL_URL, withMeshopt)
