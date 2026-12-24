import { useMemo } from 'react'
import * as THREE from 'three'
import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { withMeshopt } from './Desk'

const MODEL_URL = import.meta.env.BASE_URL + 'models/figures.glb'
const LOGO_URL = import.meta.env.BASE_URL + 'models/stand-logo.webp'
const RED = 0xb0101f

// Decoration on the right of the desk (not clickable): an astronaut and a baseball on a stand, a small bat in front.
export function Figures() {
  const gltf = useLoader(GLTFLoader, MODEL_URL, withMeshopt)
  const logo = useLoader(THREE.TextureLoader, LOGO_URL)
  logo.colorSpace = THREE.SRGBColorSpace; logo.anisotropy = 16
  const part = useMemo(() => {
    gltf.scene.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.castShadow = m.receiveShadow = true; (m.material as THREE.MeshStandardMaterial).envMapIntensity = .5 } })
    const get = (n: string) => gltf.scene.getObjectByName(n)!
    return { astronaut: get('astronaut'), ball: get('baseball'), bat: get('bat') }
  }, [gltf])
  const red = <meshStandardMaterial color={RED} roughness={.45} metalness={.1} envMapIntensity={.5} />

  // y=.943 is the desk top
  return (
    <group position={[.68, .943, -.14]} rotation-y={-.22}>
      <mesh position={[0, .009, -.03]} castShadow receiveShadow><boxGeometry args={[.34, .018, .21]} /><meshStandardMaterial color={0x0c0d0f} roughness={.85} metalness={0} envMapIntensity={.3} /></mesh>
      {/* team logo printed on the stand in front of the figures, slightly self-lit so the reds stay readable in the dark */}
      <mesh position={[0, .0184, .018]} rotation-x={-Math.PI / 2} receiveShadow><planeGeometry args={[.225, .225 * 476 / 1024]} />
        <meshStandardMaterial map={logo} color={0xc8c8c8} emissiveMap={logo} emissive={0xffffff} emissiveIntensity={.14} transparent depthWrite={false} roughness={.7} envMapIntensity={.3} /></mesh>
      <mesh position={[0, .009, .0755]}><boxGeometry args={[.34, .006, .002]} />{red}</mesh>
      <group position={[-.07, .018, -.085]} rotation-y={.1} scale={.25}><primitive object={part.astronaut} /></group>
      <mesh position={[.1, .033, -.085]} castShadow receiveShadow><cylinderGeometry args={[.024, .032, .03, 32]} />{red}</mesh>
      <group position={[.1, .044, -.085]} rotation={[.3, .5, 0]}><primitive object={part.ball} /></group>
      {[-.07, .07].map(x => <mesh key={x} position={[x, .007, .125]} castShadow><boxGeometry args={[.012, .014, .026]} />{red}</mesh>)}
      <group position={[0, .013, .125]} scale={.28}><primitive object={part.bat} /></group>
    </group>
  )
}

useLoader.preload(GLTFLoader, MODEL_URL, withMeshopt)
