// usage: node build_guestbook.mjs <folder with Poly Haven clipboard/ and stationery_supplies/ (1k glTF)> <out.glb>
// needs: @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp
import {NodeIO,getBounds} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {prune,weld,simplify,textureCompress,meshopt,mergeDocuments,unpartition} from '@gltf-transform/functions'
import {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer'
import sharp from 'sharp'
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const [,,src,out]=process.argv
const d=await io.read(`${src}/clipboard/clipboard.gltf`)
mergeDocuments(d,await io.read(`${src}/stationery_supplies/stationery_supplies.gltf`))
const root=d.getRoot(),[scene,extra]=root.listScenes(),nodes=Object.fromEntries(root.listNodes().map(n=>[n.getName().replace('stationery_supplies_',''),n]))
extra.dispose()
const centre=n=>{const b=getBounds(n);return b.min.map((v,i)=>(v+b.max[i])/2)}
// pencil cup standing on y=0 with a few pencils in it, tips up
const cup=d.createNode('cup'); scene.addChild(cup)
const cb=getBounds(nodes.pencilcup),cc=centre(nodes.pencilcup),t=nodes.pencilcup.getTranslation()
nodes.pencilcup.setTranslation([t[0]-cc[0],t[1]-cb.min[1],t[2]-cc[2]]); cup.addChild(nodes.pencilcup)
const keep=[['pencil_new_a',.16,.012,.008],['pencil_used',-.2,-.012,-.006],['pen_fancy',.05,.004,-.016]]
for(const [name,tilt,x,z] of keep){
  const n=nodes[name],c=centre(n),b=getBounds(n),p=n.getTranslation(); n.setTranslation(p.map((v,i)=>v-c[i]))
  const a=-Math.PI/2-tilt,g=d.createNode(name+'_pose').setRotation([0,0,Math.sin(a/2),Math.cos(a/2)]).setTranslation([x,.012+(b.max[0]-b.min[0])/2,z])
  g.addChild(n); cup.addChild(g)
}
for(const k in nodes) if(!['clipboard','pencilcup',...keep.map(x=>x[0])].includes(k)) nodes[k].dispose()
await d.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio:.5,error:.0005}),
  textureCompress({encoder:sharp,targetFormat:'webp',resize:[512,512],quality:80}),prune(),unpartition(),meshopt({encoder:MeshoptEncoder,level:'medium'}))
await io.write(out,d)
