import {variant} from './choices.js'
import {fracture,flake} from './fractures.js'
import {terrain,mesh,v,cl} from './island.js'

// Day reserves and the cleave point survive leaving and reopening a save.
// Each extract is still a physical stone that can be lifted or thrown.
export function quarry({items,S,world,materials,save,chips,notice,audio}){
 const seams=S.seams??={}
 const shards=[0,1,2,3].map(flake)
 const day=()=>Math.floor(S.age/24)
 function scatter(id,x,z,i){
  const stone=mesh(world,shards[i%4],materials.rock,x,terrain(x,z)+.067,z)
  stone.scale.set(1+.19*Math.sin(i),.79,1.34);stone.rotation.set(.19,2.4*i,.27)
  items.push({kind:'stone',id,x,z,root:stone,quarried:true})
 }
 for(const o of items)if(o.kind==='basalt'&&seams[o.id]?.day===day())fracture(o,seams[o.id])
 for(const [key,record] of Object.entries(seams))if(record.day===day())
  record.drops.forEach(([x,z],i)=>{
   const id=key+'-'+record.day+'-'+i
   if(!S.picked[id])scatter(id,x,z,i)
  })
 return function split(o,p,hit,work,dropSpeed=0){
  let r=seams[o.id]
  if(!r||r.day!==day())r=seams[o.id]={day:day(),drops:[],stock:Math.round(3+o.r*3),crack:0}
  if(!r.stock||S.picked[o.id]>day())return notice('Worked out · try another outcrop')
  const {point,speed,bit}=hit
  const aligned=r.last&&point.distanceToSquared(v(...r.last))<.32**2
  const square=cl((speed-1.6)/5.7)
  const cut=(.18+.86*square+.16*work)*(bit?1.18:.82)
  const mode=variant('mine'),rel=point.y-terrain(point.x,point.z)
  const stride=r.last?point.distanceTo(v(...r.last)):0
  const follow=r.last&&Math.abs(point.y-r.last[1])<.17&&stride>.107&&stride<.67
  // Keep the reserve constant. Different fracture paths open it faster.
  const focus=[aligned?1.38:1,.61+.83*cl(dropSpeed/5)+.26*work,
   rel<o.r*.53?1.73:.68,follow?1.82:.75][mode]
  const connect=[aligned,true,rel<o.r*.64,follow||aligned][mode]
  r.crack=(connect?r.crack:r.crack*.37)+cut*focus
  if(hit.normal){
   const n=hit.normal.clone().normalize(),u=v().crossVectors(n,Math.abs(n.y)>.96?v(1,0,0):v(0,1,0)).normalize()
   const span=r.last?point.clone().sub(v(...r.last)):u
   const theta=Math.atan2(span.dot(v().crossVectors(n,u)),span.dot(u))
   const marks=r.marks??=[]
   marks.push([point.toArray(),n.toArray(),mode,square,theta])
   if(marks.length>5)marks.shift()
   fracture(o,r)
  }
  r.last=point.toArray()
  chips(point,materials.rock);audio('block-1',.23+square*.33)
  const n=Math.min(2,Math.floor(r.crack),r.stock)
  if(!n){notice(['Strike the same fracture again','Drive the pick down from above','Aim near the base','Follow the fracture across the face'][mode]);save();return}
  r.crack=Math.min(.73,r.crack-n)
  for(let j=0;j<n;j++){
   const i=r.drops.length
   const dir=Math.atan2(p.x-o.x,p.z-o.z)+.48*Math.sin(2.4*i)
   const d=o.r+.45+.27*Math.cos(2.4*i)
   const x=o.x+Math.sin(dir)*d,z=o.z+Math.cos(dir)*d
   scatter(o.id+'-'+day()+'-'+i,x,z,i)
   r.stock--;r.drops.push([x,z])
  }
  if(!r.stock)S.picked[o.id]=day()+1
  notice((n>1?'Two pieces':'Stone')+' split free · lift from the ground');save()
 }
}
