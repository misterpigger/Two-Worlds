import {v,cl} from './island.js'
import {trace,injury} from './anatomy.js'

// Follow the terminal rings of the four spikes or outer edges of a club.
// Resolve at the end of the animation update when the skin and tips agree.
export function tailStep(a,dt){
 const sw=a.lash
 if(!sw)return
 const ease=t=>cl(t)**2*(3-2*cl(t))
 sw.age+=dt
 const t=sw.age,span=a.weapon==='club'?.73:a.def.mark==='tines'?1.26:.96
 sw.angle=span*(-ease(t/.22)+2*ease((t-.22)/.32)-ease((t-.54)/.39))
}
export function tailHits(a,herd,S,items,bleed,notice,audio,cover){
 const sw=a.lash
 if(!sw)return
 if(!a.spines||sw.age>=.93){a.lash=null;return}
 const g=a.spines.geometry,pos=g.attributes.position
 const tips=g.userData.tips
 if(!tips?.length)return
 const now=tips.map(i=>a.spines.localToWorld(v().fromBufferAttribute(pos,i)))
 const then=sw.prev;sw.prev=now
 if(!then||sw.age<.22||sw.age>.55)return
 const q=a.root.position,club=a.weapon==='club'
 for(const b of herd){
  if(sw.target&&sw.target!==b)continue
  if(b===a||!b.root.visible||b.hp<=0||S.parked[b.id]||sw.hit.has(b))continue
  if(q.distanceTo(b.root.position)>a.scale*4.2+b.scale*(b.big?11:4.7))continue
  for(let i=0;i<now.length;i++){
   const to=now[i],from=then[i]
   if(to.distanceTo(b.root.position)>b.scale*(b.big?11:4.7)+1)continue
   const velocity=to.clone().sub(from)
   const hit=trace(b,from,to)
   if(!hit)continue
   if(cover.some(o=>{
    if(o.hp<=0)return false
    const x=to.x-q.x,z=to.z-q.z,u=cl(((o.x-q.x)*x+(o.z-q.z)*z)/(x*x+z*z||1))
    return u>.13&&Math.hypot(o.x-q.x-u*x,o.z-q.z-u*z)<o.r
   }))continue
   sw.hit.add(b)
   const strength=a.power*(.23+.82*cl(velocity.length()*60/(club?11:18)))
   const res=injury(b,hit,a.weapon,strength,items,bleed)
   audio(club?'crush-1':'hitLeather-1',.52)
   notice(b.def.ref+' · '+res.zone+' · '+(b.hp<=0?'down':Math.round(res.damage)))
   break
  }
 }
}

// Contact with a Bloodmoor skeleton. Test subsegments of the limbs and
// torso in the skull's own frame. Bone names are shared with sever().
const bones=[
 ['Head','Neck',.127],['Spine2','Spine',.172],['Spine','Hips',.154],
 ...['Left','Right'].flatMap(s=>[['Arm','ForeArm',.072],['ForeArm','Hand',.063],['UpLeg','Leg',.109],['Leg','Foot',.08]].map(([a,b,r])=>[s+a,s+b,r]))
]
export function caught(a,p){
 const snout=a.face.localToWorld(a.mouth.clone())
 let nearest=Infinity,contact=null
 for(const [name,end,r] of bones){
  if(!p.bones[name]||!p.bones[end]||p.detached?.has(name))continue
  const p1=p.bones[name].getWorldPosition(v()),p2=p.bones[end].getWorldPosition(v())
  for(let i=0;i<=3;i++){
   const at=p1.clone().lerp(p2,i/3),q=a.muzzle.worldToLocal(at.clone())
   const thick=r/(a.scale*a.muzzle.scale.y)
   const line=a.weapon==='crush'?-.157:-.13
   if(Math.abs(q.x)>.106+thick||q.z<.056-thick||q.z>.498+thick||q.y>line+.047+thick||q.y<line-.052-thick-(q.z+.1)*Math.sin(a.jaw.rotation.x))continue
   const cost=at.distanceTo(snout)-r
   if(cost<nearest){nearest=cost;contact={at,name}}
  }
 }
 return contact
}
