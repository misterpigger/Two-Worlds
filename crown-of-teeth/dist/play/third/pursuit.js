// Field trial. A commitment has an aim, a contact window and a recovery.
// All contact tests run after the animals have solved their poses.
import {trace,injury} from '../anatomy.js'
const clamp=x=>Math.min(1,Math.max(0,x)),s=x=>clamp(x)**2*(3-2*clamp(x))
export const hunter=a=>['quill','mane','twin','bull'].includes(a.def.mark)
export function engage(a,target,force){
 if(a.hunt||a.cd>0||a.sleep||a.grapple||target.hp<=0)return
 const rake=a.def.mark==='scythe'
 a.rakeSide=Math.sin(Math.atan2(target.root.position.x-a.root.position.x,target.root.position.z-a.root.position.z)-a.yaw)<0?-1:1
 a.hunt={target,force,rake,heading:a.yaw,age:0,duration:rake?.91:a.def.mark==='mane'?.695:.562,previous:[]}
 a.cd=rake?1.95:a.def.mark==='mane'?1.78:1.55
 a.bite=1;a.grazing=false
 target.challenged=.72
}
export function approach(a,dt){
 const h=a.hunt
 if(!h)return
 if(a.grapple||a.sleep||a.haul||a.hp<=0||h.target.hp<=0||!h.target.root.visible){
  a.hunt=null;a.bite=0;return
 }
 h.age+=dt
 const u=clamp(h.age/h.duration)
 a.bite=1-u;a.grazing=false
 if(u===1){a.hunt=null;return}
 const q=a.root.position,r=h.target.root.position,yaw=Math.atan2(r.x-q.x,r.z-q.z)
 if(u<.34)h.heading=yaw
 const gap=Math.hypot(q.x-r.x,q.z-r.z)
 const stand=h.rake?1.66*a.scale:a.scale*(a.reach-.07)+.38*h.target.scale
 const step=clamp((gap-stand)*3.2)
 return {angle:h.heading,speed:(h.rake?1.16:2.33)*step*(1-s((u-.29)/.19))-(h.hit?1.85:1.27)*Math.sin(Math.PI*clamp((u-.56)/.44))}
}
export function strikePose(a){
 const u=1-clamp(a.bite),h=a.hunt
 const gather=s(u/.21)-s((u-.21)/.2),drive=s((u-.19)/.23)-s((u-.54)/.38)
 const pull=s((u-.48)/.25)-s((u-.73)/.27)
 const gape=s((u-.035)/.28)-s((u-.37)/.18)
 const aim=s(u/.27)-s((u-.55)/.43)
 let theta=0,height=0
 if(h){
  const q=a.root.position,r=h.target.root.position
  theta=Math.sin(Math.atan2(r.x-q.x,r.z-q.z)-a.yaw)
  const target=r.y+1.12*h.target.scale
  height=Math.max(-.64,Math.min(.34,(target-q.y)/a.scale-1.42))
 }
 return {gather,drive,pull,gape,height:height*aim,offset:Math.max(-.29,Math.min(.29,theta))*aim,side:a.rakeSide||1,rake:a.def.mark==='scythe'}
}
export function contact(a,items,bleed,blocked){
 const h=a.hunt
 if(!h||a.hp<=0||h.hit)return
 const target=h.target,u=h.age/h.duration
 if(target.hp<=0||!target.root.visible||u<.21||u>.615)return
 const forward=a.root.position.clone().set(Math.sin(a.yaw),0,Math.cos(a.yaw))
 const tip=a.face.localToWorld(a.mouth.clone())
 const ends=h.rake?a.strikeTips.filter(x=>x.side===a.rakeSide).map(x=>x.node.getWorldPosition(tip.clone())):[tip,tip.clone().addScaledVector(forward,-.128*a.scale)]
 for(let i=0;i<ends.length;i++){
  const end=ends[i],prev=h.previous[i];h.previous[i]=end
  if(!prev||u<(h.rake?.32:.35))continue
  if(blocked(a.root.position,target.root.position))return
  const pad=(h.rake?.039:.078)*a.scale
  // Follow the swept talon / teeth, including the last part of jaw closure.
  const up=end.clone().set(0,pad,0)
  const hit=trace(target,prev.clone().add(up),end.clone().sub(up))||trace(target,end.clone().add(up),end.clone().sub(up))||trace(target,end.clone().addScaledVector(forward,-pad),end.clone().addScaledVector(forward,pad))
  if(!hit)continue
  h.hit=true
  injury(target,hit,a.weapon,a.power*h.force,items,bleed)
  target.attacker=a;target.fleeBite=target.def.mark==='scythe'?.12:1.33
  return target
 }
}
