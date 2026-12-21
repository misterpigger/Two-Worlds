import {variant} from './choices.js'
import {arc,ballistics} from './casts.js'
import * as T from 'three'
import {momentum} from './motion375/release.js'
import {trace,injury} from './anatomy.js'
import {dressTool} from './knap.js'
import {group,v,terrain,cl} from './island.js'

// Survival owns inventory and terrain. Sample the same solved handle, centre
// of mass and tip velocities as the arena before swapping out the live rig.
export function releases({p,S,items,world,herd,materials,blockers,built,friend,bleed,notice,audio,tool,save,forward,aimPitch=()=>p.pitch}){
 const flying=new Set()
 S.cast??={}
 function impact(from,to,kind,speed){
  const axis=to.clone().sub(from)
  if(speed<1.6||axis.lengthSq()<1e-10)return
  let hit,animal
  for(const a of herd){
   if(!a.root.visible||a.hp<=0||a===friend()||S.parked[a.id]||a.root.position.distanceToSquared(to)>(1+a.scale*(a.big?10:4))**2)continue
   const h=trace(a,from,to)
   if(h&&(!hit||h.distance<hit.distance)){hit=h;animal=a}
  }
  if(!hit)return
  hit.dir.copy(axis).normalize()
  const hard=kind==='spear'||kind==='axe'||kind==='pick'
  const force=hard?Math.min(49,speed*3.1):Math.min(16,speed*(kind==='wood'?1.32:1.75))
  const result=injury(animal,hit,hard?kind:'club',force,items,bleed)
  if(kind==='kick'){
   animal.recoil??=v()
   animal.recoil.addScaledVector(hit.dir,Math.min(2.6,.24*force/Math.max(.7,animal.mass)))
   p.vel.addScaledVector(forward(),-.33*cl(animal.mass))
  }
  audio('hitLeather-1',.29)
  notice(animal.def.ref+' · '+result.zone+' · '+Math.ceil(result.damage))
  return hit
 }
 function spawn(id,rec){
  const root=group(world)
  dressTool({mesh:root,len:rec.len},id,materials)
  root.position.fromArray(rec.at);root.quaternion.fromArray(rec.rot)
  const o={kind:'tool',id:'cast-'+id,gear:id,root,x:rec.at[0],z:rec.at[2]}
  items.push(o)
  return o
 }
 for(const [id,rec] of Object.entries(S.cast)){
  // A page close between the release and first ground contact must not
  // leave a floating tool when the saved coast is resumed.
  if(rec.air){
   rec.at[1]=terrain(rec.at[0],rec.at[2])+.06
   rec.rot=new T.Quaternion().setFromAxisAngle(v(1,0,0),Math.PI/2).toArray()
   delete rec.air
  }
  spawn(id,rec)
 }
 // Run the same shoulder motor and overhand timing as the original fighter.
 // Its dropSword() would spawn a second, arena-only weapon and lose the
 // pack entry, so defer ownership transfer until the substeps finish.
 let pending=null,style=0
 // The arena mouse ray belongs to a different camera. Align a raised
 // spear with the same shore sightline used to release it.
 const originalAim=p.throwAim.bind(p)
 p.throwAim=out=>{
  if(S.tool!=='spear')return originalAim(out)
  const angle=aimPitch()
  out.copy(forward()).multiplyScalar(Math.cos(angle))
  out.y=Math.sin(angle)
  return out
 }
 const hand=p.handTarget0.bind(p)
 p.handTarget0=out=>{
  if(!style||!p.throwHold&&p.throwT<0)return hand(out)
  const left=p.mainArm==='L'
  return out.copy(arc(left?p.shL:p.shR,forward(),left?-1:1,p.throwT/.148,style))
 }
 p.throwWeapon=()=>{
  pending=p.throwItem
  p.throwT=-1;p.throwHold=false;p.throwItem=null;p.releaseHeld=false
 }
 function wind(swing){
  if(p.ragdoll||!p.alive||p.throwT>=0||pending)return
  style=variant('throw')
  p.throwItem=p.sword;p.releaseHeld=true;p.throwHold=!swing
 }
 function manual(){
  if(p.releaseHeld)p.throwHold=false
 }
 function cancel(){
  pending=null;p.throwT=-1;p.throwReq=p.releaseHeld=p.throwHold=false;p.throwItem=null
 }
 function launch(){
  if(p.throwT>=0||pending)return
  if(p.releaseHeld&&p.throwItem===p.sword&&p.throwHold){
   p.releaseHeld=false;p.throwReq=true
   return
  }
  cancel()
  depart(false)
 }
 function depart(overarm){
  const s=p.sword,id=S.tool
  if(!s||!S[id]||!['spear','axe','pick'].includes(id)||p.ragdoll||!p.alive)return
  const {v:velocity,spin}=momentum(p,s)
  if(overarm){
   const spear=id==='spear',motion=s.Hv.clone().lerp(s.tipVel,.5)
   const speed=Math.min(16.5,Math.max(7.5,(9+.5*Math.max(motion.length(),s.tipVel.length()*.6))/Math.pow(s.def.weight,.35)))
   velocity.copy(ballistics(forward(),aimPitch(),style,motion,speed*(spear?1.35:1)))
   if(spear)spin.setScalar(0)
   else{
    const tangent=s.tipVel.clone().sub(motion).multiplyScalar(.45)
    if(tangent.length()<4)tangent.set(0,6,0)
    spin.crossVectors(s.axis,tangent).multiplyScalar(1/s.len)
   }
   p.throwF=.5;p.throwSg=p.mainArm==='L'?-1:1;p.useStamina(8)
  }
  if(velocity.length()>3)audio('swingCleaver-1',.17)
  const rec=S.cast[id]={air:true,len:s.len,at:s.H.toArray(),rot:s.mesh.getWorldQuaternion(new T.Quaternion()).toArray()}
  if(overarm&&id==='spear')rec.rot=new T.Quaternion().setFromUnitVectors(v(0,1,0),velocity.clone().normalize()).toArray()
  const o=spawn(id,rec)
  const centre=v(s.rb?s.comX:0,s.rb?s.comY:s.len*.5,0)
  const bit=id==='spear'?v(0,s.len,0):v(id==='axe'?.134:.201,s.len*(id==='axe'?.871:.776),0)
  o.bound=true
  flying.add({o,centre,bit,velocity,spin,rec,age:0})
  S[id]=false;tool('hands')
  S.lastTool=['spear','axe','pick','bow'].find(k=>S[k])||null
  save()
 }
 function recover(o){
  if(o.gone)return
  S[o.gear]=true;S.lastTool=o.gear;delete S.cast[o.gear]
  items.splice(items.indexOf(o),1)
  o.gone=true;o.root.removeFromParent()
  // Geometry and materials belong to the shared tool library.
  notice('Recovered '+o.gear);save()
 }
 function step(dt){
  if(pending){
   const live=pending===p.sword
   pending=null
   if(live)depart(true)
  }
  for(const f of flying){
   const {o,centre,velocity,spin,rec,bit}=f,r=o.root,q=r.position
   const at=x=>x.clone().applyQuaternion(r.quaternion).add(q)
   const prev=at(bit),com=at(centre)
   f.age+=dt;velocity.y-=9.81*dt;com.addScaledVector(velocity,dt)
   if(spin.lengthSq()>.001)r.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(spin.clone().normalize(),spin.length()*dt))
   q.copy(com).sub(centre.clone().applyQuaternion(r.quaternion))
   const tip=at(bit),butt=at(v(0,o.gear==='spear'?-.59:-.285,0))
   const obstacle=b=>{
    if(b.hp<=0)return false
    const u=cl(((b.x-butt.x)*(tip.x-butt.x)+(b.z-butt.z)*(tip.z-butt.z))/(tip.distanceToSquared(butt)||1))
    const height=butt.y+(tip.y-butt.y)*u
    if(b.aperture!=null&&height>b.aperture+1.24&&height<b.aperture+1.72)return false
    return Math.hypot(b.x-butt.x-u*(tip.x-butt.x),b.z-butt.z-u*(tip.z-butt.z))<b.r
   }
   const wall=blockers.some(obstacle)||built.some(b=>b.contacts.some(obstacle))
   if(wall||!f.spent&&impact(prev,tip,o.gear,tip.distanceTo(prev)/dt)){
    f.spent=true;velocity.x*=-.12;velocity.z*=-.12;spin.multiplyScalar(.23)
   }
   if([tip,butt,q].some(x=>x.y<=terrain(x.x,x.z)+.043)||f.age>4){
    const dir=tip.sub(butt).setY(0).normalize()
    if(dir.lengthSq()<.1)dir.set(0,0,1)
    dir.y=(terrain(q.x+dir.x*rec.len,q.z+dir.z*rec.len)-terrain(q.x,q.z))/rec.len
    dir.normalize()
    r.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(v(dir.z,0,-dir.x).normalize(),dir,v().crossVectors(v(dir.z,0,-dir.x).normalize(),dir)))
    const end=at(bit),heel=at(v(0,-.59,0))
    q.y+=.05+Math.max(...[end,q,heel].map(x=>terrain(x.x,x.z)-x.y))
    o.x=q.x;o.z=q.z;o.bound=false
    delete rec.air;rec.at=q.toArray();rec.rot=r.quaternion.toArray()
    flying.delete(f);save()
   }
  }
 }
 let boot=null,spent=false
 function kick(dt){
  if(!(p.kickT>=0)||p.ragdoll){boot=null;spent=false;return}
  const joint=p.kickForm==='B'?p.bones.RightLeg:p.bones.RightToeBase||p.bones.RightFoot
  const to=joint.getWorldPosition(v()).addScaledVector(forward(),.058)
  if(boot&&!spent&&p.kickT>.065&&p.kickT<.39){
   const speed=to.distanceTo(boot)/dt
   if(speed>1.6&&to.clone().sub(boot).dot(forward())>0){
    const from=boot.clone().addScaledVector(forward(),-.134)
    spent=!!impact(from,to,'kick',speed)
    if(spent)p.kickHit=true
   }
  }
  boot=to
 }
 return {impact,wind,manual,cancel,launch,recover,step,kick}
}
