import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { mark } from '../lib/progress'

const STAR_R = 38

// One dome of points. band=true packs them into a tilted strip (the Milky-Way-like band).
function starLayer(n: number, band: boolean) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), ph = new Float32Array(n)
  const tilt = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.5, .3, .9)); const v = new THREE.Vector3()
  const palette = [[1, 1, 1], [.78, .86, 1], [1, .92, .8], [.85, .95, 1]]
  for (let i = 0; i < n; i++) {
    if (band) { const a = Math.random() * Math.PI * 2, spread = (Math.random() + Math.random() + Math.random() - 1.5) * .16; v.set(Math.cos(a), spread, Math.sin(a)).normalize().applyMatrix4(tilt) }
    else { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2; v.set(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a)) }
    if (v.y < -.12) v.y = -v.y * .5
    v.multiplyScalar(STAR_R); pos.set([v.x, v.y, v.z], i * 3)
    const c = palette[Math.random() * palette.length | 0]; const b = band ? .35 + Math.random() * .4 : .5 + Math.random() * .5
    col.set([c[0] * b, c[1] * b, c[2] * b], i * 3)
    const r = Math.random(); sz[i] = band ? .7 + r * 1.3 : (r < .93 ? 1 + r * 1.8 : 3.4 + Math.random() * 2.6); ph[i] = Math.random() * 100
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('size', new THREE.BufferAttribute(sz, 1)); g.setAttribute('phase', new THREE.BufferAttribute(ph, 1))
  return g
}

const starVS = `attribute float size;attribute float phase;attribute vec3 color;uniform float uTime;uniform float uPR;varying vec3 vC;varying float vA;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);float tw=.65+.35*sin(uTime*(.6+fract(phase)*1.8)+phase);vA=tw;
vC=color*smoothstep(-.02,.24,position.y/38.);gl_PointSize=size*uPR*(.85+.3*tw);gl_Position=projectionMatrix*mv;}`
const starFS = `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float core=smoothstep(.5,.0,d);float a=pow(core,2.2)*vA;if(a<.01)discard;gl_FragColor=vec4(vC*(.6+.9*vA),a);}`
const hazeFS = `varying vec3 vC;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,0.,d);a*=a;gl_FragColor=vec4(vC,a);}`

// Barred spiral galaxy (like the Milky Way): bulge + bar + two arms from the bar ends.
// Rotates rigidly in its own plane so the arms stay attached to the bar.
const GAL = { size: 39, radius: 2.8, bar: .95, spin: 1.7, rand: .5, randPow: 1.9, cCore: '#e8ecff', cIn: '#d4dcff', cMid: '#8f7bff', cOut: '#4b2fd6' }
// placed on the star dome (r≈38) so it shares the stars' parallax; GAL.size is scaled up to match that distance
const GAL_POS: [number, number, number] = [-15.5, 6.2, -34], GAL_SCALE = 2.7
function galaxyGeometry(n: number) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), sc = new Float32Array(n), rnd = new Float32Array(n * 3)
  const cc = new THREE.Color(GAL.cCore), ci = new THREE.Color(GAL.cIn), cm = new THREE.Color(GAL.cMid), co = new THREE.Color(GAL.cOut), c = new THREE.Color()
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5
  for (let i = 0; i < n; i++) {
    const t = Math.random(); let x: number, y: number, z: number, bright: number
    if (t < .1) { const r = Math.pow(Math.random(), 2) * .52, u = Math.random() * 2 - 1, ph = Math.random() * Math.PI * 2, q = Math.sqrt(1 - u * u); x = q * Math.cos(ph) * r; y = u * r * .55; z = q * Math.sin(ph) * r; c.copy(cc); bright = .15 }
    else if (t < .3) { x = (Math.random() * 2 - 1) * GAL.bar; const w = 1 - Math.abs(x) / GAL.bar * .6; z = gauss() * .22 * w; y = gauss() * .07 * w; c.copy(cc).lerp(ci, Math.abs(x) / GAL.bar); bright = .17 }
    else {
      const arm = i % 2, rr = GAL.bar + Math.pow(Math.random(), 1.15) * (GAL.radius - GAL.bar), ang = arm * Math.PI + (rr - GAL.bar) * GAL.spin
      x = Math.cos(ang) * rr; y = 0; z = Math.sin(ang) * rr
      for (let k = 0; k < 3; k++) { const v = Math.pow(Math.random(), GAL.randPow) * (Math.random() < .5 ? 1 : -1) * GAL.rand * (rr - GAL.bar * .25); rnd[i * 3 + k] = k === 1 ? v * .3 : v }
      const f = (rr - GAL.bar) / (GAL.radius - GAL.bar); if (f < .35) c.copy(ci).lerp(cm, f / .35); else c.copy(cm).lerp(co, (f - .35) / .65); bright = .3
    }
    pos.set([x, y, z], i * 3); c.multiplyScalar(bright); col.set([c.r, c.g, c.b], i * 3); sc[i] = Math.random()
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  g.setAttribute('aScale', new THREE.BufferAttribute(sc, 1)); g.setAttribute('aRandomness', new THREE.BufferAttribute(rnd, 3))
  return g
}

