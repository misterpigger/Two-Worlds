import {Vector3,Matrix4} from 'three'
import {terrain} from './island.js'

// Skull, upper arcade, then mandible. Stations are in the same local
// frames as the tooth rows. Their overlap covers the gaps between teeth.
const skull=[[-.32,.014,.194],[-.16,-.036,.235],[-.046,-.034,.207],[-.046,.078,.099,-.164],[-.046,.078,.099,.164],[.102,-.045,.17],[.24,-.064,.16],[.365,-.082,.159],[.448,-.106,.151],[.488,-.164,.109]]
const chin=[[-.052,-.191,.148],[.072,-.236,.134],[.198,-.244,.129],[.32,-.249,.121],[.426,-.23,.106]]
const v=()=>new Vector3()
const from=v(),edge=v(),delta=v(),axis=v(),correction=v(),start=v()
const points=[...skull,...chin].map(()=>v())
// The live trunk bows in two axes. Match island.js including its scale,
// yaw and the rotation about the root plate as the tree yields.
function station(top,i,out){
 const u=i/9
 const bow=top.userData.bow
 out.set(.42*u*u,5.6*u,.091*Math.sin(5.6*u*1.23))
 if(bow){out.x+=bow.x*u*u;out.z+=bow.z*u*u;out.y+=bow.y*u*u*u}
 return out.applyMatrix4(top.matrixWorld)
}
function shells(a){
 let i=0
 for(const [object,row] of [[a.muzzle,skull],[a.jaw,chin]]){
  object.updateWorldMatrix(true,false)
  const r=object.matrixWorld.getMaxScaleOnAxis()
  for(const [z,y,radius,lateral=0] of row){
   const p=points[i++]
   p.set(lateral,y,z).applyMatrix4(object.matrixWorld)
   p.radius=radius*r+.024
   // Timber is rigid. On living tissue only the arcade and palate
   // stop travel. Do not put an impenetrable ball in front of the teeth.
   p.bearing=(z<.2?radius:z<.32?radius*.82:z<.41?.109:.068)*r
   p.distal=Math.max(0,z-.342)*r
  }
 }
}
function overlap(o,shift){
 const top=o.root.children[0]
 top.updateWorldMatrix(true,false)
 station(top,0,from)
 let deepest=0
 for(let i=1;i<=9;i++){
  station(top,i,edge).sub(from)
  const inv=1/edge.lengthSq()
  for(const p of points){
   delta.copy(p).add(shift).sub(from)
   const t=Math.max(0,Math.min(1,delta.dot(edge)*inv))
   delta.addScaledVector(edge,-t)
   const d=delta.length(),h=(i-1+t)/9
   const gap=p.radius+(.255-.078*h+.054*(h>.87)+.175*Math.exp(-h*22))*o.k-d
   if(gap<=deepest)continue
   const lateral=Math.hypot(delta.x,delta.z)
   if(lateral<.00001)continue
   deepest=gap
   axis.set(-delta.x/lateral,0,-delta.z/lateral)
  }
  from.add(edge)
 }
 return deepest
}

export function headClearance(a,tree){
 shells(a)
 return overlap(tree,correction.set(0,0,0))
}
export function clearTrunks(a,trees,pressure,dt,drive){
 const root=a.root.position
 let close=false
 for(const o of trees){
  if((o.kind==='palm'||o.kind==='falling')&&(root.x-o.x)**2+(root.z-o.z)**2<(6.9+o.k*(o.kind==='palm'?1:5.7))**2){close=true;break}
 }
 if(!close)return
 shells(a)
 start.copy(root)
 correction.set(0,0,0)
 for(let pass=0;pass<5;pass++){
  let any=false
  for(const o of trees){
   if(o.kind!=='palm'&&o.kind!=='falling')continue
   if((root.x-o.x)**2+(root.z-o.z)**2>(6.9+o.k*(o.kind==='palm'?1:5.7))**2)continue
   const depth=overlap(o,correction)
   if(depth<.0002)continue
   if(pressure&&pass===0&&o.kind==='palm'){
    const alignment=Math.max(0,axis.x*Math.sin(a.yaw)+axis.z*Math.cos(a.yaw))
    const broke=pressure(a,o,axis.x,axis.z,a.yaw,dt,drive,depth)
    if(!broke)a.speed*=Math.exp(-dt*15*alignment**2)
   }
   correction.addScaledVector(axis,-depth-.001)
   root.x=start.x+correction.x;root.z=start.z+correction.z
   root.y=terrain(root.x,root.z)
   correction.y=root.y-start.y
   any=true
  }
  if(!any)break
 }
}

