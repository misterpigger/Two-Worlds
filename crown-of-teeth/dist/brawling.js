import {variant} from './choices.js'
import {palmPoint,attach,woodAxis,woodEnd,align,anchor} from './wrist.js'
import {arc,ballistics} from './casts.js'
import * as T from 'three'
import {v,cl,terrain} from './island.js'
import {trace,injury} from './anatomy.js'

// Left and right buttons steer separate wrists. A mouse stroke supplies
// angular travel, the grip damps it, and only the swept surface can hit.
// Resolve the survivor against the nearest part of the occupied flank,
// not just the animal origin. Project the deformed skin onto a chest
// capsule, preserving tangential velocity along the animal.
const nearest=v(),push=v()
export function keepRoom(p,a,dt){
 const b=a.shell
 if(!b||a.hp<=0||p.ragdoll||p.hp<=0)return
 const q=p.pos
 if(a.root.position.distanceToSquared(q)>(a.scale*(a.big?8:3.2)+1)**2)return
 b.updateWorldMatrix(true,false)
 const m=b.matrixWorld.elements,xyz=b.geometry.attributes.position.array
 const top=1.48-.48*(p.crouchAmt||0),r=.485
 let best=r*r
 for(let j=0;j<xyz.length;j+=3){
  const u=xyz[j],w=xyz[j+1],z=xyz[j+2]
  const dx=m[0]*u+m[4]*w+m[8]*z+m[12]-q.x
  if(dx*dx>=best)continue
  const dz=m[2]*u+m[6]*w+m[10]*z+m[14]-q.z
  const d=dx*dx+dz*dz
  if(d>=best)continue
  const y=m[1]*u+m[5]*w+m[9]*z+m[13]-q.y
  const dist=d+Math.max(0,.58-y,y-top)**2
  if(dist<best){best=dist;nearest.set(-dx,0,-dz)}
 }
 if(best>=r*r||nearest.lengthSq()<1e-8)return
 const n=push.copy(nearest).normalize()
 if(n.dot(nearest.subVectors(q,a.root.position))<0)n.negate()
 const depth=Math.min(5.3*dt,r-Math.sqrt(best))
 q.addScaledVector(n,depth)
 p.root.position.copy(q)
 p.vel.addScaledVector(n,-Math.min(0,n.dot(p.vel)))
}

