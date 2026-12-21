// Run with node --experimental-loader ./tests/three.mjs tests/steps.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/play/fauna.js'),{terrain}=await import('../dist/play/island.js'),{stock}=await import('../dist/play/range.js')
const skin=hide()
for (const def of stock){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,def,-2,3.4,0,2)
 const q=a.root.position,dt=1/60
 let yaw=0,steps=0,low=4,slide=0
 const prev=a.legs.map(()=>[q.clone(),0])
 for(let i=0;i<480;i++){
  const m=i%240,vel=m<50?.61:m<118?3.2:m<195?1.31:0,omega=m<84?0:m<139?1.01:m<195?-1.14:0
  yaw+=omega*dt;q.x+=Math.sin(yaw)*vel*dt;q.z+=Math.cos(yaw)*vel*dt;q.y=terrain(q.x,q.z)
  a.yaw=yaw;a.root.rotation.y=yaw;a.intent=omega;a.grazing=m>=195;a.animate(dt,i*dt)
  if(i%30===0){
   a.root.updateMatrixWorld(true)
   a.root.traverse(o=>{
    assert(o.matrixWorld.elements.every(Number.isFinite),def.ref+' transform')
    if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite),def.ref+' mesh')
   })
  }
  let support=0
  for(const leg of a.legs){
   const f=leg.f,l=prev[leg.index]
   if(f===1){
    if(l[1]===1)slide=Math.max(slide,leg.plant.distanceTo(l[0]))
    else steps++
    support++
   }
   l[0].copy(leg.plant);l[1]=f
  }
  low=Math.min(low,support)
 }
 console.log(def.ref,steps,low,slide)
 assert(steps>a.legs.length,def.ref+' never stepped')
 assert(slide<.01,def.ref+' slipping')
 if(["sail","scythe"].includes(a.def.mark))assert(low>=1,"unloaded both feet")
 if(a.legs.length===4)assert(low>=2,'unstable support')
}

// Exercise lift-off, stopping, a direction reversal, and a second sprint on a grade.
// Count only loaded feet. The suspended manus retains a landing prediction.
for(const fps of [30,60,120]){
 const floor=(x,z)=>.16*Math.sin(.94*z+.41*x)
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[1],0,-6,0,2,floor)
 const q=a.root.position,dt=1/fps
 let high=0,minHind=2,travel=0,slip=0,slack=0
 const prev=a.legs.map(()=>[q.clone(),false])
 for(let i=0;i<6*fps;i++){
  const t=i*dt
  const vel=t<.7?3:t<2.1?5.36:t<2.8?0:t<3.6?2.45:t<5?5.36:0
  a.yaw+=dt*(t>2.65&&t<3.56?-1.38:t>1.3&&t<2?.37:0)
  a.root.rotation.y=a.yaw
  q.x+=dt*vel*Math.sin(a.yaw);q.z+=dt*vel*Math.cos(a.yaw);q.y=floor(q.x,q.z)
  a.animate(dt,t)
  const hind=a.legs.filter(l=>!l.front&&l.loaded)
  if(a.sprint>.95){
   high++;minHind=Math.min(minHind,hind.length)
   for(const l of a.legs)if(l.front){
    assert(!l.loaded&&l.foot.position.y>.38,'hand dragged during sprint')
   }
  }
  for(const l of a.legs){
   const last=prev[l.index]
   if(l.loaded&&last[1])slip=Math.max(slip,last[0].distanceTo(l.plant))
   last[0].copy(l.plant);last[1]=l.loaded
   if(!l.front)travel=Math.max(travel,Math.abs(l.foot.position.z-l.hip.z))
   if(l.loaded)slack=Math.max(slack,Math.abs(l.plant.y-floor(l.plant.x,l.plant.z)))
  }
 }
 console.log('Sprint',fps,high,minHind,slip,travel,slack)
 assert(high>fps&&minHind>=1&&slip<.005&&travel<1.08&&slack<.015)
 assert(a.sprint===0&&a.legs.every(l=>l.loaded),'not settled after stop')
}
