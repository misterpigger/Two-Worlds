import * as T from 'three'
import {v,cl} from './island.js'
import {excise} from './bite-surface.js'

// Depth is in local body units. Keep the struck triangle and barycentric
// coordinates so a lesion follows the animal, including after a save.
const {min,max,abs}=Math
export function anchor(a,w){
 const pos=a.shell.geometry.attributes.position
 const at=v(),pt=v()
 for(let j=0;j<3;j++)at.addScaledVector(pt.fromBufferAttribute(pos,w.indices[j]),w.weights[j])
 return at
}
function faceOf(w){
 const [a,b,c]=w.indices
 return {a,b,c}
}
function address(a,h,q){
 const {a:i,b:j,c:k}=h.face,indices=[i,j,k]
 const triangle=indices.map(index=>v().fromBufferAttribute(a.shell.geometry.attributes.position,index))
 const b=v()
 T.Triangle.getBarycoord(q,...triangle,b)
 if(!Number.isFinite(b.x+b.y+b.z)||b.x<-.2)b.setScalar(1/3)
 return {indices,weights:b.toArray()}
}
export function localHit(a,h){
 const w=h.object.userData.wound
 if(!w)return
 h.object=a.shell;h.face=faceOf(w);h.surface=w
 h.point.copy(a.shell.localToWorld(anchor(a,w)))
}
const depthFactor={crush:.0095,bite:.0082,grip:.0068,axe:.0078,claw:.0072,pick:.0062,spear:.011,arrow:.00265,spike:.011,horn:.012,thumb:.007,glass:.00314}
function intersects(start,dir,depth,centre,radii){
 const p=start.clone().sub(centre).divide(radii),d=dir.clone().divide(radii)
 const t=min(depth,max(0,-p.dot(d)/(d.lengthSq()||1)))
 return p.addScaledVector(d,t).lengthSq()<=1
}
function organ(a,q,dir,w){
 if(w.zone!=='flank'||w.depth<.32*w.thickness)return
 // The path has to cross the chest or abdomen. Grazes, dorsal bites
 // and repeated wounds on a tail cannot accumulate a heart injury.
 const d=w.depth-.069*w.thickness
 const c=a.heart,s=w.thickness
 if(intersects(q,dir,d,c,v(.106,.11,.128).multiplyScalar(s)))return 'heart'
 for(const side of [-1,1]){
  const lung=c.clone().add(v(.116*side,.193,-.19).multiplyScalar(s))
  if(intersects(q,dir,d,lung,v(.119,.165,.343).multiplyScalar(s)))return 'lung'
 }
 const abdomen=c.clone().add(v(0,.01,-.55).multiplyScalar(s))
 if(intersects(q,dir,d,abdomen,v(.15,.16,.188).multiplyScalar(s)))return 'liver'
}
export function stage(w){
 if(w.organ)return w.organ
 if(w.puncture)return 'puncture'
 if(w.depth>=.242*w.thickness&&w.bone)return 'exposed bone'
 if(w.depth>=.125*w.thickness)return 'muscle'
 return 'hide'
}
export function deepen(a,h,kind,power){
 if(h.object!==a.shell||!h.face||!depthFactor[kind]||power<1)return
 const q=a.shell.worldToLocal(h.point.clone())
 const leg=typeof h.zone==='object'?a.legs.indexOf(h.zone):-1
 const zone=leg>=0?'leg':h.zone,side=Math.sign(q.x)
 const wounds=a.wounds??=[]
 let w=h.surface||h.wound,dist=Infinity
 if(!w)for(const other of wounds){
  if(other.zone!==zone||other.leg!==leg||other.side!==side)continue
  const gap=anchor(a,other).distanceTo(q)
  if(gap<dist&&gap<max(.104,other.radius*.84)){dist=gap;w=other}
 }
 const thickness=a.big?1.57:a.low?.85:a.pred||a.runner?.84:1
 if(!w){
  if(wounds.length>=24)return
  const rib=zone==='flank'&&q.z>a.heart.z-.48*thickness&&abs(q.y-a.heart.y)<.56*thickness
  w={...address(a,h,q),side,zone,leg,thickness,depth:0,radius:0,count:0,bone:rib?'rib':leg>=0?'limb':null}
  wounds.push(w)
 }
 h.wound=w
 // A pull loads the existing tooth track. Never reverse its entry
 // direction simply because the attacker has started withdrawing.
 const direction=h.dir.clone().transformDirection(new T.Matrix4().copy(a.shell.matrixWorld).invert())
 if(!h.pull||!w.dir)w.dir=direction.toArray()
 const resistance=a.hide*Math.pow(max(.36,a.mass/2.1),.18)
 const penetration=power*depthFactor[kind]/resistance
 const already=w.depth
 w.depth=min(1.35*thickness,w.depth+penetration*(w.bone&&already>.2*thickness?.79:1))
 const missile=kind==='arrow'||kind==='glass'
 const narrow=missile||kind==='spear'||kind==='spike'
 if(!w.count)w.puncture=narrow
 if(!narrow)w.puncture=false
 w.radius=max(w.radius,narrow?(missile?.026:.056)/a.scale:min(.34,.051+w.depth*.83))
 w.kind=kind;w.count+=h.pull?0:1;w.last=a.worldAge||0
 w.peak=w.depth;w.span=24*min(5.5,.72+9.3*w.depth/w.thickness);w.remaining=1
 w.organ=organ(a,q,v().fromArray(w.dir),w)
 return w
}
export function snapshot(a){
 if(!a.wounds?.length||a.hp<=0||a.parts)return
 const wounds=a.wounds.map(({cut,...w})=>w)
 return {pelvis:a.shell.geometry.userData.pelvis,species:a.def.ref,tag:a.tag,wounds,load:a.load,legs:a.legs.map(l=>l.hurt||0),hp:a.hp,bleed:a.bloodLoss||0,age:a.worldAge}
}
export function openSurface(a,w){
 if(w.cut||a.parts||!w.indices)return
 const hit={object:a.shell,face:faceOf(w),point:a.shell.localToWorld(anchor(a,w)),wound:w}
 excise(a,hit,null,w.openRadius||min(.28,w.radius)*a.scale)
}
// One-time migration. Preserve each wound's location, then let its new
// barycentric anchor travel with the remeshed skin on subsequent saves.
function remapRex(g,w){
 const old=g.userData.oldAnchor,rest=g.attributes.resting
 const q=v(),tri=new T.Triangle(),test=v(),best=v()
 for(let n=0;n<3;n++)q.addScaledVector(test.fromArray(old,3*w.indices[n]),w.weights[n]*2.14/8192)
 let distance=Infinity
 for(let j=0;j<g.index.count;j+=3){
  const i=g.index.array
  tri.a.fromBufferAttribute(rest,i[j]);tri.b.fromBufferAttribute(rest,i[j+1]);tri.c.fromBufferAttribute(rest,i[j+2])
  tri.closestPointToPoint(q,test)
  const d=q.distanceToSquared(test)
  if(d>=distance||!Number.isFinite(d)||tri.getArea()<1e-10)continue
  distance=d
  w.indices=[i[j],i[j+1],i[j+2]]
  tri.getBarycoord(test,best)
 }
 w.weights=best.toArray()
}
export function restoreWounds(a,data,age){
 a.worldAge=age
 if(!data||data.tag!==a.tag||data.species!==a.def.ref||!data.wounds?.length||a.hp<=0)return
 a.uninjured=a.shell.geometry.attributes.color.array.slice()
 a.hp=data.hp;a.load=data.load;a.bloodLoss=data.bleed
 a.legs.forEach((l,i)=>l.hurt=data.legs[i]||0)
 a.wounds=data.wounds.map(w=>({...w}))
 const g=a.shell.geometry
 if(!data.pelvis&&g.userData.pelvis===2&&g.userData.oldAnchor){
  for(const w of a.wounds)remapRex(g,w)
 }
 for(const w of a.wounds)if(w.openRadius)openSurface(a,w)
 if(age-data.age>.1){a.bloodLoss=0;for(const w of a.wounds)w.flow=0}
 recover(a,age,true)
}
function stain(a,w,alpha){
 const g=a.shell.geometry,c=g.attributes.color,pos=g.attributes.position
 const centre=anchor(a,w),r=(w.puncture?w.radius:max(.067,w.radius))*1.21,p=v()
 for(let i=0;i<pos.count;i++){
  const d=p.fromBufferAttribute(pos,i).distanceToSquared(centre)
  if(d>=r*r)continue
  const t=alpha*cl((1-Math.sqrt(d)/r)*2)
  c.setXYZ(i,c.getX(i)*(1-t)+.115*t,c.getY(i)*(1-t)+.007*t,c.getZ(i)*(1-t)+.009*t)
 }
 c.needsUpdate=true
}
// Sample recovery in game hours, independent of render rate. A night
// skipped in a shelter advances the same clock as a day in the field.
export function recover(a,age,force=false){
 a.worldAge=age
 if(!a.wounds?.length||a.hp<=0||a.parts||!force&&age<(a.nextHeal||0))return
 a.nextHeal=age+.5
 if(a.grapple)return
 // Pay back only the damage caused by this particular wound. A
 // shallow cut closing must never cure a broken leg on the other side.
 let changed=force,penalty=0
 for(const w of a.wounds){
  const next=cl(1-max(0,age-w.last-1.5)/w.span)
  if(next<w.remaining){
   const ratio=next/w.remaining
   w.remaining=next;w.depth=w.peak*next
   const refund=(w.loss||0)*(1-ratio)
   w.loss=(w.loss||0)*ratio
   a.hp=min(a.maxHealth,a.hp+refund)
   if(a.maxHealth-a.hp<1e-8)a.hp=a.maxHealth
   for(const [id,value] of Object.entries(w.strain||{})){
    const leg=a.legs[id]
    if(leg&&!leg.lost)leg.hurt=max(0,(leg.hurt||0)-value*(1-ratio))
    w.strain[id]=value*ratio
   }
   changed=true
  }
  penalty=max(penalty,(w.burden||0)*w.remaining)
  if(w.cut&&w.remaining<.14){w.cut.close();w.openRadius=0;w.cut=null}
 }
 if(changed){
  for(const leg of a.legs)penalty=max(penalty,(leg.hurt||0)*.74)
  a.load=1-penalty
  a.damage=a.damage.filter(d=>!d.wound||d.wound.remaining>0)
  const c=a.shell.geometry.attributes.color
  if(a.uninjured)c.array.set(a.uninjured)
  c.needsUpdate=true
  a.wounds=a.wounds.filter(w=>w.remaining>0)
  for(const w of a.wounds)stain(a,w,Math.sqrt(w.remaining))
  if(!a.wounds.length){a.bleeding=null;a.bloodLoss=0;a.uninjured=null}
 }
}
