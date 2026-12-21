import {floodplain} from './frontier.js'
import {bodyHit,injury,trace} from './anatomy.js'
import {v,terrain} from './island.js'
const {cos,sin,hypot,min,max,PI}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export function mountedWork({items,herd,materials,S,notice,audio,bleed,chips,chipFlint,ram,save,blockers,built,yard}){
 function strike(a,extra=false){
  const q=a.root.position,mode=a.def.family,back=a.weapon==='club'||mode==='plated'
  const f=v(sin(a.yaw),0,cos(a.yaw)).multiplyScalar(back?-1:1)
  const reach=a.scale*(back?2.16:a.weapon==='shoulder'?1.28:a.reach)
  // Resolve the moving jaw / horns / club at the striking phase. Each
  // candidate competes for the same arc, with rocks and walls occluding it.
  function score(pt,r=.4){
   const x=pt.x-q.x,z=pt.z-q.z,d=x*f.x+z*f.z
   if(d<reach*.36-r||d>reach+r+.32)return Infinity
   const gap=Math.abs(x*f.z-z*f.x)
   if(gap>r+(back?.89:.32)*a.scale)return Infinity
   return d+gap*.79
  }
  // The target must sit in the actual swept sector when the strike lands.
  // Stop a harvest or a tail swing at cover, including a player's walls.
  let cover
  function blocked(point,start=q){
   const dx=point.x-start.x,dz=point.z-start.z,ds=dx*dx+dz*dz
   if(ds<.001)return false
   cover??=[...blockers,...built.flatMap(o=>o.contacts)]
   for(const b of cover){
    if(b.hp<=0)continue
    const u=((b.x-start.x)*dx+(b.z-start.z)*dz)/ds
    if(u<=0||u>=1)continue
    if(hypot(start.x+u*dx-b.x,start.z+u*dz-b.z)<b.r)return true
   }
   return false
  }
  const role=a.def.mark
  if(a.big&&!extra){
   // The tail is rooted at the hips. Resolve a strip of the arc as it
   // travels, so one stroke can hit brush and animals, once apiece.
   const sweep=a.harvest??{from:-1.38,to:1.38,done:true,hit:new Set(),fruit:0,frond:0,seed:0,patches:0}
   const hip={x:q.x-f.x*.91*a.scale,z:q.z-f.z*.91*a.scale}
   const span=a.tailSpan??(a.def.mark==='whip'?7.92:5.99)*a.scale
   function inArc(pt,y,r){
    const dx=pt.x-hip.x,dz=pt.z-hip.z,d=hypot(dx,dz)
    if(d<1.38*a.scale-r||d>span+r||Math.abs(q.y-y)>1.24+r)return false
    const angle=Math.atan2(dx*f.z-dz*f.x,-dx*f.x-dz*f.z),edge=r/d
    return angle>=sweep.from-edge&&angle<=sweep.to+edge&&!blocked(pt,hip)
   }
   const before=sweep.patches
   for(const o of items){
    if(o.gone||o.stump||role==='scythe'&&o.kind!=='frond'||!['fruit','seed','frond'].includes(o.kind))continue
    if(!inArc(o,terrain(o.x,o.z),.39))continue
    o.gone=true;o.root.visible=false;S.picked[o.id]=Math.floor(S.age/24)+1
    const count=o.kind==='fruit'?4:o.kind==='frond'?3:2
    S.bag[o.kind]+=count;sweep[o.kind]+=count
    // Bound debris cost even on a dense bank.
    if(++sweep.patches<=4)chips(v(o.x,terrain(o.x,o.z)+.28,o.z),materials.leaves)
   }
   if(sweep.patches>before&&before===0)audio('crush-1',.33)
   for(const b of herd){
    if(!b.root.visible||b.hp<=0||b===a||S.parked[b.id]||sweep.hit.has(b))continue
    const h=b.root.position
    if(!inArc(h,h.y,.52*b.scale))continue

    const h0=v(hip.x,h.y+.94*b.scale,hip.z)
    const lever=dist(h,hip)/span
    injury(b,bodyHit(b,h0),'sweep',a.power*(.56+.63*sin(PI*lever)),items,bleed)
    sweep.hit.add(b)
    if(sweep.hit.size===1)audio('crush-2',.47)
   }
   if(!sweep.done)return
   if(sweep.patches)save()
   const take=[]
   if(sweep.fruit)take.push(sweep.fruit+' fruit')
   if(sweep.frond)take.push(sweep.frond+' fibre')
   if(sweep.seed)take.push(sweep.seed+' dusk pods')
   if(sweep.hit.size)take.push(sweep.hit.size+' struck')
   return notice(take.length?'Tail sweep · '+take.join(' · '):'Turn your flank or tail toward brush or a threat')
  }
  if(extra&&role==='wing'){
   const ripe=items.filter(o=>!o.gone&&!o.stump&&['seed','fruit'].includes(o.kind)&&dist(o,q)<27)
     .sort((u,v)=>dist(u,q)-dist(v,q))[0]
   if(!ripe)return notice('No ripe fruit or pods nearby')
   const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(-Math.atan2(ripe.x-q.x,ripe.z-q.z)*4/PI)+8)%8]
   a.watch=ripe.root?.position||null
   return notice((ripe.kind==='seed'?'Dusk pods':'Fruit')+' · '+Math.round(dist(ripe,q))+' m '+dir)
  }
  if(extra&&(mode==='horned'||role==='scythe')){
   const goods=items.filter(o=>{
    if(o.gone||o.stump||role==='scythe'&&o.kind!=='frond'||!['fruit','seed','frond'].includes(o.kind))return false
    const dx=o.x-q.x,dz=o.z-q.z,d=hypot(dx,dz)
    return d<2.78*a.scale&&dx*f.x+dz*f.z>.36*d&&!blocked(o)
   }).sort((u,w)=>dist(u,q)-dist(w,q)).slice(0,4)
   for(const o of goods){
    S.picked[o.id]=Math.floor(S.age/24)+1;o.gone=true;o.root.visible=false;S.bag[o.kind]+=role==='scythe'?5:2
    chips(v(o.x,terrain(o.x,o.z)+.28,o.z),materials.leaves)
   }
   if(goods.length){audio('crush-1',.29);save()}
   return notice(goods.length?'Stripped '+goods.length+' patches · check the pack':role==='scythe'?'Face low fibre palms':'Face low fruit, palm fibre or dusk pods')
  }
  if(extra&&(mode==='duckbill'||role==='plume')){
   const hunter=herd.filter(b=>b.root.visible&&b.pred&&b.hp>0&&!b.sleep&&!S.parked[b.id]&&dist(q,b.root.position)<(role==='helmet'?35:22)&&!blocked(b.root.position))
     .sort((u,w)=>dist(q,u.root.position)-dist(q,w.root.position))[0]
   if(!hunter)return notice('No hunters in sight')
   const h=hunter.root.position
   const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(-Math.atan2(h.x-q.x,h.z-q.z)*4/Math.PI)+8)%8]
   return notice('Alarm · '+hunter.def.ref+' '+Math.round(dist(q,h))+' m '+dir)
  }
  let best=Infinity,act
  for(const b of blockers){
   if(b.hp<=0||b.kind==='palm')continue
   const x=b.x-q.x,z=b.z-q.z,d=x*f.x+z*f.z
   if(d>0&&Math.abs(x*f.z-z*f.x)<b.r*.75)best=min(d,best)
  }
  for(const b of built)for(const o of b.contacts){
   const d=score(o,o.r)
   if(d>=best)continue
   best=d
   act=()=>{
    if(!['horned','hunter'].includes(mode))return notice('Move clear of the camp')
    const broken=yard.damage(b,Math.round((a.pred?13:24)*a.scale**1.5),a.yaw)
    audio('crush-2');notice(broken?'Frame down · collect the timber':Math.ceil(b.record[4])+' strength remaining');save()
   }
  }
  for(const o of items){
   if(o.gone)continue
   const palm=o.kind==='palm',vein=o.kind==='vein'
   const food=['fruit','frond','seed'].includes(o.kind)
   const kill=o.kind==='carcass'&&o.animal?.root.visible
   if(!(palm&&(a.big||mode==='horned')||vein&&(mode==='armoured'||role==='dome')||food&&mode==='duckbill'||kill&&a.pred))continue
   const d=score(o,palm?.56:vein?.94:.72)
   if(d>=best)continue
   best=d
   act=()=>{
    const pt=v(o.x,terrain(o.x,o.z)+.68,o.z)
    if(palm&&a.big){
     const key='crown'+o.id
     if(S.picked[key]>Math.floor(S.age/24))return notice('Stripped crown · find another palm')
     S.picked[key]=Math.floor(S.age/24)+1
     pt.y+=o.k*5-.68
     o.root.children[0].children[1].scale.multiplyScalar(.72)
     S.bag.fruit+=4;S.bag.frond+=5
     chips(pt,materials.leaves);audio('crush-1');notice('Browsed the crown · 4 fruit and 5 fronds')
    }else if(palm){
     notice(ram(o,a.yaw,1.14*a.scale+.063*a.speed**2)?'Palm down · cut the joints':'The palm flexed')
    }else if(vein){
     if(role==='dome'&&a.speed<3.6)return notice('Back up · run at the flint seam before striking')
     if(items.some(piece=>!piece.gone&&piece.source===o))return notice('Gather the loose flint first')
     for(let n=role==='dome'?0:-1;n<=1;n++)chipFlint(o.x+n*.38,o.z-.78,o)
     chips(pt,materials.rock);audio('block-1');notice(role==='dome'?'Two flint shards · dismount to gather':'Three flint shards · dismount to gather')
    }else if(kill){
     o.gone=true;o.animal.root.visible=false;S.kills.push(o.animal.tag)
     const count=Math.ceil(2*o.animal.scale)
     const meat=count+(role==='twin'?Math.ceil(count*.6):0)
     S.bag.meat+=meat;S.bag.hide+=count
     audio('hitLeather-0');notice('Dressed by '+a.def.ref+' · '+count+' hide and '+meat+' meat')
    }else{
     o.gone=true;o.root.visible=false
     if(o.stump)o.stump.crown=true
     else S.picked[o.id]=Math.floor(S.age/24)+1
     S.bag[o.kind]+=o.stump?8:4
     audio('crush-1');notice('Foraged '+(o.kind==='seed'?'dusk pods':o.kind==='fruit'?'fruit':'fronds'))
    }
    save()
   }
  }
  if(!extra&&!back)for(const b of herd){
   if(b===a||b.hp<=0||!b.root.visible||S.parked[b.id])continue
   const at=b.root.position,d=score(at,(b.big?.92:.57)*b.scale)
   if(d>=best||Math.abs(q.y-at.y)>1.12*max(a.scale,b.scale))continue
   best=d
   act=()=>{
    const height=back?1.01:a.weapon==='thumb'?.86:a.pred?1.15:1.06
    const base=q.clone().add(v(0,height*a.scale,0))
    const h=bodyHit(b,base)
    const marsh=role==='sail'&&floodplain(q.x,q.z)
    const charge=role==='bull'&&a.speed>4&&Math.abs(a.omega||0)<.31
    const force=a.power*(charge?1.38:marsh?1.23:1)+min(a.power*.54,Math.abs(a.speed)*(a.weapon==='ram'?4.2:1.86))
    const result=injury(b,h,a.weapon,force,items,bleed)
    audio(['club','ram','barge'].includes(a.weapon)?'crush-2':'hitLeather-0',.41)
    notice(b.def.ref+' · '+result.zone+' · '+(b.hp<=0?'down':Math.ceil(result.damage)))
   }
  }
  if(act)act()
  else if(!back)notice(a.pred?'Bring prey within jaw reach':back?'Turn your tail toward the target':a.runner?'Close in to strike':a.big?'Approach a palm until the snout reaches its crown':mode==='horned'?'Line up your horns with a palm':'Face loose fruit or fronds',1.45)
 }
 return strike
}
