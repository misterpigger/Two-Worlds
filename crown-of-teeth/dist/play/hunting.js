import {sedative} from './gum.js'
import {drawPower} from './lore.js'
import {outside} from './frontier.js'
import {archHit} from './arches.js'
import {canopyHit} from './wilds.js'
import {palmPoint} from './wrist.js'
import {fittedPart} from './knap.js'
import {embed} from './shaft.js'
import {injury,trace} from './anatomy.js'
import {trial} from './options.js'
import * as T from 'three'
import {v,mat,group,mesh,beam,terrain,cl} from './island.js'

export function hunting({p,S,world,herd,materials,blockers,built,forward,friend,notice,items,save,audio,bleed,gripHand}){

 const bag=S.bag,bow=group(world),arrow=group(world),strings=[],sides=[],shots=[]
 const cord=mat(0xd8bb84),dye=mat(0x5395aa)
 // The mirrored recurve retains the string anchor in both hands and on
 // the back. Child order is also used by backBow() to relax the string.
 for(const sign of [-1,1]){
  const limb=fittedPart(bow,'limb')
  limb.scale.y=sign
  sides.push(limb)
  strings.push(beam(bow,cord,v(),v(0,1,0),.0017))
 }
 fittedPart(bow,'grip')
 // Blender's long axis is Y in the field kit, Z for a flying shaft.
 fittedPart(arrow,'arrow').rotation.x=Math.PI/2
 // The vanes are part of the bound shaft. A short dyed thread marks sleep ammo.
 const thread=mesh(arrow,new T.CylinderGeometry(.0066,.0065,.012,10),dye)
 thread.rotation.x=Math.PI/2;thread.position.z=.185
 bow.visible=arrow.visible=false
 // A woven practice butt is exclusive to the independent archery trial.
 const marks=[]
 if(trial==='archery'){
  for(const [x,z] of [[-.12,-1.7],[2.67,4.14]]){
   const h=terrain(x,z),at=v(x,h+1.3,z)
   const canvas=document.createElement('canvas');canvas.width=canvas.height=512
   const c=canvas.getContext('2d')
   c.translate(256,256);c.fillStyle='#755033';c.fillRect(-256,-256,512,512)
   for(let i=1;i<255;i++){
    const ring=i<39||i>104&&i<122||i>201&&i<217
    c.strokeStyle='hsl('+(ring?9:36)+' 49% '+((ring?31:54)+9*Math.sin(i*2.7)+7*Math.cos(i*.47))+'%)'
    c.beginPath();c.arc(0,0,i,0,Math.PI*2);c.stroke()
    for(let n=0;n<27;n++){
     c.rotate(.57);c.fillStyle='#301c0e42';c.fillRect(i,0,1,7)
    }
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const butt=mesh(world,new T.CylinderGeometry(.56,.56,.186,48),mat(0xffffff,{map}),x,at.y,z)
   butt.rotation.x=-Math.PI*.5
   for(const side of [-1,1])beam(world,materials.wood,v(x+.44*side,h-.07,z+.13),v(x+.074*side,h+1.65,z+.13),.056,.032)
   marks.push(at)
  }
 }
 const up=v(0,1,0),aimLine=v(),nock=v(),shaft=v(),front=v(),normal=v()
 let draw=0,aim=false,raise=0,after=0,recovery=0,crowded=0
 const held=v(),spine=p.bones.Spine2,unrotated=new T.Quaternion()
 let rotated=false
 function resetPose(){
  if(rotated){spine.quaternion.copy(unrotated);spine.updateWorldMatrix(true,true);rotated=false}
 }
 function cancel(){draw=0;aim=false;arrow.visible=false}
 function start(){
  if(aim||after>0)return
  if(!bag[S.sleepAmmo?'dart':'arrow'])return notice('No arrows of this kind · R to switch · B to bind more')
  aim=true
 }
 function pose(dt,pitch,hide){
  after=Math.max(0,after-dt);if(!aim&&!after)recovery*=Math.exp(-dt*12)
  bow.visible=S.tool==='bow'&&!hide&&!p.ragdoll
  if(!bow.visible){cancel();raise=crowded=0;return}
  // A bow cannot remain at full extension against an advancing muzzle.
  // Check the forward limb in the hunter's local frame, then fold the
  // arm down before the stave and hand can cross the eye.
  let obstruction=0
  for(const a of herd){
   if(!a.root.visible||a.hp<=0||a.weapon!=='crush'||a.root.position.distanceToSquared(p.pos)>55)continue
   const head=p.bones.Head.getWorldPosition(v()),toward=a.face.getWorldPosition(v()).sub(head)
   if(toward.dot(forward())<0)continue
   const local=a.muzzle.worldToLocal(head)
   const pressure=cl((.939-local.z)/.37)*cl((.48-Math.abs(local.x))/.22)*cl((.55-Math.abs(local.y))/.2)
   obstruction=Math.max(obstruction,pressure)
  }
  crowded+=(obstruction-crowded)*(1-Math.exp(-dt*(obstruction>crowded?21:8)))
  if(crowded>.57&&aim){cancel();notice('No room to draw · step back',1.25)}
  if(aim)draw=cl(draw+dt*1.14)
  raise+=((aim||after>0?1-crowded:0)-raise)*(1-Math.exp(-dt*(crowded>.15?21:aim?13:9)))
  const f=forward(),side=v(f.z,0,-f.x),angle=pitch*raise-(S.eyes?.16:.47)*(1-raise)
  if(spine){
   unrotated.copy(spine.quaternion)
   const localUp=up.clone().applyQuaternion(spine.parent.getWorldQuaternion(new T.Quaternion()).invert())
   spine.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(localUp,-.46*raise))
   spine.updateWorldMatrix(true,true);rotated=true
  }
  const left=p.bones.LeftArm.getWorldPosition(v()),right=p.bones.RightArm.getWorldPosition(v())
  // Keep the grip in reach of the actual moving shoulder. The string and
  // arrow share a nock point. Move the elbow behind the drawing fingers.
  
  const ease=cl((draw-.07)/.65),anchor=aim?ease*ease*(3-2*ease):recovery
  const cant=(S.eyes?-.78:.94)*(1-raise)-(.32-.21*anchor)*raise
  bow.rotation.set(-angle,p.yaw,cant,'YXZ')
  normal.copy(up).applyQuaternion(bow.quaternion)
  shaft.set(0,0,1).applyQuaternion(bow.quaternion)
  front.copy(left).addScaledVector(shaft,.365+.15*raise)
  front.addScaledVector(side,.13-.414*raise).addScaledVector(up,-.245+(.203+.131*anchor)*raise)
  if(S.eyes)front.addScaledVector(side,-.20*(1-raise)).addScaledVector(up,.397*(1-raise)).addScaledVector(shaft,.143*(1-raise))
  const pole=left.clone().addScaledVector(side,.39).addScaledVector(up,-.41)
  gripHand(p.bones,'Left',front,shaft,normal,pole,p.armLen,1.14,true)
  // Solve the stave from the wrapped palm, then the string and nock.
  // A hardcoded forearm length left a four-centimetre daylight gap.
  front.copy(palmPoint(p.bones.LeftHand,-1,true))
  bow.position.copy(front)
  const pull=v(-.043,.08,-.184-.385*draw)
  for(let i=0;i<2;i++){
   const k=i===0?-1:1,limb=sides[i]
   limb.rotation.x=-k*.17*draw
   const end=v(0,.71*k,-.184).applyQuaternion(limb.quaternion)
   const string=strings[i];string.position.lerpVectors(end,pull,.5)
   string.scale.y=end.distanceTo(pull);string.quaternion.setFromUnitVectors(up,end.sub(pull).normalize())
  }
  nock.copy(pull).applyQuaternion(bow.quaternion).add(front)
  arrow.position.copy(nock);arrow.quaternion.copy(bow.quaternion);arrow.visible=aim
  thread.visible=!!S.sleepAmmo
  if(aim)held.copy(pull)
  const hand=nock.clone().lerp(held.clone().applyQuaternion(bow.quaternion).add(front),aim?0:recovery).addScaledVector(side,-.036).addScaledVector(shaft,after>0?-.086*(1-after/.21):0)
  hand.lerp(right.clone().addScaledVector(f,.21).addScaledVector(side,-.11).addScaledVector(up,-.49),1-raise)
  const elbow=right.clone().addScaledVector(f,-.32).addScaledVector(side,-.43)
  elbow.y+=.012*raise-.36*(1-raise)
  gripHand(p.bones,'Right',hand,shaft,normal,elbow,p.armLen,aim?.89:.29,true)
 }
 function sight(camera){
  if(raise<.002)return
  // Reference the actual shaft. First person sights along the shaft, third person compensates for drop.
  // Leave gravity in the simulation. No snap to a creature or reticle.
  const side=v().crossVectors(up,shaft).normalize()
  const near=S.eyes,wide=S.view==='wide',high=S.view==='high'
  const origin=!aim&&recovery>.001?nock.clone().lerp(held.clone().applyQuaternion(bow.quaternion).add(front),recovery):nock
  const eye=origin.clone().addScaledVector(shaft,near?-.228+.383*(aim?draw:recovery):wide?-2.54:high?-2.11:-1.28)
  eye.addScaledVector(side,near?-(.026+.112*(1-(aim?cl((draw-.22)/.69):recovery))):wide?-.419:high?-.382:-.271).addScaledVector(up,near?.113:wide?.27:high?.43:.155)

  const align=raise*(1-crowded)
  const t=align*align*(3-2*align)
  const look=camera.getWorldDirection(v()).multiplyScalar(12).add(camera.position)
  const zero=6.6
  aimLine.copy(origin).addScaledVector(shaft,near?12:zero)
  if(!near){
   // Zero the shoulder sight on the physical trajectory of an ordinary
   // full draw. Never steer the projectile toward a potential victim.
   const launch=11+(S.plume&&!S.sleepAmmo?35:25)*(aim?draw:1)
   const flight=(zero-.89)/launch
   aimLine.y-=4.905*flight*(flight+1/60)
   const ray=new T.Line3(origin,eye)
   let limit=1
   for(const o of blockers){
    if(o.hp===0)continue
    const centre=v(o.x,eye.y,o.z),u=ray.closestPointToPointParameter(centre,true)
    if(u<.11)continue
    const pt=ray.at(u,v())
    if(Math.hypot(pt.x-o.x,pt.z-o.z)<o.r+.13&&pt.y<terrain(o.x,o.z)+(o.kind==='palm'?6:2))
     limit=Math.min(limit,Math.max(.32,u-o.r/ray.distance()))
   }
   eye.lerp(origin,1-limit)
   eye.y=Math.max(terrain(eye.x,eye.z)+.27,eye.y)
  }
  camera.position.lerp(eye,t);camera.lookAt(look.lerp(aimLine,t))
 }
 // The grip point sits on the exposed shaft. All shots share the same
 // geometry, including the ones reassembled from a saved shore.
 const shafts=[]
 S.shafts??=[]
 function stick(record,obj=arrow.clone(),host=null,contact=null){
  const root=group(world)
  root.position.fromArray(record.at);root.quaternion.fromArray(record.rot)
  root.add(obj);obj.position.set(0,0,-.335);obj.quaternion.identity();obj.visible=true
  const o={kind:'shaft',id:record.id,x:root.position.x,z:root.position.z,root,record,host}
  if(host){
   host.root.attach(root)
   if(contact)o.follow=embed(root,contact)
   o.bound=true
  }
  shafts.push(o);items.push(o)
 }
 function forget(o){
  o.gone=true;o.root.removeFromParent()
  for(const list of [shafts,items,S.shafts]){
   const i=list.indexOf(list===S.shafts?o.record:o)
   if(i>=0)list.splice(i,1)
  }
  delete S.drops?.[o.id]
 }
 function retrieve(o){
  if(o.gone)return
  forget(o)
  // The coating is spent on impact. The shaft can be treated again.
  bag.arrow++
  notice('Arrow recovered · '+bag.arrow+' ready')
 }
 for(const rec of S.shafts)stick(rec)
 function lodge(shot,at,dir,depth,host=null,contact=null){
  if(outside(at.x,at.z,1)||at.x>17)return shot.obj.removeFromParent()
  if(shafts.length>=48){
   const old=shafts.find(o=>!o.moving&&!o.inHand)
   if(!old)return shot.obj.removeFromParent()
   forget(old)
  }
  const q=at.clone().addScaledVector(dir,depth-.555)
  q.y=Math.max(q.y,terrain(q.x,q.z)+.043)
  S.arrowNumber=(S.arrowNumber||0)+1
  const rec={id:'shaft-'+S.arrowNumber,at:q.toArray(),rot:shot.obj.quaternion.toArray()}
  S.shafts.push(rec)
  stick(rec,shot.obj,host,contact)
  save()
 }
 function release(){
  if(aim&&draw>.24&&arrow.visible&&bag[S.sleepAmmo?'dart':'arrow']>0){
   after=.21;recovery=cl(draw/.73)
   const obj=arrow.clone();world.add(obj)
   const glass=!S.sleepAmmo&&S.glass>0,plume=!S.sleepAmmo&&S.plume>0
   if(glass)S.glass--
   if(plume)S.plume--
   const vel=v(0,0,1).applyQuaternion(obj.quaternion).multiplyScalar(11+draw*(plume?35:25))
   const tail=obj.position.clone(),tip=tail.clone().addScaledVector(vel,.89/vel.length())
   shots.push({glass,obj,vel,tip,last:tail,age:0,sleep:S.sleepAmmo,force:draw})
   bag[S.sleepAmmo?'dart':'arrow']--;p.useStamina(3+draw*3);audio('string',.28,{draw});save()
  }
  cancel()
 }
 const gum=sedative(S,notice)
 function tick(dt){
  gum.tick(dt)
  for(const o of shafts){
   if(!o.host)continue
   const a=o.host,hidden=!a.root.visible||herd[a.id]!==a
   if(!hidden&&!a.sleep&&(a.hp>0||a.fall&&a.fall.age<1.6||a.carcass&&!a.fall)){
    // If the player leaves, a roaming animal will be re-spawned. Leave
    // the shaft at the last known point rather than duplicating a wound.
    o.follow?.()
    const q=o.root.getWorldPosition(v())
    o.x=q.x;o.z=q.z
    o.record.at=[q.x,terrain(q.x,q.z)+.06,q.z]
    continue
   }
   world.attach(o.root)
   const q=o.root.position
   q.y=terrain(q.x,q.z)+.065
   const d=v(0,0,1).applyQuaternion(o.root.quaternion)
   d.y=0;d.normalize()
   o.root.quaternion.setFromUnitVectors(v(0,0,1),d)
   o.record.at=q.toArray();o.record.rot=o.root.quaternion.toArray()
   o.x=q.x;o.z=q.z;o.host=null;o.follow=null;o.bound=false
   save()
  }
  for(let i=shots.length-1;i>=0;i--){
   const shot=shots[i],{obj,vel,tip,last,sleep,force}=shot
   shot.age+=dt
   vel.y-=9.81*dt;tip.addScaledVector(vel,dt)
   const dir=vel.clone().normalize(),line=new T.Line3(last,tip)
   obj.position.copy(tip).addScaledVector(dir,-.89);obj.quaternion.setFromUnitVectors(v(0,0,1),dir)
   let contact,distance=Infinity,animal=null,stop=false,impactPoint=null,depth=.083
   if(tip.y<=terrain(tip.x,tip.z)){
    let l=0,r=1
    for(let n=0;n<7;n++){
     const u=(l+r)/2,pt=line.at(u,v())
     if(pt.y<=terrain(pt.x,pt.z))r=u;else l=u
    }
    impactPoint=line.at(r,v());stop=true
   }
   // Check the whole shaft-tip sweep. Thin stems are easy to miss if
   // only the two endpoints of a fast arrow are tested.
   if(tip.x<-271){
    const count=Math.ceil(tip.distanceTo(last)/.085),pt=v()
    for(let n=1;n<=count;n++){
     line.at(n/count,pt)
     if(impactPoint&&pt.distanceToSquared(last)>impactPoint.distanceToSquared(last))break
     if(archHit(pt.x,pt.y,pt.z,.023)||canopyHit(pt.x,pt.y,pt.z,.022,true)){
      impactPoint=pt;stop=true;depth=.036;break
     }
    }
   }
   for(const o of [...blockers,...built.flatMap(b=>b.contacts)]){
    if(o.hp===0||Math.abs(tip.x-o.x)>o.r+2)continue
    const segment=v().subVectors(tip,last),u=last.x-o.x,w=last.z-o.z
    const A=segment.x**2+segment.z**2,B=segment.x*u+segment.z*w,C=u*u+w*w-o.r*o.r
    const disc=B*B-A*C
    if(disc<0||A<1e-10)continue
    const time=(-B-Math.sqrt(disc))/A
    if(time<0||time>1)continue
    const pt=line.at(time,v())
    if(o.aperture!=null&&pt.y>o.aperture+1.2&&pt.y<o.aperture+1.766)continue
    if(pt.y>=terrain(o.x,o.z)+(o.kind==='palm'?5:1.9)||impactPoint&&pt.distanceToSquared(last)>impactPoint.distanceToSquared(last))continue
    impactPoint=pt;stop=true;depth=.06
   }
   if(!stop)for(const at of marks){
    const plane=at.z-.093
    if((tip.z-plane)*(last.z-plane)>0||Math.abs(tip.z-last.z)<1e-6)continue
    const impact=last.clone().lerp(tip,(plane-last.z)/(tip.z-last.z))
    const offset=Math.hypot(impact.x-at.x,impact.y-at.y)
    if(offset>.56)continue
    impactPoint=impact;depth=.094
    notice((offset<.09?'Centre':'Hit')+'  ·  '+Math.round(offset*100)+' cm from centre',2)
    audio('hitLeather-0',.29);stop=true;break
   }
   if(!stop)for(const a of herd){
    if(!a.root.visible||a.hp<=0||friend()===a||S.parked?.[a.id])continue
    const h=trace(a,last,tip)
    if(h&&h.distance<distance){
     animal=a;distance=h.distance;contact=h;impactPoint=h.point;depth=h.zone==='armour'?.026:.136
    }
   }
   if(animal){
    const a=animal
    stop=true;a.pain=.88;a.time=6;audio('hitLeather-0',.32)
    if(sleep){
     gum.dart(a,contact,force)
    }else{
     const result=injury(a,contact,shot.glass?'glass':'arrow',(13+force*39)*(shot.glass?1.38*drawPower(S,a,contact,force,false):1),items,bleed)
     notice(a.def.ref+' · '+result.zone+' · '+(a.hp<=0?'down':Math.ceil(result.damage)+(result.stage?' · '+result.stage:'')))
    }
   }
   if(stop){lodge(shot,impactPoint,dir,depth,animal,contact);shots.splice(i,1)}
   else if(shot.age>12){obj.removeFromParent();shots.splice(i,1)}
   else last.copy(tip)
  }
 }
 return {shots,shaft,nock,retrieve,backBow:()=>{const copy=bow.clone();copy.visible=true;for(const limb of copy.children.slice(0,4))limb.rotation.x=0;for(let i=0;i<2;i++){const str=copy.children[1+2*i];str.position.set(0,i?.355:-.355,-.184);str.scale.y=.71;str.rotation.set(0,0,0)}return copy},resetPose,sight,pose,start,release,cancel,tick,get aiming(){return aim},label:()=>aim?(draw>.94?'Full draw · release to shoot':'Drawing…'):''}
}
