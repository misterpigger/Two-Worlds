import {risk} from './interior.js'
import {trunkNear} from './wilds.js'
import {lake} from './divide.js'
import {choice} from './options.js'
import {terrain,cl} from './island.js'
const tempo=new URLSearchParams(location.search).has('gait')?choice('gait'):'b'
const {cos,sin,atan2,hypot,min,max}=Math
const clearance=a=>a.scale*(a.big?1.68:a.guard?1.14:a.runner?.59:.84)
const gap=(x,z,o)=>hypot(x-o.x,z-o.z)
function passable(x,z,h,size){
 return h>.1&&lake(x,z)>1.012&&!trunkNear(x,z,size)&&
  Math.abs(terrain(x+.65,z)-h)+Math.abs(terrain(x,z+.65)-h)<.66
}
// Sample walkable clearings around the preferred habitat. Respect saved
// camps, occupied territories and the starting strip on subsequent dawns.
export function clearing(def,route,herd,coast,S,id){
 const [x,z,yaw]=route
 const size=clearance({scale:def.size,big:def.family==='sauropod',guard:['horned','armoured','plated'].includes(def.family)})
 let best=-Infinity,site=route
 for(let i=0;i<80;i++){
  const t=i*2.399+id,r=Math.sqrt(i)*.78,u=x+r*sin(t),w=z+r*cos(t)
  const h=terrain(u,w)
  if(x< -272?!passable(u,w,h,size):h<.086||Math.abs(w)>31||u<(x< -120?-268:x< -54?-107:-40))continue
  if(def.family==='hunter'&&risk(u,w)<.46)continue
  let score=10-r*.66
  for(const a of herd)if(a&&a.id!==id&&a.root.visible){
   score-=max(0,clearance(a)+size+5-gap(u,w,a.root.position))*2.6
  }
  for(const group of [coast.solids,coast.trees])for(const b of group){
   const d=gap(u,w,b)-b.r-size*.72
   if(d<.4)score-=23*(.4-d)
  }
  for(const [,cx,cz] of S.built)if(hypot(u-cx,w-cz)<size+3)score-=30
  if(hypot(u-S.x,w-S.z)<size+3.5&&S.friend!==id)score-=50
  if(score>best){best=score;site=[u,w,yaw]}
 }
 return site
}
// A short memory of the next grazing site prevents animals changing
// direction every frame. In a dry spell bias foraging toward the water.
export function forage(a,t,hour){
 const q=a.root.position
 // Avoid idling beyond a home range on a distant chase.
 if(a.pred&&gap(q.x,q.z,a.home)>8.75)return {angle:atan2(a.home.x-q.x,a.home.z-q.z),speed:1.04}
 if(!a.patch||a.until<t){
  a.visits=(a.visits||0)+1
  const i=a.id*23+a.visits*7.33
  let best=-Infinity
  a.patch=a.home
  for(let n=0;n<9;n++){
   const h=i+n*2.4,r=(a.big?3.7:5.2)*(.54+.46*sin(i+5.8*n))
   const x=a.home.x+r*cos(h),z=a.home.z+r*sin(h),y=terrain(x,z)
   if(x< -272?!passable(x,z,y,clearance(a)):y<.08||y>(x< -120?21:x< -46?12:3.1))continue
   const d=gap(x,z,q),alignment=cos(atan2(x-q.x,z-q.z)-a.yaw)
   const targetY=x< -272?a.home.y:hour>11&&hour<16?.32:.93
   const score=alignment+(a.pred?risk(x,z)*2.65:0)+min(1,d*.33)-.62*Math.abs(y-targetY)
   if(score>best){best=score;a.patch={x,z}}
  }
  a.until=t+(a.big?17:10)+4*cos(i)
  a.feedTime=t+1.93+2.88*(.5+.5*sin(i*3))
 }
 const near=gap(q.x,q.z,a.patch)<1.02,rest=near||(!a.pred&&a.feedTime>t)
 return {angle:rest?a.yaw:atan2(a.patch.x-q.x,a.patch.z-q.z),speed:rest?0:a.big?.38:a.pred?.82:.61}
}
// Steer toward free space ahead. Avoid obstacles with a consistent shoulder
// until clear so head-on encounters don't oscillate between left and right.
export function avoid(a,angle,speed,herd,blockers,dt){
 const q=a.root.position,r=clearance(a),f=sin(a.yaw),g=cos(a.yaw)
 let deflect=0,brake=1,clear=Infinity
 for(const b of herd){
  if(b===a||b.hp<=0||!b.root.visible)continue
  const x=b.root.position.x-q.x,z=b.root.position.z-q.z,d=hypot(x,z),front=x*f+z*g
  const width=r+clearance(b),margin=width+min(2.6,1.35+.25*speed)
  if(d>=margin||a.pred&&!b.pred&&!b.guard&&!b.big&&a.speed>1.3)continue
  if(d<width+.52&&speed<.1){a.grazing=false;angle=atan2(-x,-z);speed=.56}
  if(front<=0)continue
  const w=cl((margin-d)/1.44)
  const side=x*g-z*f
  deflect+=w*(side>0?-1:1)*1.48
  brake=min(brake,.15+.85*cl((d-width)*.95))
 }
 if(speed>.08){
  if(q.x< -272&&trunkNear(q.x+f*1.13,q.z+g*1.13,r*.72+.35)){
   const left=trunkNear(q.x+f-g,q.z+g+f,r*.67)
   deflect+=left?1.57:-1.57
   brake=min(brake,.49)
  }
  for(const b of blockers){
   if(b.hp<=0)continue
   const x=b.x-q.x,z=b.z-q.z,front=x*f+z*g
   if(front<0||front>b.r+r+1.19)continue
   const side=x*g-z*f,pad=r*.65+b.r+.27
   if(Math.abs(side)>pad)continue
   const d=front-b.r
   if(d<clear){
    clear=d
    if(!a.pass||a.pass.o!==b)a.pass={o:b,sign:side>0?-1:1}
    deflect+=a.pass.sign*cl((r+1.22-d)/1.12)*1.33
    if(d<r*.77)brake=min(brake,.36)
   }
  }
 }
 if(!Number.isFinite(clear))a.pass=null
 a.dodge=((a.dodge||0)+(max(-1.55,min(1.55,deflect))-(a.dodge||0))*min(1,dt*6))
 return {angle:angle+a.dodge,speed:speed*brake}
}

