import {homecoming} from './whitewake.js'
import {meadow,clearMark} from './windmarks.js'
import * as T from 'three'
import {award} from './lore.js'
import {sail} from './thermals.js'
import {soarRig} from './soar-rig.js'
import {summit,zone,lake} from './divide.js'
import {gates,waterfall,archHit} from './arches.js'
import {canopyHit,pushTrunks} from './wilds.js'
import {outside} from './frontier.js'
import {resumeFooting} from './rapport.js'
import {slipstream} from './foley.js'

const {sin,cos,hypot,min,max,abs,exp}=Math
const vd=()=>new T.Vector3(),cl=x=>max(0,min(1,x))
const names={snow:'The White Teeth',alpine:'Larch Steps',forest:'Amberwood',ochre:'Red Basin',coast:'The Narrows'}
export const terrainName=(x,z)=>names[zone(x,z)]
const summitNear=q=>hypot(q.x-summit.x,q.z-summit.z)<9
const highWater=(x,z)=>x< -272&&lake(x,z)<1
export function onDivide(q,last,r){
 if(q.x>=-272)return false
 pushTrunks(q,r);clearMark(q,r)
 if(archHit(q.x,q.y+.8,q.z,r)||highWater(q.x,q.z)&&lake(q.x,q.z)<.981){
  q.copy(last);return true
 }
 return false
}
export function flying({p,world,S,terrain,camera,herd,input,notice,demo,stow,save,audio}){
 const {a,deploy,move,advance,stop}=sail(),q=p.pos,wind=slipstream()
 let rig,whenGlass=null,glass=false,zoom=4,viewPitch=0,startHeight=0,agl=0,turn=0
 let region='',nextHint=0,done=false,launch=0
 let gateTime=0,impact=false
 let marks=new Set(),lastRecord='',narrate=0
 const active=()=>a.mode!=='ground'
 const space=()=>q.y-terrain(q.x,q.z)
 const onShelf=()=>q.x>summit.x-1.6&&q.x<summit.x+4.8&&abs(q.z)<3.7&&space()<.13
 const sight=vd(),eye=vd(),ray=vd()
 const strip=document.createElement('div')
 strip.id='cairn'
 strip.innerHTML='<div id="fieldlens"><i></i><b></b></div><div id="keel"><strong></strong><div></div><small></small></div>'
 const [lens,gauge]=strip.children
 const [speed,caption,low]=gauge.children
 const say=(s,l=2.7)=>{narrate=l;notice(s,l)}
 function glassDown(t){whenGlass=t}
 function glassUp(){
  if(whenGlass==null)return false
  whenGlass=null
  const was=glass;glass=false;return was
 }
 function zoomWheel(d){zoom=min(8,max(2,zoom-Math.sign(d)))}
 function attach(){
  const shore=document.getElementById('shore')
  if(!strip.isConnected&&shore?.querySelector('#skydate'))shore.append(strip)
 }
 function reset(){
  if(!demo)return
  stop();rig?.(a,0);wind();glassUp();lastRecord='';done=false;launch=0;marks.clear()
  q.set(summit.x,terrain(summit.x,0),0);p.yaw=summit.yaw
  resumeFooting(p);p.hp=100;S.food=S.water=100
  notice('',0)
 }
 function request(chute){
  if(active()){
   if(chute&&S.chute&&a.mode!=='chute'){
    deploy('chute');audio('craft',.13)
   }else if(!chute&&S.wingsuit&&a.mode!=='chute')deploy(a.mode==='free'?'wing':'free')
   return true
  }
  if(chute?!S.chute:!S.wingsuit)return false
  const high=onShelf()&&!chute&&sin(p.yaw)>.58
  if(onShelf()&&!chute&&!high){say('Face the stone window to launch');return true}
  if(!high&&(space()<.22||space()<1.45&&terrain(q.x+sin(p.yaw)*6,q.z+cos(p.yaw)*6)>q.y-3.1))return false
  stow();glassUp();save()
  const yaw=p.yaw,along=p.vel.x*sin(yaw)+p.vel.z*cos(yaw)
  startHeight=q.y;marks.clear();gateTime=0;impact=false
  if(high){
   // Spring off the lip in the direction the player is facing.
   q.y+=.13
  }
  launch=high?.56:0
  deploy(chute?'chute':'wing',yaw,high?max(7.85,along):along,high?4.1:p.vy)
  turn=yaw;viewPitch=high?-.125:clampPitch(a.pitch)
  p.jumpReq=false;p.vel.setScalar(0);p.vy=0
  rig??=soarRig(p,world);done=false;lastRecord=''
  return true
 }
 function clampPitch(angle){return max(-.93,min(.13,angle))}
 function end(hit,water){
  const force=water?max(0,-a.rise-9):max(0,hypot(a.forward*.55,a.rise)-6.4)
  const penalty=hit?min(100,a.speed*3.4):min(100,force*5.2)
  const damaged=penalty>1
  const record=marks.size+' / '+gates.length+' passes   ·   '+Math.round(a.distance)+' m'
  done=true
  lastRecord=(damaged?'Hard landing':'Landed')+'   ·   '+record
  if(!damaged&&!impact&&!water&&marks.size===gates.length&&a.mode==='chute'&&startHeight>=390){
   S.crossings=(S.crossings||0)+1
   const best=S.bestPass
   const precise=hypot(q.x-meadow.x,q.z-meadow.z)<meadow.r
   if(precise){
    S.landings=(S.landings||0)+1
    S.bestPass=min(best||Infinity,gateTime)
    award(S,'trip','kite')
   }
   lastRecord=precise?('Meadow landing   ·   Gates in '+gateTime.toFixed(1)+' s'+(best&&gateTime<best?'   ·   Best yet':'')):'Clean crossing   ·   '+record
   if(precise&&homecoming(S,gateTime))lastRecord='Whitewake circuit complete   ·   Waterskins hold five drinks'
  }
  if(!water)q.y=terrain(q.x,q.z)
  if(damaged)p.hp=demo?max(8,p.hp-penalty):p.hp-penalty
  stop();wind();rig(a,0)
  resumeFooting(p);p.pitch=0
  audio('fall',damaged?.47:.22)
  if(p.hp>0)save()
  say(lastRecord+(demo?'   ·   R  Retry':''),5)
 }
 function step(dt){
  const dp=advance(input.keys,dt)
  launch=max(0,launch-dt)
  const x=q.x+dp.x,z=q.z+dp.z,y=q.y+dp.y
  let ground=terrain(x,z)
  const water=highWater(x,z)||ground<-.42
  if(water)ground=max(ground,highWater(x,z)?192:0)
  const obstacle=outside(x,z)||archHit(x,y+.9,z,.54)||canopyHit(x,y+.9,z,.45)
  if(obstacle){
   impact=true
   // Stay on the near side of the impact and drop from that height.
   // Crossing the cliff in a single frame used to put the player inside it.
   if(a.mode==='chute'||a.mode==='free'&&a.forward<2){
    a.forward=0
    q.y+=min(-.02,dp.y)
    if(q.y<=terrain(q.x,q.z)+.1){end(false,false);return}
   }else{
    if(!demo)p.hp=max(1,p.hp-a.speed*1.35)
    a.forward=0;a.rise=min(-2,a.rise*.13);deploy('free')
    audio('fall',.43);say('Caught the ridge   ·   P  Pull chute')
   }
  }else{
   for(const g of gates)if(((q.x<g.x)!==(x<g.x))&&!marks.has(g.name)&&hypot(y-g.y,z-g.z)<g.r){
    marks.add(g.name);gateTime=a.time
    S.windows??=[]
    if(!S.windows.includes(g.name))S.windows.push(g.name)
    say(g.name+'    ·    '+marks.size+' / '+gates.length,2.1)
   }
   if(y<ground-.03||(y<=ground+.06||water&&y<=ground+.5)&&dp.y<=.03){
    if(water){
     // Return to the nearest sloping bank rather than the lake bed.
     if(x<-272&&lake(x,z)<1){
      let dx=x+1110,dz=z+308
      if(abs(dx)+abs(dz)<.01)dx=1
      const k=max(.001,Math.sqrt((dx/95)**2+(dz/65)**2))
      q.set(-1110+dx*1.1/k,0,-308+dz*1.1/k)
      if(archHit(q.x,terrain(q.x,q.z)+1,q.z,1)||lake(q.x,q.z)<1.02)q.set(-1005,0,-306)
     }else{
      let best=Infinity
      for(let d=1;d<150&&best===Infinity;d+=2)for(let k=0;k<32;k++){
       const u=x+d*sin(k*.19635),v=z+d*cos(k*.19635)
       if(!outside(u,v)&&terrain(u,v)>.09){q.set(u,0,v);best=d;break}
      }
     }
     q.y=terrain(q.x,q.z)
    }else if(ground<=q.y+.54)q.set(x,ground,z)
    end(ground>q.y+.6,water);return
   }
   q.set(x,y,z)
  }
  agl=max(0,q.y-ground)
  p.yaw=a.yaw;p.root.rotation.set(0,p.yaw,0)
  p.root.position.copy(q)
  if(p.sword)p.sword.mesh.visible=false
  turn+=(a.yaw-turn)*(1-exp(-dt*5.7))
  const track=a.mode==='chute'?-.24:clampPitch(a.pitch*.88-.04)
  viewPitch+=(track-viewPitch)*(1-exp(-dt*3.8))
  a.launch=launch
  rig(a,dt)
 }
 function tick(t,dt){
  narrate-=dt;nextHint-=dt
  if(active())return
  if(whenGlass!==null&&t-whenGlass>.19)glass=true
  if(q.x<-276&&!demo){
   const s=terrainName(q.x,q.z)
   if(s!==region&&nextHint<=0){region=s;nextHint=14;say(s+'   ·   '+Math.round(q.y)+' m   /   M  Chart')}
  }
 }
 function watch(pitch){
  // March a narrow sight line through terrain to measure actual distance,
  // stopping before assigning names to anything behind the ridge.
  eye.copy(q);eye.y+=1.69-(p.crouchAmt||0)*.56
  ray.set(sin(p.yaw)*cos(pitch),sin(pitch),cos(p.yaw)*cos(pitch))
  eye.addScaledVector(ray,.21);camera.position.copy(eye)
  camera.lookAt(sight.copy(eye).add(ray))
  let d=2
  for(;d<1700;d+=max(.74,d*.012)){
   sight.copy(eye).addScaledVector(ray,d)
   if(sight.y<terrain(sight.x,sight.z)||archHit(sight.x,sight.y,sight.z,.15)||highWater(sight.x,sight.z)&&sight.y<192||sight.y<0)break
  }
  let label=d<1700?(sight.x<-272?terrainName(sight.x,sight.z):'First Shore'):'Horizon',range=d
  const identify=(x,y,z,name,r)=>{
   sight.set(x,y,z).sub(eye)
   const f=sight.dot(ray)
   if(f<1||f>=range+r||sight.addScaledVector(ray,-f).length()>r+.018*f)return
   range=f;label=name
  }
  for(const g of gates)identify(g.x,g.y,g.z,g.name,g.r)
  identify(summit.x,summit.y,0,'Kite’s Rest',13)
  identify(waterfall.x,waterfall.y,waterfall.z,waterfall.name,18)
  for(const h of herd)if(h.root.visible&&h.hp>0){
   const b=h.root.position
   identify(b.x,b.y+h.scale,b.z,h.def.ref,1.1*h.scale)
  }
  caption.textContent=label
  speed.textContent=range>=1700?'—':Math.round(range)+' m'
  low.textContent=zoom+(document.documentElement.classList.contains('shore-touch')?'×':'×   /   Wheel to zoom')
 }
 function draw(sound,pitch){
  attach()
  const air=active()
  if(!air&&S.wingsuit&&onShelf()){
   rig??=soarRig(p,world);rig.ready()
  }else if(!air)rig?.fold()
  wind(air&&sound?a:null,agl)
  strip.hidden=!air&&!glass;strip.className=glass?'scope':'soaring'
  lens.hidden=!glass
  if(!air&&!glass)return
  if(glass){
   watch(pitch)
   camera.fov=2*Math.atan(Math.tan(.568)/zoom)*180/Math.PI
  }else{
   const chute=a.mode==='chute',k=cl((a.speed-9)/33)
   const reach=chute?7.3:3.72+1.23*k
   const aim=chute?2.16:1.04
   const angle=viewPitch
   const dir=ray.set(sin(turn)*cos(angle),sin(angle),cos(turn)*cos(angle))
   const step=chute?0:1.28
   eye.copy(q);eye.y+=aim
   camera.position.copy(eye).addScaledVector(dir,-reach);camera.position.y+=step
   for(let j=8;j>=1;j--){
    sight.lerpVectors(eye,camera.position,j/8)
    if(archHit(sight.x,sight.y,sight.z,.15)||sight.y<terrain(sight.x,sight.z)+.18)
     camera.position.lerpVectors(eye,camera.position,max(.24,(j-1)/8))
   }
   camera.lookAt(eye.addScaledVector(dir,2.4));camera.rotateZ(-.32*a.bank)
   camera.fov=(chute?59:59+18*k)+max(0,1.28-camera.aspect)*25
   const warning=agl<max(25,-a.rise*3.5)&&a.mode!=='chute'&&a.time>2.2
   speed.textContent=Math.round(a.speed*3.6)+' km/h'
   caption.textContent=Math.round(agl)+' m   /   '+(chute?'Canopy':a.mode==='free'?'Free fall':'Clearance')
   low.textContent=warning?'Pull chute now':(marks.size===gates.length&&q.x> -700?Math.round(hypot(q.x-meadow.x,q.z-meadow.z))+' m to meadow':marks.size+' / '+gates.length+'   Stone gates')
   gauge.className=warning?'warn':''
  }
  camera.updateProjectionMatrix()
 }
 function hint(){
  if(glass)return 'Release N to lower binoculars'
  if(active()){
   if(a.mode==='wing'&&marks.size===gates.length&&q.x>-602&&q.x< -505)return 'P   Open parachute above the red basin'
   if(a.mode==='chute')return 'A / D   Steer    ·    S   Brake'+(demo?'    ·    R   Retry':'')
   if(a.mode==='free')return 'Space   Spread wings     ·     P   Parachute'
   return 'A / D   Bank    ·    W   Dive    ·    S   Flare    ·    P   Chute'+(demo?'    ·    R   Retry':'')
  }
  if(S.wingsuit&&summitNear(q)&&abs(space())<.18&&!onShelf())return 'Walk between the red pennants'
  if(S.wingsuit&&onShelf()&&sin(p.yaw)<=.58)return 'Turn west to face the High Window'
  if(S.wingsuit&&onShelf())return 'Space   Launch     ·     Hold N   Scout     ·     M   Map'
  if(demo&&done&&narrate<=0)return 'R    Return to Kite’s Rest'
  return ''
 }
 return {request,active,get glass(){return glass},glassDown,glassUp,zoomWheel,move,a,reset,step,tick,draw,hint,
  restore(){rig?.restore()},pause(){wind();glassUp();strip.hidden=true}}
}