export function Sky() {
  const pr = Math.min(window.devicePixelRatio, 2)
  const s = useMemo(() => {
    const starMat = new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uPR: { value: pr } }, vertexShader: starVS, fragmentShader: starFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    const hazeMat = new THREE.ShaderMaterial({ uniforms: starMat.uniforms, vertexShader: starVS, fragmentShader: hazeFS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })
    const recolor = (g: THREE.BufferGeometry, n: number, pick: () => number[], k0: number, k1: number, s0: number, s1: number) => {
      const c = g.attributes.color.array as Float32Array, z = g.attributes.size.array as Float32Array
      for (let i = 0; i < n; i++) { const p = pick(), k = k0 + Math.random() * k1; c.set([p[0] * k, p[1] * k, p[2] * k], i * 3); z[i] = s0 + Math.random() * s1 }
    }
    const hazeAll = starLayer(1100, false); recolor(hazeAll, 1100, () => [.11, .12, .22], .03, .04, 90, 80)
    const hazeBand = starLayer(1600, true); recolor(hazeBand, 1600, () => Math.random() < .6 ? [.10, .13, .24] : [.15, .11, .22], .035, .055, 70, 70)
    const galMat = new THREE.ShaderMaterial({
      depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, transparent: true, fog: false,
      uniforms: { uTime: { value: 0 }, uSize: { value: GAL.size * pr } },
      vertexShader: `uniform float uTime;uniform float uSize;attribute float aScale;attribute vec3 aRandomness;varying vec3 vColor;
        void main(){vec3 p=position+aRandomness;float a=uTime*.012,c=cos(a),s=sin(a);p.xz=mat2(c,-s,s,c)*p.xz;
        vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=uSize*aScale/-mv.z;vColor=color;}`,
      // alpha 0: additive blending then only adds colour, so the render target never gets an invalid alpha
      fragmentShader: `varying vec3 vColor;void main(){float s=pow(max(0.,1.-distance(gl_PointCoord,vec2(.5))),10.);gl_FragColor=vec4(vColor*s,s);}`,
    })
    const galCount = window.innerWidth < 700 ? 22000 : 42000
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })()
    return { starMat, hazeMat, galMat, dome: starLayer(2600, false), band: starLayer(4200, true), hazeAll, hazeBand, gal: galaxyGeometry(galCount), galCount, dot }
  }, [pr])

  useLayoutEffect(() => { mark('starfield', '6,800 stars'); mark('galaxy.barred', s.galCount.toLocaleString() + ' pts') }, [s])
  const sky = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => { const t = clock.elapsedTime; s.starMat.uniforms.uTime.value = t; s.galMat.uniforms.uTime.value = t; sky.current.rotation.y = t * .004 })

  return (
    <>
      <group ref={sky} name="sky">
        <points geometry={s.dome} material={s.starMat} frustumCulled={false} />
        <points geometry={s.band} material={s.starMat} frustumCulled={false} />
        <points geometry={s.hazeAll} material={s.hazeMat} frustumCulled={false} />
        <points geometry={s.hazeBand} material={s.hazeMat} frustumCulled={false} />
      </group>
      {/* layer 1: drawn by the main camera, left out of the floor reflection */}
      <points ref={o => { o?.layers.set(1) }} geometry={s.gal} material={s.galMat} position={GAL_POS} rotation={[.95, .15, -.38]} scale={GAL_SCALE} frustumCulled={false} />
      <sprite ref={o => { o?.layers.set(1) }} position={GAL_POS} scale={[1.5 * GAL_SCALE, .9 * GAL_SCALE, 1]}>
        <spriteMaterial map={s.dot} color={0xdfe6ff} transparent opacity={.12} blending={THREE.AdditiveBlending} depthWrite={false} fog={false} />
      </sprite>
    </>
  )
}
