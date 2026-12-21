import {prehension} from './prehension.js'
import {variant} from './choices.js'
import {anchor,palmPoint,attach,woodAxis,woodEnd} from './wrist.js'
import * as T from 'three'
import {v,terrain,cl,beam,mesh,mat} from './island.js'

const goods={tool:"Tool",shaft:'Arrow',glass:'Obsidian',shell:'Conch',plume:'Flight feathers',pouch:'Your supplies',seed:'Dusk pods',frond:'Palm fronds',fruit:'Palm fruit',stone:'Stone',wood:'Driftwood',log:'Palm section',flint:'Flint'}
export const loose=o=>o&&Object.hasOwn(goods,o.kind)
const key=o=>o.trunk?'log'+o.trunk.id+'_'+o.i:o.id
const floor=(o,x,z)=>terrain(x,z)+(o.kind==='tool'?.06:o.kind==='shaft'?.053:o.kind==='log'?.168:['glass','shell','plume','flint'].includes(o.kind)?.075:0)
export function handling({audio,impact,p,S,gripHand,solids,built,save,pickup,notice}){
 S.drops??={}
 const falling=new Map(),pos=p.pos
 let hold=null,meal=null
 const fingers=prehension(p,S,()=>hold,()=>meal)
 function restore(o){
  const drop=S.drops[key(o)]
  if(drop&&loose(o)){
   const [x,z]=drop;o.x=x;o.z=z;o.root.position.set(x,floor(o,x,z),z)
  }
 }
 function start(o,mouse=false){
  if(!loose(o)||o.gone||hold||meal||p.ragdoll)return false
  falling.delete(o);o.inHand=true
  hold={o,mouse,bend:p.crouch,closed:0,carry:0,age:0,lift:0,side:0,pulled:false,v:v(),start:o.root.position.clone()}
  if(o.kind==='wood'||o.kind==='stone'){
   o.homeRotation=o.root.quaternion.clone()
   hold.point=anchor(o).applyQuaternion(o.homeRotation).add(hold.start)
  }
  if(['fruit','frond','seed'].includes(o.kind)&&!o.stump){
   hold.foraging=true;hold.method=variant('harvest')
   hold.rest=o.root.quaternion.clone()
   if(hold.method===1)hold.turn=new T.Quaternion()
  }
  p.sword.mesh.visible=false
  return true
 }
 function keep(o,done,index=0){
  if(!start(o))return
  hold.retain=done;hold.hand=index
  o.homeRotation=o.root.quaternion.clone()
 }
 function free(o,pack,release,spin){
  o.inHand=false;o.moving=false;o.angular=spin?.clone()
  if(pack){delete S.drops[key(o)];pickup(o)}
  else{falling.set(o,release||v());record(o);save()}
 }
 function move(dx,dy){
  if(!hold||hold.packing||hold.tuck)return
  const h=hold,heavy=h.o.kind==='log'
  h.lift=cl(h.lift-dy/(heavy?142:79))
  h.side=Math.max(-.8,Math.min(.8,h.side+dx*.005))
  h.pulled||=h.lift>.02||Math.abs(h.side)>.08
 }
 function release(cancel=false){
  if(!hold)return
  // A fast flick can end before the next simulation tick. Carry the spring
  // through to the wrist before packing and let collisions interrupt it.
  if(!cancel&&hold.lift>.84&&hold.carry<.92){
   hold.lift=1;hold.packing=2.7;return
  }
  if(!cancel&&hold.lift>.84&&hold.o.moving&&hold.o.kind!=='log'&&!hold.o.stump&&!(hold.tuck>=1)){
   hold.tuck=hold.tuck||.001;hold.packing=0;return
  }
  p.crouch=hold.bend;p.gatherStep=null;p.bendingToReach=false
  const {o,lift,v:velocity,pulled}=hold;hold=null;o.inHand=false
  p.sword.mesh.visible=true
  if(!pulled||!o.moving){if(!o.moving){o.x=o.root.position.x;o.z=o.root.position.z}return}
  if(o.kind==='shaft'){
   const d=v(0,0,1).applyQuaternion(o.root.quaternion);d.y=0
   o.root.quaternion.setFromUnitVectors(v(0,0,1),d.normalize())
   o.record.rot=o.root.quaternion.toArray()
  }
  o.moving=false
  if(!cancel&&lift>.84&&o.root.position.y>pos.y+.48&&p.alive&&!p.ragdoll){
   if(o.kind==='log')p.useStamina(3)
   delete S.drops[key(o)]
   pickup(o);return
  }
  falling.set(o,velocity.clampLength(0,2.8))
  record(o);save()
 }
 function record(o){
  const q=o.root.position
  o.x=q.x;o.z=q.z
  const id=key(o)
  if(id!=null)S.drops[id]=[q.x,q.z]
 }
 function collide(q,r){
  function push(b){
   if(b.hp<=0)return
   const dx=q.x-b.x,dz=q.z-b.z,d=Math.hypot(dx,dz)
   if(d<r+b.r&&d>.001){q.x+=dx*((r+b.r)/d-1);q.z+=dz*((r+b.r)/d-1)}
  }
  for(const b of solids)push(b)
  for(const o of built)for(const b of o.contacts)push(b)
 }
 function finishMeal(){
  if(!meal)return
  p.crouch=meal.bend;p.bendingToReach=false
  if(meal.prop){
   meal.prop.removeFromParent()
   meal.prop.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
  }
  meal=null
 }
 function provision(dt){
  const m=meal
  if(!p.alive||p.ragdoll||p.hp<=0||m.origin.distanceToSquared(pos)>1.21){finishMeal();return}
  m.t+=dt
  const x=cl(m.t/m.duration),f=v(Math.sin(p.yaw),0,Math.cos(p.yaw)),right=v(-f.z,0,f.x)
  const scoop=m.mode==='fill'||m.mode==='stream',cupped=m.mode==='stream'
  const ease=a=>cl(a)**2*(3-2*cl(a))
  const reach=scoop?ease(x/.32)*(1-ease((x-.4)/.31)):0
  const lift=ease((x-(scoop?.39:.09))/(scoop?.29:.38))*(1-ease((x-.71)/.29))
  const point=pos.clone().addScaledVector(right,cupped?0:.24).addScaledVector(f,.21)
  point.y+=.91-.39*(p.crouchAmt||0)
  if(scoop){
   const source=pos.clone().addScaledVector(f,.48)
   source.y=Math.max(.04,pos.y+.046)
   point.lerp(source,reach)
  }
  if(m.mode!=='fill'){
   const lip=p.bones.Head.getWorldPosition(v()).addScaledVector(f,.205)
   lip.y-=m.mode==='sip'?.088:.047
   point.lerp(lip,lift)
  }
  let gap=0
  for(const k of cupped?[1,-1]:[1]){
   const at=point.clone().addScaledVector(right,cupped?.064*k:0)
   gap=Math.max(gap,at.distanceTo(grasp(k===1?'Right':'Left',at,f,right,cupped?.35:.68)))
  }
  if(m.prop){
   m.prop.position.copy(p.bones.RightHand.getWorldPosition(v())).addScaledVector(f,.061)
   m.prop.rotation.set((m.mode==='sip'?-1.03*lift:.24*lift)+reach*.81,p.yaw,0,'YXZ')
   m.prop.visible=x>.075&&x<.956&&!(m.done&&m.mode==='food')
  }
  if(scoop&&reach>.92&&gap<.17)m.dipped=true
  if(!m.done&&(!scoop||m.dipped)&&x>=(m.mode==='fill'?.43:cupped?.69:.52)){
   m.done=true;m.apply()
  }
  if(x>=1){
   if(!m.done)notice('Step nearer the water')
   finishMeal()
  }
 }
 function gatherGrip(h,dt,f,right){
  const {o}=h,k=h.hand?-1:1,side=k===1?'Right':'Left'
  const wood=o.kind==='wood',b=p.bones
  const shoulder=b[side+'Arm'].getWorldPosition(v())
  const ready=h.closed>=1
  if(ready){
   h.carry+=Math.max(-dt*2.7,Math.min(dt*3.1,h.lift-h.carry))
   if(h.pulled)o.moving=true
  }
  const u=h.carry*h.carry*(3-2*h.carry)
  const target=shoulder.clone().addScaledVector(f,.312).addScaledVector(right,.085*k)
  target.y-=.235
  if(h.tuck){
   h.tuck=cl(h.tuck+dt*4.85)
   target.addScaledVector(f,-.17*h.tuck).addScaledVector(right,.16*k*h.tuck)
   target.y-=.15*h.tuck
  }
  const contact=h.point.clone().lerp(target,u)
  contact.addScaledVector(right,h.side*.3*(1-u)).addScaledVector(f,.1*Math.sin(Math.PI*u))
  if(ready)collide(contact,.086)
  const up=v(0,1,0),aim=contact.clone().sub(shoulder).normalize()
  const pole=shoulder.clone().addScaledVector(right,.43*k).addScaledVector(f,-.21)
  pole.y-=.34
  let axis=right.clone().addScaledVector(aim,-aim.dot(right)).normalize()
  if(wood){
   const dest=f.clone().multiplyScalar(.79).addScaledVector(up,.65).addScaledVector(right,.36*k).normalize()
   if(ready&&o.moving){
    const arc=new T.Quaternion().setFromUnitVectors(woodAxis.clone().applyQuaternion(o.homeRotation),dest)
    o.root.quaternion.copy(o.homeRotation).premultiply(new T.Quaternion().slerp(arc,u))
   }
   axis=woodAxis.clone().applyQuaternion(o.root.quaternion)
  }
  // A stowed bow may leave its thin grip socket on this wrist. A branch
  // has a 26 mm radius, so keep its actual contact outside the palm.
  const hand=b[side+'Hand'],socket=hand.userData.fieldGrip
  if(wood)hand.userData.fieldGrip=null
  gripHand(b,side,contact,aim,axis,pole,p.armLen,.09+h.closed*(wood?.83:.55),wood)
  const palm=palmPoint(hand,k,wood)
  if(wood)hand.userData.fieldGrip=socket
  const gap=h.gap=palm.distanceTo(contact)
  if(!ready){
   if(gap<.103&&p.crouchAmt>.5&&h.age>.17){
    h.closed=cl(h.closed+dt*10)
    // Let the fingertips settle over the grip before lifting the load.
    if(h.closed>.5&&gap<.065){
     o.root.position.addScaledVector(palm.clone().sub(contact),Math.min(1,dt*12))
     o.root.position.y=Math.max(o.root.position.y,floor(o,o.root.position.x,o.root.position.z))
     h.point.copy(anchor(o)).applyQuaternion(o.root.quaternion).add(o.root.position)
    }
   }
   if(h.age>2.65){release(true);notice('Move closer to reach it')}
  }else if(o.moving){
   const q=o.root.position,prev=q.clone()
   attach(o,palm)
   q.y=Math.max(q.y,floor(o,q.x,q.z))
   h.v.copy(q).sub(prev).multiplyScalar(1/dt)
  }
 }
 function update(dt){
  if(meal)provision(dt)
  if(hold){
   if(p.ragdoll||!p.alive||p.hp<=0){release(true);return}
   const h=hold,{o,lift,side}=h,q=o.root.position,heavy=o.kind==='log'
   p.sword.mesh.visible=false
   h.age+=dt
   const f=v(Math.sin(p.yaw),0,Math.cos(p.yaw)),right=v(-f.z,0,f.x)
   if(h.point)gatherGrip(h,dt,f,right)
   else{
   const bilateral=heavy||o.stump||h.method===3
   const spread=heavy?.28:h.foraging?.059:.147
   const offset=o.kind==='shaft'?0:heavy?.01:o.kind==='pouch'?.257:o.kind==='fruit'||o.kind==='seed'?.133:h.foraging?.113:.065
   const origin=q.clone(),axis=right.clone()
   if(heavy){
    axis.set(0,1,0).applyQuaternion(o.root.quaternion)
    if(axis.dot(right)<0)axis.negate()
   }
   const ready=h.closed>=1
   const weight=heavy?1:h.method===3?.66:.15
   if(ready){
    h.carry+=Math.max(-dt*2.7,Math.min(dt*(3.9-1.79*weight),lift-h.carry))
    if(h.pulled)o.moving=true
   }
   // Start from the hand contact, then arc the load clear of the floor.
   const u=h.carry*h.carry*(3-2*h.carry)
   const destination=pos.clone().addScaledVector(f,.53-.126*u).addScaledVector(right,side*.4+(bilateral?0:.18))
   destination.y+=.13+u*(1.12-.18*weight)
   if(ready&&o.moving){
    origin.lerpVectors(h.start,destination,cl(u*(1.9-.9*u)+Math.abs(side)))
    origin.y=h.start.y+(destination.y-h.start.y)*u
    origin.addScaledVector(f,.076*Math.sin(u*Math.PI))
   }
   let rollHand=0
   if(h.foraging&&ready&&o.moving){
    const pull=Math.sin(Math.PI*u)
    const twist=h.method===1,strip=h.method===2,pair=h.method===3
    if(twist){
     // Take the load through the palm first. Rotate the forearm and
     // stems together before the hand rises clear. Keep a little turn
     // on the way to the belt instead of spinning back to the start.
     if(!h.turnSide&&(h.carry>.015||Math.abs(side)>.08))h.turnSide=side<-.08?-1:1
     const turn=h.turnSide||1,load=cl(h.carry/.47)
     const give=cl((h.carry-.47)/.53)
     rollHand=turn*(.88+.20*Math.abs(side))*load*load*(3-2*load)*(1-.68*give*give*(3-2*give))
     origin.addScaledVector(right,.097*turn*pull).addScaledVector(f,-.052*pull)
    }
    if(strip)origin.addScaledVector(f,-.215*pull).addScaledVector(right,.18*pull)
    if(pair)origin.addScaledVector(f,-.126*pull)
    if(strip||pair){
     const roll=new T.Quaternion().setFromAxisAngle(strip?f:right,(strip?-.98:-.42)*pull)
     o.root.quaternion.copy(h.rest).premultiply(roll)
    }
   }
   if(o.kind==='shaft'&&ready&&o.moving){
    const pull=Math.sin(Math.PI*Math.min(1,u*2.35))
    origin.addScaledVector(f,-.147*pull)
    o.root.quaternion.slerp(new T.Quaternion().setFromUnitVectors(v(0,0,1),f),cl(dt*9*u))
   }
   // Bring the object to the waist before handing it to the pack.
   // Keep the large trunk pieces at shoulder height for the load rig.
   if(h.tuck){
    h.tuck=cl(h.tuck+dt*4.85)
    const tuck=h.tuck*h.tuck*(3-2*h.tuck)
    origin.addScaledVector(f,-.17*tuck).addScaledVector(right,(bilateral?.19:.115)*tuck)
    origin.y-=.173*tuck
   }
   const mid=v()
   let gap=0
   for(const k of bilateral?[1,-1]:[1]){
    const name=k===1?'Right':'Left'
    const contact=origin.clone().addScaledVector(axis,bilateral?spread*k:0)
    contact.y+=offset
    const palm=grasp(name,contact,f,right,.11+h.closed*(heavy?.8:.59),rollHand,h.turn)
    gap=Math.max(gap,contact.distanceTo(palm))
    mid.addScaledVector(palm,bilateral?.5:1)
   }
   h.gap=gap
   if(!ready){
    if(gap<(o.kind==="shaft"?.158:.118)&&(p.crouchAmt>.51||o.kind==="shaft")&&h.age>.17)h.closed=cl(h.closed+dt*10)
    if(h.age>2.65){release(true);notice('Move closer to reach it');return}
   }else if(o.moving){
    if(heavy)o.root.quaternion.slerp(new T.Quaternion().setFromUnitVectors(v(0,1,0),right.clone().multiplyScalar(axis.dot(v(0,1,0).applyQuaternion(o.root.quaternion))<0?-1:1)),cl(dt*6*u))
    if(h.turn){
     // The mesh origin is below the grip. Rotate around the contact
     // point rather than leaving the stems to orbit outside the hand.
     o.root.quaternion.copy(h.rest).premultiply(h.turn)
     mid.sub(v(0,offset,0).applyQuaternion(h.turn))
    }else mid.y-=offset
    const prev=q.clone()
    q.lerp(mid,1-Math.exp(-dt*(91-41*weight)))
    collide(q,heavy?.16:.08);q.y=Math.max(q.y,floor(o,q.x,q.z))
    h.v.copy(q).sub(prev).multiplyScalar(1/dt)
   }
   }
   if(h.closed===1&&o.moving&&!h.heard){audio?.('pickup',h.foraging?.27:.22);h.heard=true}
   if(hold&&Math.hypot(q.x-pos.x,q.z-pos.z)>2.4){release(true);notice('Out of reach')}
   if(hold&&h.retain&&h.carry>=.97&&q.y>=pos.y+.45){
    p.crouch=h.bend;p.gatherStep=null;p.bendingToReach=false
    hold=null;h.retain(o)
   }
   if(h.tuck>=1&&hold)release()
   if(h.packing&&hold){
    h.packing-=dt
    if(h.packing<=0)release(true)
    else if(h.carry>=.92&&q.y>=pos.y+.49)release()
   }
  }
  for(const [o,velocity] of falling){
   const q=o.root.position,from=q.clone();velocity.y-=9.81*dt;q.addScaledVector(velocity,dt)
   const wood=o.kind==='wood',rot=o.root.quaternion
   const tip=wood?woodEnd.clone().applyQuaternion(rot).add(from):null
   if(o.angular?.lengthSq()>.001)rot.premultiply(new T.Quaternion().setFromAxisAngle(o.angular.clone().normalize(),dt*o.angular.length()))
   const best=floor(o,q.x,q.z)
   if(o.homeRotation)rot.slerp(o.homeRotation,cl(dt*20*(1-cl((q.y-best)/.43))))
   const hit=wood&&o.angular&&velocity.lengthSq()>4&&impact(tip,woodEnd.clone().applyQuaternion(rot).add(q),o.kind,velocity.length())
   if(hit||(wood||o.kind==='stone')&&velocity.lengthSq()>6.25&&impact(from,q,o.kind,velocity.length())){
    q.copy(from);velocity.multiplyScalar(-.14);o.angular=null
   }
   collide(q,.11)
   const base=floor(o,q.x,q.z)
   if(q.y<=base){
    q.y=base
    if(velocity.y<-.9){velocity.multiplyScalar(.47);velocity.y*=-.34}
    else{if(o.homeRotation)rot.copy(o.homeRotation);o.angular=null;falling.delete(o);record(o);save()}
   }
   o.x=q.x;o.z=q.z
  }
 }
 function grasp(side,point,f,right,curl,angle=0,turn=null){
  const k=side==='Right'?1:-1,b=p.bones
  const shoulder=b[side+'Arm'].getWorldPosition(v())
  const axis=point.clone().sub(shoulder).normalize()
  const pole=shoulder.clone().addScaledVector(right,.45*k).addScaledVector(f,-.21)
  pole.y-=.38
  const cross=right.clone().addScaledVector(axis,-axis.dot(right)).normalize()
  if(turn)cross.applyQuaternion(turn.setFromAxisAngle(axis,angle))
  gripHand(b,side,point,axis,cross,pole,[.307,.275],curl,false)
  if(turn)return palmPoint(b[side+'Hand'],k,false)
  return b[side+'Hand'].getWorldPosition(v()).addScaledVector(axis,.079)
 }
 function consume(prop,apply,mode='food'){
  meal={prop,apply,mode,t:0,origin:pos.clone(),bend:p.crouch,duration:mode==='food'?.89:mode==='sip'?1.04:1.41}
  if(prop)prop.visible=false
 }
 function guide(){
  if(meal&&(meal.mode==='fill'||meal.mode==='stream')){
   p.crouch=meal.bend||meal.t<meal.duration*.67
   p.bendingToReach=meal.t<meal.duration*.52
  }
  const h=hold;if(!h)return
  const f=v(Math.sin(p.yaw),0,Math.cos(p.yaw)),right=v(-f.z,0,f.x)
  const high=h.o.kind==='shaft'&&h.start.y-pos.y>.81
  const goal=(h.point||h.start).clone().sub(pos).addScaledVector(f,high?-.386:-.486)
  if(h.point)goal.addScaledVector(right,h.hand?.19:-.19)
  else if(h.method!==3&&['fruit','flint','seed','shaft'].includes(h.o.kind))goal.addScaledVector(right,-.177)
  goal.y=0
  const gap=goal.length()
  p.gatherStep=h.closed<1&&gap>.073?goal.multiplyScalar(3.35).clampLength(0,1.08):null
  // Once a light plant gives, let the hips rise into the next step.
  // Normal movement input still overrides the automatic reach step.
  const movingPick=h.turn&&p.vel.lengthSq()>.22
  p.crouch=h.bend&&!high||!high&&h.carry<(movingPick?.22:.34)&&(gap<.56||h.closed>=1)
  p.bendingToReach=!high&&h.carry<(movingPick?.17:.26)&&(gap<.41||h.closed>=1)
  const q=p.ctrl;q.x=(h.side*-.48);q.y=-.42+.55*h.carry;q.z=.52
 }
 function label(){
  if(meal)return ({food:'Eating',stream:'Drinking fresh water',fill:'Filling vessel',sip:'Drinking'})[meal.mode]
  if(!hold)return ''
  const {o,lift}=hold
  if(hold.closed<1)return 'Reaching for '+goods[o.kind].toLowerCase()
  if(hold.retain)return "Pull up to wield · G release"
  if(hold.tuck)return 'Packing '+goods[o.kind].toLowerCase()
  if(hold.packing)return 'Lifting '+goods[o.kind].toLowerCase()
  return goods[o.kind]+'  ·  '+(lift>.84&&o.root.position.y>pos.y+.48?'Release to pack  ·  Lower to drop':'Pull up to lift · move sideways to drag')
 }
 return {fingers,keep,free,start,consume,finishMeal,restore,move,release,update,guide,label,get held(){return hold},get mouse(){return !!hold?.mouse},get busy(){return !!hold||!!meal}}
}

// Keep the inherited tool balance and grip points. Replace steel fittings
// with chipped stone, a split wooden shaft and lashings.
export {dressTool} from './knap.js'