export function brawling({p,S,hands,gripHand,herd,items,bleed,audio,notice,friend,forward,blockers,built,aimPitch=()=>p.pitch}){
 const arms=[1,-1].map(side=>({side,down:false,x:0,y:0,u:0,w:0,dx:0,dy:0,energy:0,blend:0,extension:.32,cool:0}))
 let held=null,open=false,primary=0
 let toss=null,handoff=null
 function put(pack=false){
  if(!held)return
  const o=held;held=null;toss=null;handoff=null
  const r=arms[primary]
  hands.free(o,pack,r.momentum,r.spin)
  r.last=null;r.energy=0;r.down=false;open=false
 }
 function wind(){
  if(held&&!arms[primary].down&&!handoff)toss={age:0,style:variant('throw')}
 }
 function launch(){
  if(!toss||arms[primary].down)return put()
  toss.flying=true;toss.age=0
 }
 function toggle(){
  if(held)return put()
  open=!open
  notice(open?'Open hands · Hold either button and lift':'Fists · Hold either button and swing')
 }
 function grab(o,index=0){
  if(held)return put()
  if(hands.busy)return
  if(o?.kind!=='stone'&&o?.kind!=='wood')return notice('Look at a loose stone or stick')
  hands.keep(o,item=>{
   held=item;primary=index;open=false;Object.assign(arms[index],{x:0,y:0,u:0,w:0,dx:0,dy:0,energy:0,blend:1,last:null,momentum:null,spin:null,jab:1})
   notice('Hold '+(index?'right':'left')+' and sweep · Q throw · E pack')
  },index)
 }
 // A is a live guard. A bent arm held to the outside makes room for a
 // hook. Bringing the wrist low, inside the elbow, loads an uppercut.
 // Sample before the strike changes the bones. Bare running arm swing
 // by itself should never choose the next blow.
 function readGuard(r){
  const b=p.bones,side=r.side>0?'Right':'Left'
  const f=forward(),right=v(-f.z,0,f.x).multiplyScalar(r.side)
  const shoulder=b[side+'Arm'].getWorldPosition(v())
  const elbow=b[side+'ForeArm'].getWorldPosition(v()).sub(shoulder)
  const wrist=b[side+'Hand'].getWorldPosition(v()).sub(shoulder)
  const reach=wrist.dot(f),outside=wrist.dot(right),bent=wrist.lengthSq()<.255
  r.low=bent&&reach>.09&&wrist.y<-.247&&wrist.y<elbow.y-.012
  r.wide=bent&&outside>.097&&elbow.dot(right)>.087
  if(r.blend<.16)return 0
  return r.wide?1:r.low?2:0
 }
 function button(button,down,o){
  const r=arms[button===2?1:0]
  if(open&&down){
   grab(o,button===2?1:0)
   if(hands.held?.retain){hands.held.button=button;r.down=true}
   return
  }
  if(down&&r===arms[primary])toss=null
  if(down&&!r.down&&!held&&!r.cool&&!(r.jab<.27)){
   const preset=variant('punch')
   r.jab=0;r.energy=.203;r.last=null;r.adaptive=preset===0
   r.form=preset||readGuard(r)
   r.hook=+(r.form===1);r.upper=+(r.form===2);r.committed=false
  }
  r.down=down
  if(!down){r.x=0;r.y=0;r.energy=Math.min(r.energy,.088)}
 }
 function move(x,y){
  let used=false
  if(!Number.isFinite(x+y))return false
  for(const r of arms)if(r.down){
   const u=r.x+x*.0042,w=r.y-y*.0042
   r.x=Math.max(-1,Math.min(1,u));r.y=Math.max(-1.2,Math.min(1.1,w))
   // The opening gesture can redirect a loaded hand, but never flip
   // attack type partway through contact. Mirror the inward arc.
   if(!held&&r.adaptive&&!r.committed&&r.jab<.077){
    const across=-r.side*r.x,rise=r.y
    if(rise>(r.low?.067:.104)&&rise>Math.abs(across)*.87){
     r.form=2;r.committed=true
    }else if(across>(r.wide?.063:.098)&&across>Math.abs(rise)*.91){
     r.form=1;r.committed=true
    }
   }
   if(!used){
    p.yaw-=(u-r.x)*.85
    p.pitch=Math.max(-1.2,Math.min(.95,p.pitch+(w-r.y)*.65))
   }
   used=true
   if(Math.hypot(x,y)>1.5)r.energy=.19
  }
  return used
 }
 function reach(delta){
  const selected=arms.some(r=>r.down)
  for(const r of arms){
   if(selected&&!r.down)continue
   const prev=r.extension
   r.extension=Math.min(.7,Math.max(.12,prev-delta*.0011))
   if(prev<r.extension)r.energy=.19
  }
 }
 function pose(dt,pitch){
  if(p.ragdoll||p.hp<=0){stop();return}
  // Lead from the ribs, with the head still tracking the target.
  // The animation motor rebuilds these joints before each pose.
  const smooth=x=>cl(x)**2*(3-2*cl(x))
  let rotation=0
  if(!held)for(const r of arms){
   const u=(r.jab??1)+dt
   const tension=1-Math.exp(-dt*38)
   r.hook=(r.hook||0)+((r.form===1?1:0)-(r.hook||0))*tension
   r.upper=(r.upper||0)+((r.form===2?1:0)-(r.upper||0))*tension
   const turn=r.form===3?.93:1+.42*r.hook-.16*r.upper
   rotation+=turn*r.side*smooth(u/.137)*(1-smooth((u-.139)/.183))
  }
  if(toss){
   toss.age+=dt
   rotation=arms[primary].side*(toss.flying?-.75+1.75*smooth(toss.age/.16):-.75*smooth(toss.age/.18))
  }
  if(handoff)handoff.age+=dt
  if(rotation){
   p.bones.Spine1.rotateY(.084*rotation)
   p.bones.Spine2.rotateY(.154*rotation)
   p.bones.Neck.rotateY(-.201*rotation)
   p.bones.Spine1.updateWorldMatrix(true,true)
  }
  for(const r of arms){
   const {side}=r,arm=side===1?'Right':'Left'
   const passing=held&&handoff&&r!==arms[primary]
   const object=(r===arms[primary]||passing)&&held,wood=object?.kind==='wood'
   r.cool=Math.max(0,r.cool-dt);r.energy=Math.max(0,r.energy-dt)
   const age=r.jab=(r.jab??1)+dt
   const form=r.form||0,hitTime=[.158,.183,.182,.205][form]
   const drive=smooth((age-.032)/(hitTime-.032))
   const recover=1-smooth((age-hitTime)/.157)
   const arcWeight=smooth(age/.087)*recover
   const thrust=!object?drive*recover:0
   if(age<hitTime&&!r.cool)r.energy=Math.max(.032,r.energy)
   const active=r.down||r.energy>0||age<hitTime+.14
   const trailing=!held&&p.throwF>0&&p.throwSg===side&&!active
   const goal=active||object||trailing?1:0
   r.blend+=(goal-r.blend)*(1-Math.exp(-dt*17))
   if(!goal&&r.blend<.018){r.last=null;continue}
   const rate=wood?17:object?22:29
   const decay=Math.exp(-rate*dt)
   for(const [key,target,d] of [['u',r.x,'dx'],['w',r.y,'dy']]){
    const gap=r[key]-target,a=r[d]+gap*rate
    r[key]=target+(gap+a*dt)*decay;r[d]=(r[d]-a*rate*dt)*decay
   }
   const f=forward(),right=v(-f.z,0,f.x),shoulder=p.bones[arm+'Arm'].getWorldPosition(v())
   // Spend part of the mouse stroke on shaping the path. Do not add a
   // full lateral sweep twice or the knuckles cross the opposite shoulder.
   const shape=r.adaptive&&!object?recover:0
   const x=r.u*(1-.66*shape*(r.hook||0)),y=r.w*(1-.68*shape*(r.upper||0))
   const up=v(0,1,0),extend=cl(Math.hypot(r.dx,r.dy)*.116)
   const reach=object&&!active?.312:active?Math.min(.646,r.extension+Math.max(.28*extend,.355*thrust)-.11*(1-thrust)*(1-smooth((age-.18)/.12))):.195
   const at=shoulder.clone().addScaledVector(f,reach-.12*Math.abs(x))
     .addScaledVector(right,Math.max(-.385,Math.min(.385,x*.51+side*(object&&!active?.085:.04-.14*thrust))))
   at.y+=active?-.109+.464*y+.43*Math.sin(pitch)+thrust*.125:-.235
   // Strike height follows the sightline. Route the shoulder out, under,
   // or above the line before driving the knuckles into the contact.
   const load=arcWeight*(1-drive)
   if(!object&&arcWeight>0){
    const high=thrust*Math.sin(pitch)*.27
    at.y+=high
    if(r.hook)at.addScaledVector(right,r.hook*side*(.345*load-.193*thrust)).addScaledVector(f,-.118*thrust*r.hook)
    if(r.upper){at.y+=r.upper*(-.368*load+.178*thrust);at.addScaledVector(f,-.145*thrust*r.upper)}
    if(form===3){at.y+=.439*load-.234*thrust;at.addScaledVector(f,-.07*thrust)}
   }
   if(trailing){
    const t=smooth((.5-p.throwF)/.39)
    at.copy(shoulder).addScaledVector(f,.55-.42*t).addScaledVector(right,side*(.04-.17*Math.sin(Math.PI*t)))
    at.y+=.104-.594*t
    r.blend=1
   }
   if(object&&toss){
    const aim=arc(shoulder,f,side,toss.flying?toss.age/.159:0,toss.style)
    at.lerp(aim,toss.flying?1:smooth(toss.age/.18))
   }
   if(handoff&&object){
    const goal=p.bones.Spine2.getWorldPosition(v()).addScaledVector(f,.414).addScaledVector(right,side*.063)
    goal.y-=.107
    at.lerp(goal,smooth(handoff.age/.165))
   }
   at.y=Math.max(terrain(at.x,at.z)+.125,at.y)
   const pole=shoulder.clone().addScaledVector(right,.31*side).addScaledVector(f,-.17);pole.y-=.318
   if(!object&&r.hook)pole.y+=.335*arcWeight*r.hook
   if(!object&&form===3)pole.addScaledVector(right,.193*arcWeight*side)
   const axis=wood?up.clone().multiplyScalar(active?.28+y*1.35:.65).addScaledVector(f,active?.83-.41*y:.79).addScaledVector(right,active?x*1.54:side*.36).normalize():up
   if(handoff&&wood)axis.copy(right)
   if(toss&&wood){
    const travel=toss.flying?smooth(toss.age/.166):0
    axis.copy(up).multiplyScalar(.82-.51*travel).addScaledVector(f,-.42+1.28*travel).normalize()
   }
   const hand=p.bones[arm+'Hand']
   const rest=hand.getWorldPosition(v())
   if(!object&&!trailing){
    // IK takes a palm centre, not a wrist. Convert the moving idle wrist
    // to the same contact frame before interpolating, including the offset
    // across the palm. Otherwise the first and last frame jump by a hand.
    const line=rest.clone().sub(shoulder).normalize()
    const thumb=up.clone().applyQuaternion(new T.Quaternion().setFromUnitVectors(f,line))
    rest.addScaledVector(line,.082).addScaledVector(thumb.cross(line),side*.03)
    at.lerp(rest,1-smooth(r.blend))
   }else at.lerp(rest,1-r.blend)
   // Cast the moving shoulder-to-knuckle segment before solving the
   // elbow. Leave room for the clenched hand beyond its grip centre.
   let stop=null,other=null
   if(!object){
    const vector=at.clone().sub(shoulder),reach=vector.length()
    vector.normalize()
    const end=at.clone().addScaledVector(f,.057).addScaledVector(vector,.043)
    for(const a of herd){
     if(!a.root.visible||a.root.position.distanceToSquared(shoulder)>(1+a.scale*(a.big?10:4))**2)continue
     let h=trace(a,shoulder,end)
     if(!h&&r.last&&r.last.distanceToSquared(end)<.16){
      // A horizontal hook can cross the edge of a leg between poses.
      h=trace(a,r.last,end)
      if(h)h.distance=h.point.distanceTo(shoulder)
     }
     if(h&&(!stop||h.distance<stop.distance)){stop=h;other=a}
    }
    if(stop){
     const dir=stop.point.clone().sub(shoulder).normalize()
     at.copy(shoulder).addScaledVector(dir,Math.max(.102,Math.min(reach,stop.distance-.09)))
     if(!r.cool&&age>=.065&&age<hitTime)r.jab=hitTime+.002
    }
   }
   const aim=at.clone().sub(shoulder).normalize()
   // Transport the thumb with the fist. A hard switch from world up
   // to sideways at a particular pitch caused a visible wrist snap.
   if(!object)axis.applyQuaternion(new T.Quaternion().setFromUnitVectors(f,aim))
   const curl=wood?.92:object?.64:trailing?.17+.3*smooth((.5-p.throwF)/.46):1
   gripHand(p.bones,arm,at,aim,axis,pole,p.armLen,passing?curl*smooth(handoff.age/.2):curl,!!wood)
   const palm=palmPoint(hand,side,wood)
   if(passing){r.last=null;continue}
   const tip=palm.clone().addScaledVector(aim,object?.079:.042)
   if(object){
    const o=object.root
    if(wood){
     const old=woodAxis.clone().applyQuaternion(o.quaternion)
     const maxTurn=15*dt
     const delta=old.angleTo(axis)
     if(delta>maxTurn)axis.lerp(old,1-maxTurn/delta).normalize()
     align(object,axis)
    }
    attach(object,palm)
    if(wood)tip.copy(o.localToWorld(woodEnd.clone()))
   }
   if(r.last){
    const motion=tip.clone().sub(r.last).multiplyScalar(1/dt)
    const wrist=palm.clone().sub(r.base).multiplyScalar(1/dt)
    const velocity=wood?wrist.clone().lerp(motion,.31):wrist
    r.momentum=(r.momentum||velocity.clone()).lerp(velocity,1-Math.exp(-dt*59)).clampLength(0,16)
    if(wood)r.spin=tip.clone().sub(palm).normalize().cross(motion.clone().sub(wrist)).divideScalar(woodEnd.distanceTo(anchor(object))).clampLength(0,23)
    const speed=Math.max(motion.length(),stop&&age<hitTime+.005?1.86+thrust*3.1:0)
    if(r.energy>0&&!r.cool&&speed>1.36&&r.blend>.35&&(object||age>=.065||extend>.43)){
     let best,animal
     if(stop&&other.hp>0&&other!==friend()&&!S.parked[other.id]){best=stop;animal=other}
     if(!stop)for(const a of herd){
      if(a.root.position.distanceToSquared(tip)>(a.scale*(a.big?10:4)+1)**2||!a.root.visible||a.hp<=0||a===friend()||S.parked[a.id])continue
      const samples=wood?[.32,.56,.79,1]:[1]
      for(const u of samples){
       const from=r.base.clone().lerp(r.last,u),to=palm.clone().lerp(tip,u)
       // Include the knuckles and the proximal end of a stick on deep
       // contact. Never extend a miss to the far side of the animal.
       const h=trace(a,from,to)||trace(a,from.addScaledVector(f,-.075),to.addScaledVector(f,.047))
         ||trace(a,wood?palm:shoulder,to)
       if(h&&(!best||h.distance<best.distance)){best=h;animal=a}
      }
     }
     // Do not register contact behind a trunk or constructed wall.
     if(best){
      const path=new T.Line3(shoulder,best.point),probe=v()
      const blocked=b=>{
       if(b.hp<=0)return false
       path.closestPointToPoint(v(b.x,best.point.y,b.z),true,probe)
       return Math.hypot(probe.x-b.x,probe.z-b.z)<b.r
      }
      if(blockers.some(blocked)||built.some(o=>o.contacts.some(blocked)))best=null
     }
     if(best){
      const force=Math.min(wood?15:object?12:5,speed*(wood?1.26:object?1.68:.88))
      if(!object&&age<hitTime+.02&&extend<.43){
       best.dir.copy(aim)
       // A short hit should pull across or lift on the wrist trajectory.
       if(r.adaptive&&form&&motion.lengthSq()>.25&&motion.dot(f)>0)
        best.dir.lerp(motion.clone().normalize(),.64).normalize()
      }
      else best.dir.copy(motion).normalize()
      const result=injury(animal,best,object?'club':'punch',force,items,bleed)
      if(!object&&animal.hp>0)audio('call',.18,{animal})
      audio('hitLeather-1',.31);r.energy=0;r.cool=.235;r.dx*=-.19;r.dy*=-.19
      p.useStamina(wood?3:object?2:1.3)
      notice(animal.def.ref+' · '+result.zone+' · '+Math.ceil(result.damage))
     }
    }
   }
   r.last=tip;r.base=palm
  }
  if(handoff&&handoff.age>.205){
   const previous=arms[primary]
   primary=1-primary;handoff=null
   previous.last=null;previous.down=false
   Object.assign(arms[primary],{blend:1,momentum:null,spin:null,last:null})
  }
  if(toss?.flying&&toss.age>.177){
   const r=arms[primary]
   r.momentum=ballistics(forward(),aimPitch(),toss.style,r.momentum||v(),held.kind==='wood'?9.4:12.9)
   p.throwF=.5;p.throwSg=r.side
   p.useStamina(3);audio('swingCleaver-0',.18)
   put()
  }
 }
 function transfer(){
  if(!held)return
  toss=null;handoff={age:0}
  notice((primary?'Right':'Left')+' hand · Hold '+(primary?'left':'right')+' and sweep')
 }
 function stop(){put();pause()}
 function pause(){open=false;toss=null;handoff=null;for(const r of arms)Object.assign(r,{down:false,jab:1,extension:.32,energy:0,blend:0,x:0,y:0,u:0,w:0,dx:0,dy:0,last:null,momentum:null})}
 return {get held(){return held},get busy(){return arms.some(r=>r.down||r.jab<.29)},get open(){return open},get buttonName(){return primary?"right":"left"},toggle,grab,button,move,reach,pose,put,stop,pause,transfer,wind,launch}
}
