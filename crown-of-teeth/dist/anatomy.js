import {startImpact} from './animal-impact.js'
import {variant,response} from './choices.js'
import {localHit,deepen,stage,openSurface} from './wounds.js'
import * as T from 'three'
import {v,cl} from './island.js'
// Comparative gameplay parameters, not measured forces. See palaeontology.md.
// Strike surface, load, inertia, resistance of unprotected skin, stride, breathing.
const tissue={
 high:['sweep',47,17,1.3,1.03,.82],deep:['sweep',54,14,1.32,.93,.91],whip:['sweep',31,9,1.16,1.11,1.08],comb:['sweep',23,4,1.06,.87,1.15],
 jaw:['crush',68,6,1.19,1.23,.85],bull:['bite',33,2.4,.99,1.14,1.04],quill:['grip',23,.47,.86,.92,1.47],mane:['grip',37,1.17,.98,1.05,1.28],
 fisher:['bite',27,1.8,.93,1.08,.97],sail:['bite',39,4.4,1.16,1.07,.8],twin:['bite',19,.59,.79,.97,1.32],
 plate:['spike',41,3.8,1.08,.89,.93],tines:['spike',31,1.8,.96,1.03,1.22],lance:['spike',34,2.3,.99,1,1.04],
 club:['club',48,4.8,1.19,.88,.85],shieldclub:['club',39,3.2,1.12,.93,1.05],thorn:['shoulder',26,2,1.03,1,1.01],
 shield:['ram',33,2.6,1.1,.94,1.12],trident:['horn',52,5.1,1.19,1.02,.92],star:['horn',34,2.4,1.02,.96,1.16],
 pipe:['barge',17,2.1,1,1,1.03],bill:['barge',23,3.3,1.06,1.09,.92],thumb:['thumb',31,2.8,1.08,.99,.97],
 helmet:['barge',18,2,1,.97,1.08],fin:['barge',21,2.6,1,1.02,1.01],
 scythe:['claw',44,3.5,1.11,1.16,.84],plume:['kick',12,.41,.8,1.22,1.31],wing:['kick',7,.15,.68,.78,1.51],
 spurs:['ram',12,.26,.81,.94,1.4],dome:['ram',21,.61,.96,1.02,1.26]
}
export function physique(a,rig){
 const [weapon,power,mass,hide,stride,breath]=tissue[a.def.mark]
 Object.assign(a,{...rig,weapon,power,mass,hide,stride,breath,maxHealth:a.hp,load:1,damage:[],trauma:0})
 const heart=a.big?[0,1.92,.86]:a.pred||a.runner?[0,1.015,.405]:a.low?[0,a.def.family==='armoured'?.71:.87,.43]:[0,1.14,.47]
 a.heart=v(...heart)
 // Countershading and patterning follow the bind pose, including individual limbs.
 const seed=a.id*7.31+power*.47+stride*3.1
 for(const o of [a.shell,a.muzzle.children[0],a.jaw.children[0]]){
  const {color:c,position:p}=o.geometry.attributes
  for(let i=0;i<c.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),h=y/(a.big?1.9:1)
   const {cos,sin}=Math,u=z*(6.1+stride*4)+h*3+seed+sin(7*h-3*z+seed)+.41*sin(x*18+13*z+9*h)
   const spots=Math.max(0,cos(u)+.45*sin(6*u+13*h))**2
   const lum=(1+.09*sin(seed))*(1-.23*spots*cl(h-.14))*(1+.09*sin(u*2+x*12))
   c.setXYZ(i,c.getX(i)*lum*(1+.113*cos(seed)),c.getY(i)*lum,c.getZ(i)*lum*(1-.137*cos(seed)))
  }
 }
}
const ray=new T.Raycaster()
const point=new T.Vector3()
function zone(a,hit){
 const o=hit.object,g=o.geometry,{point:p}=hit
 if(o===a.spines)return 'armour'
 for(const leg of a.legs)if(o.parent===leg.foot||leg.surfaces?.includes(o))return leg
 if(o!==a.shell){
  const high=a.face.worldToLocal(p.clone()).y
  if(a.def.family==='horned'&&high>-.09||a.weapon==='ram'&&high>.06)return 'armour'
  return 'head'
 }
 const q=a.body.worldToLocal(p.clone()),{a:i,b:j,c:k}=hit.face
 const m=g.attributes.muscle
 const u=(m.getX(i)+m.getX(j)+m.getX(k))/3
 if(Math.abs(u)>.18){
  const leg=a.legs.find(b=>b.front===(u<0)&&q.x*b.sg>0)
  if(leg)return leg
 }
 if(q.z<(a.big?-1.54:-.74))return 'tail'
 if(q.z>(a.big?1.69:a.pred||a.runner?.76:1.04))return 'neck'
 return 'flank'
}
// Query only active strokes and moving projectiles. Refit the two deforming
// bounds once per pose. A rear foot can be struck underneath a dorsal plate.
export function trace(a,from,to){
 const d=to.clone().sub(from),len=d.length()
 if(len<1e-6||a.root.position.distanceTo(from)>len+a.scale*(a.big?12:5))return null
 a.detail?.(0) // Always trace the anatomical mesh, even at arrow range.
 a.root.updateWorldMatrix(true,true)
 const hits=[]
 ray.set(from,d.normalize());ray.far=len
 for(const o of [a.shell,...(a.cuts||[]).map(c=>c.mesh),a.spines,...(a.basalt?.skins??[a.muzzle.children[0],a.jaw.children[0]]),...a.legs.filter(l=>!l.lost).flatMap(l=>l.surfaces??(l.pad.visible?l.pad:l.simple))]){
  if(!o?.geometry)continue
  const g=o.geometry
  if(g.userData.version!==g.attributes.position.version){
   g.computeBoundingSphere();g.boundingBox=null;g.userData.version=g.attributes.position.version
  }
  o.raycast(ray,hits)
 }
 if(!hits.length)return null
 const hit=hits.reduce((m,h)=>h.distance<m.distance?h:m)
 localHit(a,hit)
 hit.zone=zone(a,hit);hit.dir=d
 return hit
}
export function centre(a){return a.body.localToWorld(a.heart.clone())}
export function bodyHit(a,from,aim=centre(a)){
 return trace(a,from,aim)??{point:aim,dir:aim.clone().sub(from).normalize(),zone:'flank'}
}
function wound(a,hit,r,kind){
 const mesh=hit.object
 if(!mesh||!mesh.geometry.attributes.color)return
 const g=mesh.geometry,{color:c,position:p}=g.attributes
 const q=mesh.worldToLocal(hit.point.clone()),dir=hit.dir.clone().transformDirection(new T.Matrix4().copy(mesh.matrixWorld).invert())
 // The muzzle and jaw have their own rig scale. Define a wound in
 // metres and project it onto the skin, including the angle of entry.
 const puncture=kind==='arrow'||kind==='glass'||kind==='spear'||kind==='spike'
 const scale=mesh.getWorldScale(v())
 const radius=kind==='arrow'||kind==='glass'?.029:puncture?.061:r*Math.sqrt(a.scale)
 const offsets=[],delta=v()
 const axis=dir.clone().multiply(scale).normalize()
 const toLocal=1/dir.clone().multiply(scale).length()
 for(let i=0;i<p.count;i++){
  delta.copy(point.fromBufferAttribute(p,i)).sub(q).multiply(scale)
  const along=axis.dot(delta)
  const separation=Math.sqrt(Math.max(0,delta.lengthSq()-(puncture?.58:0)*along*along))
  const gap=separation/radius*(1+.11*Math.sin(74*delta.y+58*delta.x-33*delta.z))
  if(gap>1.3)continue
  const edge=cl((1.3-gap)*3.1)
  const red=.037+.103*gap+.021*Math.sin(i*37)
  c.setXYZ(i,c.getX(i)*(1-edge)+red*edge,c.getY(i)*(1-edge)+.009*edge,c.getZ(i)*(1-edge)+.011*edge)
  const depth=radius*toLocal*(.42*cl(1-gap**2)-.044*Math.exp(-((gap-.97)**2)*80))
  if(mesh===a.shell)offsets.push([3*i,depth])
  else p.setXYZ(i,point.x+dir.x*depth,point.y+dir.y*depth,point.z+dir.z*depth)
 }
 c.needsUpdate=true
 if(mesh===a.shell){
  if(a.damage.length>=12)a.damage.shift()
  a.damage.push({dir,offsets,wound:hit.wound})
 }else{p.needsUpdate=true;g.computeVertexNormals()}
}
export function indent(a){
 const data=a.shell.geometry.attributes.position.array
 for(const {dir,offsets,wound} of a.damage)for(const [i,amount] of offsets){
  const t=amount*(wound?.remaining??1)
  data[i]+=dir.x*t;data[i+1]+=dir.y*t;data[i+2]+=dir.z*t
 }
}
function sever(a,l,dir){
 l.lost=true
 const g=a.shell.geometry,idx=g.index.array,kept=[],part=[],take=new Set()
 for(const j of l.indices)if(Math.abs(g.attributes.muscle.getX(j/3))>1.33)take.add(j/3)
 for(let i=0;i<idx.length;i+=3){
  const x=idx[i],y=idx[i+1],z=idx[i+2]
  ;(take.has(x)||take.has(y)||take.has(z)?part:kept).push(x,y,z)
 }
 if(!part.length)return
 const chunk=g.clone();chunk.setIndex(part);g.setIndex(kept)
 const pivot=l.bind.clone().add(l.delta).lerp(l.ankleBind.clone().add(l.hock),.33)
 const node=new T.Group(),limb=new T.Mesh(chunk,a.shell.material)
 a.root.parent.add(node)
 node.position.copy(a.body.localToWorld(pivot.clone()))
 node.quaternion.copy(a.body.getWorldQuaternion(new T.Quaternion()))
 node.scale.setScalar(a.scale);limb.position.copy(pivot).negate();node.add(limb)
 const foot=l.surfaces?l.foot.clone():l.pad.clone();if(l.surfaces)l.foot.parent.add(foot);node.attach(foot);foot.visible=true;l.foot.visible=false
 const cap=new T.Mesh(new T.SphereGeometry(a.big?.19:.099,12,8),new T.MeshStandardMaterial({color:0x711819,roughness:.36}))
 a.body.add(cap);l.cap=cap;cap.position.copy(pivot);node.add(cap.clone());node.children.at(-1).position.setScalar(0)
 ;(a.parts??=[]).push({node,vel:dir.clone().multiplyScalar(2.4).add(v(0,1.6,0)),age:0})
}
export function injury(a,hit,kind,force,items,bleed){
 if(!hit||a.hp<=0)return null
 let {point:p,zone:z,dir}=hit
 const leg=typeof z==='object'?z:null,hard=z==='armour'
 const blunt=['punch','sweep','kick','club','ram','barge'].includes(kind),bite=['bite','crush','grip'].includes(kind)
 const missile=kind==='arrow'||kind==='glass'
 const depth=({spear:.014,spike:.012,horn:.012,thumb:.008}[kind]||0)*force/a.hide
 if(depth&&z==='flank'){
  const h=centre(a)
  if(new T.Line3(p,p.clone().addScaledVector(dir,depth)).closestPointToPoint(h,true,v()).distanceTo(h)<a.scale*(a.big?.185:.106))z='heart'
 }
 // Scutes spread the load but do not annul it. Local crush damage
 // accumulates in body space. An intact neighbouring plate stays intact.
 let crushed=0
 if(hard&&bite){
  const pt=a.body.worldToLocal(p.clone())
  const patches=a.plateStress??=[]
  let patch=patches.find(o=>o.pt.distanceToSquared(pt)<.31**2)
  if(!patch){
   patch={pt,stress:0}
   if(patches.length>=24)patches.shift()
   patches.push(patch)
  }
  patch.stress=cl(patch.stress+force/(59*a.hide))
  crushed=patch.stress
  a.injuredSide=Math.sign(pt.x)||a.side||1
  // Local scuff on the struck scute, without colouring adjacent flesh.
  if(hit.object===a.spines&&a.spines){
   const {position,color}=a.spines.geometry.attributes
   const impact=a.spines.worldToLocal(p.clone())
   const sample=v()
   for(let i=0;i<position.count;i++){
    const d=sample.fromBufferAttribute(position,i).distanceToSquared(impact)
    if(d>.054)continue
    const wear=cl(1-d/.054)*(.28+.26*crushed)
    color.setXYZ(i,color.getX(i)*(1-wear)+wear*.33,color.getY(i)*(1-wear)+wear*.194,color.getZ(i)*(1-wear)+wear*.091)
   }
   color.needsUpdate=true
  }
  a.shock=Math.max(a.shock||0,Math.min(.68,.012*force+.22*crushed))
 }
 const mult=hard?(blunt?.69:kind==='crush'?.52+.46*crushed:kind==='pick'?.46:.14):leg?.59:z==='head'?blunt?1.45:1.92:z==='heart'?3.45:z==='neck'?1.36:z==='tail'?.43:1
 const lesion=!hard&&!blunt?deepen(a,hit,kind,force):null
 if(lesion)a.uninjured??=a.shell.geometry.attributes.color.array.slice()
 if(lesion?.organ)z=lesion.organ
 const fatal=z==='heart'||z==='lung'||z==='liver'
 // Distributed shallow bites cost blood and strength. Successive hits
 // along a tooth track bypass more of the protective soft tissue.
 const repeated=lesion?Math.min(3,Math.max(0,lesion.count-1)):0
 // Narrow points puncture without avulsing the soft tissue. The shaft
 // deposits less energy than a heavy swing, even on a neck strike.
 const loss=force*mult/a.hide*(missile?(kind==='glass'?.37:.316):1)*(bite&&lesion?.zone==='flank'?(a.guard?1.13:.69)+.14*repeated:1)
 // A narrow channel through one lung or the liver can bleed over time.
 // The heart and large crushing injuries retain immediate lethality.
 const perforation=missile&&(z==='lung'||z==='liver')
 const dmg=perforation?loss*(z==='lung'?1.6:1.45):fatal?Math.max(loss,a.hp):loss
 if(lesion)lesion.loss=(lesion.loss||0)+dmg
 a.lastRegion=typeof hit.zone==='object'?'leg':hit.zone
 a.hp-=dmg;a.pain=cl(.34+force*.015);a.time=6;a.sleep=0;a.fedAt=-90
 const chop=kind==='axe'||kind==='pick'
 const transfer=(kind==='punch'||kind==='club'||chop)&&!a.haul&&!a.grapple?startImpact(a,hit,kind,force):1
 const push=Math.min(6.7,transfer*(kind==='punch'?.231:missile?.017:blunt?.181:chop?.123:.073)*force/Math.sqrt(a.mass+.11))
 if(chop){
  const severity=cl(force/(25*Math.sqrt(a.mass+.25)))
  a.injuredSide=Math.sign(a.body.worldToLocal(p.clone()).x)||a.side||1
  a.shock=Math.max(a.shock||0,.79*severity)
  a.trauma=Math.max(a.trauma,.81*severity)
  a.trialRest=0
  if(severity>.46&&['head','neck'].includes(z)){a.bite=0;a.cd=Math.max(a.cd||0,severity*.71)}
 }
 a.recoil=dir.clone().setY(0).normalize().multiplyScalar(push)
 a.side=Math.sign(dir.z*Math.sin(a.yaw)-dir.x*Math.cos(a.yaw))||a.side||1
 a.trauma=Math.min(1,a.trauma+push*.21)
 if(leg){
  const old=leg.hurt||0
  leg.hurt=cl(old+force*(missile?.31:1)/(a.hide*(29+18*Math.sqrt(a.mass))))
  if(lesion){
   const strain=lesion.strain??={}
   strain[lesion.leg]=(strain[lesion.leg]||0)+leg.hurt-old
  }
  a.load=Math.min(a.load,1-.74*leg.hurt)
  if(leg.hurt>=1){
   if(['crush','axe','claw','bite'].includes(kind)&&(force>24||kind==='crush'&&old>.47&&force>14)&&!leg.lost)sever(a,leg,dir)
   if(a.legs.length===2||leg.lost||a.legs.filter(l=>l.hurt>=1).length>1)a.hp=0
  }
 }
 if(!hard&&!blunt){
  wound(a,hit,Math.min(.235,(bite?.102:kind==='axe'?.071:.032)+force*.0016)/Math.sqrt(a.scale),kind)
  if(lesion&&!lesion.puncture&&!missile&&!leg?.lost&&!lesion.cut&&lesion.depth>=.242*lesion.thickness&&(!bite||hit.row==null))openSurface(a,lesion)
  if(bleed){
   // Pair the direction of travel with a smaller downward component.
   // Narrow punctures remain pinpricks in every treatment.
   const n=missile?3:bite?15:7,k=missile?.38:1,fall=v(0,-1,0)
   switch(variant('blood')){
    case 1:
     bleed(p,dir.clone().multiplyScalar(1.63),Math.round(n*1.8),1.69*k,.44*k)
     break
    case 2:
     bleed(p,fall,Math.ceil(n*.82),.23*k,1.16*k)
     break
    case 3:
     bleed(p,dir.clone().multiplyScalar(2.94),Math.ceil(n*.73),.88*k,.75*k)
     bleed(p,fall,Math.ceil(n*.34),.35*k,.83*k)
     break
    default:
     bleed(p,dir.clone().multiplyScalar(.69).addScaledVector(fall,.29),n,.64*k,.96*k)
   }
  }
  if(perforation||z==='heart'||z==='neck'||bite||leg?.hurt>.52){
   const rate=a.bloodLoss||0
   a.bloodLoss=Math.min(8,rate+dmg*(perforation?.04:.054))
   if(lesion)lesion.flow=(lesion.flow||0)+a.bloodLoss-rate
  }
 }
 if(a.hp<=0)fallen(a,items)
 return {damage:dmg,stage:hard&&bite?(crushed>=1?"plate crushed":crushed>.52?"plate cracked":"bruised beneath armour"):lesion?stage(lesion):null,zone:leg?leg.lost?'severed':leg.hurt>=1?'broken leg':'leg':z}
}
export function fallen(a,items){
 if(a.carcass)return
 // The legs lose drive first. Carry the centre of mass through planted
 // feet and transfer momentum to the ground over the next few steps.
 a.exitSpeed=a.speed||0
 a.hp=0;a.bite=0;a.speed=0
 const {x,z}=a.root.position
 a.carcass={x,z,kind:'carcass',animal:a};items.push(a.carcass)
}

