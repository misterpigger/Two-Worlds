import {floodplain} from './frontier.js'
import {heavy,ration} from './range.js'
import {fitSaddle} from './tack.js'
import * as T from 'three'
import {mesh,mat,group,v,beam,terrain,cl} from './island.js'
const range=(q,p)=>Math.hypot(q.x-p.x,q.z-p.z)
const bearing=(q,p)=>Math.atan2(p.x-q.x,p.z-q.z)
// A backwards-facing saddle quaternion can unpack as (π, π-yaw, π).
// Walking updates only yaw, so explicitly return all three axes to upright.
export function resumeFooting(p){
 p.root.rotation.set(0,p.yaw,0)
 p.root.position.copy(p.pos)
 p.vel.setScalar(0);p.vy=0;p.jumpReq=false
 const m=p.duel
 if(!m)return
 // Replant at the landing point. Both the step solver and the final IK
 // smoothing otherwise use feet and turns from before the ride.
 m.grounded=false;m.viewYaw=p.yaw
 m.gaitYaw=m.yawRate=m.turn=m.turnLag=m.turnV=m.pivot=m.hill=0
 m.force.setScalar(0);m.prevV.setScalar(0)
 m.lastFeet=m.solved=null
 m.history=m.chestPose=m.sight=null
}
export function rapport({gripHand,ik2,world,p,S,notice,forward,ikArm,save,work,accept,herd,input,materials,blockers,built}){
 const offering=group(world),meat=mesh(offering,new T.IcosahedronGeometry(.088,1),mat(0x9d542c))
 const fruit=group(offering)
 for(let i=0;i<3;i++)mesh(fruit,new T.SphereGeometry(.055,12,10),mat(0xe98527),Math.cos(i*2.1)*.055,.029,Math.sin(i*2.1)*.055)
 offering.visible=false
 let trial=null,ride=null
 const stop=msg=>{
  if(trial){trial.a.target=null;trial.a.nibble=0}
  trial=null;offering.visible=false
  if(msg)notice(msg)
 }
 function begin(a){
  if(trial||a.hp<=0)return
  if(a.pred&&!a.sleep)return notice('Hunters need a sleep arrow before you can feed them')
  if(!a.sleep&&(a.alert>0||a.time>0))return notice('Spooked · back off and approach at a walk')
  const food=a.pred?'roast':'fruit'
  const total=S.ecology===15?ration(a):1
  const memory=S.lore&&S.trust?.[a.tag]
  const paid=memory?.ref===a.def.ref&&memory.until>S.age?Math.min(memory.paid,total):0
  const portions=total-paid,lead=portions===0
  if(portions&&!S.bag[food])return notice(a.pred?'Roast meat at a fire first':'Gather orange palm fruit')
  if(!S.lore&&S.bag[food]<portions)return notice('Bring '+portions+(a.pred?' portions of roast':' fruit')+' for '+a.def.ref)
  trial={a,food,total,portions,extend:0,hand:0,feed:0,waiting:0,lead,settle:0,base:a.root.position.clone(),anchor:p.pos.clone()}
  if(lead)notice('It remembers you · lead it at a walk')
  else if(paid)notice('It remembers you · '+portions+' more to offer')
  meat.visible=a.pred;fruit.visible=!a.pred;offering.visible=false
 }
 function move(y){
  if(trial&&!trial.lead)trial.extend=cl(trial.extend-y*.008)
 }
 function release(){
  if(trial&&!trial.lead)stop('Offer withdrawn')
 }
 function pose(dt){
  if(!trial)return
  const {a,lead}=trial
  trial.hand+=(trial.extend-trial.hand)*Math.min(1,dt*7.8)
  const extend=trial.hand
  const d=range(a.root.position,p.pos)
  if(!a.root.visible||!herd.includes(a)||a.hp<=0||p.ragdoll||a.time>0||d>(a.big?13:10))return stop('Lost contact')
  if(input.keys.ShiftLeft||input.keys.ShiftRight||p.kickReq){
   a.time=3;return stop('Startled by sudden movement')
  }
  if(lead)return
  const f=forward(),side=v(-f.z,0,f.x)
  const pt=p.pos.clone().addScaledVector(f,.21+.39*extend).addScaledVector(side,.225)
  pt.y+=.88+extend*.39
  const pole=p.pos.clone().addScaledVector(side,.62);pole.y+=.83
  ikArm(p.bones,'Right',pt,pole,[.307,.275])
  p.bones.RightHand.getWorldPosition(offering.position)
  offering.position.addScaledVector(f,.073);offering.visible=true
  // Judge motion in the world, not the mouse DPI. Ignore the initial
  // reach and small breathing motion. A hurried offer can settle again.
  if(S.lore&&trial.last&&extend>.78&&trial.waiting>.18){
   if(offering.position.distanceTo(trial.last)>dt*1.65+.011)trial.settle=.42
  }
  trial.settle=Math.max(0,trial.settle-dt)
  trial.last??=v()
  trial.last.copy(offering.position)
 }
 function respond(a,dt,now){
  if(!trial||trial.a!==a)return
  const q=a.root.position,goal=trial.lead?p.pos:offering.position,d=range(q,goal)
  const angle=bearing(q,goal),facing=Math.cos(angle-a.yaw)
  const reach=a.reach*a.scale
  const space=reach+(trial.lead?.98:0)
  a.grazing=false
  const cruise=a.big?1.57:a.runner?3.7:2.9
  if(trial.lead){
   if(range(q,trial.base)>3.1&&d<space+2.6&&(!S.lore||range(p.pos,trial.anchor)>2.6)){
    if(S.trust)delete S.trust[a.tag]
    stop();a.sleep=a.drowsy=0;accept(a);return {angle,speed:0}
   }
   return {angle,speed:Math.min(cruise,Math.max(0,d-space)*1.6)}
  }
  if(trial.extend<.53){a.target=null;a.nibble=0;trial.feed=0;return {angle,speed:0}}
  if(!S.bag[trial.food]){stop('No food left');return}
  if(facing>.7)trial.waiting+=dt
  const close=Math.abs(d-reach)<(a.big?1.24:.64)&&facing>.91
  a.target=close?goal:null
  const mouth=a.face.localToWorld(a.mouth.clone())
  if(close&&mouth.distanceTo(goal)<.34&&trial.hand>.78&&!trial.settle){
   // A slow offer made from downwind or a crouch earns trust faster.
   trial.feed+=dt*(S.lore?1+(p.crouch?.13:0)-.21*(a.scent||0):1)
   a.nibble=Math.sin(Math.min(1,trial.feed)*Math.PI)
   if(trial.feed>=1){
    S.bag[trial.food]--
    trial.portions--
    if(S.lore){
     S.trust??={}
     S.trust[a.tag]={ref:a.def.ref,paid:trial.total-trial.portions,until:S.age+3}
     a.fedAt=now
    }
    if(trial.portions>0){
     trial.feed=0;trial.extend=0;a.nibble=0;a.target=null
     if(a.pred)a.sleep=Math.max(a.sleep,12)
     if(S.lore)save()
     if(!S.bag[trial.food]){
      stop('Return with '+trial.portions+(a.pred?' roast':' fruit')+' within three island hours')
      return {angle,speed:0}
     }
     notice(trial.portions+' more · keep holding and lift again');return {angle,speed:0}
    }
    a.fedAt=now;a.target=null;a.nibble=0;a.sleep=a.drowsy=0
    trial.lead=true;trial.base=q.clone();trial.anchor.copy(p.pos);offering.visible=false
    notice('It took the food · lead it away at a walk',3);save()
   }
  }else{
   trial.feed=Math.max(0,trial.feed-dt)
   a.nibble=Math.sin(trial.feed*Math.PI)
  }
  const speed=trial.waiting<.42||facing<.63||trial.settle?0:Math.min(cruise*.57,Math.max(-.72,(d-reach)*1.8))
  return {angle,speed:close?0:speed}
 }
 function label(){
  if(ride){
   const a=ride.a,action=({dome:'Charge flint',scythe:'Rake',twin:'Bite or dress kill',bull:'Running bite',sail:'Marsh bite'})[a.def.mark]||{hunter:'Bite',horned:'Ram palm',armoured:'Tail · flint behind',plated:'Tail sweep',runner:'Strike',sauropod:'Tail harvest',duckbill:'Forage'}[a.def.family]
   const second=a.def.mark==='scythe'?'Rake fibre':a.def.mark==='plume'?'Scan for hunters':a.big?'Browse crown':a.def.family==='horned'?'Strip brush':a.def.family==='duckbill'?'Watch':''
   return a.def.ref+'  '+Math.round((a.vigor??1)*100)+'%  ·  '+action+(second?'   /   Right click  '+second:'')+'   ·   J  Dismount'
  }
  if(!trial)return ''
  const {a,lead,extend,feed}=trial
  if(lead){
   const left=Math.max(0,3.1-range(a.root.position,trial.base),2.6-range(p.pos,trial.anchor))
   const gap=range(a.root.position,p.pos)-a.reach*a.scale
   return a.def.ref+' · '+(gap>3.5?'Slow down · let it catch up':'Lead at a walk · '+left.toFixed(1)+' m')
  }
  const meals=trial.total>1?' · '+(trial.total-trial.portions)+'/'+trial.total:''
  return a.def.ref+meals+'   ·   '+(trial.settle?'Slow your hand':extend<.78?'Hold G · raise your hand with the mouse ↑':feed>0?'Taking food · hold steady':'Keep still · let it approach')
 }
 const rideable=a=>a&&['duckbill','horned','armoured','runner','plated','hunter','sauropod'].includes(a.def.family)&&a.scale>=.79
 function saddle(a){
  if(!S.saddle||!rideable(a)||a.seat||heavy(a)&&!S.bridle)return
  a.seat=fitSaddle(a,materials)
 }
 // Stay on the actual moving saddle until the rider chooses an exit.
 // The seat is measured in world coordinates, including the animal's
 // changing pitch and scale. The fall starts at the outer edge.
 let perch=null
 function clearSide(a,side){
  const origin=a.seat.getWorldPosition(v()),k=Math.max(1.42,a.scale*(a.big?1.54:.96)+.5)
  for(const turn of [0,.28,-.28,.51,-.51]){
  const dir=v(Math.cos(a.yaw+turn)*side,0,-Math.sin(a.yaw+turn)*side)
  let clear=true
  const solids=[...blockers,...built.flatMap(o=>o.contacts)]
  for(let d=.42;d<k+.45;d+=.18){
   const q=origin.clone().addScaledVector(dir,d)
   if(terrain(q.x,q.z)<-.16||solids.some(o=>o.hp!==0&&range(o,q)<o.r+.36)){clear=false;break}
   if(herd.some(b=>b!==a&&b.root.visible&&range(b.root.position,q)<(b.big?1.38:.73)*b.scale+.26)){clear=false;break}
  }
  if(clear)return origin.addScaledVector(dir,k)
  }
 }
 function onBack(dt){
  const state=perch,{a,from,joints}=state,B=p.bones
  const age=state.age+=dt,u=cl(age/.43),rise=u*u*(3-2*u)
  const key=input.keys,g=a.seat
  // Remember a tap during the rise, even if released before weight transfer.
  if(u<1){
   if(key.KeyA||key.KeyD)state.side=key.KeyA?1:-1
   if(key.Space)state.jump=true
  }
  const side=key.KeyA?1:key.KeyD?-1:state.side||0
  if(!state.path&&(a.hp<=0||u===1&&(side||key.KeyW||key.KeyS||key.Space||state.jump))){
   const sign=side||1
   const dest=clearSide(a,sign)||(!side&&clearSide(a,-sign))
   if(!dest&&a.hp>0){notice('No room here · try the other side');state.jump=false;state.side=0}
   else{
    state.dest=dest||p.pos.clone().add(v(1.5,0,0))
    state.origin=p.pos.clone()
    state.path=.001
    state.arc=(key.Space||state.jump)?.98:.32
    const h=Math.max(.15,p.pos.y-terrain(state.dest.x,state.dest.z))
    state.duration=(state.arc+Math.sqrt(state.arc**2+19.62*h))/9.81
    state.sign=side||Math.sign((state.dest.x-p.pos.x)*Math.cos(a.yaw)-(state.dest.z-p.pos.z)*Math.sin(a.yaw))
   }
  }
  const time=state.path?state.path+=dt:0
  const travel=cl(time/(state.duration||1)),landing=cl((time-(state.duration||1))/.21)
  const bend=.26+.36*Math.sin(Math.PI*u)+.33*Math.sin(travel*Math.PI)+.58*Math.sin(Math.PI*landing)
  for(const [i,[bone,rot]] of joints.entries())bone.quaternion.copy(from[i]).slerp(rot,rise)
  // Once clear of the seat, turn the whole figure toward the view during
  // the drop, even if the player looked back while standing on the saddle.
  const upright=new T.Quaternion().setFromAxisAngle(v(0,1,0),time?p.yaw:a.yaw)
  if(time)p.root.quaternion.rotateTowards(upright,dt*2*Math.PI)
  else p.root.quaternion.copy(state.rotation).slerp(upright,rise)
  const foot=g.getWorldPosition(v()).add(v(0,.085,0))
  p.pos.lerpVectors(state.start,foot,rise)
  if(time){
   const end=state.dest
   p.pos.lerpVectors(state.origin,end,1-(1-travel)**2)
   p.pos.y=travel===1?terrain(end.x,end.z):Math.max(terrain(p.pos.x,p.pos.z),state.origin.y+state.arc*time-4.905*time*time)
  }
  p.root.position.copy(p.pos);p.root.position.y-=rise*bend*.23
  B.Spine1.rotateX(rise*bend*.37)
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const lift=Math.sin(travel*Math.PI)
   const ankle=p.root.localToWorld(v(k*(.136+.095*lift),.105+.23*bend+.19*lift*(k===state.sign?.22:1),k*(.07+.13*lift)))
   const pole=p.root.localToWorld(v(k*.24,.44,.84))
   const upper=B[side+'UpLeg'],lower=B[side+'Leg'],leg=upper.quaternion.clone(),shin=lower.quaternion.clone()
   ik2(upper,lower,ankle,pole,...p.legLen)
   upper.quaternion.slerp(leg,1-rise);lower.quaternion.slerp(shin,1-rise)
   const upperArm=B[side+'Arm'],fore=B[side+'ForeArm']
   const rest=upperArm.quaternion.clone(),elbow=fore.quaternion.clone()
   const palm=p.root.localToWorld(v(k*(.32+.25*lift),1.01+.36*lift,.18+.12*bend))
   ikArm(B,side,palm,p.root.localToWorld(v(k*.57,1.12,-.32)),[.31,.27])
   upperArm.quaternion.slerp(rest,1-rise);fore.quaternion.slerp(elbow,1-rise)
  }
  if(landing>=1){
   perch=null
   resumeFooting(p)
   save()
  }
 }
 function toggle(a){
  if(perch){
   if(perch.path)return
   if(perch.a.hp<=0)return
   ride=perch;ride.side=0;ride.jump=false;perch=null;return
  }
  if(ride){
   if(ride.a.harvest&&ride.a.hp>0)return notice('Wait for the tail to settle')
   perch={...ride,start:p.pos.clone(),from:ride.joints.map(([b])=>b.quaternion.clone()),rotation:p.root.quaternion.clone(),age:0}
   ride=null;p.vel.setScalar(0)
   notice('')
   return
  }
  if(a&&S.saddle&&heavy(a)&&!S.bridle)return notice('Bind a bridle beside your mount')
  if(!a?.seat||a.hp<=0)return notice('Fit a riding saddle beside a trained animal')
  if(range(a.root.position,p.pos)>3.5)return notice('Move beside your mount')
  if(a.weapon==='crush')S.eyes=false
  a.order=null;p.yaw=a.yaw;ride={a,joints:[],lean:0}
  for(const key of ['Spine1','Head']){
   const b=p.bones[key]
   ride.joints.push([b,b.quaternion.clone()])
  }
  for(const side of ['Left','Right'])for(const part of ['UpLeg','Leg','Foot','Arm','ForeArm']){
   const b=p.bones[side+part]
   if(b)ride.joints.push([b,b.quaternion.clone()])
  }
 }
 function command(extra=false){
  if(!ride||ride.cool>0)return
  const a=ride.a
  if(extra&&!a.big&&!['horned','duckbill'].includes(a.def.family)&&!['scythe','plume'].includes(a.def.mark))return
  const cost=!extra&&a.big?.34:a.big?.18:a.guard?.15:a.pred?.116:.086
  if((a.vigor??1)<cost)return notice('Let your mount catch its breath')
  a.vigor=(a.vigor??1)-cost
  ride.cool=a.big?1.98:a.guard?1.18:a.pred?.55*a.scale:.79
  ride.extra=extra
  if(a.big&&!extra){
   a.sweep=1
   a.harvest={from:-1.38,to:-1.38,elapsed:0,hit:new Set(),fruit:0,frond:0,seed:0,patches:0}
   return
  }
  if(a.weapon==='club'||a.weapon==='spike'){
   a.lash={age:0,hit:new Set(),angle:0}
   if(a.weapon==='club')ride.pending=.37
   return
  }
  ride.pending=a.big?.41:a.guard?.23:.17
  a.bite=1
 }
 function steer(a,dt){
  ride.cool=(ride.cool||0)-dt
  const sweep=a.harvest
  if(sweep){
   const ease=x=>cl(x)**2*(3-2*cl(x))
   const t=sweep.elapsed+=dt
   const stroke=ease((t-.22)/.54)
   a.tailAngle=1.38*(-ease(t/.22)+2*stroke-ease((t-.76)/.20))
   a.tailLow=ease(t/.22)*(1-ease((t-.76)/.2))
   // Resolve at most twelve strips over the complete stroke. Each one
   // starts at the preceding edge even if a long frame spans several.
   const edge=-1.38+2.76*stroke
   if(!sweep.done&&(edge-sweep.to>=.22||t>=.76)){
    sweep.from=sweep.to;sweep.to=edge;sweep.done=t>=.76
    work(a,false)
   }
   if(t>=.96){a.harvest=null;a.tailAngle=a.tailLow=a.sweep=0}
  }
  if(ride.pending>0){
   ride.pending-=dt
   if(ride.pending<=0)work(a,ride.extra)
  }
  const k=input.keys,run=k.ShiftLeft||k.ShiftRight
  const fast=run&&(a.vigor??1)>.14
  const role=a.def.mark,at=a.root.position,wet=floodplain(at.x,at.z)
  // Light runners retain their pace on the climb. Use a short terrain
  // sample in the direction of travel so the bonus follows the slope.
  const uphill=role==='spurs'&&k.KeyW?cl((terrain(at.x+Math.sin(p.yaw),at.z+Math.cos(p.yaw))-terrain(at.x,at.z))/.3):0
  const pace=role==='plume'?5.72:role==='scythe'?2.68:role==='wing'?3.69:role==='whip'?2.48:role==='fisher'&&wet?5.39:role==='sail'&&wet?4.07:0
  const speed=(k.KeyW?1:k.KeyS?-.4:0)*(pace|| (a.big?1.65:a.pred?4.98/Math.sqrt(a.scale):a.runner?4.7:3.1))*(fast?1.73:1)
  a.vigor=cl((a.vigor??1)+dt*(a.control?.lock?0:fast&&speed?(role==='plume'||role==='fisher'&&wet?-.047:-.082+.052*uphill):run&&speed?0:.137))
  a.grazing=ride.pending>0&&(a.big||a.def.family==='duckbill')
  if(a.weapon==='crush'){
   const steer=(k.KeyA?1:0)-(k.KeyD?1:0)
   p.yaw=a.yaw
   return {angle:a.yaw+steer*.48,speed:speed*(a.control?.lock?.42:1)}
  }
  return {angle:p.yaw+(k.KeyA?.63:k.KeyD?-.63:0),speed}
 }
 function seat(){
  const {a}=ride
  if(a.hp<=0){
   if(a.harvest){a.harvest=null;a.tailAngle=a.tailLow=a.sweep=0}
   return toggle()
  }
  p.sword.mesh.visible=false;p.vel.setScalar(0)
  // The animation entering a mount can be anywhere in a running stride.
  // Anchor the midpoint of the two femurs, independent of the old root drop.
  const g=a.seat,R=g.getWorldQuaternion(new T.Quaternion()),B=p.bones
  const point=(x,y,z)=>g.localToWorld(v(x,y,z))
  p.root.quaternion.copy(R)
  const pelvis=B.LeftUpLeg.getWorldPosition(v()).lerp(B.RightUpLeg.getWorldPosition(v()),.5)
  p.pos.copy(p.root.position).add(point(0,.182-.036*(a.sprint||0),-.013)).sub(pelvis)
  p.root.position.copy(p.pos)
  // Let the shoulders lead into a gallop and the head stay near level.
  ride.lean+=(Math.min(.26,Math.max(0,a.speed)*.043)-ride.lean)*.114
  B.Spine1.quaternion.copy(ride.joints[0][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(.082+ride.lean+.287*(a.sprint||0),.043*a.turn,-.12*a.turn)))
  B.Head.quaternion.copy(ride.joints[1][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(-ride.lean*.81-.127*(a.sprint||0),.24*a.turn,0)))
  const foot=g.userData.foot
  for(const [side,k] of [['Left',1],['Right',-1]]){
   const goal=point(k*foot.x,foot.y,foot.z)
   const knee=point(k*(foot.x+.25),.132,.76)
   ik2(B[side+'UpLeg'],B[side+'Leg'],goal,knee,...p.legLen)
   const F=B[side+'Foot']
   if(F.soleRest){
    const target=R.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(.135-F.soleAngle,.105*k,0))).multiply(F.soleRest)
    F.quaternion.copy(F.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(target))
   }
   const pole=point(k*.461,.195,.02)
   if(gripHand)gripHand(B,side,point(k*.181,.325,.378),v(0,0,1).applyQuaternion(R),v(-k,0,0).applyQuaternion(R),pole,p.armLen,1.18,true)
   else ikArm(B,side,point(k*.157,.363,.321),pole,p.armLen)
  }
 }
 return {onBack,get perch(){return perch?.a},get feeding(){return !!trial&&!trial.lead},get riding(){return ride?.a},begin,move,release,pose,respond,label,stop,toggle,saddle,steer,seat,rideable,command}
}
