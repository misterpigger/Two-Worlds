import {cl,v} from './island.js'
import {response} from './choices.js'

// Duration to peak, axial rotation, roll, crouch, shock through the
// neck, velocity transfer. All four responses use the actual contact.
const profiles=[
 [.074,.54,1.18,.74,1.12,.88],
 [.092,1.93,.48,.54,1.46,1.01],
 [.149,.8,1.11,1.05,.61,1.42],
 [.118,.43,.58,1.85,.94,.61]
]
function pulse(s){return s<=0?0:s*Math.exp(1-s)}
export function startImpact(a,hit,kind,force){
 const local=a.body.worldToLocal(hit.point.clone())
 const lateral=hit.dir.x*Math.cos(a.yaw)-hit.dir.z*Math.sin(a.yaw)
 const forward=hit.dir.z*Math.cos(a.yaw)+hit.dir.x*Math.sin(a.yaw)
 const arm=Math.max(-1,Math.min(1,local.z))
 const head=['head','neck'].includes(hit.zone),leg=typeof hit.zone==='object'
 const turn=arm*lateral-local.x*forward
 const side=Math.sign(lateral)||-Math.sign(local.x)||1
 const blunt=kind==='punch',armoured=hit.zone==='armour'
 const mass=Math.pow(.24+a.mass,.64)
 const intensity=cl(force/(blunt?4.7:14)/mass*(head?1.32:1)*(armoured?.47:1))
 // Placement first, then whether the blow can move the animal's mass.
 const style=response('reaction',leg?2:head&&hit.dir.y<.24?3:Math.abs(turn)>.43?1:intensity>.66&&!armoured?2:0)
 const [peak,twist,roll,dip,neck,push]=profiles[style]
 const scale=Math.min(1,intensity+.22*(a.jolt?.amount||0))
 const dir=hit.dir.clone().transformDirection(a.shell.matrixWorld.clone().invert())
 const patch=[]
 // Material-space skin compression returns elastically. Never dent a
 // shield, change topology or leave a hole from a fist.
 if(hit.object===a.shell&&!armoured){
  const pos=a.shell.geometry.attributes.position
  const p=v(),r=Math.min(.29,(blunt?.161:.207)/a.scale)
  for(let i=0;i<pos.count;i++){
   const d=p.fromBufferAttribute(pos,i).distanceToSquared(local)/(r*r)
   if(d<1)patch.push([i*3,(1-d)**2])
  }
 }
 a.jolt={age:0,peak,twist,roll,dip,neck,style,scale,side,arm,forward,lateral,dir,patch,head,leg,
  torque:Math.max(-1,Math.min(1,.83*turn+.27*side)),amount:0}
 a.impactBrake=Math.sqrt(scale)
 if(scale>.54){
  a.bite=0
  a.cd=Math.max(a.cd||0,.25*scale)
  a.speed*=1-.43*scale
 }
 return push
}

export function respond(a,dt){
 const j=a.jolt
 if(!j)return
 const t=(j.age+=dt)
 if(t>j.peak*7+.1||a.hp<=0){
  a.impactBrake=0;a.jolt=null;return
 }
 const x=t/j.peak,u=j.scale
 const first=pulse(x),recover=pulse((x-1.6)*1.1)
 const load=first-.29*recover
 j.amount=load*u
 j.compress=.052*u*pulse(t/.041)
 j.pitch=(j.forward*.077+(j.leg?.114:.048))*j.amount
 j.bank=-(.13*j.lateral+.061*j.side)*j.roll*j.amount
 j.yaw=.25*j.torque*j.twist*j.amount
 j.lower=(.104*first+.033*recover)*u*j.dip
 const snap=pulse((t-.028)/j.peak)*u
 j.nod=(j.style===3?-.282:j.leg?-.146:.134)*snap*(j.head?1.27:1)
 j.reach=-.116*snap*j.neck
 j.look=(j.lateral*.214+j.torque*.076)*snap*j.neck
 j.twine=(j.torque*.37+j.lateral*.23)*j.twist*pulse((t-.102)/.16)*u
 j.open=.18*first*u
 a.impactBrake=Math.sqrt(u)*(1-cl((t-j.peak*1.25)/(.117+j.peak)))
 return j
}
export function compress(a,points){
 const j=a.jolt
 if(!j||j.compress<.0002||a.hp<=0)return
 for(const [i,w] of j.patch){
  points[i]+=j.dir.x*w*j.compress
  points[i+1]+=j.dir.y*w*j.compress
  points[i+2]+=j.dir.z*w*j.compress
 }
}
