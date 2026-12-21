// From dist run node --experimental-loader ../tests/three.mjs ../tests/hip.mjs ../../foundry/checkfull
import fs from 'node:fs'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const {prepare}=await import('../dist/basalt.js'),{GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
const {scene}=await new GLTFLoader().parseAsync(Uint8Array.from(fs.readFileSync('animals/Basalt.glb')).buffer,'')
const kit=prepare(scene),geo=kit.trunk,ix=geo.index.array,pts=geo.attributes.position.array
fs.mkdirSync(process.argv[2],{recursive:true});fs.writeFileSync(process.argv[2]+'/base',Buffer.from(pts.buffer))
const a=animal(new T.Group(),new T.MeshBasicMaterial(),hide(),stock[25],1,-4,0,2,terrain,kit)
const q=a.root.position,dt=1/60
const dir=process.argv[2]
fs.mkdirSync(dir,{recursive:true})
fs.writeFileSync(dir+'/ix',Buffer.from(new Uint32Array(ix).buffer))
fs.writeFileSync(dir+'/rest',Buffer.from(pts.buffer))
fs.writeFileSync(dir+'/muscle',Buffer.from(geo.attributes.muscle.array.buffer))
for(let i=0;i<360;i++){
 const yaw=i<120?0:Math.sin((i-120)/41)*1.5
 a.yaw=a.root.rotation.y=yaw;a.speed=i<120?1.52:3.1
 q.x+=Math.sin(yaw)*a.speed*dt;q.z+=Math.cos(yaw)*a.speed*dt;q.y=terrain(q.x,q.z)
 a.control={x:i<120?0:Math.sin(i/18),down:i<120?.09:.28+.76*Math.cos(i/25),gape:.46+.46*Math.cos(i/9),pull:0,brace:0}
 a.animate(dt,i*dt)
 fs.writeFileSync(dir+'/'+i,Buffer.from(pts.buffer))
}
