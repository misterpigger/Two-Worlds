// Run with node --experimental-loader ./tests/three.mjs tests/fire.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {brand}=await import('../dist/fire.js'),{choose}=await import('../dist/choices.js')
const {animal,hide}=await import('../dist/fauna.js'),{terrain,v}=await import('../dist/island.js')
const {stock}=await import('../dist/range.js'),{camp}=await import('../dist/camp.js')
const world=new T.Group(),skin=hide()
const built=[],coast={world,materials:Object.fromEntries(['wood','rope','leaves','rock'].map(x=>[x,new T.MeshStandardMaterial()])),items:[],trees:[],solids:[],addCircle(){}}
const yard=camp(coast,{built:[]},built,[])
for(const kind of ['shelter','fire','fence']){
 const o=yard.assemble([kind,4*built.length,0,0]),shapes=new Set()
 const base=o.root.position.clone()
 for(let i=0;i<4;i++){
  choose(kind==='fire'?'campfire':kind,i)
  let n=0
  o.root.traverse(q=>{
   if(!q.isMesh)return
   q.geometry.computeBoundingSphere()
   assert.ok(Number.isFinite(q.geometry.boundingSphere.radius))
   n+=q.geometry.attributes.position.count/3
  })
  shapes.add(n)
  assert.ok(base.equals(o.root.position))
 }
 assert.equal(shapes.size,4)
}
const arm=new T.Object3D()
arm.position.set(.19,terrain(0,-12)+1.4,-12)
const herd=[],blockers=[]
const torch=brand({world,S:{parked:{}},p:{bones:{LeftArm:arm},useStamina(){}},forward:()=>v(0,0,1),gripHand(B,side){assert.equal(side,'Left')},blockers,built,herd,items:[],bleed(){},audio(){},notice(){},friend:()=>null})
for(let i=0;i<4;i++){
 choose('torch',i);choose('flame',i)
 const a=herd[0]=animal(world,new T.MeshBasicMaterial(),skin,stock.find(o=>o.mark==='pipe'),0,-10.71,1.57,13,terrain)
 a.animate(.05,.1)
 const health=a.hp
 blockers.push({x:.23,z:-11.59,r:.185})
 let strikes=0
 for(let j=0;j<90;j++){
  if(j===15||j===55)torch.input('mousedown',{button:0})
  if(j===22||j===62)torch.input('mouseup',{button:0})
  if(j===45)blockers.length=0
  const previous=a.hp
  torch.tick(1/60,-.1,j/60)
  assert.ok(torch.lamp.intensity>0&&Number.isFinite(torch.lamp.position.length()))
  if(j<55)assert.equal(a.hp,health,'idle flame and obstructed blows must not hit')
  if(a.hp<previous)strikes++
 }
 assert.equal(strikes,1)
 torch.hide()
 assert.equal(torch.lamp.intensity,0)
 console.log('Torch',i,health-a.hp)
}
// Mirroring the shoulder must not reverse mouse steering.
herd.length=0
torch.tick(1/60,0,2)
const restX=torch.lamp.position.x
assert.ok(restX>arm.position.x)
torch.input('mousedown',{button:0})
for(const sign of [1,-1]){
 torch.input('mousemove',{movementX:sign>0?135:-270,movementY:0})
 for(let i=0;i<32;i++)torch.tick(1/60,0,2+i/60)
 assert.ok(sign*(restX-torch.lamp.position.x)>.23,'torch must swing with the mouse')
}
torch.input('mouseup',{button:0})
torch.hide()
const {platform}=await import('../dist/jobs.js')
const mount=animal(world,new T.MeshBasicMaterial(),skin,stock.find(o=>o.mark==='high'),0,-14,0,9,terrain)
platform(mount,{deck:true,awning:true},coast.materials)
assert.ok(mount.deck&&mount.roof)
const at=mount.deck.position.clone()
const combos=new Set()
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
 choose('deck',i);choose('awning',j)
 assert.ok(at.equals(mount.deck.position))
 const counts=[0,0]
 mount.deck.traverse(q=>{
  if(!q.isMesh)return
  q.geometry.computeBoundingSphere()
  assert.ok(Number.isFinite(q.geometry.boundingSphere.radius))
  counts[+(q.parent===mount.roof)]+=q.geometry.attributes.position.count
 })
 combos.add(counts.join(','))
}
assert.equal(combos.size,16)
console.log(combos.size,'platform/awning combinations')