// A collapsed torso no longer shares an axis with the standing root.
// Refit against the fallen skin, including the long neck and tail, using
// the same skull and lower jaw sections that stop against timber.
const local=v(),world=v(),away=v(),along=v(),centre=v()
const inv=new Matrix4()
function carcassContact(a,b,shift){
 const o=b.shell,P=o.geometry.attributes.position.array
 o.updateWorldMatrix(true,false)
 inv.copy(o.matrixWorld).invert()
 const scale=o.matrixWorld.getMaxScaleOnAxis()
 const forward=a.muzzle.getWorldDirection(along)
 let best=0
 for(const p of points){
  centre.copy(p).add(shift)
  if(b.hp>0)centre.addScaledVector(forward,-.79*p.distal)
  local.copy(centre).applyMatrix4(inv)
  const r=(b.hp>0?p.bearing+.007:p.radius+.042)/scale
  const {x,y,z}=local
  let d=r*r,hit=-1
  for(let i=0;i<P.length;i+=3){
   const dz=z-P[i+2]
   if(dz*dz>=d)continue
   const dy=y-P[i+1],dx=x-P[i]
   const s=dz*dz+dy*dy+dx*dx
   if(s<d){hit=i;d=s}
  }
  if(hit<0)continue
  const gap=(r-Math.sqrt(d))*scale
  if(gap<=best)continue
  world.fromArray(P,hit).applyMatrix4(o.matrixWorld)
  away.copy(centre).sub(world)
  away.y=0
  if(away.lengthSq()<1e-6)continue
  best=gap;axis.copy(away).normalize()
 }
 return best
}
export function clearFallen(a,herd,dt){
 if(dt)a.bearing=null
 let closest=Infinity
 const root=a.root.position
 for(const b of herd){
  if(b===a||(b.hp>0?!b.big:!b.fall)||!b.root.visible||!b.shell)continue
  if(root.distanceToSquared(b.hp>0?b.root.position:b.fall.centre)>(6.95+b.scale*(b.big?11:4.7))**2)continue
  shells(a)
  start.copy(root);correction.setScalar(0)
  for(let i=0;i<5;i++){
   const penetration=carcassContact(a,b,correction)
   if(penetration<.0005)break
   const f=axis.x*Math.sin(a.yaw)+axis.z*Math.cos(a.yaw)
   // Near the crown, retract the head rather than sliding sideways
   // over the spine. Limit correction against an already overlapping body.
   if((b.hp<=0&&f>-.28)||f>.28)axis.set(-Math.sin(a.yaw),0,-Math.cos(a.yaw))
   correction.addScaledVector(axis,Math.min(.083,penetration+.002))
   root.x=start.x+correction.x;root.z=start.z+correction.z
   root.y=terrain(root.x,root.z);correction.y=root.y-start.y
   if(i===0){
    if(dt&&b.hp>0)a.bearing=b
    if(a.speed>0)a.speed*=Math.exp(-dt*20)
    if(a.control&&b.hp<=0)a.control.lift=Math.min(.57,a.control.lift+Math.min(.065,penetration*.48))
    closest=Math.min(closest,penetration)
   }
  }
 }
 return closest<Infinity
}

export function hideClearance(a,b){
 shells(a)
 return carcassContact(a,b,correction.setScalar(0))
}
