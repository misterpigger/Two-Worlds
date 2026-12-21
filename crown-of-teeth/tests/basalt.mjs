// From dist run node --experimental-loader ../tests/three.mjs ../tests/basalt.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const {prepare}=await import('../dist/basalt.js'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync('animals/Basalt.glb')).buffer,'')
const kit=prepare(scene),geo=kit.trunk,ix=geo.index.array,pts=geo.attributes.position.array
const edges=[]
for(let j=0;j<ix.length;j+=3)for(let k=0;k<3;k++){
 const u=ix[j+k]*3,v=ix[j+(k+1)%3]*3
 if(pts[u+2]<.55||pts[u+2]>1.69)continue
 const dist=()=>Math.hypot(pts[u]-pts[v],pts[u+1]-pts[v+1],pts[u+2]-pts[v+2])
 const rest=dist();if(rest>.009)edges.push(()=>dist()/rest)
}
const a=animal(new T.Group(),new T.MeshBasicMaterial(),hide(),stock[25],1,-4,0,2,terrain,kit)
const q=a.root.position,dt=1/60
let max=0,min=1,p99=0,slip=0
for(let i=0;i<360;i++){
 const yaw=Math.sin(i/41)*1.5
 a.yaw=a.root.rotation.y=yaw;a.speed=3.1
 q.x+=Math.sin(yaw)*a.speed*dt;q.z+=Math.cos(yaw)*a.speed*dt;q.y=terrain(q.x,q.z)
 a.control={x:Math.sin(i/18),down:.28+.76*Math.cos(i/25),gape:.46+.46*Math.cos(i/9),pull:0,brace:0}
 a.animate(dt,i*dt);a.root.updateMatrixWorld(true)
 assert.ok(pts.every(Number.isFinite))
 for(const l of a.legs)if(l.loaded&&l.plant){
  const pt=l.foot.getWorldPosition(new T.Vector3())
  slip=Math.max(slip,Math.hypot(pt.x-l.plant.x,pt.z-l.plant.z))
 }
 for(const [j,obj] of [a.muzzle,a.jaw].entries()){
  for(const tip of obj.userData.cusps)assert.ok(obj.localToWorld(tip.clone()).distanceTo(a.basalt.skins[j].localToWorld(tip.clone()))<1e-5)
 }
 if(i%6===0){
 const lens=edges.map(fn=>fn()).sort((a,b)=>a-b)
 max=Math.max(max,lens.at(-1));min=Math.min(min,lens[0]);p99=Math.max(p99,lens[Math.floor(lens.length*.99)])
 }
}
console.log({max,min,p99,slip})
assert.ok(slip<.001,'support foot drifted')
assert.ok(min>.55&&max<1.35&&p99<1.28,'neck edge length regression')