// A turn starts with the eyes and neck. Build angular velocity through the
// stance and allow enough room to brake before crossing the new heading.
export function steerBody(a,angle,dt,rider){
 const abs=Math.abs
 let error=atan2(sin(angle-a.yaw),cos(angle-a.yaw))
 const heavy=a.big||a.guard
 // The outside feet have to cross more ground. A loaded leg slows a
 // reversal until its mate has reached a supporting stance.
 const arc=abs(a.speed)/a.scale
 const omega=a.omega||0
 const outside=error>0?-1:1
 let support=0
 for(const leg of a.legs)if(leg.sg===outside&&!(leg.front&&a.sprint>.1)){
  support+=leg.f>.91?1-(leg.hurt||0):0
 }
 const purchase=(a.legs.length===4?.84:.88)+.082*support
 const cap=(a.big?.48:a.guard?1.32:a.pred||a.runner?2.89:1.55)*(tempo==='b'?.74:tempo==='c'?1.26:1)
 const agility=(rider?1.2:1)*(.87+.13*purchase)/(1+.135*max(0,arc-1.4))
 const rate=cap*agility*(.53+.47*(a.load??1))*(a.weapon==='crush'?.61:1)
 const traction=a.weapon==='crush'?.58+.42*cl(support):1
 const accel=traction*rate*(a.big?2.31:heavy?3.53:a.pred||a.runner?5.83:4.22)*purchase
 const reversal=omega*error<0
 const braking=(reversal?.27:0)+min(.31,abs(omega)*arc*.077)
 a.brake=(a.brake||0)+(braking-(a.brake||0))*(1-Math.exp(-7*dt))
 if(abs(error)>3.02&&abs(omega)>.15)error=Math.sign(omega)*abs(error)
 const stop=Math.sqrt(2*accel*abs(error))*.87
 const desired=a.sleep?0:Math.sign(error)*min(rate,stop,abs(error)*(a.big?2.16:heavy?3.72:5.63))
 a.intent=((a.intent||0)+(desired/rate-(a.intent||0))*(1-Math.exp(-dt*(heavy?5:9))))
 a.omega=omega+max(-dt*accel,min(dt*accel,desired-omega))
 a.yaw+=(omega+a.omega)*.5*dt
 return (.105+.895*max(0,cos(error)))*(1-.66*a.brake)
}
