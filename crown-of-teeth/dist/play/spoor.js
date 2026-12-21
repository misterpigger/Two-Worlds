import {direction} from './fieldwind.js'
import * as T from 'three'
import {terrain,river} from './island.js'

// Three toes, a broad hoof or a padded column. Stamp on touchdown, never
// on a timer. One transparent mesh covers the entire moving trail.
function prints(){
 const sheet=document.createElement('canvas')
 sheet.width=768;sheet.height=512
 const c=sheet.getContext('2d')
 function pad(x,y,w,h,r=0){
  c.save();c.translate(x,y);c.rotate(r)
  c.beginPath();c.ellipse(0,0,w,h,0,0,Math.PI*2);c.fill();c.restore()
 }
 for(let i=0;i<3;i++){
  c.save();c.translate(i*256+128,132)
  for(const light of [true,false]){
   c.fillStyle=light?'#d6ad7438':'#321f0bcc'
   c.shadowColor=light?'#ebc9949c':'#271909b0';c.shadowBlur=9
   if(!light)c.translate(-2,-6)
   if(i===0){
    pad(0,33,36,44)
    for(let s=-1;s<=1;s++){
     pad(43*s,-22+14*Math.abs(s),14,52,-s*.53)
     pad(63*s,-71+17*Math.abs(s),8,18,-s*.49)
    }
   }else if(i===1){
    pad(0,16,66,61)
    for(let s=-1;s<=1;s++)pad(s*53,-45+Math.abs(s)*17,23,38,-s*.43)
   }else{
    pad(0,7,80,86)
    for(let j=-2;j<=2;j++)pad(j*32,-75+j*j*7,15,19,j*-.32)
   }
  }
  c.restore()
 }
 // Both dry and wounded tracks share one batch and one material.
 c.drawImage(sheet,0,0,768,256,0,256,768,256)
 for(let i=0;i<3;i++){
  c.save();c.translate(i*256+128,388)
  c.fillStyle='#650f04ee';c.shadowColor='#600d023a';c.shadowBlur=6
  pad(59,63,14,24,.47);pad(39,81,8,7);pad(81,44,5,8,.35);pad(89,52,4,4)
  c.restore()
 }
 const map=new T.CanvasTexture(sheet);map.colorSpace=T.SRGBColorSpace;return map
}
export function spoor(world){
 const capacity=400,records=[],positions=[],tex=[],ix=[]
 for(let k=0;k<capacity;k++){
  for(let i=0;i<9;i++){
   const n=k*9+i
   positions.push(0,0,0);tex.push(0,0)
   if(i>2&&i%3)ix.push(n-4,n-1,n,n-4,n,n-3)
  }
 }
 const geometry=new T.BufferGeometry()
 const xyz=new T.Float32BufferAttribute(positions,3),uv=new T.Float32BufferAttribute(tex,2)
 const stamp=new T.BufferAttribute(new Float32Array(capacity*9),1)
 geometry.setAttribute('position',xyz);geometry.setAttribute('uv',uv);geometry.setAttribute('birth',stamp);geometry.setIndex(ix);geometry.setDrawRange(0,0)
 const clock={value:0}
 const mat=new T.MeshBasicMaterial({map:prints(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,side:T.FrontSide})
 mat.onBeforeCompile=s=>{
  s.uniforms.weathering=clock
  s.vertexShader='attribute float birth; uniform float weathering; varying float trace;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    trace=.58*(1.-smoothstep(7.,46.,weathering-birth));`)
  s.fragmentShader='varying float trace;\n'+s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=trace;\n#include <opaque_fragment>')
 }
 const imprints=new T.Mesh(geometry,mat)
 imprints.frustumCulled=false;imprints.renderOrder=1;world.add(imprints)
 let cursor=0,air=''
 function leave(a,b){
  const {x,y,z}=b.plant
  const hurt=a.bloodLoss>.12
  if(a.printDistance>(hurt?31:16)||y<.018||!hurt&&x>-45&&y>1.66&&Math.abs(x-river(z))>3.6||a.resting||a.hp<=0)return
  const size=a.scale*(a.big?.64:a.guard?.432:a.pred||a.runner?.29:.35)*(b.front?.87:1)
  const slot=cursor++%capacity,shape=a.pred||a.runner?0:a.big?2:1
  const s=Math.sin(b.heading),c=Math.cos(b.heading)
  records[slot]={x,z,yaw:b.heading,time:clock.value,name:a.def.ref,shape,hurt,dose:a.drowsy>.16,hurrying:Math.abs(a.speed)>2.58}
  for(let i=0;i<9;i++){
   const u=i%3*.5,v=Math.floor(i/3)*.5
   const dx=(u-.5)*size,dz=(v-.41)*size
   const X=x+dx*c+dz*s,Z=z+dz*c-dx*s,n=slot*9+i
   xyz.setXYZ(n,X,terrain(X,Z)+.014,Z);uv.setXY(n,(u+shape)/3,v*.5+(hurt?0:.5));stamp.setX(n,clock.value)
  }
  xyz.needsUpdate=uv.needsUpdate=stamp.needsUpdate=true
  geometry.setDrawRange(0,records.length*24)
 }
 function tick(herd,dt,rain,pos,wind){
  air=wind?'Wind to '+direction(Math.atan2(wind.x,wind.z)):''
  clock.value+=dt*(rain?5:1)
  for(const a of herd){a.print=leave;a.printDistance=pos.distanceTo(a.root.position)}
 }
 function read(pos,yaw){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  let found,score=3.24
  for(const rec of records){
   const age=clock.value-rec.time
   if(age>=36)continue
   const x=rec.x-pos.x,z=rec.z-pos.z
   if(x*s+z*c<-.15)continue
   const value=x*x+z*z+age*.024
   if(value<score){score=value;found=rec}
  }
  if(!found)return air
  const mark=found.hurt?'blood':found.dose?'stagger':found.hurrying?'run':'tracks'
  const note=(clock.value-found.time<9?'Fresh':'Fading')+' '+found.name+' '+mark+' '+direction(found.yaw)
  return air?note+' · '+air:note
 }
 return {tick,read,records}
}
