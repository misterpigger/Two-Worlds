import {Vector3,Quaternion} from 'three'
const up=new Vector3(0,1,0),heading=new Quaternion(),local=new Vector3()

// Apply tilt in the carrier's reference frame. Aligning straight to a
// world-space pole vector counter-rotated the leather wrap as the body turned.
export function torchFrame(out,axis,forward){
 heading.setFromAxisAngle(up,Math.atan2(forward.x,forward.z))
 local.set(axis.x*forward.z-axis.z*forward.x,axis.y,axis.dot(forward)).normalize()
 return out.setFromUnitVectors(up,local).premultiply(heading)
}

// The arena edge guide treats a reversal as a possible glancing blow.
// Start rolling into a deliberate return stroke as the mouse changes
// direction, without treating rebound or lifting the axe as another cut.
export function hewingFrame(){
 const target=new Vector3(),travel=new Vector3(),base=new Vector3(),turn=new Vector3(),guide=new Vector3()
 let clock=0,sign=0,down=0,previous=0,rolling=0
 function stroke(dx,dy){
  if(Math.abs(dx)+Math.abs(dy)<2)return
  const side=Math.abs(dx)>Math.abs(dy)*.73
  if(!side&&dy<0){clear();return}
  const length=Math.hypot(dx,Math.max(0,dy))||1
  sign=side?dx/length:0
  down=side?Math.max(0,dy)/length:1
  clock=.38
 }
 function fit(sw,dt){
  if(clock<=0)return
  clock-=dt
  const {axis,edge,tipVel,owner}=sw
  if(!owner||sw.free||owner.throwHold||owner.throwReq||owner.throwT>=0){clear();return}
  const yaw=owner.yaw,s=Math.sin(yaw),c=Math.cos(yaw)
  // Look-right, gravity and a component out through the front of the arc.
  guide.set(-c*sign+.14*s,-down,s*sign+.14*c)
  guide.addScaledVector(axis,-guide.dot(axis))
  // Project the real swing onto the plane normal to the haft. A new
  // stroke leads a reversal while the previous momentum decays.
  travel.copy(tipVel).addScaledVector(axis,-tipVel.dot(axis))
  const speed=travel.length()
  if(guide.lengthSq()<.008){
   if(speed<.7)return
   guide.copy(travel)
  }
  target.copy(guide).normalize()
  if(speed>.32&&travel.dot(target)>0){
   target.lerp(travel.normalize(),Math.min(1,(speed-.32)*.75)).normalize()
  }
  if(previous>0)edge.copy(base)
  edge.addScaledVector(axis,-edge.dot(axis))
  if(edge.lengthSq()<.001)edge.copy(target)
  edge.normalize()
  let angle=Math.atan2(turn.crossVectors(edge,target).dot(axis),edge.dot(target))
  // Near a half-turn either route is equivalent. Keep rolling the
  // same way instead of dithering as a trapped head recoils.
  if(Math.abs(angle)>2.72&&rolling)angle=Math.abs(angle)*rolling
  else if(Math.abs(angle)>.2)rolling=Math.sign(angle)
  else rolling=0
  const rate=21.5*dt
  edge.applyAxisAngle(axis,Math.max(-rate,Math.min(rate,angle)))
  base.copy(edge)
  previous=clock
 }
 function clear(){clock=previous=rolling=0}
 return {stroke,fit,clear}
}
