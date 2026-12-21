// Run with node --experimental-loader ./tests/three.mjs tests/resistance.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const skin=hide()
const {clearFallen}=await import('../dist/trunk-contact.js')
const {fallen,injury}=await import('../dist/anatomy.js')
const {jaws}=await import('../dist/jaws.js')
const dt=1/60,v=(...args)=>new T.Vector3(...args)
function spawn(i,z,angle,id){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[i],.23,z,angle,id)
 a.vigor=1
 return a
}
function pair(i,d,down){
 const a=spawn(25,-11.6,0,6),b=spawn(i,-11.6+d,1.48,2)
 const items=[],herd=[b,a]
 const bite=jaws({herd,items,notice:()=>{},audio:()=>{},S:{parked:{}},blockers:[],built:[]})
 bite.step(a,0)
 a.control.down=a.control.ty=down
 function tick(n){
  for(let i=0;i<n;i++){
   bite.step(a,dt)
   b.animate(dt,i*dt);a.animate(dt,i*dt)
   clearFallen(a,herd,dt)
   bite.resolve()
  }
 }
 return {a,b,tick,bite,items,herd}
}
for(const [id,d,y] of [[5,4.52,.98],[6,4.7,.74],[12,7,.75]]){
 const {a,b,tick,bite,items,herd}=pair(id,d,y)
 if(b.big){
  fallen(b,items);tick(149)
  const before=a.root.position.z
  for(let i=0;i<110;i++){
   a.root.position.z+=.042
   a.control.tx=.26*Math.sin(i*.18)
   tick(1)
  }
  console.log('Carcass',before,a.root.position.z,b.fall.centre.toArray(),a.control.lift)
  assert.ok(a.root.position.z<before+3.9)
 }else{
  tick(43);bite.start(a);tick(17)
  console.log('Armour',b.def.ref,b.hp,b.plateStress?.length,bite.engaged)
  assert.ok(b.hp<b.maxHealth&&b.hp>0&&b.plateStress.length===1)
  for(const part of [b.shell,b.spines]){
   assert.ok(part.geometry.attributes.position.array.every(Number.isFinite))
  }
  assert.ok(Number.isFinite(b.face.position.lengthSq()+b.face.rotation.x))
  const strike=()=>injury(b,{point:b.body.localToWorld(b.plateStress[0].pt.clone()),dir:v(1,0,0),zone:'armour'},'crush',24,items)
  const first=strike(),second=strike()
  assert.ok(second.damage>first.damage&&b.plateStress.length===1)
  assert.ok(!b.cuts)
 }
}
for(const mode of ['rest','swipe','quick','reverse']){
 const {a,b,tick,bite}=pair(2,4.61,.81)
 tick(49);bite.start(a);tick(24);bite.move(0,-271);tick(44)
 assert.ok(b.haul.h>1.3&&bite.engaged)
 if(mode!=='rest')bite.move(-180,0)
 if(mode!=='quick')tick(8)
 if(mode==='reverse'){
  bite.move(365,0);tick(10)
  assert.ok(b.cuts?.length===1&&!bite.engaged&&bite.eating)
  console.log(mode,b.hp,b.recoil.x)
 }else{
  bite.release();tick(5)
  console.log(mode,b.hp,b.recoil.x)
  assert.ok(!bite.engaged&&!b.cuts)
  if(mode==='rest')assert.ok(Math.abs(b.recoil.x)<1.2)
  else assert.ok(b.recoil.x>1.7)
 }
}
