// usage: node build_desk.mjs <folder with desk.glb, monitor.glb, keyboard.glb, mouse.glb> <out.glb>
// needs: @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer draco3dgltf sharp
// sources (all CC0):
//   desk      https://www.blenderkit.com/asset-gallery-detail/047f8f98-e6f8-42d4-a4f1-dd598af9c390/  (Flareworks Studio, glTF)
//   keyboard  https://www.blenderkit.com/asset-gallery-detail/45b0df3e-764e-49e2-815d-1b20c414ae5b/  (Jan Holinka, glTF)
//   monitor   https://poly.pizza/m/PvSjEbz11k  (CreativeTrio)
//   mouse     https://poly.pizza/m/V2Ebx3pvo4  (CreativeTrio)
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS,KHRMaterialsEmissiveStrength} from '@gltf-transform/extensions'
import {dedup,prune,weld,weldPrimitive,simplifyPrimitive,textureCompress,meshopt,mergeDocuments,unpartition,transformPrimitive,joinPrimitives} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import draco3d from 'draco3dgltf'
import sharp from 'sharp'
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder,'draco3d.decoder':await draco3d.createDecoderModule()})
const [,,src,out]=process.argv
const d=await io.read(`${src}/desk.glb`),root=d.getRoot(),prims={}
const take=()=>{for(const n of root.listNodes()) if(n.getMesh()){const p=n.getMesh().listPrimitives()[0]; transformPrimitive(p,n.getWorldMatrix()); prims[n.getName()]=p}
  root.listNodes().forEach(n=>n.dispose())}
take()
for(const f of ['monitor','keyboard','mouse']){mergeDocuments(d,await io.read(`${src}/${f}.glb`)); take()}
root.listScenes().slice(1).forEach(s=>s.dispose())
const scene=root.listScenes()[0],buf=root.listBuffers()[0]
for(const p of Object.values(prims)) for(const s of p.listSemantics()) if(!['POSITION','NORMAL','TEXCOORD_0'].includes(s)) p.setAttribute(s,null)

// scale [x,y,z], quarter turn about y (keyboard only), then move
const place=(p,[sx,sy,sz],[x,y,z],turn)=>{transformPrimitive(p,turn?[0,0,sx,0, 0,sy,0,0, -sz,0,0,0, x,y,z,1]:[sx,0,0,0, 0,sy,0,0, 0,0,sz,0, x,y,z,1]);return p}
const mat=(n,c,r,m=0)=>d.createMaterial(n).setBaseColorFactor([...c,1]).setRoughnessFactor(r).setMetallicFactor(m)
const add=(group,p,m)=>{if(m)p.setMaterial(m); let g=scene.listChildren().find(n=>n.getName()===group); if(!g){g=d.createNode(group);scene.addChild(g)}
  const name=group+'__'+p.getMaterial().getName(); g.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(p)))}
const less=(p,ratio,error)=>{simplifyPrimitive(p,{simplifier:MeshoptSimplifier,ratio,error}); return p}
const box=([x0,y0,z0],[x1,y1,z1])=>{const P=[],N=[],I=[],lo=[x0,y0,z0],hi=[x1,y1,z1]
  for(let a=0;a<3;a++) for(const s of [0,1]){const b=(a+1)%3,c=(a+2)%3,i=P.length/3
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){const q=[];q[a]=s?hi[a]:lo[a];q[b]=u?hi[b]:lo[b];q[c]=v?hi[c]:lo[c];P.push(...q);const n=[0,0,0];n[a]=s?1:-1;N.push(...n)}
    I.push(...(s?[i,i+1,i+2,i,i+2,i+3]:[i,i+2,i+1,i,i+3,i+2]))}
  const acc=(t,A)=>d.createAccessor().setType(t).setArray(A).setBuffer(buf)
  return d.createPrimitive().setAttribute('POSITION',acc('VEC3',new Float32Array(P))).setAttribute('NORMAL',acc('VEC3',new Float32Array(N))).setIndices(acc('SCALAR',new Uint16Array(I)))}

