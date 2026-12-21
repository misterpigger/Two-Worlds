// The load is shared by the bite, a suspended centre of mass and whatever
// feet are still taking weight. Keep the angular state through release.
import {cl,v} from './island.js'
const {abs,exp,min,max,sin,cos,sqrt}=Math
const bound=(x,m)=>max(-m,min(m,x))
const smooth=x=>cl(x)**2*(3-2*cl(x))
function spring(f,k,w,to,rate,damping,dt){
 f[w]=(f[w]+(to-f[k])*rate*dt)*exp(-damping*dt)
 f[k]+=dt*f[w]
}
export function seize(b,lever){
 const f=b.fight={
  reach:lever.clone().multiplyScalar(1/b.scale),side:lever.x<0?-1:1,
  phase:0,round:0,force:0,coil:0,turn:0,thrust:0,air:0,brace:0,landing:0,
  pitch:0,p:0,bank:0,r:0,yaw:0,y:0,dip:0,d:0,stretch:0,vel:v(),acc:v()
 }
 return f
}
export function land(b,speed){
 const f=b.fight
 if(!f)return
 f.landing=cl(speed/6)
 f.d=min(3,.43*speed)
 f.air=0
}
export function effort(b,dt){
 const f=b.fight
 if(!f)return
 const g=b.grapple,h=b.haul,s=b.scale
 const live=g&&b.hp>0&&!b.sleep
 const lift=h?smooth((h.h/s-.113)/.297):0
 // Open the legs before touchdown, even on a short drop.
 const t=h?(h.vy+sqrt(h.vy*h.vy+19.62*h.h))/9.81:0
 f.air=lift*(g?1:smooth((t-.05)/.23))
 f.brace+=((g?1-lift:0)-f.brace)*(1-exp(-dt*13))
 f.landing*=exp(-dt*7)
 const active=live?cl(g.age*7)*(1-.33*cl(g.age/5)):0
 f.stretch+=(active-f.stretch)*(1-exp(-dt*10))
 // A drive needs an outside foot. In the air the hind legs scissor
 // independently of the walk cycle. Vary recovery after each exertion.
 let support=0,legs=0
 for(const l of b.legs){
  if(l.front)continue
  if(l.loaded)support+=1-(l.hurt||0)
  legs++
 }
 const planted=cl(support/max(1,legs))
 const rate=(1.68+.21*b.breath+.21*sin(2.4*f.round+b.id))*(.67+.55*lift+.23*planted)
 f.phase+=dt*rate
 if(f.phase>=1){f.phase--;f.round++;f.side*=-1}
 const u=f.phase
 const wind=smooth(u/.32)*(1-smooth((u-.32)/.19))
 const drive=smooth((u-.26)/.18)*(1-smooth((u-.45)/.34))
 const health=legs?b.legs.reduce((n,l)=>n+(l.front?0:1-(l.hurt||0)),0)/legs:0
 const push=active*health*(.43+.57*max(lift,planted))
 // One leg gathers as the other finishes extending. Preserve momentum
 // through the release frame instead of resetting both limbs at once.
 f.coil+=(wind*push-f.coil)*(1-exp(-dt*29))
 f.thrust+=(drive*push-f.thrust)*(1-exp(-dt*26))
 f.force+=(push*(.14+.86*drive)-f.force)*(1-exp(-dt*17))
 f.turn+=(f.side*(drive-.65*wind)*push-f.turn)*(1-exp(-dt*16))
 // Acceleration of the suspension point excites the pendulum. Resolve
 // it in the animal's frame so a lateral pull doesn't become a nod.
 const m=1-exp(-dt*10)
 f.acc.x+=((g&&h?bound((h.vx-f.vel.x)*10,9):0)-f.acc.x)*m
 f.acc.z+=((g&&h?bound((h.vz-f.vel.z)*10,9):0)-f.acc.z)*m
 f.vel.x+=((h?.vx||0)-f.vel.x)*m;f.vel.z+=((h?.vz||0)-f.vel.z)*m
 const lateral=f.acc.x*cos(b.yaw)-f.acc.z*sin(b.yaw)
 const forward=f.acc.z*cos(b.yaw)+f.acc.x*sin(b.yaw)
 const w=lift*(g?1:smooth(t/.31))
 const arm=max(.36,f.reach.y-1.01)
 const pitch=bound(Math.atan2(-.034-f.reach.z,arm),.61)
 const roll=bound(Math.atan2(f.reach.x,arm),.42)
 const pulse=f.coil-f.thrust
 spring(f,'pitch','p',w*(pitch+.052*forward+.25*pulse)+f.brace*(.048-.103*f.force)+.19*f.landing,88-43*w,11-6*w,dt)
 spring(f,'bank','r',w*(roll-.045*lateral)+(.111+.14*w)*f.turn,94-34*w,11-5*w,dt)
 spring(f,'yaw','y',(.14+.24*w)*f.turn,99,10,dt)
 spring(f,'dip','d',f.brace*(.078+.126*f.coil-.052*f.thrust)+.31*f.landing,149,14,dt)
 f.dip=bound(f.dip,.25)
 if(!g&&!h&&f.stretch+f.landing+abs(f.dip)+abs(f.pitch)+abs(f.bank)+abs(f.yaw)<.002)b.fight=null
}
export function flail(f,leg,out,body){
 const side=leg.sg,front=leg.front
 const active=(side===f.side)!==front,health=1-(leg.hurt||0)
 const fold=(active?f.coil:f.thrust*.86)*health
 const strike=(active?f.thrust:f.coil*.72)*health
 // Compute the foot in the rotating pelvis frame before solving the knee.
 const local=out.clone().copy(leg.footBind)
 local.x+=side*(.064+.101*strike)
 local.y=.035+.488*fold+.052*strike
 local.z+=(front?-1:1)*(.407*fold-.536*strike-.041)
 local.applyQuaternion(body.quaternion).add(body.position)
 out.lerp(local,f.air)
 return .34+.49*fold+.21*strike
}
