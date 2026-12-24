// usage: node build_figures.mjs <astronaut.glb> <folder with Poly Haven baseball_01/ and baseball_bat/ (1k glTF)> <out.glb>
// needs: @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import {NodeIO,getBounds} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {prune,weld,simplify,textureCompress,meshopt,mergeDocuments,unpartition,clearNodeTransform} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const [,,astro,src,out]=process.argv
const d=await io.read(astro),root=d.getRoot()
const n0=root.listNodes().find(n=>n.getMesh()),prim=n0.getMesh().listPrimitives()[0],mat=prim.getMaterial()

// red accents, painted into the colour texture by where each texel sits on the body (height 1, facing +z)
const red=([x,y,z])=>{const a=Math.abs(x),arm=.51*(a-.18)+.86*(.08-y)
  return y<-.4                                            // boots
    || (a>.198&&y>.22&&y<.37&&z>-.09)                     // ear pads
    || (a>.15&&z>-.085&&y>-.13&&y<.1&&arm>.068&&arm<.105) // arm bands
    || (a>.044&&a<.108&&y>-.124&&y<-.058&&z>.172)}        // chest knobs
const tex=mat.getBaseColorTexture(),{data,info}=await sharp(tex.getImage()).removeAlpha().raw().toBuffer({resolveWithObject:true}),{width:W,height:H}=info
const P=prim.getAttribute('POSITION'),U=prim.getAttribute('TEXCOORD_'+mat.getBaseColorTextureInfo().getTexCoord()),I=prim.getIndices().getArray(),wm=n0.getWorldMatrix()
const world=([x,y,z])=>[0,1,2].map(i=>wm[i]*x+wm[4+i]*y+wm[8+i]*z+wm[12+i])
const done=new Uint8Array(W*H)
for(let t=0;t<I.length;t+=3){
  const p=[0,1,2].map(k=>world(P.getElement(I[t+k],[]))),u=[0,1,2].map(k=>{const e=U.getElement(I[t+k],[]);return [e[0]*W-.5,e[1]*H-.5]})
  const den=(u[1][1]-u[2][1])*(u[0][0]-u[2][0])+(u[2][0]-u[1][0])*(u[0][1]-u[2][1]); if(!den) continue
  const xs=u.map(a=>a[0]),ys=u.map(a=>a[1])
  for(let y=Math.max(0,Math.floor(Math.min(...ys))-1);y<=Math.min(H-1,Math.ceil(Math.max(...ys))+1);y++) for(let x=Math.max(0,Math.floor(Math.min(...xs))-1);x<=Math.min(W-1,Math.ceil(Math.max(...xs))+1);x++){
    const a=((u[1][1]-u[2][1])*(x-u[2][0])+(u[2][0]-u[1][0])*(y-u[2][1]))/den,b=((u[2][1]-u[0][1])*(x-u[2][0])+(u[0][0]-u[2][0])*(y-u[2][1]))/den,c=1-a-b
    const m=Math.min(a,b,c); if(m<-.15||done[y*W+x]) continue
    const q=[0,1,2].map(i=>a*p[0][i]+b*p[1][i]+c*p[2][i]); if(!red(q)) continue
    done[y*W+x]=1; const o=(y*W+x)*3,l=Math.min(1.1,.35+(data[o]+data[o+1]+data[o+2])/3/255*.8); data[o]=200*l; data[o+1]=18*l; data[o+2]=38*l
  }
}
tex.setImage(await sharp(data,{raw:{width:W,height:H,channels:3}}).png().toBuffer()).setMimeType('image/png')

// each figure becomes one node standing on y=0 (the bat lies along x)
for(const a of ['baseball_01','baseball_bat']) mergeDocuments(d,await io.read(`${src}/${a}/${a}.gltf`))
const [scene,...rest]=root.listScenes(),meshes=root.listNodes().filter(n=>n.getMesh()),old=root.listNodes().filter(n=>!n.getMesh())
meshes.forEach((n,i)=>{const w=n.getWorldMatrix(); scene.addChild(n); n.setMatrix(w); n.setName(['astronaut','baseball','bat'][i])})
rest.forEach(s=>s.dispose()); old.forEach(n=>n.dispose())
for(const n of meshes){
  if(n.getName()==='bat') n.setRotation([0,Math.SQRT1_2,0,Math.SQRT1_2])
  const b=getBounds(n),t=n.getTranslation(); n.setTranslation([t[0]-(b.min[0]+b.max[0])/2,t[1]-b.min[1],t[2]-(b.min[2]+b.max[2])/2]); clearNodeTransform(n)
}
prim.setAttribute('TANGENT',null)
for(const m of root.listMaterials()) if(m!==mat){const t=m.getBaseColorTexture(); t.setImage(await sharp(t.getImage()).resize(512,512).png().toBuffer()).setMimeType('image/png')}
await d.transform(prune({keepAttributes:false}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.35,error:.001}),
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],slots:/^(?!.*baseColor).*$/,quality:80}),textureCompress({encoder:sharp,targetFormat:'webp',slots:/baseColor/,quality:82}),
  prune(),unpartition(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
await io.write(out,d)
for(const n of root.listNodes()) console.log(n.getName(),n.getMesh()?.listPrimitives()[0].getIndices().getCount()/3)
