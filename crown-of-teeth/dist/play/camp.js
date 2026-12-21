import {steading,fieldwork,isPen,attend} from './steading.js'
import {stockMap,split,binding} from './rift.js'
import {outside} from './frontier.js'
import {archHit} from './arches.js'
import {trunkNear} from './wilds.js'
import {lake} from './divide.js'
import {entityId} from './entity.js'
import {coffer} from './chest.js'
import {beachRing} from './hearth.js'
import {watch} from './strand.js'
import {joinery} from './palisade.js'
import {campKit} from './camp-kit.js'
import {variant,onVariant} from './choices.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {v,mat,terrain,group,mesh,beam} from './island.js'
const {sin,cos,min,max,abs,PI,hypot,exp,sqrt}=Math,tau=2*PI
const panel=k=>k==='doorway'||k==='wattle'||k==='stockade'||k==='loophole'
const infill=k=>panel(k)||k==='palmroof'
const modular=k=>k==='foundation'||infill(k)
const posts=[[-1.133,-1.133],[1.133,-1.133],[-1.133,1.133],[1.133,1.133]]
const edges=[[-1,0],[1,0]]
const sizes={chest:[.53,.344],foundation:[1.2,1.2],wattle:[1.058,.064],doorway:[1.058,.064],palmroof:[1.2,1.2],shelter:[1.77,1.31],fire:[.6,.6],fence:[1.09,.19]}
sizes.stockade=sizes.loophole=sizes.wattle
const supports={chest:[[-.4,-.23],[-.4,.23],[.4,.23],[.4,-.23]],foundation:posts,doorway:edges,wattle:edges,palmroof:posts,shelter:[[-1.47,-1],[1.47,-1],[-1.47,1],[1.47,1]],fence:[[-.92,0],[0,0],[.92,0]],fire:[[0,0]]}
supports.stockade=supports.loophole=edges
Object.assign(sizes,{hurdle:sizes.fence,gate:[1.86,.19],still:[.754,.703],drying:[.966,.421]})
Object.assign(supports,{hurdle:supports.fence,gate:[[-1.73,0],[1.73,0]],still:[[-.7,-.65],[.7,-.65],[-.7,.65],[.7,.65]],drying:[[-.82,-.41],[.82,-.41],[-.82,.41],[.82,.41]]})
function local(o,x,z){return [o.x+x*cos(o.a)+z*sin(o.a),o.z+z*cos(o.a)-x*sin(o.a)]}
function box(k,x,z,a){
 const [w,d]=sizes[k];return {k,x,z,a,w,d,axes:[[cos(a),-sin(a)],[sin(a),cos(a)]]}
}
function overlap(a,b){
 function radius(o,x,z){return o.w*abs(x*o.axes[0][0]+z*o.axes[0][1])+o.d*abs(x*o.axes[1][0]+z*o.axes[1][1])}
 return [...a.axes,...b.axes].every(([x,z])=>abs((a.x-b.x)*x+(a.z-b.z)*z)<radius(a,x,z)+radius(b,x,z)-.018)
}
function contains(b,o,r){
 const dx=o.x-b.x,dz=o.z-b.z
 return abs(dx*cos(b.a)-dz*sin(b.a))<b.w+r&&abs(dx*sin(b.a)+dz*cos(b.a))<b.d+r
}
function batch(g){
 const sets=new Map()
 for(let o of g.children.slice()){
  if(!o.isMesh)continue
  let m=o.material
  if(!sets.has(m))sets.set(m,[])
  o.updateMatrix();let q=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  sets.get(m).push(q.applyMatrix4(o.matrix));o.geometry.dispose();o.removeFromParent()
 }
 for(let [m,list] of sets){mesh(g,mergeGeometries(list),m);for(let g of list)g.dispose()}
}
export function camp(coast,S,built,animals){
 const {world,materials,items,addCircle,unStatic}=coast
 const {rope}=materials,cut=split(0xffdeb0),wood=materials.wood.clone(),leaves=materials.leaves.clone()
 wood.normalMap=stockMap('bark_n')
 leaves.normalMap=stockMap('thatch_n')
 wood.normalScale.set(.56,.56)
 leaves.normalScale.set(.49,.49)
 const thatch=leaves.clone()
 thatch.color.setHex(0xf4c888)
 thatch.side=T.DoubleSide
 const extras=steading({rope,wood,cut,thatch,batch})
 const debris=[]
 const models={},kit=Object.assign(campKit(materials),joinery(materials,batch))
 if(materials.beach){
  const stones=kit.fire.children.find(o=>o.userData.fireID===0)
  stones.geometry=beachRing(materials.beach,0,watch)
  stones.material=materials.beach.surface
  stones.userData.beachRing=true
 }
 const ash=mat(0x302a23,{map:wood.map}),husk=mat(0x968160,{map:wood.map})
 const coal=mat(0x42130a,{emissive:0x9c2504,emissiveIntensity:1.55})
 const hide=mat(0x9a5d36,{side:T.DoubleSide,roughness:.82})
 const key=k=>k==='fire'?'campfire':k
 function model(k){
  if(extras[k])return extras[k].clone()
  const i=variant(key(k)),id=k+i
  if(k==="chest")return (models.chest??=coffer(materials,batch)).clone()
  if(modular(k)||k==='fire'&&!i)return kit[k].clone()
  if(models[id])return models[id].clone()
  const g=group(null)
  const log=(a,b,r=.068,m=wood,end=r*.95,n=9)=>beam(g,m,v(...a),v(...b),r,end,n)
  function bind(x,h,z,r){
   for(let j=0;j<4;j++)log([x,h-.045+.024*j,z],[x,h-.024+.024*j,z],r+.009*sin(j),rope,r+.007*sin(j+.2),12)
  }
  if(k==='fire'){
   g.name='fire'
   // An inset charcoal bed with scattered cinders inside a raised windbreak.
   mesh(g,new T.CylinderGeometry(.445,.49,.148,18),ash,0,-.029,0)
   const count=[12,10,9,16][i]
   for(let j=0;j<count;j++){
    const a=j*tau/count+.032*sin(3*j)
    const r=.485+.034*sin(87*j),h=i===2?.093+.18*max(0,sin(a)):.088+.026*cos(j*71)
    const stone=mesh(g,new T.IcosahedronGeometry(1,1),materials.rock,r*cos(a),h*.58,r*sin(a))
    stone.scale.set(.12+.026*sin(31*j),h*1.25,1.81/count)
    stone.rotation.set(.18*sin(38*j),-a,.22*cos(83*j))
   }
   for(let j=0;j<27;j++){
    const a=j*2.39,r=.062*sqrt(j)
    const hot=mesh(g,new T.IcosahedronGeometry(.042+.018*sin(j),0),j%3===0?ash:coal,r*cos(a),.067,r*sin(a))
    hot.rotation.set(j,j*.37,j*.41)
   }
   function billet(a,b,r=.062){
    log(a,b,r,ash,r*.85)
    const c=v(...a),axis=v(...b).sub(c).normalize()
    for(let j=0;j<3;j++){
     const x=c.clone().addScaledVector(axis,-.004*(j+1))
     beam(g,[husk,ash,cut][j],x,x.clone().addScaledVector(axis,.005),r*(.88-.28*j))
    }
   }
   if(i===1){
    for(let j=0;j<3;j++)for(const d of [-.21,.21]){
     const y=.124+j*.109
     billet(j%2?[d,y,-.365]:[-.365,y,d],j%2?[d,y,.365]:[.365,y,d])
    }
   }else if(i===2){
    billet([-.28,.161,.173],[.28,.157,.173],.094)
    for(let j=-2;j<=2;j++)billet([j*.123,.124,-.295],[j*.109,.33,.32],.048)
   }else{
    const n=i===3?5:7
    for(let j=0;j<n;j++){
     const a=j*tau/n+.23
     billet([.414*cos(a),.113,.414*sin(a)],i===3?[.092*cos(a),.137,.092*sin(a)]:[-.075*sin(a),.39,.075*cos(a)],i===3?.083:.057)
    }
   }
  }
  if(k==='fence'){
   if(i===0){
    for(let j=-3;j<=3;j++){
     const x=j*.31,h=1.38+sin(j*3.1+1.6)*.104
     log([x,-.48,0],[x,h,0],.152,wood,.126)
     log([x,h,0],[x+.027*sin(j),h+.24,-.026],.128,cut,.004,6)
     for(const y of [.37,1.09]){
      bind(x,y,0,.151)
      for(let j=-1;j<2;j++)for(const d of [-1,1])binding(g,rope,[[x+.132*d,y-.123+j*.024,.065],[x+.053*d,y-.038+j*.024,.19],[x-.048*d,y+.037+j*.024,.198],[x-.126*d,y+.123+j*.024,.075]],.012)
     }
    }
    for(const y of [.36,1.09])log([-1.07,y,.13],[1.07,y,.13])
   }else if(i===1){
    for(let j=-4;j<=4;j++){
     const x=j*.236,h=1.451+.031*sin(j*6)
     log([x,-.41,0],[x,h,0],.058,wood,.049)
     bind(x,h-.087,0,.06)
    }
    for(let j=0;j<18;j++){
     const y=-.123+.082*j
     const pts=Array.from({length:11},(_,n)=>{
      const x=(n-5)*.216
      return v(x,y+.026*cos(x*4+.52*j),.094*cos(PI*(n+j)))
     })
     mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),40,.043,5,false),j%3?husk:wood)
    }
   }else if(i===2){
    for(const x of [-.925,0,.925]){
     log([x,-.42,0],[x,1.58,0],.095)
     for(const y of [.15,.73,1.29])bind(x,y,0,.11)
    }
    for(const h of [.14,.73,1.29])log([-1.072,h,.077],[1.072,h,.077],.079)
    for(const sign of [-1,1])log([-.93*sign,.14,-.095],[.93*sign,1.32,-.095],.066,husk)
   }else{
    for(const y of [.18,1.09])log([-1.07,y,.08],[1.07,y,.08],.083)
    for(let j=-5;j<=5;j++){
     const x=.185*j,h=1.38+.175*sin(17*j),lean=j%2?.098:-.098
     log([x-lean,-.23,-.047],[x+lean,h,.052],.073,wood,.047,7)
     log([x+lean,h,.052],[x+lean*1.26,h+.182,.06],.049,husk,.003,6)
     for(let r=0;r<4;r++){
      const y=.32+.26*r,l=r%2?-1:1
      log([x+lean*(y-.52),y,0],[x+.137*l,y+.217,l*.158],.033,wood,.005,5)
     }
    }
   }
  }
  if(k==='shelter'){
   const height=z=>i===0?1.82-.45*z:i===1?2.505-.623*abs(z):i===2?2.266-.37*z*z:2.08-.13*z
   for(const [x,z] of supports.shelter){
    const h=height(z)
    log([x,-.55,z],[x,h+.05,z],.109)
    log([x,h-.54,z],[x*.63,h-.03,z])
    bind(x,h-.116,z,.117)
    log([x,h-.68,z],[x,h-.48-z*.26,z*.36],.049)
   }
   for(const s of [-1,1]){
    log([-1.66,height(s),s],[1.66,height(s),s],.095)
    log([s*1.47,.28,-1],[s*1.47,.28,1])
    if(i===1)log([1.47*s,1.87,0],[1.47*s,2.51,0])
    if(i!==0)log([1.47*s,height(1),1],[1.47*s,height(-1),-1])
   }
   // Shorter gabled fronts get a trimmed door. Reeds fill both sides
   // of the entry, leaving the jamb and its lashings proud of the wall.
   for(const side of [-1,1]){
    const x=side*.593
    log([x,-.33,-1],[x,height(-1),-1],.071)
    for(const y of [.24,1.58]){
     bind(x,y,-1,.081)
     log([x,y,-1.052],[side*1.48,y,-1.052],.038)
    }
    for(let n=0;n<7;n++){
     const a=side*(.705+.106*n)
     log([a,-.34,-1],[a,height(-1)-.054,-1],.063,husk,.048,6)
    }
    for(let n=0;n<15;n++){
     const z=-.87+.124*n
     log([side*1.47,-.37,z],[side*1.47,height(z)-.086,z],.072,husk,.061,6)
    }
    for(const y of [.5,1.19])log([side*1.55,y,-1],[side*1.55,y,1],.046)
   }
   const slices=[1,2,8,1][i]
   for(let j=-5;j<=5;j++)for(let m=0;m<slices;m++){
    const z=-1.24+m*2.48/slices,end=z+2.48/slices
    log([j*.312,height(z)+.056,z],[j*.312,height(end)+.056,end],.049,wood,.05,7)
   }
   if(i===3){
    for(let strip=-2;strip<=2;strip++){
     const q=new T.PlaneGeometry(.727,2.55,9,22),p=q.attributes.position
     for(let j=0;j<p.count;j++){
      const u=p.getX(j),z=p.getY(j),x=.711*strip+u
      const sag=(1-u*u*7.52)*.047+.017*sin(17*x+2*z)
      p.setXYZ(j,x,height(z)+.13-sag,z+.023*sin(j*7))
     }
     q.computeVertexNormals();mesh(g,q,hide)
     for(let j=-7;j<=7;j++){
      const x=strip*.711+.356,z=j*.161
      log([x-.041,height(z)+.136,z-.029],[x+.042,height(z)+.141,z+.029],.009,rope,.008,4)
     }
    }
   }else{
    const steps=i===2?10:8
    for(let j=0;j<steps;j++){
     const z=-1.244+j*2.488/steps,end=z+2.488/steps
     const y=height(z),h=height(end)
     const roof=mesh(g,new T.BoxGeometry(3.54,.086,hypot(end-z,h-y)+.045),leaves,0,.119+(y+h)*.5,(z+end)*.5)
     roof.rotation.x=-Math.atan2(h-y,end-z)
     // Folded, split leaf tips form a running fringe. Upper stems tuck
    // under the next course and only the weathered ends curl.
    for(let m=0;m<73;m++){
     const x=-1.745+m*.0485
     const d=h>=y?-1:1,edge=d>0?end:z
     const L=.11+.06*sin(j*71+m*4.81),tip=.098+.067*cos(m*7+j)
     const blade=new T.PlaneGeometry(1,1,2,2),P=blade.attributes.position
     for(let v=0;v<P.count;v++){
      const t=.5-P.getY(v),u=P.getX(v),a=edge+d*((.25+L)*t-.25)
      P.setXYZ(v,x+u*(.084-.018*t)+.028*t*sin(m*7),height(a)+.21-.091*t*t-.046*u*u+tip*.14,a)
     }
     blade.computeVertexNormals()
     mesh(g,blade,thatch)
    }
    for(let n=0;n<27;n++){
      const x=-1.72+n*.132,d=h>=y?-1:1
      const l=.108+.069*sin(j*97+n*4),edge=d>0?end:z
      log([x,.158+(d>0?y:h),d>0?z:end],[x+.03,.079+min(h,y)-.24*l,edge+d*l],.083,i===2?husk:leaves,.027,4)
     }
    }
    if(i===1)log([-1.78,2.72,0],[1.78,2.72,0],.093,husk)
    if(i===2)for(let j=0;j<4;j++){
     const z=-1.11+j*.732
     log([-1.74,height(z)+.227,z],[1.74,height(z)+.227,z],.035,rope)
    }
   }
   for(let j=0;j<23;j++){
    const x=-1.41+j*.128
    log([x,-.427,.998],[x,height(1)-.087+.067*sin(j),.998],.069,i===2?husk:wood)
   }
   for(const y of [.29,1.04])log([-1.55,y,.92],[1.55,y,.92])
  }
  batch(g)
  if(k==='fire'&&materials.beach){
   const stones=g.children.find(o=>o.material===materials.rock)
   stones.geometry.dispose()
   stones.geometry=beachRing(materials.beach,i,watch)
   stones.material=materials.beach.surface
   stones.userData.beachRing=true
  }
  models[id]=g;return g.clone()
 }
 for(const kind of ['shelter','fire','fence'])onVariant(key(kind),()=>{
  for(const o of built)if(o.record[0]===kind&&o.fabric){
   o.fabric.removeFromParent()
   o.fabric=model(kind)
   o.root.add(o.fabric)
   if(o.entry)o.entry.leaf.scale.y=[1,.94,.96,1][variant('shelter')]
  }
 })
 // The post and beam frame owns the sockets. A wall also fills the
 // matching socket on the neighbouring bay. No graph indices go in saves.
 function socket(frame,j,d=1.133){
  const a=frame.box.a+j*PI/2
  return {x:frame.x+d*sin(a),z:frame.z+d*cos(a),a}
 }
 const gap=(p,q)=>hypot(p.x-q.x,p.z-q.z)
 function filled(slot){return built.find(o=>panel(o.kind)&&gap(o,slot)<.18)}
 function supportFor(k,x,z){
  return built.find(o=>o.kind==='foundation'&&contains(o.box,{x,z},-.01))
 }
 function check(k,x,z,a,actor=null,cycle=0,restore=false){
  if(modular(k)){
   const aim={x,z},slots=[]
   for(const f of built)if(f.kind==='foundation'){
    if(k==='palmroof'){
     if(gap(f,aim)<2.06)slots.push({x:f.x,z:f.z,a:f.box.a,f})
    }else for(let j=0;j<4;j++){
     const slot=socket(f,j,k==='foundation'?2.4:1.133)
     if(gap(slot,aim)<(panel(k)?2.44:1.16))slots.push({...slot,f})
    }
   }
   const score=s=>gap(s,aim)+(actor&&panel(k)?.13*gap(s,actor):0)
   slots.sort((l,r)=>score(l)-score(r))
   if(panel(k)){
    const open=[]
    for(const s of slots)if(!filled(s)&&(!actor||gap(s,actor)<3.78)&&!open.some(a=>gap(a,s)<.18))open.push(s)
    if(!open.length)return {b:box(k,x,z,a),y:terrain(x,z),reason:slots.length?'Aim at a free frame edge':'Aim at a timber frame'}
    const slot=open[cycle%open.length]
    const b=box(k,slot.x,slot.z,slot.a),y=slot.f.root.position.y
    let reason=''
    // Either side of a shared wall must retain a doorway or an open edge.
    if(k!=='doorway')for(const f of built)if(f.kind==='foundation'){
     const closed=[0,1,2,3].every(j=>{
      const s=socket(f,j)
      const wall=filled(s);return gap(slot,s)<.18||wall&&wall.kind!=='doorway'
     })
     if(closed){reason='Leave an opening · fit a doorway';break}
    }
    if(actor&&contains(b,actor,.39))reason='Step clear of the wall'
    if(animals.some(o=>o.hp>0&&contains(b,o.root.position,o.big?1.02:.4)))reason='Wildlife in the way'
    return {b,y,reason}
   }
   if(k==='palmroof'){
    const f=slots[0]?.f
    if(!f)return {b:box(k,x,z,a),y:terrain(x,z),reason:'Aim at a timber frame'}
    const full=built.some(o=>o.support===f&&o.record[0]==='palmroof')
    return {b:box(k,f.x,f.z,f.box.a),y:f.root.position.y,reason:full?'Roof already fitted':''}
   }
   const snap=slots[0]
   if(snap){x=snap.x;z=snap.z;a=snap.f.box.a}
  }
  // Snap adjacent sections by their end posts. Check the oriented footprint,
  // including overhangs, shoreline depth, pitch and the soil under the posts.
  if(isPen(k)&&!restore){
   let best=.64,tx=x,tz=z,ta=a
   for(const o of built)if(isPen(o.kind))for(const s of [-1,1]){
    const [bx,bz]=local(o.box,s*o.box.w,0)
    // Align near-square turns to the previous bay. At a gate the side
    // rails meet its posts, keeping both ends of a drive-through pen true.
    const delta=a-o.box.a,quarter=Math.round(delta*2/PI)*PI/2
    const yaw=abs(delta-quarter)<.21?o.box.a+quarter:a
    const extra=abs(sin(yaw-o.box.a))*.2
    for(const side of [-1,1]){
     const along=s*(k==='gate'?extra:0)
     const wide=side*(sizes[k][0]+(k==='gate'?0:extra))
     const sx=bx+wide*cos(yaw)+along*cos(o.box.a)
     const sz=bz-wide*sin(yaw)-along*sin(o.box.a)
     const d=hypot(x-sx,z-sz)
     if(d<best){best=d;tx=sx;tz=sz;ta=yaw}
    }
   }
   x=tx;z=tz;a=ta
  }
  const b=box(k,x,z,a),floor=terrain(x,z)
  let reason=''
  const heights=supports[k].map(([i,j])=>terrain(...local(b,i,j)))
  const y=k==='fire'||k==='foundation'?floor:max(...heights)
  if(min(...heights)<.074||outside(x,z,1)||x< -272&&(trunkNear(x,z,1.35)||archHit(x,y+.9,z,1.35)||lake(x,z)<1.02))reason='Above the tide line only'
  if(y-min(...heights)>.33||abs(y-floor)>.31)reason='Uneven footing'
  if([[-1,-1],[1,1],[-1,1],[1,-1]].some(([i,j])=>{
    const h=terrain(...local(b,i*b.w,j*b.d));return h<.04||abs(y-h)>(k==='fire'?.137:.42)
  }))reason='Find level ground'
  if(k==='foundation'&&max(...heights)-min(...heights)>.255)reason='Find level ground for the posts'
  if((isPen(k)||fieldwork(k))&&actor&&contains(b,actor,.35))reason='Step clear of the posts'
  if(k==='foundation'&&actor&&contains(b,actor,.38))reason='Step clear of the frame'
  if(k==='chest'&&actor&&contains(b,actor,.35))reason='Step clear of the chest'
  if(built.some(o=>overlap(b,o.box)&&!(k==='chest'&&['foundation','palmroof'].includes(o.record[0])||k==='palmroof'&&o.kind==='chest')))reason='Overlaps camp'
  if(coast.trees.some(o=>o.hp>0&&contains(b,o,o.r))||coast.solids.some(o=>contains(b,o,o.r)))reason='Clear trees or rocks'
  if(animals.some(o=>o.hp>0&&contains(b,o.root.position,o.big?1.02:.4)))reason='Wildlife in the way'
  return {b,y,reason}
 }
 function assemble(record){
  record[10]??=entityId('camp')
  const [k,x,z,a]=record
  const support=infill(k)?supportFor(k,x,z):null
  // Loaded pieces retain exact saved sockets, even if a neighbouring bay
  // has been demolished or the preview would select another open edge.
  const layout=modular(k)?{b:box(k,x,z,a),y:support?.root.position.y??terrain(x,z)}:check(k,x,z,a,null,0,true)
  const root=group(null),fabric=model(k)
  root.add(fabric)
  root.position.set(x,layout.y,z);root.rotation.y=a;world.add(root)
  const o={x,z,kind:k==='palmroof'?'shelter':k,support,root,fabric,box:layout.b,colliders:[],record,contacts:[],strain:0};items.push(o);built.push(o)
  if(k==='chest'){
   o.lid=fabric.getObjectByName('hinge')
   o.support=built.find(f=>f.kind==='foundation'&&contains(f.box,o,0))
   if(o.support)o.root.position.y=o.support.root.position.y+.06
  }
  if(k==='drying'){
   record[11]??=[]
   o.hides=[-1,0,1].map((s,j)=>{
    const h=extras.skin.clone()
    h.visible=!!record[11][j]
    h.position.set(s*.49,1.043,.03)
    root.add(h)
    return h
   })
  }
  if(k==='still'){
   record[6]??=0
   record[11]??=S.age
   o.fill=extras.fill.clone()
   o.fill.position.y=.49
   o.fill.visible=record[6]>=1
   root.add(o.fill)
  }
  const stations=k==='gate'?supports.gate:k==='drying'?[[-.73,0],[0,0],[.73,0]]:k==='still'?[...supports.still,[0,0]]:k==='chest'?[[-.29,0],[0,0],[.29,0]]:k==='foundation'?posts:
   panel(k)&&k!=='doorway'?Array.from({length:9},(_,i)=>[(i-4)*.23,0]):
   k==='doorway'?[-.98,-.79,-.609,.609,.79,.98].map(i=>[i,0]):
   isPen(k)?Array.from({length:7},(_,j)=>[(j-3)*.31,0]):k==='shelter'?supports.shelter.concat([[-.96,1],[-.48,1],[0,1],[.48,1],[.96,1]]):[]
  if(k==='shelter')for(const side of [-1,1]){
   for(let j=-3;j<=3;j++)stations.push([side*1.47,j*.25])
   for(let j=0;j<4;j++)stations.push([side*(.61+j*.227),-1])
  }
  for(const [i,j] of stations){
   const [px,pz]=local(o.box,i,j),r=k==='chest'?.259:isPen(k)?.157:fieldwork(k)?.367:panel(k)&&k!=='doorway'?.121:.103
   o.colliders.push(addCircle(px,pz,r,k==='chest'?.57:k==='hurdle'?1.36:k==='fence'?1.61:fieldwork(k)?1.66:2.2))
   const contact={x:px,z:pz,r}
   if(k==='loophole'&&abs(i)<.37)contact.aperture=root.position.y
   o.contacts.push(contact)
  }
  if(k==='gate'){
   record[9]??=0
   const d=o.entry={kind:'doorway',gate:true,x,z,box:o.box,root,record,contacts:o.contacts,colliders:o.colliders,permanent:o.contacts.length,leaf:extras.outer.clone(),other:extras.inner.clone()}
   d.leaf.position.x=-1.61
   d.other.position.x=1.61
   root.add(d.leaf,d.other)
   d.leaf.rotation.y=record[9]*PI/2
   d.other.rotation.y=-d.leaf.rotation.y
   doorLatch(d)
  }
  if(k==='doorway'||k==='shelter'){
   const [ex,ez]=local(o.box,0,-1)
   const d=k==='doorway'?o:(o.entry={kind:'doorway',x:ex,z:ez,box:box('doorway',ex,ez,a),
    root,record,contacts:o.contacts,colliders:o.colliders})
   d.permanent=o.contacts.length
   d.leaf=kit.leaf.clone()
   d.leaf.position.set(-.521,0,k==='shelter'?-1:0)
   if(k==='shelter')d.leaf.scale.y=[1,.94,.96,1][variant('shelter')]
   o.root.add(d.leaf)
   d.leaf.rotation.y=(record[9]??1)*PI/2
   doorLatch(d)
  }
  // Remove only foliage intersecting a new floor, preserving resource IDs.
  if(!infill(k)){
   const margin=k==='fire'?.63:k==='foundation'?.25:.03
   coast.clearFloor?.((x,z)=>contains(o.box,{x,z},margin))
   // Shift rooted forage spawns to the perimeter. The forage ID, collection
   // state and respawn timer remain unchanged when this save is loaded.
   if(k==='foundation'||k==='fire')for(const herb of items){
    if(!['fruit','seed','frond'].includes(herb.kind)||!contains(o.box,herb,.31)||S.drops?.[herb.id])continue
    let best=null,cost=Infinity
    for(let i=0;i<20;i++){
     const a=i*tau/20,c=cos(a),s=sin(a)
     const r=(o.box.w+.51)/max(abs(c),abs(s))
     const [x,z]=local(o.box,c*r,s*r),pt={x,z},d=gap(herb,pt)
     if(d>=cost||terrain(x,z)<.101||built.some(f=>contains(f.box,pt,.34)))continue
     if(coast.trees.some(t=>t.hp>0&&gap(t,pt)<t.r+.34)||coast.solids.some(t=>gap(t,pt)<t.r+.34))continue
     if(items.some(h=>h!==herb&&['fruit','seed','frond'].includes(h.kind)&&gap(h,pt)<.48))continue
     best=pt;cost=d
    }
    if(!best)continue
    herb.x=best.x;herb.z=best.z
    herb.root.position.set(best.x,terrain(best.x,best.z),best.z)
   }
  }
  return o
 }
 function doorLatch(o){
  while(o.contacts.length>o.permanent){o.contacts.pop();unStatic(o.colliders.pop())}
  if(o.gate){
   const add=(i,j)=>{
    const [x,z]=local(o.box,i,j)
    o.contacts.push({x,z,r:.122})
    o.colliders.push(addCircle(x,z,.122,1.85))
   }
   if(o.record[9])for(const side of [-1,1])for(let i=1;i<=7;i++)add(side*1.61,-o.record[9]*i*.22)
   else for(let i=-7;i<=7;i++)add(i*.215,0)
   return
  }
  if(o.record[9]!==0)return
  for(let i=-2;i<=2;i++){
   const [x,z]=local(o.box,.193*i,0)
   o.contacts.push({x,z,r:.109})
   o.colliders.push(addCircle(x,z,.109,1.95))
  }
 }
 function doorAt(pos,yaw,pitch){
  const dx=sin(yaw),dz=cos(yaw)
  let best=2.06,door=null
  for(const part of built){
   const o=part.entry||part
   if(!o.leaf||part.gone)continue
   const x=o.x-pos.x,z=o.z-pos.z,t=x*dx+z*dz
   if(t<.025||abs(x*dz-z*dx)>(o.gate?1.57:.62)||hypot(x,z)>best)continue
   const y=pos.y+1.55+t*Math.tan(pitch)-part.root.position.y
   if(y<-.12||y>2.12)continue
   best=hypot(x,z);door=o
  }
  return door
 }
 function toggle(o,actor){
  if(!o?.leaf||o.gone)return false
  if(o.record[9]===0){
   const side=(actor.x-o.x)*sin(o.box.a)+(actor.z-o.z)*cos(o.box.a)
   o.record[9]=side<0?-1:1
  }else{
   if(contains({...o.box,w:o.gate?1.55:.52},actor,.39)||animals.some(a=>a.hp>0&&contains({...o.box,w:o.gate?1.55:.52},a.root.position,a.big?.98:.44)))return false
   o.record[9]=0
  }
  doorLatch(o)
  return true
 }
 function preview(k){
  const root=model(k);world.add(root)
  if(k==='gate')for(const s of [-1,1]){
   const leaf=(s<0?extras.outer:extras.inner).clone()
   leaf.position.x=s*1.61
   root.add(leaf)
  }

  const m=new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.34})
  root.traverse(o=>{if(o.isMesh){o.material=m;o.castShadow=o.receiveShadow=false}})
  root.userData.preview=m;return root
 }
 function damage(o,amount,dir,salvage=false){
  if(o.gone||o.kind==='fire')return false
  const hp=(o.record[4]??(o.kind==='hurdle'?60:o.kind==='gate'?170:o.kind==='fence'?120:o.kind==='stockade'?246:o.kind==='loophole'?136:panel(o.kind)?96:195))-amount
  o.record[4]=hp;o.strain=min(.27,o.strain+amount*.003)
  o.dir=dir
  if(hp>0)return false
  if(o.hides&&o.record[11].length)coast.spill?.(o,{hide:o.record[11].length})
  if(o.record[5]&&Object.values(o.record[5]).some(n=>n>0))coast.spill?.(o,o.record[5])
  o.gone=true;o.root.removeFromParent();o.colliders.forEach(unStatic)
  S.built.splice(S.built.indexOf(o.record),1);built.splice(built.indexOf(o),1)
  if(o.kind==='foundation')for(const part of [...built]){
   if(part.support===o)damage(part,220,dir)
  }
  if(salvage)return true
  // Detached beams pivot about their bases until their end strikes ground.
  for(const [i,[x,z]] of supports[o.record[0]].entries()){
   const [px,pz]=local(o.box,x,z),base=group(world,px,terrain(px,pz)+.071,pz)
   const L=o.kind==='chest'?.46:o.kind==='fence'?1.44:z<0?2.25:1.41
   beam(base,wood,v(),v(0,L,0),.086,.072)
   debris.push({root:base,L,speed:.43+amount*.012,angle:.05,dir:dir+.38*sin(i*2),age:0})
  }
  return true
 }
 function update(dt,rain=false){
  for(const o of built){
   const r=o.record
   if(o.hides)for(let j=0;j<3;j++)o.hides[j].visible=!!r[11][j]
   if(o.fill){
    const dawns=Math.max(0,Math.floor((S.age-5)/24)-Math.floor((r[11]-5)/24))
    r[6]=min(5,r[6]+dawns+(rain?dt/13:0))
    r[11]=S.age
    o.fill.visible=r[6]>=1
    o.fill.position.y=.276+.044*r[6]
   }
  }
  for(const o of built)if(o.lid)o.lid.rotation.x+=((o.open?1.39:0)-o.lid.rotation.x)*(1-exp(-11*dt))
  for(const part of built)if(part.leaf||part.entry){
   const o=part.entry||part
   const d=(o.record[9]??1)*PI/2-o.leaf.rotation.y
   if(abs(d)>.001)o.leaf.rotation.y+=d*(1-exp(-10*dt))
   if(o.other)o.other.rotation.y=-o.leaf.rotation.y
  }
  // A working spit or drying rack is visible only with its load.
  for(const o of built)if(o.kind==='fire'){
   if(o.spit)o.spit.visible=!!o.record[7]
   if(o.rack)o.rack.visible=!!o.record[8]
  }
  for(const o of built)if(o.strain>0){
   o.strain*=exp(-7*dt)
   o.root.rotation.x=.35*o.strain
   if(o.strain<.001){o.strain=0;o.root.rotation.x=0}
  }
  for(let i=debris.length-1;i>=0;i--){
   const b=debris[i],{root,L,dir}=b
   b.speed+=dt*14.7*sin(b.angle)/L;b.angle+=b.speed*dt
   const stop=PI/2-Math.atan2(terrain(root.position.x+L*sin(dir),root.position.z+L*cos(dir))+.071-root.position.y,L)
   if(b.angle>=stop){b.angle=stop;b.speed*=-.17}
   root.quaternion.setFromAxisAngle(v(cos(dir),0,-sin(dir)),b.angle)
   if((b.age+=dt)>2.2){
    const pick={kind:'wood',root,x:root.position.x+L*.5*sin(dir),z:root.position.z+L*.5*cos(dir)}
    if(i===0)items.push(pick);else root.removeFromParent()
    debris.splice(i,1)
   }
  }
 }
 // Test the actual line of attack against posts and panels. A doorway
 // stops teeth at its jambs, while the opening in between stays usable.
 function intercept(a,b){
  const x=b.x-a.x,z=b.z-a.z,u=x*x+z*z||1
  return built.some(o=>o.contacts.some(p=>{
   const t=min(1,max(0,((p.x-a.x)*x+(p.z-a.z)*z)/u))
   return hypot(a.x+t*x-p.x,a.z+t*z-p.z)<p.r+.14
  }))
 }

 // Work from the direction of the player rather than selecting a building
 // behind them. Aim up for thatch, down at a threshold for the frame.
 function target(pos,yaw,pitch){
  const dx=sin(yaw),dz=cos(yaw)
  let best=2.65,part=null
  for(const o of built){
   if(o.gone||o.kind==='fire'||gap(o,pos)>4.2)continue
   const roof=o.record[0]==='palmroof',frame=o.kind==='foundation'
   if(roof){
    const t=(o.root.position.y+2.35-pos.y-1.55)/Math.tan(pitch)
    if(pitch>.12&&t>0&&t<best&&contains(o.box,{x:pos.x+t*dx,z:pos.z+t*dz},0)){best=t;part=o}
    continue
   }
   if(frame&&pitch<-.5){
    const d=(pos.y+1.55-o.root.position.y)/-Math.tan(pitch)
    if(d<best&&contains(o.box,{x:pos.x+d*dx,z:pos.z+d*dz},0)){best=d;part=o}
   }
   const test=(x,z,r)=>{
    const t=(x-pos.x)*dx+(z-pos.z)*dz
    const h=pos.y+1.55+Math.tan(pitch)*t-o.root.position.y
    if(t<.04||t>best||h<-.06||h>(o.kind==='fence'?1.66:2.22))return
    if(abs((x-pos.x)*dz-(z-pos.z)*dx)<r){best=t;part=o}
   }
   for(const c of o.contacts)test(c.x,c.z,c.r+.093)
   if(o.leaf)test(o.x,o.z,.57)
  }
  return part
 }
 function dismantle(o){
  if(!o||o.gone||o.kind==='fire')return 'Choose a building piece'
  if(o.hides&&o.record[11].length)return 'Collect the leather first'
  if(built.some(b=>b.support===o))return 'Remove the walls and roof first'
  if(Object.values(o.record[5]||{}).some(n=>n>0))return 'Empty the stash first'
  damage(o,999,0,true)
  return ''
 }
 return {work:o=>attend(o,S),assemble,check,preview,damage,update,contains,modular,intercept,doorAt,toggle,target,dismantle}
}
