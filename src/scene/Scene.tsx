import { Component, Suspense, useEffect, useLayoutEffect, useMemo, type ReactNode } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { EffectComposer, Bloom, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Desk } from './Desk'
import { Guestbook } from './Guestbook'
import { Figures } from './Figures'
import { Sky } from './Sky'
import { Pisces } from './Pisces'
import { Meteor } from './Meteor'
import { CameraRig } from './CameraRig'
import { mark } from '../lib/progress'
import { app } from '../lib/store'

const BG = '#020306'

// If the desk model fails to load: finish its boot steps as failed so the boot screen
// can still complete, then show a short message with a reload button instead of crashing the whole app.
class ModelBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e: unknown) {
    console.error('desk model failed to load', e)
    ;['desk.glb', 'desk.textures', 'desk.mesh', 'monitor.screen'].forEach(n => mark(n, 'failed'))
    app.set({ failed: true })
  }
  render() { return this.state.failed ? null : this.props.children }
}

function Environment() {
  const { gl, scene } = useThree()
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), .04).texture
    scene.environment = env; (scene as THREE.Scene & { environmentIntensity?: number }).environmentIntensity = .22
    return () => { env.dispose(); pm.dispose() }
  }, [gl, scene])
  return null
}

function Lights() {
  const key = useMemo(() => new THREE.Object3D(), []), rimLT = useMemo(() => new THREE.Object3D(), []), rimRT = useMemo(() => new THREE.Object3D(), []), poolT = useMemo(() => new THREE.Object3D(), [])
  key.position.set(0, 1, 0); rimLT.position.set(0, 1.1, 0); rimRT.position.set(0, 1.1, 0); poolT.position.set(0, 0, .2)
  return (
    <>
      <hemisphereLight args={[0xb8c6d4, 0x050607, .12]} />
      <primitive object={key} /><primitive object={rimLT} /><primitive object={rimRT} /><primitive object={poolT} />
      <spotLight color={0xfff1e2} intensity={17} distance={12} angle={.45} penumbra={1} decay={1.6} position={[-2.2, 2.7, 3.6]} target={key} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-.0003} shadow-radius={5} />
      <spotLight color={0xa9c8ff} intensity={30} distance={9} angle={.45} penumbra={.9} decay={1.4} position={[-2.1, 2.2, -2.6]} target={rimLT} />
      <spotLight color={0xcfe0ff} intensity={24} distance={9} angle={.45} penumbra={.9} decay={1.4} position={[2.3, 2.4, -2.4]} target={rimRT} />
      <spotLight color={0xffffff} intensity={2.2} distance={7} angle={.34} penumbra={1} decay={1.3} position={[0, 4.6, .1]} target={poolT} />
      <pointLight color={0x7a5cff} intensity={5} distance={5} decay={1.8} position={[-1.3, 2.3, -1.5]} />
    </>
  )
}

// Floor: a mirror underneath, with a dark satin layer on top that fades out from the centre
function Floor() {
  const { mirror, satin } = useMemo(() => {
    const mirror = new Reflector(new THREE.PlaneGeometry(120, 120), { textureWidth: 1024, textureHeight: 1024, color: 0x8a8f94 })
    mirror.rotation.x = -Math.PI / 2; mirror.position.y = -.002
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d')!
    g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512)
    const r = g.createRadialGradient(256, 256, 0, 256, 256, 64); r.addColorStop(0, '#a8a8a8'); r.addColorStop(.35, '#d0d0d0'); r.addColorStop(1, '#fff'); g.fillStyle = r; g.fillRect(0, 0, 512, 512)
    const satin = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: .85, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(c) }))
    satin.rotation.x = -Math.PI / 2; satin.receiveShadow = true
    return { mirror, satin }
  }, [])
  useEffect(() => { mark('floor.reflector', 'mirror 1024²'); return () => { mirror.dispose() } }, [mirror])
  return <><primitive object={mirror} /><primitive object={satin} /></>
}

function Dust() {
  const n = 140
  const { geo, v } = useMemo(() => {
    const p = new Float32Array(n * 3), v = new Float32Array(n)
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 1.8; p[i * 3 + 1] = Math.random() * 3; p[i * 3 + 2] = Math.random() * 1.6 + .3; v[i] = .03 + Math.random() * .07 }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); return { geo, v }
  }, [])
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }, [])
  useFrame(({ clock }, dt) => {
    const a = geo.attributes.position.array as Float32Array, t = clock.elapsedTime
    for (let i = 0; i < n; i++) { a[i * 3 + 1] += v[i] * dt; a[i * 3] += Math.sin(t * .3 + i) * .0006; if (a[i * 3 + 1] > 3) a[i * 3 + 1] = 0 }
    geo.attributes.position.needsUpdate = true
  })
  return <points geometry={geo}><pointsMaterial size={.014} map={tex} transparent opacity={.3} depthWrite={false} blending={THREE.AdditiveBlending} color={0xcfe0ff} /></points>
}

// Performance switches for slow devices: ?nofx (no bloom) and ?norefl (no floor reflection)
const Q = new URLSearchParams(location.search)
const NOFX = Q.has('nofx'), NOREFL = Q.has('norefl')

export function Scene() {
  useEffect(() => { mark('three.module', 'r' + THREE.REVISION); if (NOREFL) mark('floor.reflector', 'off') }, [])
  return (
    <Canvas
      className="scene"
      shadows
      dpr={[1, 2]}
      camera={{ fov: 34, near: .05, far: 60, position: [1.6, 2.6, 9] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      flat={false}
      onCreated={({ gl }) => { gl.toneMapping = THREE.NoToneMapping }}
    >
      <color attach="background" args={[BG]} />
      <fog attach="fog" args={[BG, 6, 16]} />
      <Environment />
      <Lights />
      <Sky />
      <Pisces />
      <Meteor />
      {!NOREFL && <Floor />}
      <Dust />
      <ModelBoundary><Suspense fallback={null}><Desk /></Suspense><Suspense fallback={null}><Guestbook /></Suspense><Suspense fallback={null}><Figures /></Suspense></ModelBoundary>
      <CameraRig />
      {!NOFX && <EffectComposer>
        <Bloom luminanceThreshold={1.15} luminanceSmoothing={.1} intensity={.6} mipmapBlur radius={.6} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      </EffectComposer>}
    </Canvas>
  )
}
