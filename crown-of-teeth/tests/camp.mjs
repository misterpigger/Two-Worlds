// node --experimental-loader ./tests/three.mjs tests/camp.mjs
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {camp}=await import('../dist/camp.js')
const {choose}=await import('../dist/choices.js')
const {sin,cos,hypot}=Math
function create(records=[]){
 const world=new T.Group(),live=new Set(),built=[],S={built:records},animals=[]
 const coast={world,materials:Object.fromEntries(['wood','rope','leaves','rock'].map(x=>[x,new T.MeshStandardMaterial()])),items:[],trees:[],solids:[],
  addCircle(x,z,r,h){const c={x,z,r,h};live.add(c);return c},
  unStatic(c){assert(live.delete(c))}
 }
 const yard=camp(coast,S,built,animals)
 for(let r of records)yard.assemble(r)
 function place(k,x,z,a,actor=null,index=0){
  const {b,reason}=yard.check(k,x,z,a,actor,index)
  assert.equal(reason,'',k+' blocked: '+reason)
  const r=[k,b.x,b.z,b.a]
  S.built.push(r)
  return yard.assemble(r)
 }
 return {yard,live,place,S,built,animals,coast}
}
for(const angle of [0,.28,-1.73,2.4]){
 const {yard,live,place,S,built,animals}=create()
 let x,z
 search:for(x=5;x>=-28;x-=.5)for(z=-20;z<20;z+=.5){
  if([0,2.4].every(d=>!yard.check('foundation',x+sin(angle)*d,z+cos(angle)*d,angle).reason))break search
 }
 assert(z<20)
 assert.match(yard.check('wattle',x,z,0).reason,/frame/)
 for(let k of ['foundation','doorway','wattle','palmroof','fire']){
  const g=yard.preview(k)
  assert.ok(g.children.length)
  if(k!=='fire'){
   const camera=new T.PerspectiveCamera()
   assert.equal(g.levels.length,2)
   for(const [z,level] of [[3,0],[22,1],[16.4,1],[14,0]]){
    camera.position.z=z
    camera.updateMatrixWorld()
    g.update(camera)
    assert.equal(g.getCurrentLevel(),level)
    assert.equal(g.children.filter(o=>o.visible).length,1)
   }
  }
  g.traverse(n=>{
   if(n.isMesh){
    const geo=n.geometry
    assert.ok(Number.isFinite(geo.boundingSphere.radius))
    let max=0
    for(const i of geo.index.array)max=Math.max(max,i)
    assert.ok(max<geo.getAttribute('position').count)
    for(const attr of Object.values(geo.attributes))assert.ok(attr.array.every(Number.isFinite))
   }
  })
 }
 const f=place('foundation',x,z,angle)
 assert.equal(live.size,4)
 assert.notEqual(yard.check('foundation',x,z,angle).reason,'')
 const point=(d,a=angle)=>({x:x+d*sin(a),z:z+d*cos(a)})
 const roof=place('palmroof',x,z,0)
 assert.equal(roof.support,f)
 assert.equal(roof.kind,'shelter')
 assert.match(yard.check('palmroof',x,z,angle).reason,/already/)
 const skin=roof.fabric
 choose('shelter',3)
 assert.equal(roof.fabric,skin)
 const front=point(1.133)
 assert.match(yard.check('wattle',front.x,front.z,0,front).reason,/Step/)
 animals.push({hp:1,root:{position:front}})
 assert.match(yard.check('doorway',front.x,front.z,0).reason,/Wildlife/)
 animals.length=0
 for(const i of [1,2,3]){
  const side=point(1.133,angle+Math.PI/2*i)
  place('wattle',side.x,side.z,0)
  assert.ok(yard.intercept(side,f))
 }
 assert.match(yard.check('wattle',front.x,front.z,0).reason,/doorway/)
 const door=place('doorway',front.x,front.z,0)
 assert.equal(door.contacts.length,6)
 assert.equal(yard.intercept(front,f),false)
 assert.equal(live.size,37)
 const target=point(2.56)
 const f2=place('foundation',target.x,target.z,angle-.5)
 assert.ok(Math.abs(hypot(f2.x-x,f2.z-z)-2.4)<.001)
 assert.equal(f2.box.a,angle)
 assert.equal(yard.damage(door,13,0),false)
 assert.equal(door.record[4],83)
 const copy=create(JSON.parse(JSON.stringify(S.built)))
 assert.equal(copy.live.size,41)
 assert.equal(copy.built[5].record[4],83)
 for(const i of [1,2,3,4,5])assert.equal(copy.built[i].support,copy.built[0])
 assert.ok(copy.yard.damage(copy.built[0],250,0))
 assert.equal(copy.live.size,4)
 assert.equal(copy.S.built.length,1)
 assert.equal(copy.S.built[0][0],'foundation')
 for(let j=0;j<175;j++)copy.yard.update(1/60)
}
{
 const {yard,place,coast}=create()
 const herb={x:0,z:-8,root:new T.Group(),kind:'frond',id:12}
 const loose={x:0,z:-8,root:new T.Group(),kind:'wood',id:13}
 coast.items.push(herb,loose)
 const fire=place('fire',0,-8,0)
 assert.equal(herb.id,12)
 assert(!yard.contains(fire.box,herb,.31))
 assert.equal(herb.root.position.x,herb.x)
 assert.equal(herb.root.position.z,herb.z)
 assert.equal(loose.z,-8)
 fire.rack=new T.Group();fire.spit=new T.Group()
 for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){
  fire.record[7]=a;fire.record[8]=b
  yard.update(1/60)
  assert.equal(fire.spit.visible,!!a)
  assert.equal(fire.rack.visible,!!b)
 }
}
console.log('Camp meshes, snapping, occupancy, doorway clearance, rain shelter, saves and dependent collapse OK.')
{
 const {yard,place,S,built,coast,animals,live}=create()
 let z=-20;while(z<20&&yard.check("foundation",0,z,0).reason)z+=.25
 const f=place('foundation',0,z,0)
 const r=place('palmroof',0,z,0)
 const d=place('doorway',0,z-1.133,0)
 const stock=place('stockade',1.133,z,0)
 const win=place('loophole',-1.133,z,0)
 assert.equal(yard.check("loophole",0,z+1.16,0).reason,"")
 assert.match(yard.dismantle(f),/walls/)
 assert.equal(yard.damage(stock,97,0),false)
 assert.equal(yard.damage(win,94,0),false)
 const at={x:0,z:z-2.21,y:f.root.position.y}
 assert.equal(yard.target(at,0,0),d)
 assert.equal(yard.toggle(d,d),false)
 assert.equal(yard.toggle(d,at),true)
 assert.equal(yard.intercept(at,f),true)
 assert.equal(d.contacts.length,11)
 assert.equal(d.record[9],0)
 const copy=create(JSON.parse(JSON.stringify(S.built)))
 assert.equal(copy.yard.intercept(at,f),true)
 assert.equal(copy.live.size,live.size)
 assert.equal(yard.toggle(d,at),true)
 assert.equal(yard.intercept(at,f),false)
 animals.push({hp:1,root:{position:d}})
 assert.equal(yard.toggle(d,at),false)
 for(let k=0;k<55;k++)yard.update(1/60)
 assert.ok(Math.abs(d.leaf.rotation.y)>1.5)
 assert.equal(yard.target({...at,z:z},0,1.3),r)
 r.record[5]={wood:2}
 assert.match(yard.dismantle(r),/stash/)
 r.record[5].wood=0
 for(const part of [r,win,stock,d,f])assert.equal(yard.dismantle(part),'')
 assert.equal(S.built.length+live.size+built.length,0)
 assert.ok(coast.items.every(o=>o.gone))
}
{
 const {yard,place,S,built,live}=create()
 let z=-20;while(z<21&&yard.check("shelter",0,z,0).reason)z+=.25
 const hut=place('shelter',0,z,0)
 const at={x:0,z:z-2,y:hut.root.position.y},inside={...at,z}
 const door=yard.doorAt(at,0,0)
 assert.equal(door,hut.entry)
 assert.equal(yard.doorAt(inside,Math.PI,0),door)
 assert.equal(yard.doorAt(inside,0,0),null)
 assert.ok(yard.toggle(door,at))
 assert.ok(yard.intercept(at,inside))
 const copy=create(JSON.parse(JSON.stringify(S.built)))
 assert.ok(copy.yard.intercept(at,inside))
 assert.ok(yard.toggle(door,at))
 assert.ok(!yard.intercept(at,inside))
 assert.ok(!yard.toggle(door,door))
 assert.ok(yard.toggle(door,inside))
 assert.equal(yard.dismantle(hut),'')
 assert.equal(live.size,0)
}
