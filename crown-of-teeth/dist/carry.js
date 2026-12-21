// Feed the ordinary shoulder motors. The rendered handle, physics body and
// contact edge all follow the same target, including when a tree stops it.
import {Vector3} from 'three'
const socket=Object.freeze({along:.118,inset:.022})
export function carrying(p,S,input){
 const hand=p.handTarget.bind(p),guide=p.guideDir.bind(p)
 const f=new Vector3(),right=new Vector3(),palm=new Vector3(),dir=new Vector3()
 let weight=0,stroked=false,raise=0,reach=0
 // Q winds from the actual solved handle. Store all three offsets in the
 // fighter's frame, so a change of heading cannot drag a hand behind him.
 const home=new Vector3(),line=new Vector3(),other=new Vector3(),tmp=new Vector3()
 const free=p.freeHand.bind(p)
 let winding=false,wound=0,side=1
 const eased=x=>x*x*(3-2*x)
 const shoulder=()=>side===1?p.shR:p.shL
 const local=(out,a)=>out.set(a.dot(right),a.y,a.dot(f))
 const world=a=>tmp.copy(f).multiplyScalar(a.z).addScaledVector(right,a.x).setY(a.y)
 p.freeHand=(at,dt)=>{
  free(at,dt)
  if(winding&&wound<.74){
   // The support palm clears the rising shaft on its own side.
   const u=eased(wound/.74)
   at.lerp(world(other).add(p.pos),1-u).addScaledVector(right,-side*.074*Math.sin(Math.PI*u))
  }
 }
 p.handTarget=out=>{
  hand(out)
  if(winding&&wound<1){
   const u=eased(wound)
   // Lead the lift outboard, then draw the elbow up beside the head.
   out.lerp(world(home).add(shoulder()),1-u)
      .addScaledVector(right,side*.084*Math.sin(Math.PI*u))
  }else if(weight>0)out.lerp(palm,weight)
  return out
 }
 p.guideDir=(at,out)=>{
  guide(at,out)
  if(winding&&wound<1){
   const u=eased(wound)
   out.lerp(world(line),1-u).addScaledVector(right,side*.062*Math.sin(Math.PI*u)).normalize()
  }else if(weight>0)out.lerp(dir,weight).normalize()
  return out
 }
 return (dt,active,pitch,dragged)=>{
  const grip=!!active||S.tool==='bow'
  p.bones.LeftHand.userData.fieldGrip=p.bones.RightHand.userData.fieldGrip=grip?socket:null
  p.bones.RightHand.userData.drawing=S.tool==='bow'
  p.fieldReady=!!(active&&S.eyes)
  if(!active){weight=raise=reach=0;stroked=winding=false;return}
  const spear=S.tool==='spear',sw=p.sword
  const casting=p.throwHold||p.throwT>=0
  if(spear&&casting){
   f.set(Math.sin(p.yaw),0,Math.cos(p.yaw))
   right.set(-f.z,0,f.x)
   if(!winding){
    side=p.mainArm==='L'?-1:1
    local(home,tmp.subVectors(sw.H,shoulder()))
    local(line,sw.axis)
    local(other,p.bones[side===1?'LeftHand':'RightHand'].getWorldPosition(tmp).sub(p.pos))
    wound=weight=0
    winding=true
   }
   // A quick tap shortens preparation without delaying the release or
   // replacing a manual momentum throw with a scripted action.
   wound=Math.min(1,wound+dt/(p.throwReq||p.throwT>=0?.132:.232))
   return
  }
  winding=false
  if(!input.lmb)stroked=false
  else if(dragged)stroked=true
  // Stay in the same guard throughout the upswing. Blending straight
  // to the low arena guard made the axe dip before it could rise.
  const loading=!spear&&input.lmb&&!stroked&&!casting
  const liftGoal=loading?Math.max(0,Math.min(1,(p.ctrl.y-.045)*2.8)):0
  raise+=(liftGoal-raise)*(1-Math.exp(-dt*21))
  reach+=((loading?p.ctrl.x-.11:0)-reach)*(1-Math.exp(-dt*16))
  // Do not lower a raised axe on the button press that begins a cut.
  const ready=p.fieldReady&&!casting&&!stroked&&!input.rmb&&!input.stab&&!p.thrust&&!sw.stuck
  weight+=((ready?1:0)-weight)*(1-Math.exp(-dt*(ready?8:casting?12:19)))
  if(weight<.001){weight=0;return}
  const a=Math.max(-.72,Math.min(.62,pitch))*.76
  f.set(Math.sin(p.yaw),0,Math.cos(p.yaw))
  right.set(-f.z,0,f.x)
  // The forward hand on the spear is on the other side of the shaft.
  const forward=spear?.173:.458-.069*raise,lift=spear?-.151:-.096+.196*raise
  p.bones.Head.getWorldPosition(palm).addScaledVector(f,forward*Math.cos(a)-lift*Math.sin(a)).addScaledVector(right,spear?.169:.18+.12*raise+.26*reach)
  palm.y+=lift*Math.cos(a)+forward*Math.sin(a)
  const angle=a+(spear?.033:.695+.272*raise)
  dir.copy(f).multiplyScalar(Math.cos(angle)).addScaledVector(right,spear?-.143:.29+.14*raise+.53*reach)
  dir.y=Math.sin(angle)
  dir.normalize()
 }
}
