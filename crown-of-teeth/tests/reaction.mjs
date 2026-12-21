// Run with node --experimental-loader ./tests/three.mjs tests/reaction.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const {injury,centre,trace,fallen}=await import('../dist/anatomy.js')
const {choose}=await import('../dist/choices.js')
const skin=hide()
function spawn(i){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[i],.2,-12,0,i,terrain)
 a.animate(.05,.1)
 return a
}
// Signed volume of the original closed skin. A limb collapsing through
// the opposite flank subtracts space even if the ribs stay above ground.
function volume(a){
 const g=a.shell.geometry,p=g.attributes.position
 const indices=g.index.array
 const x=new T.Vector3(),y=x.clone(),z=x.clone()
 let sum=0
 for(let i=0;i<indices.length;i+=3){
  x.fromBufferAttribute(p,indices[i])
  y.fromBufferAttribute(p,indices[i+1])
  z.fromBufferAttribute(p,indices[i+2])
  sum+=x.dot(y.cross(z))
 }
 return sum/6
}
for(let id=0;id<stock.length;id++){
 const a=spawn(id),before=volume(a)
 fallen(a,[])
 for(let n=0;n<48;n++)a.animate(1/16,.1+n/16)
 const retained=volume(a)/before
 assert(retained>.9&&retained<1.17,a.def.ref+' displaced volume '+retained)
 for(const l of a.legs){
  const upper=l.bind.clone().add(l.delta)
  assert(upper.x*l.sg>0,a.def.ref+' femur crossed body')
 }
 console.log(a.def.ref,retained.toFixed(3))
}
const outcomes=new Set()
for(let mode=0;mode<4;mode++){
 choose('reaction',mode);choose('fall',mode)
 const a=spawn(17)
 const c=centre(a),hit=trace(a,c.clone().add(new T.Vector3(2,0,0)),c)
 assert(hit)
 const result=injury(a,hit,'punch',4,[],()=>assert.fail('bloody punch'))
 assert(result.damage>0&&a.hp>0&&a.impactBrake>.5)
 assert.equal(a.damage.length,0)
 const where=a.face.getWorldPosition(new T.Vector3())
 for(let n=0;n<8;n++)a.animate(1/60,.1+n/60)
 const displacement=where.distanceTo(a.face.getWorldPosition(new T.Vector3()))
 assert(displacement>.06,'no recoil '+mode)
 outcomes.add(displacement.toFixed(3))
 for(let n=0;n<28;n++)a.animate(1/20,.3+n/20)
 assert.equal(a.impactBrake,0)
 a.speed=2;fallen(a,[])
 for(let n=0;n<60;n++)a.animate(1/20,2+n/20)
 assert(a.fall.grounded&&a.fall.roll>1)
}
assert.equal(outcomes.size,4)
console.log('Small animal response displacement (m)',...outcomes)
const {jaws}=await import('../dist/jaws.js')
const material=new T.MeshBasicMaterial()
function paired(n,id,x,z,yaw){return animal(new T.Group(),material,skin,stock[n],x,z,yaw,id,terrain)}
// Hold the same lateral approach for each jaw. The handler supplies
// turning or towing input, with ground contacts and inertia integrated.
for(let i=0;i<4;i++){
 const a=paired(25,6,.23,-11.6,0),b=paired(1,2,.23,-6.88,1.48)
 const herd=[a,b],dt=1/60,drops=[]
 for(const key of ['tear','bite','wound','blood'])choose(key,i)
 const t=jaws({items:[],herd,S:{parked:{}},notice:()=>{},audio:()=>{},blockers:[],built:[],bleed:(p,d,n,s,k)=>drops.push([n,s,k])})
 a.vigor=1
 for(let j=-49;j<140;j++){
  if(j===0)t.start(a)
  if(i===0&&j===23)t.move(-131,-66)
  if(i===1&&j>=17)a.speed+=(-1.28-a.speed)*.092
  if(i===2&&j>=8&&(j-8)%15===0)t.move((j-8)%30===0?-164:263,0)
  t.step(a,dt)
  if(j>=0){
   a.root.position.z+=a.speed*dt
   if(b.grapple?.tow)b.root.position.addScaledVector(b.grapple.tow,dt)
   for(let q of herd)if(q.recoil){q.root.position.addScaledVector(q.recoil,dt);q.recoil.multiplyScalar(.87)}
   for(let q of herd)q.root.position.y=terrain(q.root.position.x,q.root.position.z)
  }
  for(let q of herd)q.animate(dt,(j+49)/60)
  t.resolve()
  if(j>10&&!t.engaged)break
 }
 assert(t.eating&&b.cuts?.length===1&&b.hp>0,'failed to tear '+i)
 assert(drops.length>=2)
 const mesh=b.cuts[0].mesh
 const styles=new Set()
 for(let n=0;n<4;n++){
  choose('wound',n);b.cuts[0].refresh()
  const rgb=mesh.geometry.attributes.color.array
  styles.add(rgb.reduce((sum,c)=>sum+c,0).toFixed(3))
 }
 assert.equal(styles.size,4)
 console.log('Bite, tear, blood and wound options',i,drops[0])
}
