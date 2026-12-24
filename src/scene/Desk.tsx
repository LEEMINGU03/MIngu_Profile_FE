import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useLoader, type ThreeEvent } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { app, actions, tip } from '../lib/store'
import { mark } from '../lib/progress'
import { reg } from './registry'
import { createScreenTexture } from './screenPreview'

// VITE_MODEL lets a host that cannot serve .glb point to a JSON (glTF) copy of the same model
const MODEL_URL = import.meta.env.BASE_URL + (import.meta.env.VITE_MODEL || 'models/desk.glb')
export const withMeshopt = (l: GLTFLoader) => { l.setMeshoptDecoder(MeshoptDecoder) }

// The model has one group per object: desk, monitor, keyboard, mouse, pad.
// Meshes inside are named <object>__<material>.
const CONSOLE = ['monitor', 'keyboard', 'mouse']
const clickable = (o: THREE.Object3D) => CONSOLE.includes(o.name.split('__')[0])

export function Desk() {
  const gltf = useLoader(GLTFLoader, MODEL_URL, withMeshopt)
  const rig = useRef<THREE.Group>(null!)

  // model + material setup (once)
  const parts = useMemo(() => {
    const root = gltf.scene
    let screen: THREE.Mesh | null = null, tris = 0
    root.traverse(o => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = m.receiveShadow = true
      tris += m.geometry.index!.count / 3
      const mat = (m.material as THREE.MeshStandardMaterial).clone(); m.material = mat
      mat.envMapIntensity = .5
      if (mat.emissive.getHex()) mat.emissiveIntensity = Math.min(mat.emissiveIntensity, 1.6) // the original 5-10x blooms too hard
      if (m.name === 'monitor__Screen_Final') screen = m
    })
    mark('desk.glb', `${(gltf.parser.json.nodes || []).length} nodes`)
    mark('desk.textures', `${(gltf.parser.json.images || []).length} maps`)
    mark('desk.mesh', `${tris.toLocaleString()} tris`)
    return { root, screen: screen as THREE.Mesh | null }
  }, [gltf])

  // measurements that need world matrices
  useLayoutEffect(() => {
    const g = rig.current; g.updateMatrixWorld(true)

    // monitor: rebuild UVs so the canvas fills the LCD, then paint the desktop preview on it
    const screen = parts.screen!, geo = screen.geometry, p = geo.attributes.position, n = p.count
    const wp = Array.from({ length: n }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(screen.matrixWorld))
    const idx = geo.index!.array, a = wp[idx[0]], b = wp[idx[1]], d = wp[idx[2]]
    const nor = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize(); if (nor.z < 0) nor.negate()
    const wa = new THREE.Vector3(1, 0, 0).projectOnPlane(nor).normalize(), ha = new THREE.Vector3().crossVectors(nor, wa)
    const us = wp.map(v => v.dot(wa)), vs = wp.map(v => v.dot(ha))
    const u0 = Math.min(...us), v0 = Math.min(...vs), W = Math.max(...us) - u0, H = Math.max(...vs) - v0
    const c = new THREE.Vector3().addScaledVector(wa, u0 + W / 2).addScaledVector(ha, v0 + H / 2).addScaledVector(nor, a.dot(nor))
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(us.flatMap((u, i) => [(u - u0) / W, (vs[i] - v0) / H]), 2))
    const st = createScreenTexture(W / H)
    const sm = new THREE.MeshBasicMaterial({ map: st.tex, toneMapped: false, side: THREE.DoubleSide }); sm.color.setScalar(.72); screen.material = sm
    reg.screen = { c, nor, W, H, wa, ha }
    const light = new THREE.PointLight(0x7fb8ff, .5, 1.6, 2); light.position.copy(c).addScaledVector(nor, .3)
    g.parent!.add(light)
    mark('monitor.screen', `${st.TW}x${st.TH}`)

    // repaint the screen's clock every half minute, and once the web fonts arrive
    document.fonts?.ready.then(() => st.draw())
    const iv = setInterval(() => st.draw(), 30000)
    return () => { clearInterval(iv); light.removeFromParent() }
  }, [parts])

  const canInteract = () => app.get().mode === 'overview'

  function onMove(e: ThreeEvent<PointerEvent>) {
    if (!canInteract()) return
    if (!e.intersections.some(i => clickable(i.object))) { onOut(); return }
    e.stopPropagation(); document.body.style.cursor = 'pointer'
    tip.set({ text: 'monitor', sub: '데스크톱 열기', x: e.clientX, y: e.clientY })
  }
  function onOut() { document.body.style.cursor = ''; tip.set({ text: '' }) }
  function onClick(e: ThreeEvent<MouseEvent>) {
    if (!canInteract() || e.delta > 6) return
    if (!e.intersections.some(i => clickable(i.object))) return
    e.stopPropagation(); onOut()
    actions.enterConsole()
  }

  // the desk top is centred on x=-.32 in the model
  return (
    <group ref={rig} position={[.32, 0, .2]} onPointerMove={onMove} onPointerOut={onOut} onClick={onClick}>
      <primitive object={parts.root} />
    </group>
  )
}

useLoader.preload(GLTFLoader, MODEL_URL, withMeshopt)
