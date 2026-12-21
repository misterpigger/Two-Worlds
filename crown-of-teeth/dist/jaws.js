import {variant} from './choices.js'

// Set the purchase on the first press so changing the comparison panel
// mid-bite cannot retroactively strengthen it. Speed, mass transfer,
// fatigue and seating all come from the same stroke.
const biteModes=[
 {speed:4.4,force:1,cost:.127,draw:0,gain:19},
 {speed:8.1,force:.76,cost:.089,draw:.21,gain:28},
 {speed:2.86,force:1.26,cost:.181,draw:.052,gain:11},
 {speed:5.48,force:.87,cost:.143,draw:.52,gain:21}
]
import {fitBite} from './bite-contact.js'
import {seize} from './struggle.js'
import {capacity} from './purchase.js'
import {v,cl,terrain} from './island.js'
import {purchase,excise,trauma,clampHide} from './bite-surface.js'
import {trace,injury} from './anatomy.js'

// Sample the points used to build the actual teeth. Test the volume
// between opposing gum lines and favour contacts at the lower tooth row.
export function mouthContact(a,b){
 const top=a.muzzle.userData.cusps,low=a.jaw.userData.cusps
 if(!top||!low)return null
 let best,near=Infinity
 for(const i of [10,22,8,20,6,18,4,16,2,14,11,23]){
  const t=a.muzzle.localToWorld(top[i].clone()),l=a.jaw.localToWorld(low[i].clone())
  const start=a.muzzle.localToWorld(top[i].clone().setY(-.13))
  const end=a.jaw.localToWorld(low[i].clone().setY(-.18))
  const dir=end.clone().sub(start).normalize()
  const origin=start.clone().addScaledVector(dir,-.58*b.scale)
  const h=trace(b,origin,end)
  if(!h)continue
  if(h.point.clone().sub(start).dot(dir)<-.062){
   const exit=trace(b,end.clone().addScaledVector(dir,.58*b.scale),origin)
   if(!exit||exit.point.clone().sub(start).dot(dir)<0)continue
  }
  const score=Math.min(t.distanceTo(h.point),l.distanceTo(h.point))+.27*h.point.distanceTo(l)
  if(score<near){best=h;best.row=i;near=score}
 }
 return best
}
// Probe only the neighbourhood of the skull, in muzzle space. The hard
// palate stops against a back even when the target is too deep to encircle.
function clearance(a,b){
 const face=a.muzzle
 face.updateWorldMatrix(true,false)
 const m=face.matrixWorld.clone().invert()
 let high=-1,nearest=Infinity,count=0
 for(const o of [b.shell,b.spines,b.basalt?.skins[0]??b.muzzle.children[0]]){
  if(!o?.geometry)continue
  o.updateWorldMatrix(true,false)
  const E=m.clone().multiply(o.matrixWorld).elements,P=o.geometry.attributes.position.array
  for(let i=0;i<P.length;i+=9){
   const x=P[i],y=P[i+1],z=P[i+2]
   const u=E[0]*x+E[4]*y+E[8]*z+E[12]
   if(Math.abs(u)>.128)continue
   const w=E[2]*x+E[6]*y+E[10]*z+E[14]
   if(w<.025||w>.503)continue
   const h=E[1]*x+E[5]*y+E[9]*z+E[13]
   if(h>.19||h<-.7)continue
   high=Math.max(high,h+.145);if(h<-.19)nearest=Math.min(nearest,w);count++
  }
 }
 return {high,nearest,count}
}
// A sauropod rib cage can be too broad for the opposing teeth to
// straddle it. With the skull actually bearing against the body, trace
// across the fleshy lip to the skin. A pinch cannot tow the whole torso.
function pressedLip(a,b){
 if(a.bearing!==b)return
 const dir=a.muzzle.getWorldDirection(v())
 let best
 for(const part of [a.muzzle,a.jaw]){
  for(const row of [10,11,22,23]){
   const point=part.localToWorld(part.userData.cusps[row].clone())
   const h=trace(b,point.clone().addScaledVector(dir,-.042),point.addScaledVector(dir,.076*a.scale))
   if(h&&(!best||h.distance<best.distance)){
    best=h;h.row=row;h.shallow=true
   }
  }
 }
 return best
}
export function jaws({items,herd,S,notice,audio,bleed,blockers,built}){
 let contact,owner,closing=false,cool=0,age=0,lock=null,meal=null,held=false,dt=0
 let mode=biteModes[0]
 const active=a=>a?.weapon==='crush'
 function free(){
  if(lock){
   if(lock.b.pinch)lock.b.pinch.active=false
   const b=lock.b
   if(b.haul){
    const away=b.root.position.clone().sub(owner.root.position).setY(0).normalize()
    const h=b.haul
    // Transfer actual jaw velocity on release. The support limit and
    // shoulder leverage cap the launch, never the number of mouse events.
    const limit=4.4+4.8*cl(1-lock.limits.mass/lock.limits.limit)
    const velocity=v(h.vx,h.vy,h.vz)
    if(lock.velocity&&h.h>.16)velocity.lerp(lock.velocity,.73)
    velocity.clampLength(0,limit)
    h.vy=Math.max(-6,Math.min(5.1,velocity.y))
    b.recoil=velocity.setY(0).addScaledVector(away,.32)
   }
   b.fleeBite=Math.max(b.fleeBite,1.8)
   contact={b,remaining:.36}
   b.grapple=null;lock=null
  }
  if(owner?.control)owner.control.lock=false
 }
 function finish(){
  if(meal){meal.piece.removeFromParent();meal.piece.geometry.dispose();meal=null}
 }
 function cancel(){
  free();finish();contact=null
  if(owner)owner.control=null
  owner=null;held=closing=false;age=cool=0
 }
 function mount(a){
  owner=a
  a.control={x:0,down:.55,gape:.87,tx:0,ty:.55,pull:0,lift:0,brace:0}
 }
 function start(a){
  if(!active(a))return
  // Input survives a miss, an escape and swallowing. A held button
  // never starts a second damage pass without a fresh press.
  if(closing||lock||cool>0||meal){held=true;return}
  if(!owner)mount(a)
  if((a.vigor??1)<.127)return notice('Let your mount catch its breath')
  mode=biteModes[variant('bite')]
  held=closing=true;age=0
 }
 function move(x,y){
  if(!owner||!Number.isFinite(x+y))return false
  const c=owner.control
  c.tx=Math.min(1,Math.max(-1,c.tx-x*.0041))
  c.ty=Math.min(1.04,Math.max(-.49,c.ty+y*.0037))
  return true
 }
 function release(){
  held=false
  // Input can arrive together in one frame. Allow the skull to begin the
  // final stroke, then sample its velocity, even on a slow rendering frame.
  if(lock?.b.haul?.h>.16&&Math.abs(owner.control.tx-owner.control.x)>.35&&
    (lock.velocity?.length()||0)<1.2)lock.follow=.058
 }
 function step(a,h){
  dt=h;cool-=h
  if(owner&&owner!==a)cancel()
  if(!active(a))return
  if(!owner)mount(a)
  const c=a.control
  age+=dt
  // Small aim corrections stay immediate. A full reversal has to
  // carry the mass of the head, also when turning and dipping together.
  const dx=c.tx-c.x,dy=c.ty-c.down
  const k=Math.min(1-Math.exp(-dt*(lock?6.1:18)),dt*6.2/Math.max(.001,Math.hypot(dx,dy)))
  c.x+=dx*k;c.down+=dy*k
  const drive=lock?mode.draw*cl(lock.age*7)*(1-cl((lock.age-.24)*2.65)):0
  c.pull+=((lock?cl(lock.strain*1.73+drive):meal?.81:0)-c.pull)*(1-Math.exp(-14*dt))
  const f=lock?.b.fight
  const load=lock?cl(lock.limits.mass/lock.limits.limit):0
  c.sag=(c.sag||0)+((f?load*(.046*f.air+.033*f.force):0)-(c.sag||0))*(1-Math.exp(-dt*9))
  c.tug=(c.tug||0)+((f?load*.076*f.turn:0)-(c.tug||0))*(1-Math.exp(-dt*11))
  c.brace*=Math.exp(-dt*5.2)
  if(meal){
   const t=cl((meal.age+=dt)/.74),u=t*t*(3-2*t)
   const {piece,start,scale}=meal
   piece.position.lerpVectors(start,v(0,-.153,-.149),u)
   piece.scale.setScalar(scale*(1-.16*u-.84*u**3))
   c.gape=(held?.066:.122)+.066*(1-u)*Math.sin(2*Math.PI*t)**2
   if(t>=1){finish();a.vigor=cl(a.vigor+.087);cool=.22}
  }else if(lock){
   const stop=lock.min+(lock.press||0)+.023*(f?.force||0)
   c.gape+=(stop-c.gape)*(1-Math.exp(-dt*mode.gain))
   // One stamina charge per step, including the weight in struggle().
   a.vigor=cl(a.vigor-(lock.limits.lift?.039:.205)*dt)
  }else if(held&&c.plate>0){
   c.plate-=dt
   c.gape+=(.63-c.gape)*(1-Math.exp(-dt*12))
  }else if(closing||held)c.gape=cl(c.gape-dt*mode.speed)
  else c.gape+=((.87+.05*Math.sin(age*3))-c.gape)*(1-Math.exp(-6.8*dt))
 }
 function struggle(){
  const {b,hit,anchor,origin,initialX,initialY}=lock,a=owner,c=a.control
  lock.age+=dt
  const time=lock.age
  const at=anchor()
  const low=a.jaw.localToWorld(a.jaw.userData.cusps[hit.row].clone())
  const high=a.muzzle.localToWorld(a.muzzle.userData.cusps[hit.row].clone())
  // Seat the shoulder against the forward teeth. A whole rib cage
  // cannot fit through the narrow end of the jaw near the hinge.
  const to=high.lerp(low,.012)
  // Measure reversals in mount space. Walking, aiming once and simply
  // releasing on a fast pass are different from wrenching the same bite.
  if(dt>0){
   if(lock.last){
    const vel=to.clone().sub(lock.last).multiplyScalar(1/dt).clampLength(0,12)
    lock.velocity.lerp(vel,1-Math.exp(-dt*29))
    const speed=lock.velocity.x*Math.cos(a.yaw)-lock.velocity.z*Math.sin(a.yaw)
    const sign=Math.sign(speed)
    if((!lock.limits.lift||b.haul?.h>.26)&&Math.abs(speed)>1.16){
     if(sign!==lock.sign){
      if(lock.stroke>.39&&time-lock.lastDrive<.28)lock.reversals++
      else if(time-lock.lastDrive>.3)lock.reversals=0
      lock.stroke=0;lock.sign=sign
     }
     lock.lastDrive=time;lock.stroke+=Math.abs(speed)*dt
     if(lock.reversals)lock.shear+=dt*speed*speed*Math.min(1,lock.limits.mass/80)
    }
    lock.shear*=Math.exp(-dt*1.13)
    if(time-lock.lastDrive>.34){lock.stroke=0;lock.reversals=0}
   }else{
    lock.velocity=v();lock.last=v();lock.shear=lock.stroke=lock.reversals=0
   }
   lock.last.copy(to)
  }
  const seat=cl(time*6)
  to.addScaledVector(a.muzzle.getWorldDirection(v()),(lock.seat+(lock.give||0))*seat)
  to.y+=(lock.limits.lift?.099:-.032)*seat
  const offset=to.sub(at)
  const load=b.legs.reduce((s,l)=>s+(l.loaded?1-(l.hurt||0):0),0)/b.legs.length
  if(!held&&lock.follow>0)lock.follow-=dt
  if(!held&&!(lock.follow>0)||!b.root.visible||b.hp<=0){free();cool=.2;return}
  const {lift,ratio}=lock.limits
  const resistance=(.39+.61*load)*Math.sqrt(ratio)
  const struggle=(b.fight?.force||0)*(.38+resistance)
  // A grounded animal can turn its weight against the hinge. Only a
  // loaded hind foot can start a drive. Turning across its escape or
  // backing up unloads that foot. Damage and fatigue reduce purchase.
  const brace=!lift&&b.fight&&b.def.family==='duckbill'
  if(brace){
   const f=b.fight
   let planted=0
   for(const l of b.legs)if(!l.front&&l.loaded&&!l.lost)planted+=1-(l.hurt||0)
   const capacity=cl(planted)*cl(b.hp/b.maxHealth+.22)*cl(b.load??1)
   const drive=f.thrust*capacity
   const against=cl(-a.speed*.84+Math.max(0,-f.side*(c.tx-initialX)*2.1))
   lock.escape=cl((lock.escape||0)+dt*(drive*(2.9+ratio)*(1-.83*against)-.08-.18*against))
   if(drive>.035){
    const lateral=v(Math.cos(a.yaw),0,-Math.sin(a.yaw))
    a.recoil??=v()
    a.recoil.addScaledVector(lateral,dt*f.side*drive*ratio*11)
    c.tug+=f.side*drive*dt*.69
    a.vigor=cl(a.vigor-dt*drive*.071)
   }
   if(drive>.13&&time>1.18&&lock.escape>.34&&f.round!==lock.scrape){
    lock.scrape=f.round
    audio('call',.13+.23*drive,{animal:b})
   }
  }
  const drag=a.speed<-.13
  const turn=Math.hypot((c.x-initialX)*1.45,(initialY-c.down)*.20)
  const strain=lock.strain=lift?Math.min(.33,lock.shear*.044):turn+Math.max(0,-a.speed)*.095
  const force=offset.length()
  if(b.pinch){
   b.pinch.drive.copy(offset)
   b.pinch.pressure=cl(time*8)
  }
  b.grapple.load=struggle;b.grapple.age=time
  b.recoil??=v();a.recoil??=v()
  const q=b.root.position
  // Follow the seized triangle, not the centre of the animal. Release
  // if the resisting body catches against a trunk instead of pulling it through.
  const dx=offset.x,dz=offset.z,range=Math.hypot(dx,dz)
  const traction=cl((1.22-.64*load)/ratio)
  const horizontal=lift?1-Math.exp(-dt*37):Math.min(1-Math.exp(-dt*11),dt*2.35*traction/Math.max(.001,range))
  const x=q.x+dx*horizontal,z=q.z+dz*horizontal
  const blocked=blockers.some(o=>!(o.hp<=0)&&(x-o.x)**2+(z-o.z)**2<(o.r+.38*b.scale)**2)
  if(!blocked&&lift){q.x=x;q.z=z}
  if(!lift){
   // Integrate towing before the next foot solve. A planted pair
   // resists the pull. A missed step gives the predator ground.
   const tow=b.grapple.tow??=v()
   const gain=blocked?0:horizontal/dt*(1.15-.38*struggle)
   tow.lerp(v(dx*gain,0,dz*gain),1-Math.exp(-dt*21))
  }
  const floor=terrain(q.x,q.z)
  if(lift){
   b.recoil.set(0,0,0)
   const h=b.haul??={h:0,age:0,vx:0,vy:0,vz:0}
   const dy=Math.max(-h.h,offset.y+q.y-floor-h.h)
   // Keep the tooth in the hide during the steepest part of the lift.
   // Spring lag belongs in the swinging torso, not at the puncture.
   const up=Math.min(1-Math.exp(-dt*(dy>0?148:69)),dt*9.3/Math.max(.001,Math.abs(dy)))*dy
   h.h=Math.max(0,h.h+up)
   h.vy+=(up/dt-h.vy)*cl(dt*13)
   h.vx+=((blocked?0:dx*horizontal/dt)-h.vx)*cl(dt*9)
   h.vz+=((blocked?0:dz*horizontal/dt)-h.vz)*cl(dt*9)
   q.y=floor+h.h
   a.vigor=cl(a.vigor-dt*.043*lock.limits.mass/lock.limits.limit)
  }else{
   q.y=floor
   a.recoil.addScaledVector(offset.clone().setY(0).clampLength(0,.58),-dt*11*resistance)
   a.vigor=cl(a.vigor-dt*.046*resistance)
  }
  b.root.updateMatrixWorld(true)
  const fit=fitBite(a,b)
  // Relax closure only while the mandible takes weight. Once the load
  // shifts away, close into it again instead of hanging open in space.
  const ease=1-Math.exp(-dt*14)
  lock.press=(lock.press||0)+(Math.min(.156,fit.low*1.94)-(lock.press||0))*ease
  lock.give=(lock.give||0)+(Math.min(.164,fit.low*1.51)-(lock.give||0))*ease
  if(!lift)c.lift=Math.min(.57,c.lift+Math.max(0,fit.high-.017)*.32)
  const pull=offset.clone().normalize()
  const direction=b.root.position.clone().sub(a.root.position).setY(0).normalize()
  b.grapple.direction=direction
  if(force>.035)b.trauma=Math.min(.57,force*.59+struggle*.19)
  a.trauma=Math.max(a.trauma,Math.min(.4,struggle*.23))
  // Jaw closure loads soft tissue. Even without a steering stroke,
  // prolonged pressure against a resisting animal can avulse the hide.
  lock.work=(lock.work||0)+dt*cl(.31+force*1.62+strain)*(.73+struggle)
  // Use measured shear across the anchored skin. Existing damage
  // lowers the residual strength of the attachments.
  const shear=b.pinch?.strain||0
  const support=cl((hit.wound?.depth||0)/.4)
  const technique=variant('tear')
  // Only work on the captured triangle counts. A planted animal resists
  // a vertical shake but loads the teeth when dragged against its gait.
  const loading=cl(Math.max(0,-a.speed)*.72)*cl(force*4.3+.16*cl(struggle))
  lock.dragWork=(lock.dragWork||0)*Math.exp(-dt*1.6)+dt*loading*(.88+.48*resistance)
  const dragTear=lock.dragWork>.061*Math.sqrt(b.hide)&&drag
  const rupture=!lift&&held&&time>(drag?2.45:brace&&lock.escape>.21?3.7:1.3)&&lock.work*(.88+.94*shear+.14*support)>(.41+.23*resistance)*Math.sqrt(b.hide)
  const wrench=held&&lift&&lock.reversals>=1&&lock.stroke>.31&&lock.shear>3.1*b.hide
  const twist=strain>.25+.12*resistance&&force>.083
  let tear=twist||rupture,amount=.303,effort=1
  if(technique===1){
   tear=dragTear||twist&&strain>.73||rupture&&time>2.42
   amount=.334;effort=1.09
  }else if(technique===2){
   const shake=lock.reversals>=1&&lock.stroke>.22&&lock.shear>1.82*b.hide
   tear=shake||twist&&strain>.84||rupture&&time>2.61
   amount=.268;effort=1.17
  }else if(technique===3){
   // Transporting a moving animal is different from pulling through
   // tissue. Load this grip with relative displacement at the tooth.
   const traction=cl((force-.11)*3+turn+.13*struggle)
   lock.cutWork=(lock.cutWork||0)+dt*traction*(.73+struggle)
   const loaded=lock.cutWork*(.69+.67*shear+.23*support)
   tear=time>.77&&loaded>(.39+.22*resistance)*Math.sqrt(b.hide)||twist&&strain>.56
   amount=.237;effort=.89
  }
  if(wrench||!lift&&time>.164&&tear&&force<1.17){
   hit.point.copy(at);hit.dir.copy(pull);hit.pull=true
   const portion=excise(b,hit,a,Math.min(.42,amount+.127*strain)*Math.min(1,b.scale))
   if(portion){
    const bite=a.face.worldToLocal(low.clone().lerp(a.muzzle.localToWorld(a.muzzle.userData.cusps[hit.row].clone()),.5))
    meal={age:0,piece:portion,start:bite,scale:portion.scale.x}
    trauma(b,hit,true)
    portion.position.copy(meal.start)
   }
   const traumaForce=wrench?Math.min(39,23+lock.shear*1.48):12+Math.min(12,strain*11)
   const result=injury(b,hit,'crush',traumaForce*effort,items,bleed)
   b.recoil.addScaledVector(direction,.66);a.vigor=cl(a.vigor-.12)
   audio('tear',.47)
   notice(b.def.ref+' · '+result.zone+(b.hp<=0?' · down':result.stage==='exposed bone'?' · exposed bone':portion?' · torn':' · '+(result.stage||'wounded')))
   free();cool=.43;return
  }
  // A kick can work a tenuous purchase loose. The load, injury and
  // direction changes matter, and a limp animal can't kick its way out.
  const kick=b.fight?.thrust||0
  if(lift&&b.haul.h>.16&&kick>0){
   lock.slip=(lock.slip||0)+dt*kick*(.48+lock.limits.mass/lock.limits.limit+Math.min(1,force*2))
  }
  const slipping=lift&&kick>.22&&lock.slip>1.17+.59*a.vigor
  if((brace&&time>1.53&&lock.escape>.72)||slipping||force>(lift?1.32:1.09)||!lift&&time>3.9-1.05*cl(resistance)||a.vigor<.07){
   const fought=b.hp>0&&(held||force>.54)
   if(fought){
    if(lift){
     b.haul.vx+=direction.x*1.52;b.haul.vz+=direction.z*1.52
    }else{
     b.recoil.addScaledVector(direction,1.52)
     if(brace){
      const cross=v(Math.cos(a.yaw),0,-Math.sin(a.yaw))
      b.breakSide=b.fight.side
      b.recoil.addScaledVector(cross,b.breakSide*2.39)
      a.recoil.addScaledVector(cross,-b.breakSide*1.29)
      a.control.brace=.57
      b.fleeBite=2.24
     }
    }
    a.recoil.addScaledVector(direction,-Math.min(3.2,1.44*resistance))
    a.vigor=cl(a.vigor-.08)
    notice(b.def.ref+' broke free')
   }
   free();cool=.26
  }
 }
 function resolve(){
  if(!owner)return
  const a=owner,c=a.control,q=a.root.position,snout=a.face.localToWorld(a.mouth.clone())
  const dx=snout.x-q.x,dz=snout.z-q.z
  const wall=[...blockers,...built.flatMap(o=>o.contacts)].some(o=>{
   if(o.hp<=0)return false
   const u=cl(((o.x-q.x)*dx+(o.z-q.z)*dz)/(dx*dx+dz*dz||1))
   return u>.13&&Math.hypot(o.x-q.x-u*dx,o.z-q.z-u*dz)<o.r+.235
  })
  let best,hit,height=0,depth=0
  for(const z of [.23,.43,.473]){
   const pt=a.jaw.localToWorld(v(0,-.264,z))
   height=Math.max(height,(terrain(pt.x,pt.z)+.037-pt.y)/a.scale)
  }
  if(wall){
   c.brace=1
   if(lock)free()
   if(closing){notice('Obstructed');closing=false;cool=.37}
  }
  for(const b of herd){
   if(b===a||!b.root.visible||S.parked[b.id]||b.hp<=0||b.root.position.distanceTo(snout)>(b.big?11:4.7)*b.scale+1.3)continue
   // Keep the hinge and the back of the lower jaw outside a target.
   // Front teeth may enter soft tissue. The skull base cannot follow.
   if(lock?.b===b)continue
   const {high,nearest,count}=clearance(a,b)
   if(count&&nearest<.265)depth=Math.max(depth,.265-nearest)
   if(count&&!b.big)height=Math.max(height,(high-(lock?.045:.012))*a.muzzle.scale.y)
   if(!closing||wall||age<.045||c.gape>.74||!count&&!b.big)continue
   const contact=mouthContact(a,b)||(b.big&&c.gape<.5&&pressedLip(a,b))
   if(contact&&(!hit||contact.point.distanceToSquared(snout)<hit.point.distanceToSquared(snout))){best=b;hit=contact}
  }
  const stop=cl(depth*6.2)
  c.stop=(c.stop||0)+(stop-(c.stop||0))*(1-Math.exp(-dt*(stop>c.stop?22:8)))
  if(c.stop>.23&&a.speed>0){
   const f=v(Math.sin(a.yaw),0,Math.cos(a.yaw))
   a.root.position.addScaledVector(f,-a.speed*dt*c.stop)
   a.speed*=Math.exp(-dt*12*c.stop)
  }
  c.lift=Math.min(.57,Math.max(0,c.lift+height*.83-dt*.21))
  // Back the hinge off the obstruction after the step. The front
  // of the jaw remains free to close around the captured surface.
  if(depth>.057){
   const push=Math.min(dt*1.35,(depth-.057)*a.scale*.46)
   const f=a.muzzle.getWorldDirection(v()).setY(0).normalize()
   q.addScaledVector(f,-push);q.y=terrain(q.x,q.z)
   a.root.updateMatrixWorld(true)
  }
  if(contact&&!lock){
   if((contact.remaining-=dt)>0&&contact.b.hp>0)fitBite(a,contact.b)
   else contact=null
  }
  if(lock)return struggle()
  if(!closing||!hit&&c.gape>.015)return
  closing=false;cool=.38;a.vigor=Math.max(0,(a.vigor??1)-mode.cost)
  if(!hit){
   const kill=items.find(o=>o.kind==='carcass'&&!o.gone&&o.animal.root.visible&&o.animal.fall?.age>.4&&snout.distanceTo(o.animal.fall.centre)<1.07+o.animal.scale)
   if(kill&&!wall){
    const n=Math.ceil(kill.animal.scale*2)
    kill.servings=(kill.servings??n)-1;S.bag.meat++;a.vigor=cl(a.vigor+.17)
    if(!kill.servings){
     for(const part of kill.animal.parts||[])part.node.removeFromParent()
     kill.gone=true;kill.animal.root.visible=false;S.kills.push(kill.animal.tag);S.bag.hide+=n
    }
    audio('tear',.42);notice('Fed · '+kill.servings+' portions left');return
   }
   audio('bite',.14);return
  }
  const b=best,origin=a.face.worldToLocal(hit.point.clone())
  // A sauropod's rib cage is wider than the gape. Only a surface
  // bite is possible there, even if a tooth traced the near flank.
  if(b.big&&(hit.zone==='flank'||hit.zone==='chest'))hit.shallow=true
  const hard=hit.zone==='armour'
  const leverage=cl(1-(origin.z-.15)/.48)
  const load=cl(.32+leverage*.51+Math.max(0,a.speed)*.067)
  const force=a.power*mode.force*(.168+.197*load)*(hard?1.31:hit.shallow?.71:1)
  hit.dir.copy(snout).sub(q).setY(-.74).normalize()
  const result=injury(b,hit,'crush',force,items,bleed)
  b.trialRest=0;b.fleeBite=2.5;b.attacker=a;b.breakSide=0
  audio(hard?'block-1':'bite',.56)
  notice(b.def.ref+' · '+result.zone+(b.hp<=0?' · down':result.stage?' · '+result.stage:''))
  if(hit.shallow){
   clampHide(b,hit,a)
   if(b.pinch){
    b.pinch.pressure=.36
    b.pinch.drive.copy(hit.dir).multiplyScalar(-.09)
    b.pinch.active=false
   }
   c.brace=.39;c.plate=.14
   return
  }
  if(hard){
   c.brace=.47;c.plate=.32
   a.recoil??=v();a.recoil.addScaledVector(hit.dir,-.31)
   return
  }
  if(b.hp<=0||origin.z>.67)return
  b.bleeding=purchase(hit)
  clampHide(b,hit,a)
  trauma(b,hit,false)
  const arm=a.body.localToWorld(v(0,1.42,.26)).distanceTo(hit.point)
  const limits=capacity(a,b,arm,hit.zone)
  // A broad purchase on the ribs holds the tooth rows apart. A shallow
  // bite on a limb seats further into the arc of the lower jaw.
  const thick=hit.zone==='flank'||hit.zone==='chest'
  const seat=thick?(limits.lift?.207:.307):.064
  const min=thick?Math.min(.87,.675+.081*b.scale):Math.min(c.gape,Math.max(.15,.43*b.scale))
  lock={b,hit,origin,limits,seat,lever:b.root.worldToLocal(hit.point.clone()),initialX:c.x,initialY:c.down,age:0,strain:0,min,anchor:purchase(hit)}
  seize(b,lock.lever)
  contact=null;fitBite(a,b)
  b.grapple={a,yaw:b.yaw,load:0,age:0};c.lock=true
 }
 const instructions=['Turn the head across the bite','Back up against the pull','Swing the head and reverse','Hold steady against the struggle']
 const hint=()=>lock?.limits.lift?'Raise to lift · Shake to tear · Release during a sweep to fling':
   lock?.escape>.34?'Losing grip · Back up or turn against the pull':instructions[variant('tear')]+' · Release to let go'
 return {start,release,move,step,resolve,cancel,active,hint,get lifting(){return !!lock?.limits.lift},get held(){return held},get engaged(){return !!lock},get eating(){return !!meal}}
}
