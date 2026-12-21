import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/play/fauna.js'),{stock}=await import('../dist/play/range.js'),{makeStride}=await import('../dist/play/stride.js')
const skin=hide()
function dims(a){
 let bounds=new T.Box3()
 a.root.updateMatrixWorld(true)
 a.root.traverseVisible(o=>{if(!o.isMesh||o.material.visible===false||!o.geometry.attributes.position||o.geometry.attributes.position.count===0)return
 if(o.isSkinnedMesh){o.skeleton.update();o.computeBoundingBox()}else o.geometry.computeBoundingBox()
 bounds.union((o.isSkinnedMesh?o.boundingBox:o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld))})
 return [bounds.min.z,bounds.max.z,bounds.max.z-bounds.min.z,bounds.max.y,a.legs[0].hip.y*a.scale]
}
// node --experimental-loader ./tests/three.mjs tests/trackway.mjs
// Visible length includes tail feathers and excludes hidden level-of-detail meshes.
for(const [id,reference] of [[0,22],[2,3.4],[8,6],[17,1],[25,12.5],[27,10],[29,5.5]]){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[id],0,0,0,2,()=>0)
 for(let k=0;k<8;k++)a.animate(1/60,k/60)
 const [, ,length]=dims(a)
 assert.ok(Math.abs(length/reference-1)<.077,a.def.ref+' length '+length)
 console.log(a.def.ref,length.toFixed(2)+' m')
 if(a.big||id===25||a.scale>=1.55){
  a.skipMesh=true
  for(let i=0;i<240;i++){
   const prev=a.legs.map(l=>l.f),serial=a.footfall?.serial||0
   a.speed=2.2;a.root.position.z+=a.speed/60;a.animate(1/60,i/60)
   if((a.footfall?.serial||0)>serial){
    const e=a.footfall
    assert.ok(a.legs.some((l,j)=>l.f===1&&prev[j]<1&&l.sg===e.side),a.def.ref+' phantom step')
    assert.ok(Number.isFinite(e.x+e.y+e.z+e.load+e.speed)&&e.load>0)
   }
  }
  assert.ok(a.footfall?.serial>=2,a.def.ref+' missing footfalls')
  a.speed=0
  for(let i=0;i<60;i++)a.animate(1/60,i/60+4)
  const serial=a.footfall.serial
  for(let i=0;i<120;i++)a.animate(1/60,i/60+5)
  assert.equal(serial,a.footfall.serial,a.def.ref+' idle impact')
 }
}
function stress(index,fps){
 const slope=(x,z)=>.16*Math.sin(x*1.1+z*.91)+.045*Math.sin(x*4.9-z*2.7)
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[index],0,0,0,2,slope)
 const dt=1/fps,q=a.root.position,feet=a.legs,gait=makeStride(a.def.mark)
 let longest=0,air=0,minX=1,slide=0,steps=0,stuck=0
 const prev=feet.map(()=>({f:0,p:new T.Vector3()}))
 for(let i=0;i<fps*11;i++){
  const t=i*dt
  const steer=t<1?0:t<3?.8:t<4?-1.8:t<5?2.45:t<7?.35:0
  const v=(t<1?.75:t<3?2.55:t<4?1.02:t<5?0:t<6?4.6:t<7?3:t<8?0:t<9?-1.16:t<10?2.93:0)*(index===17?.84:1)
  a.yaw+=steer*dt;a.root.rotation.y=a.yaw;a.intent=steer;a.speed=v
  q.x+=dt*v*Math.sin(a.yaw);q.z+=dt*v*Math.cos(a.yaw);q.y=slope(q.x,q.z)
  a.skipMesh=true
  a.animate(dt,t)
  if(feet.every(l=>l.f<1)){longest=Math.max(longest,++air)}else air=0
  for(const l of feet){
    const {hip,joint}=l.chain||{}
    const prevL=prev[l.index]
    if(l.f===1&&prevL.f<1)steps++
    if(l.f===1&&prevL.f===1)slide=Math.max(slide,l.plant.distanceTo(prevL.p))
    if(l.chain){
     const stretch=hip.distanceTo(joint)/gait.femur
     if(stretch>1.035)stuck++
    }
    prevL.f=l.f;prevL.p.copy(l.plant)
    minX=Math.min(minX,l.sg*l.foot.position.x)
    assert.ok(l.foot.position.toArray().every(Number.isFinite))
  }
 }
 assert.ok(steps>7&&longest/fps<.21)
 if(index===27)assert.equal(longest,0,'Therizinosaurus lost support')
 assert.equal(stuck,0,a.def.ref+' overextension')
 assert.ok(minX>0&&slide<1e-6,a.def.ref+' crossed feet or anchor drift')
}
for(const fps of [30,60,120])for(const id of [2,8,17,27,29])stress(id,fps)
console.log('Trackway and touchdown checks passed')
