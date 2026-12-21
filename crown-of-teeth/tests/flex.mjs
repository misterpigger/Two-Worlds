// Run with node --experimental-loader ./tests/three.mjs tests/flex.mjs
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
const a=spawn(stock.findIndex(x=>x.ref==='Tyrannosaurus'))
const g=a.shell.geometry,u=g.attributes.position.array.slice(),out=g.attributes.position.array,idx=g.index.array
for(const x of [0,1,-1]){
 a.control={x,down:1.04,gape:.95}
 for(let i=0;i<60;i++)a.animate(1/60,i/60)
 let top=0,big=0,shortest=1
 for(let i=0;i<idx.length;i++){
  const m=3*idx[i],n=3*idx[i%3===2?i-2:i+1]
  if(u[m+2]<.36||u[m+1]<1)continue
  const gap=b=>Math.hypot(b[m]-b[n],b[m+1]-b[n+1],b[m+2]-b[n+2])
  const strain=gap(out)/Math.max(.001,gap(u))
  top=Math.max(top,strain)
  shortest=Math.min(shortest,strain)
  big=Math.max(big,gap(out))
 }
 assert.ok(shortest>.25,`Pinched to ${shortest} at yaw ${x}`)
 assert.ok(top<1.42&&big<.09,`Neck edge ratio ${top} at yaw ${x}`)
}
// Compare the distal neck ring in skull space during motion, including
// the frames in a reversal where the chest has not yet caught up.
const rest=g.attributes.resting
const pins=[]
for(let i=0;i<rest.count;i++)if(rest.getZ(i)/a.scale>1.63)pins.push(i)
assert.ok(pins.length>30)
const local=v()
for(let tick=0;tick<150;tick++){
 a.control.x=tick%40<20?-1:1
 a.control.down=tick%50<25?1.04:-.49
 a.control.gape=tick%30<15?.87:0
 a.animate(1/60,tick/60)
 a.face.updateMatrix()
 const inv=a.face.matrix.clone().invert()
 for(const i of pins){
  local.fromBufferAttribute(g.attributes.position,i).applyMatrix4(inv)
  const expected=v().fromBufferAttribute(rest,i).divideScalar(a.scale).sub(v(0,1.675,1.736))
  assert.ok(local.distanceTo(expected)<.0001,`Skull slip on frame ${tick}`)
 }
}
console.log('Nape holds through rapid reversals',pins.length)
// Measure the skin against the authored mesh, not a breathing idle pose.
// Include diagonals and triangle areas so a folded quad can't pass just
// because its outer edges are still long enough.
const bind=rest.array.map(x=>x/a.scale),tri=[]
function edge2(buf,j,k){
 return (buf[j]-buf[k])**2+(buf[j+1]-buf[k+1])**2+(buf[j+2]-buf[k+2])**2
}
function area2(buf,i,j,k){
 const x=buf[j]-buf[i],y=buf[j+1]-buf[i+1],z=buf[j+2]-buf[i+2]
 const u=buf[k]-buf[i],v=buf[k+1]-buf[i+1],w=buf[k+2]-buf[i+2]
 return (y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2
}
for(let n=0;n<idx.length;n+=3){
 const i=idx[n]*3,j=idx[n+1]*3,k=idx[n+2]*3
 if(bind[i+2]<.46||bind[i+1]<.84||g.attributes.muscle.array[i/3])continue
 const area=area2(bind,i,j,k)
 if(area>1e-13)tri.push([i,j,k,edge2(bind,i,j),edge2(bind,j,k),edge2(bind,k,i),area])
}
let shortest=1,longest=1,thin=1,fat=1
for(let tick=0;tick<280;tick++){
 const side=tick%76<38?1:-1
 a.speed=3.4
 a.root.position.z+=a.speed/60
 a.control={x:side,down:tick%147<105?1.04:-.49,gape:tick%56<30?.91:0,pull:tick%145<47?1:0,brace:tick%134<24?1:0}
 a.animate(1/60,tick/60)
 for(const [i,j,k,d1,d2,d3,area] of tri){
  const u=edge2(out,i,j)/d1,v=edge2(out,j,k)/d2,w=edge2(out,k,i)/d3,s=area2(out,i,j,k)/area

  shortest=Math.min(shortest,u,v,w);longest=Math.max(longest,u,v,w)
  thin=Math.min(thin,s);fat=Math.max(fat,s)
 }
}
assert.ok(tri.length>9000)
assert.ok(shortest>.43**2&&longest<1.40**2,'Excessive strain during loaded gait')
assert.ok(thin>.43**2&&fat<1.42**2,'Folded or stretched neck panel')
console.log('Moving neck edges and triangle areas',tri.length,[shortest,longest,thin,fat].map(Math.sqrt))
// Verify lighting responds to the same pose as the collision mesh.
const lit=g.attributes.normal.array.slice()
g.computeVertexNormals()
for(let i=0;i<lit.length;i++)assert.ok(Math.abs(lit[i]-g.attributes.normal.array[i])<.00001)
for(const kind of ['arrow','glass','spear']){
 const target=spawn(1),pos=target.body.localToWorld(v(0,1.66,1.4)),hit=trace(target,pos.clone().add(v(4,0,0)),pos.clone().add(v(-3,0,0)))
 assert.equal(hit.zone,"neck")
 const intact=target.shell.geometry.index.count
 injury(target,hit,kind,kind==="glass"?71.76:kind==="spear"?28:52,[])
 for(let tick=0;tick<120;tick++)target.animate(1/60,tick/60)
 assert.ok(target.hp>0&&target.hp<51&&!target.fall&&!target.cuts?.length)
 assert.equal(target.shell.geometry.index.count,intact)
}