// desk: 1.8 x .8 m, top at y=.943. The round foot pads (100k triangles, 6 mm high) are left out.
const DS=[1.321,1.2726,1.316],DP=[-.327,0,-.205]
const top=prims['Cube.001'].getMaterial().setName('Top').setBaseColorFactor([.1,.115,.145,1]).setExtension('KHR_materials_clearcoat',null)
const wood=['Cube.001','Cube.002'].map(k=>{const p=place(prims[k],DS,DP);p.setMaterial(top);return p})
await d.transform(weld())
add('desk',less(joinPrimitives(wood),.4,.0005))
add('desk',less(place(prims.Cube,DS,DP),.2,.001),mat('Frame',[.025,.027,.032],.6,.3))
const led=mat('Led',[.8,.8,.8],.5).setEmissiveFactor([.096,.383,1])
led.setExtension('KHR_materials_emissive_strength',d.createExtension(KHRMaterialsEmissiveStrength).createEmissiveStrength().setEmissiveStrength(1.6))
const [x0,x1,z0,z1,y0,y1,t]=[-1.224,.582,-.621,.185,.908,.914,.006] // runs around the outside, just under the top
add('desk',joinPrimitives([box([x0,y0,z1-t],[x1,y1,z1]),box([x0,y0,z0],[x1,y1,z0+t]),box([x0,y0,z0+t],[x0+t,y1,z1-t]),box([x1-t,y0,z0+t],[x1,y1,z1-t])]),led)
add('pad',box([-.688,.943,-.277],[.232,.946,.136]),mat('Pad',[.018,.021,.027],.92))

// monitor: stretched so the screen keeps the 1.907:1 shape the desktop is laid out for
// the side bezels are narrowed to a third (the screen edge is at x=.22)
{const A=prims.Monitor.getAttribute('POSITION'),v=[];for(let i=0;i<A.getCount();i++){A.getElement(i,v);const x=Math.abs(v[0]);if(x>.2201){v[0]=Math.sign(v[0])*(.22+(x-.22)/3);A.setElement(i,v)}}}
const mon=place(prims.Monitor,[1.574,1.863,1.574],[-.32,.943,-.4]),I=mon.getIndices(),P=mon.getAttribute('POSITION')
const area=i=>{const [a,b,c]=[0,1,2].map(k=>P.getElement(I.getScalar(i+k),[])),u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]);return u[0]*v[1]-u[1]*v[0]} // facing +z
const order=[...Array(I.getCount()/3).keys()].sort((a,b)=>area(b*3)-area(a*3)),pick=s=>d.createAccessor().setType('SCALAR').setBuffer(buf).setArray(new Uint16Array(s.flatMap(t=>[0,1,2].map(k=>I.getScalar(t*3+k)))))
const scr=mon.clone().setIndices(pick(order.slice(0,2)));mon.setIndices(pick(order.slice(2)))
add('monitor',mon,mat('Plastic',[.02,.021,.024],.4,.3))
add('monitor',scr,mat('Screen_Final',[.01,.012,.016],.15))

prims.Klavesnice.getMaterial().setName('Keys')
add('keyboard',less(place(prims.Klavesnice,[.9,.9,.9],[-.32,.946,-.04],true),.5,.001))
// the mouse is only 100 triangles: share its corners and average the normals so it reads as rounded
const mp=prims.Mouse; mp.setAttribute('NORMAL',null).setAttribute('TEXCOORD_0',null); weldPrimitive(mp)
{const P=mp.getAttribute('POSITION'),I=mp.getIndices(),N=new Float32Array(P.getCount()*3)
  for(let i=0;i<I.getCount();i+=3){const k=[0,1,2].map(j=>I.getScalar(i+j)),[a,b,c]=k.map(q=>P.getElement(q,[])),u=b.map((x,j)=>x-a[j]),v=c.map((x,j)=>x-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; for(const q of k) for(let j=0;j<3;j++) N[q*3+j]+=n[j]}
  for(let i=0;i<N.length;i+=3){const l=Math.hypot(N[i],N[i+1],N[i+2])||1; for(let j=0;j<3;j++) N[i+j]/=l}
  mp.setAttribute('NORMAL',d.createAccessor().setType('VEC3').setArray(N).setBuffer(buf))}
add('mouse',place(prims.Mouse,[1.4,1.4,1.4],[.01,.946,-.03]),mat('Black',[.02,.02,.022],.4))

await d.transform(prune(),dedup(),
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:82}),
  weld(),prune(),unpartition(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
root.getAsset().extras={license:'CC0-1.0 (http://creativecommons.org/publicdomain/zero/1.0/)',source:'see tools/build_desk.mjs'}
root.listExtensionsUsed().filter(e=>['KHR_draco_mesh_compression','KHR_materials_clearcoat'].includes(e.extensionName)).forEach(e=>e.dispose())
await io.write(out,d)
