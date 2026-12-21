import {entityId} from './entity.js'
import {terrain} from './island.js'
import {pouch} from './vessel.js'

// Only loose supplies travel in the dropped pouch. Equipment stays on the belt.
export function leavePouch(S,pos){
 const contents={}
 for(const [name,count] of Object.entries(S.bag)){
  const lost=Math.floor(count/2)
  if(lost){contents[name]=lost; S.bag[name]-=lost}
 }
 if(!Object.keys(contents).length)return
 S.pouches.push({id:entityId('pouch'),x:pos.x,z:pos.z,contents})
}
export const gear=['axe','pick','spear','bow','torch']
export function pile(S,pos,contents,coast){
 const rec={id:entityId('pouch'),x:pos.x,z:pos.z,contents:{...contents}}
 S.pouches.push(rec)
 return placePouches(S,coast,[rec])
}
export function placePouches(S,{world,items,materials},records){
 S.pouches??=[]
 for(const rec of records||S.pouches){
  const {id,x,z}=rec,root=pouch(world,materials)
  root.position.set(x,terrain(x,z),z)
  const item={id,x,z,root,kind:'pouch',rec};items.push(item)
  if(records)return item
 }
}
export function recover(S,o){
 for(const [k,n] of Object.entries(o.rec.contents)){
  if(gear.includes(k)){
   if(S[k]||S.cast?.[k])continue
   S[k]=true
   if(n>1){o.rec.contents[k]--;continue}
  }else S.bag[k]=(S.bag[k]||0)+n
  delete o.rec.contents[k]
 }
 if(Object.keys(o.rec.contents).length){
  o.root.position.set(o.x,terrain(o.x,o.z),o.z)
  return false
 }
 delete S.drops[o.id]
 S.pouches=S.pouches.filter(rec=>rec!==o.rec)
 o.gone=true;o.root.removeFromParent();return true
}
export function bearing(S,pos){
 let d=Infinity,angle
 for(const rec of S.pouches){
  const [x,z]=S.drops[rec.id]||[rec.x,rec.z]
  const r=Math.hypot(pos.x-x,pos.z-z)
  if(r<d){d=r;angle=Math.atan2(pos.x-x,z-pos.z)}
 }
 if(!Number.isFinite(d))return ''
 const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(angle*4/Math.PI)+8)%8]
 return d<2?'Dropped supplies at your feet':'Dropped supplies · '+dir+' · '+Math.round(d)+' m'
}
