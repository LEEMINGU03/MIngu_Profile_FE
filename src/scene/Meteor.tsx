import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

const DIST = 38 // about as far as the star dome, so the desk always covers it
const wait = () => 4 + Math.random() * 6 // seconds between meteors

// uv.x: 0 = end of the tail, 1 = head. Clamped: MSAA can push it below 0 at the edge, and pow() of a
// negative is NaN, which bloom would spread over the whole screen
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const FS = `uniform float uFade;varying vec2 vUv;void main(){float x=clamp(vUv.x,0.,1.),d=abs(vUv.y-.5)*2.;
float w=mix(.12,.5,x),line=exp(-d*d/(w*w)*3.)*pow(x,2.5)*(1.-smoothstep(.97,1.,x));
gl_FragColor=vec4(mix(vec3(.45,.6,1.),vec3(1.5),x*x),line*uFade);}`

// Shooting star: one streak at a time, falling across the part of the sky the camera is facing
export function Meteor() {
  const { geo, mat } = useMemo(() => ({
    geo: new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), // origin at the head
    mat: new THREE.ShaderMaterial({ uniforms: { uFade: { value: 0 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }),
  }), [])
  const mesh = useRef<THREE.Mesh>(null!)
  const m = useRef({ wait: 3, t: 0, life: 1, speed: 0, len: 0, from: new THREE.Vector3(), dir: new THREE.Vector3() })

  useFrame(({ camera }, dt) => {
    const s = m.current, o = mesh.current
    if (!o.visible) {
      if ((s.wait -= dt) > 0) return
      const cam = camera as THREE.PerspectiveCamera, half = cam.fov * Math.PI / 360
      const f = cam.getWorldDirection(new THREE.Vector3())
      const top = Math.max(.14, Math.min(.6, Math.asin(f.y) + half)) // elevation of the view's top edge
      f.setY(0).normalize()
      const up = new THREE.Vector3(0, 1, 0), right = new THREE.Vector3().crossVectors(f, up)
      const side = Math.random() < .5 ? -1 : 1, a = .3 + Math.random() * .4
      // start on one side and fall towards the other
      s.from.copy(cam.position).addScaledVector(f, DIST).addScaledVector(right, -side * Math.random() * .8 * Math.tan(half) * cam.aspect * DIST)
      s.from.y += Math.tan(top) * DIST * (.75 + Math.random() * .3)
      s.dir.copy(right).multiplyScalar(side * Math.cos(a)).addScaledVector(up, -Math.sin(a))
      s.t = 0; s.life = .7 + Math.random() * .5; s.speed = 11 + Math.random() * 6; s.len = 3.5 + Math.random() * 2.5
      const n = f.negate()
      o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(s.dir, new THREE.Vector3().crossVectors(n, s.dir), n))
      o.visible = true
    }
    s.t += dt
    const k = s.t / s.life
    if (k >= 1) { o.visible = false; s.wait = wait(); return }
    o.position.copy(s.from).addScaledVector(s.dir, s.speed * s.t)
    o.scale.set(s.len * Math.min(1, k * 4), .16, 1) // the tail grows out of the head
    mat.uniforms.uFade.value = Math.sin(Math.PI * Math.sqrt(k))
  })

  // layer 1 like the galaxy: drawn by the main camera, left out of the floor reflection
  return <mesh ref={o => { if (o) { mesh.current = o; o.layers.set(1) } }} name="meteor" geometry={geo} material={mat} visible={false} frustumCulled={false} />
}
