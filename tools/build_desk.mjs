// usage: node build.mjs <original.glb> <out.glb>
import {NodeIO} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dedup,prune,weld,simplify,flatten,join,textureCompress,meshopt} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const d=await io.read(process.argv[2]),root=d.getRoot()
const tris=()=>root.listNodes().reduce((s,n)=>s+(n.getMesh()?.listPrimitives().reduce((a,p)=>a+p.getIndices().getCount()/3,0)||0),0)
console.log('before',tris(),root.listMeshes().length)
const drop=['Chair_12','Cables and Socket_2','Cable_1','PC_10','LapTop_11','Phone_13','Phone Stand_14']
for(const n of root.listNodes()) if(drop.includes(n.getName())){ n.traverse(c=>{if(c!==n)c.setMesh(null)}); n.dispose() }
// the site paints its own screen, and the world-map mat becomes a plain dark one
for(const m of root.listMaterials()){
  if(m.getName()==='Screen_Final') m.setBaseColorTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null).setBaseColorFactor([.01,.012,.016,1]).setEmissiveFactor([0,0,0])
  if(m.getName()==='Mouse_Pad_Final') m.setBaseColorTexture(null).setBaseColorFactor([.018,.021,.027,1]).setRoughnessFactor(.92)
}
// one group per object, meshes named <object>__<material>
const names={'Mouse_0':'mouse','Table_9':'desk','Light_3':'desk','Table Control_6':'desk','Table Legs_7':'desk','Monitor_4':'monitor','Mouse Pad_5':'pad','Tastatura Podloga.001_8':'keyboard'}
const obj=n=>{for(let p=n;p;p=p.getParentNode?.()) if(names[p.getName()]) return names[p.getName()]}
const scene=root.listScenes()[0],groups={}
for(const n of root.listNodes().filter(n=>n.getMesh())){
  const k=obj(n)
  const w=n.getWorldMatrix(); n.setName(k); n._w=w
  groups[k]??=[]; groups[k].push(n)
}
for(const k in groups){const g=d.createNode(k); scene.addChild(g); for(const n of groups[k]){ g.addChild(n); n.setMatrix(n._w); const m=n.getMesh(); m.setName(k); n.setName(k+'__'+m.listPrimitives()[0].getMaterial().getName()) }}
await d.transform(dedup(),prune())
await d.transform(join({keepNamed:false}),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.5,error:.0001}))
await d.transform(
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],slots:/^(?!.*baseColor).*$/,quality:80}),
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[1024,1024],slots:/baseColor/,quality:82}),
  prune(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
root.getAsset().extras={source:root.getAsset().extras?.source,author:root.getAsset().extras?.author,license:root.getAsset().extras?.license}
await io.write(process.argv[3],d)
console.log('after',tris())
for(const g of scene.listChildren()){console.log(g.getName(),!!g.getMesh());g.listChildren().forEach(n=>console.log('  ',n.getName(),n.getMesh()?.listPrimitives().map(p=>p.getIndices().getCount()/3+' '+p.getMaterial().getName()).join(' | ')))}
