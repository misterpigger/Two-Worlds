import {Vector3,Matrix4} from 'three'

// Sweep the camera toward the desired shoulder position. A moving skull
// can shorten the boom but never commandeer the player's look direction.
export function orbitArm(){
 const delta=new Vector3(),from=new Vector3(),to=new Vector3(),inverse=new Matrix4()
 let length=0,last=0,limit=1
 function local(part,target,dest){
  part.updateWorldMatrix(true,false)
  inverse.copy(part.matrixWorld).invert()
  from.copy(target).applyMatrix4(inverse)
  to.copy(dest).applyMatrix4(inverse).sub(from)
 }
 function capsule(x,y,z,rx,ry,rz){
  const ox=(from.x-x)/rx,oy=(from.y-y)/ry,oz=(from.z-z)/rz
  const dx=to.x/rx,dy=to.y/ry,dz=to.z/rz
  const b=ox*dx+oy*dy+oz*dz
  if(b>=0)return
  const c=ox*ox+oy*oy+oz*oz-1
  const a=dx*dx+dy*dy+dz*dz
  const d=b*b-a*c
  if(d<0||a<1e-8)return
  limit=Math.min(limit,Math.max(0,(-b-Math.sqrt(d))/a))
 }
 return function fit(now,target,dest,origin,herd,blockers){
  const len=delta.subVectors(dest,target).length()
  if(len<.1)return
  limit=1
  // Only horizontal distance controls a vertical stem. The old 3D closest
  // point could land behind the player at the height of a Rex saddle.
  const span=delta.x*delta.x+delta.z*delta.z
  for(const o of blockers){
   if(o.hp<=0||!o.r||span<1e-7)continue
   const x=o.x-target.x,z=o.z-target.z,r=(o.cameraRadius??o.r)+.22
   const b=x*delta.x+z*delta.z
   if(b<=0||x*x+z*z>(len+r)**2)continue
   const root=b*b-span*(x*x+z*z-r*r)
   if(root<0)continue
   const t=Math.max(0,(b-Math.sqrt(root))/span)
   if(t>=limit)continue
   const top=o.top??(o.root?.position.y??0)+(o.kind==='palm'?6*o.k:2*r)
   if(target.y+delta.y*t<top+.18)limit=t
  }
  for(const a of herd){
   if(!a.root.visible||a.scale<.56)continue
   const large=a.big,k=a.scale
   if(a.root.position.distanceToSquared(target)>(len+k*(large?9:4))**2)continue
   local(a.body,target,dest)
   if(large){
    capsule(0,2.1,0,1.18,1.42,2.37)
    capsule(0,1.96,-2.86,.52,.62,2.46)
   }else{
    capsule(0,a.low?.91:1.15,.04,a.low?.72:.58,.755,1.19)
    capsule(0,1.21,-1.47,.37,.38,1.21)
   }
   for(const leg of a.legs)if(!leg.lost) capsule(leg.hip.x,leg.hip.y*.55,leg.hip.z,.275,leg.hip.y*.67,.33)
   local(a.face,target,dest)
   capsule(0,-.1,.24,.388,.448,.72)
  }
  // Release from a collision gradually. On contact pull in immediately
  // and translate the look point by exactly the same camera displacement.
  const desired=Math.max(Math.min(.735,len),len*limit-.035*(limit<1))
  const elapsed=now-last
  length=!last||elapsed>.3||length>desired?desired:desired+(length-desired)*Math.exp(-Math.max(0,elapsed)*9)
  last=now
  if(length<len){
   delta.multiplyScalar(length/len-1)
   dest.add(delta)
   origin.add(delta)
  }
 }
}