// Compare different kinds of support failure. Speed and support are
// measured on the last living frame. None of these prescribe a final pose.
//   support time, roll drive, forward drag, pitch, front / rear bracing
const falls=[
 [1,1,1,0,1,1],
 [.49,.69,1.3,-.055,.66,.55],
 [.88,1.16,.54,.063,.76,.53],
 [1.32,.84,.93,.222,.12,1]
]
// Free joint positions in world space. Keep the hip attached and limit
// both segment length and folding. Stop solving once the carcass settles.
export function collapse(a,delta,ground){
 const {root,body,face,legs,scale:s}=a,q=root.position
 if(!a.fall){
  root.updateMatrixWorld(true)
  const pivot=v(0,a.big?1.99:a.low?.96:1.13,0)
  // Build cross sections of the actual rib cage, including the broad
  // armoured backs. Sample only once. Knees and feet move independently.
  const bins=new Map(),sample=v()
  const {position,muscle}=a.shell.geometry.attributes
  const length=a.big?1.26:.61
  for(let i=0;i<position.count;i++){
   if(Math.abs(muscle.getX(i))>.05)continue
   sample.fromBufferAttribute(position,i).applyMatrix4(a.shell.matrix).applyMatrix4(body.matrix).sub(pivot)
   if(Math.abs(sample.z)>length)continue
   const slice=Math.floor(sample.z*3/length)
   const sector=Math.floor(Math.atan2(sample.x,sample.y)*10/Math.PI)
   const id=32*slice+sector,old=bins.get(id)
   if(!old||sample.x**2+sample.y**2>old.x**2+old.y**2)bins.set(id,sample.clone())
  }
  const hull=[...bins.values()]
  const chains=[]
  for(const l of legs){
   const points=[l.hip,l.bind.clone().add(l.delta),l.ankleBind.clone().add(l.hock),l.footBind.clone().add(l.paw)].map(x=>body.localToWorld(x.clone()))
   const rest=points.map((x,i)=>i?x.distanceTo(points[i-1]):0)
   chains.push({l,points,prev:points.map(x=>x.clone()),rest})
  }
  // A crest or horn may be farther from the neck pivot than the snout.
  // Cache support points in face space once so the cheek rests on the soil.
  const cheek=[],fan=new Map()
  for(const mesh of a.basalt?.skins??[a.muzzle.children[0],a.jaw.children[0]]){
   const buffer=mesh.geometry.attributes.position
   for(let i=0;i<buffer.count;i+=3){
    const u=face.worldToLocal(mesh.localToWorld(sample.fromBufferAttribute(buffer,i)))
    const key=Math.floor(u.z*6)*32+Math.floor(Math.atan2(u.x,u.y)*10/Math.PI)
    const old=fan.get(key)
    if(!old||u.x*u.x+u.y*u.y>old.x*old.x+old.y*old.y)fan.set(key,u.clone())
   }
  }
  cheek.push(...fan.values())
  const nose=face.getWorldPosition(v())
  const forward=v(Math.sin(a.yaw),0,Math.cos(a.yaw))
  const support=legs.reduce((k,l)=>k+(l.loaded&&!l.lost?1-(l.hurt||0):0),0)/legs.length
  const speed=a.exitSpeed||0
  // A fatal tear can release an animal in midair.
  const drop=a.haul
  a.haul=null;a.fight=null
  // Choose once on loss of support. A drop lands shoulder first, a
  // runner carries momentum and compromised legs fold under a slow animal.
  const collapse=response('fall',drop?3:Math.abs(speed)>1.65?2:
   a.lastRegion==='leg'||legs.some(l=>l.lost||l.hurt>.48)?1:
   ['neck','head'].includes(a.lastRegion)?3:support<.15?1:0)
  const [duration,drive,drag,tip,front,rear]=falls[collapse]
  const footLoad=legs.map(l=>l.loaded&&!l.lost?(1-(l.hurt||0))*(l.front?front:rear):0)
  const arrest=(.16+.18*support+.061*Math.min(2,s))*duration
  a.fall={collapse,age:0,hull,cheek,drive,drag,tip,probe:v(),arrest,footLoad,pivot,centre:root.localToWorld(pivot.clone()),vy:drop?.vy||0,
   glide:forward.multiplyScalar(speed),support,pitch:0,
   omega:.24+(a.trauma||0)*1.12,roll:0,
   dir:a.side||Math.sign(Math.cos(a.id))||1,chains,nose,neck:nose.distanceTo(body.localToWorld(v(0,pivot.y,a.big?1:.49)))}
  a.eyes.userData.shut(0)
 }
 const r=a.fall
 a.eyes.userData.shut(cl(r.age*2))
 if(r.age>3)return false
 while(delta>1e-6){
  const dt=Math.min(delta,1/60);delta-=dt;r.age+=dt
  const factor=Math.min(1.34,1/Math.sqrt(s*.72))
  const load=cl(1-r.age/r.arrest)
  const brace=(.33+.67*r.support)*load*load*(3-2*load)
  r.omega+=dt*(factor*r.drive*(3.25+10*Math.sin(r.roll))*(1-brace)-r.omega*2.7)
  r.roll+=dt*r.omega
  const stop=1.365+.066*Math.sin(a.id)+(a.low?.106:a.runner?.164:0)
  if(r.roll>stop){r.roll=stop;r.omega*=-.23}
  // Once the flank takes weight, settle the long axis along the slope.
  const span=s*(a.big?1.15:.57),dx=span*Math.sin(a.yaw),dz=span*Math.cos(a.yaw)
  const {x:cx,z:cz}=r.centre
  const incline=cl((r.age-.21)*1.62)
  const grade=Math.atan2(ground(cx-dx,cz-dz)-ground(cx+dx,cz+dz),2*span)
  const bank=Math.atan2(ground(cx+dz,cz-dx)-ground(cx-dz,cz+dx),2*span)
  const limit=t=>Math.max(-.24,Math.min(.24,t))
  const angle=r.roll*r.dir+limit(bank)*incline
  r.pitch+=(limit(grade)*incline+Math.min(.34,(.072+r.tip+Math.abs(a.exitSpeed||0)*.036))*Math.exp(-r.roll*2.2)-r.pitch)*(1-Math.exp(-dt*9))
  root.rotation.set(r.pitch,a.yaw,angle,'YXZ')
  const h=r.centre
  h.addScaledVector(r.glide,dt)
  r.glide.multiplyScalar(Math.exp(-dt*(r.grounded?12:(3.6+brace*5)*r.drag)))
  r.vy-=9.81*dt*(1-.96*brace);h.y+=dt*r.vy
  if(a.recoil){h.addScaledVector(a.recoil,dt);a.recoil.multiplyScalar(Math.exp(-dt*5.2))}
  let floor=ground(h.x,h.z)+s*.14
  // Follow the slope as the ribs roll, preserving their thickness. A small
  // allowance lets the hide settle into sand, never the entire flank.
  for(const sample of r.hull){
   const u=r.probe.copy(sample).applyQuaternion(root.quaternion).multiplyScalar(s)
   floor=Math.max(floor,ground(h.x+u.x,h.z+u.z)-u.y-.019*s)
  }
  if(h.y<floor){h.y=floor;r.grounded=true;r.vy*=-.067}
  q.copy(h).sub(r.pivot.clone().applyQuaternion(root.quaternion).multiplyScalar(s))
  root.updateMatrixWorld(true)
  const anchor=body.localToWorld(v(0,r.pivot.y,a.big?1:.49))
  const cheekFloor=()=>{
   const origin=face.matrixWorld.elements[13];let y=-Infinity
   for(const side of r.cheek){
    const u=r.probe.copy(side).applyMatrix4(face.matrixWorld)
    y=Math.max(y,ground(u.x,u.z)-(u.y-origin))
   }
   return y-.012*s
  }
  r.nose.y=Math.max(cheekFloor(),r.nose.y-dt*9.81*r.age*(1-brace))
  r.nose.sub(anchor).clampLength(r.neck*.91,r.neck).add(anchor)
  face.position.copy(body.worldToLocal(r.nose.clone()))
  a.jaw.rotation.x+=(.16-a.jaw.rotation.x)*dt*6
  // Enforce joint cones in the rotating pelvis, not world space. A free
  // chain with only length constraints can run straight through the ribs
  // as the pelvis turns over. Preserve the thigh on its side of the hip
  // and let the distal leg swing farther in to rest on its partner.
  const frame=body.matrixWorld,local=r.local??=new T.Matrix4(),pt=r.pt??=v(),rel=r.rel??=v()
  local.copy(frame).invert()
  const settled=cl((r.age-.04)*3.2)
  for(const {l,points:x,prev,rest} of r.chains){
   const locked=r.footLoad[l.index]*load
   x[0].copy(body.localToWorld(l.hip.clone()))
   for(let j=1;j<4;j++){
    const u=x[j].clone().sub(prev[j]).multiplyScalar(.934)
    prev[j].copy(x[j]);x[j].addScaledVector(u,1-(j===3?locked:0));x[j].y-=9.81*dt*dt
    if(j===3&&locked>.01)x[j].lerp(l.plant.clone().add(v(0,.105*s,0)),locked)
   }
   for(let iter=0;iter<6;iter++)for(let j=1;j<4;j++){
    const d=x[j].clone().sub(x[j-1])
    d.setLength(1).multiplyScalar(x[j].distanceTo(x[j-1])-rest[j])
    x[j].addScaledVector(d,j===1?-1:-.59)
    if(j>1)x[j-1].addScaledVector(d,.41)
    if(j>1){
     const u=x[j].clone().sub(x[j-2]),len=u.length(),limit=.64*(rest[j]+rest[j-1])
     if(len<limit)x[j].addScaledVector(u.normalize(),(limit-len)*.64)
    }
    pt.copy(x[j]).applyMatrix4(local)
    rel.copy(x[j-1]).applyMatrix4(local)
    const length=rest[j]/s
    const sg=l.sg
    const inside=Math.max(j===1?.087:.054,sg*l.hip.x*(j===1?.89:j===2?.55:.29))
    // Only the supported side can spread outward with the roll. Keep
    // the femur underneath its socket and knees flexing anatomically.
    pt.x=sg*Math.max(inside,Math.min(sg*pt.x,sg*rel.x+length*(j===1?.27:.49)))
    pt.y=Math.min(pt.y,rel.y-length*(j===1?.56:j===2?.33:.08))
    const fold=l.front?-1:1
    if(j<3){
     const dir=fold*(j===1?1:-1)
     pt.z=rel.z+dir*Math.max(-length*.23,dir*(pt.z-rel.z))
    }
    const result=pt.applyMatrix4(frame)
    x[j].lerp(result,settled*.87)
    // Keep motion on contact without launching the foot next frame.
    const y=ground(x[j].x,x[j].z)+s*(j===1?(a.big?.21:a.runner?.083:.137):j===2?(a.runner?.066:.105):.093)
    if(x[j].y<y){x[j].y=y;prev[j].lerp(x[j],.48)}
   }
   l.delta.copy(body.worldToLocal(x[1].clone())).sub(l.bind)
   l.hock.copy(body.worldToLocal(x[2].clone())).sub(l.ankleBind)
   l.paw.copy(body.worldToLocal(x[3].clone())).sub(l.footBind)
   const bend=Math.atan2(l.paw.z-l.hock.z,l.ankleBind.y+l.hock.y-l.footBind.y-l.paw.y)
   l.foot.rotation.x+=(-.20-.38*bend-l.foot.rotation.x)*(1-Math.exp(-dt*5))
   l.foot.rotation.y+=(-.19*l.sg-l.foot.rotation.y)*(1-Math.exp(-dt*4))
   l.foot.position.copy(root.worldToLocal(x[3].clone())).sub(pt.set(0,.105,0).applyQuaternion(l.foot.quaternion))
   l.loaded=false
   if(l.cap)l.cap.position.copy(l.bind).add(l.delta).lerp(l.ankleBind.clone().add(l.hock),.33)
  }
  for(const part of a.parts||[]){
   const n=part.node
   n.position.addScaledVector(part.vel,dt);part.vel.y-=9.8*dt
   const y=ground(n.position.x,n.position.z)+s*.128
   if(n.position.y<y){
    n.position.y=y;part.vel.y*=-.24;part.vel.multiplyScalar(.67)
   }
   n.rotation.z+=dt*part.vel.length()*.9
  }
  if(a.carcass){a.carcass.x=h.x;a.carcass.z=h.z}
 }
 return true
}
