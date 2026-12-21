// Run with node --experimental-loader ./tests/three.mjs tests/trauma.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const skin=hide()
const {centre,trace,injury,fallen}=await import('../dist/anatomy.js')
const {mouthContact}=await import('../dist/jaws.js')
const {tailStep,tailHits}=await import('../dist/impact.js')
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ground=()=>0
function spawn(i,x=0,z=0,yaw=0){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[i],x,z,yaw,2,ground)
 for(let i=0;i<30;i++)a.animate(1/60,i/60)
 a.root.updateMatrixWorld(true)
 return a
}
for(const i of [25,1,6,5,...stock.map((_,i)=>i).filter(i=>![25,1,6,5].includes(i))]){
 const a=spawn(i),items=[]
 const h=centre(a),u=trace(a,h.clone().add(v(4,0,0)),h)
 assert(u,'chest '+a.def.ref)
 const l=a.legs[0]
 const mid=l.bind.clone().add(l.delta).lerp(l.ankleBind.clone().add(l.hock),.59)
 const target=a.body.localToWorld(mid)
 const strike=()=>trace(a,target.clone().add(v(l.sg*3,0,0)),target.clone().add(v(-l.sg*.25,0,0)))
 const contact=strike()
 assert.equal(contact?.zone===l,true,'limb '+a.def.ref)
 injury(a,contact,'arrow',14,items)
 assert(a.load<1&&l.hurt>0)
 const r=injury(a,strike(),'crush',210,items)
 assert.equal(r.zone,'severed')
 assert.equal(a.hp,0)
 fallen(a,items)
 assert.equal(items.length,1)
 for(let i=0;i<42;i++)a.animate(.08,i*.08)
 a.root.updateMatrixWorld(true)
 assert(a.shell.geometry.attributes.position.array.every(Number.isFinite))
 assert(a.parts[0].node.position.y>=0)
 for(const c of a.fall.chains)for(let k=1;k<4;k++){
  const length=c.points[k].distanceTo(c.points[k-1])
  assert(length<c.rest[k]*1.24,a.def.ref+' length '+length/c.rest[k])
 }
 console.log(a.def.ref,'ok')
}
for(const i of [25,6,5]){
 const a=spawn(i,0,0,i===25?0:Math.PI),d=i===25?4.51:a.scale*(i===5?2.58:3.26)
 const b=spawn(1,0,d,1.48)
 if(i===25){
  a.control={gape:1,down:.69,x:0}
  for(let n=0;n<30;n++)a.animate(1/60,n/60)
  assert(mouthContact(a,b))
  a.control.x=1;a.control.down=-.3
  for(let n=0;n<30;n++)a.animate(1/60,n/60)
  assert(!mouthContact(a,b))
 }else{
  a.lash={age:0,hit:new Set(),angle:0}
  for(let n=0;n<51;n++){
   tailStep(a,1/60);a.animate(1/60,n/60)
   tailHits(a,[a,b],{parked:{}},[],null,console.log,()=>{},[])
  }
  assert(b.hp<51,'miss '+a.weapon)
 }
}
for(const i of [1,25]){
 const a=spawn(i),c=centre(a)
 const h=trace(a,c.clone().add(v(4,0,0)),c)
 assert.equal(injury(a,h,'spear',90,[]).zone,'heart')
 const b=spawn(i),x=b.face.getWorldPosition(v())
 assert.equal(injury(b,trace(b,x.clone().add(v(3,0,0)),x),'spear',18,[]).zone,'head')
}

// One narrow, non-cardiac organ strike should leave large game fighting.
for(const zone of ['lung','liver']){
 const a=spawn(7),h=centre(a),contact=trace(a,h.clone().add(v(4,0,0)),h)
 const result=injury(a,{...contact,zone},'glass',96.876,[])
 assert(a.hp>0&&a.hp<a.maxHealth&&a.bloodLoss>0,zone)
 assert.equal(result.zone,zone)
}
