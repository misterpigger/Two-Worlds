// Finger layer for the player only. Leave the wrist, elbow, hand sockets,
// tool motion and combat collisions entirely with the existing IK pass.
import {Vector3} from 'three'
import {anchor,palmPoint} from './wrist.js'
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b))
const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
const FLAT=[.09,.12,.08], REST=[.28,.39,.2]
const PINCH=[.95,1.08,.57], CUP=[.41,.56,.27], STONE=[.83,.91,.52]
const STRING=[.61,1.49,.86], POWER=[1.11,1.35,.86]
const digits=['Index','Middle','Ring','Pinky']
const openFan=[.108,.033,-.039,-.126]
const follow=[.11,0,.056,.17],pinchOrder=[0,.075,.19,.28],pinchStrength=[1,.92,.6,.54]
const maxAngle=[1.5,1.75,1.18]
const fine=new Set(['plume','frond','shaft','flint','seed','glass'])
const wide=new Set(['log','fruit','shell','stone','pouch'])

// Fit all three phalanges to a round handle once per rig and contact
// diameter. Work in a cross section perpendicular to the tool. A straight
// fist curl tends to drive the longer middle finger right through the shaft.
function wrap(chain,scale,along,inset,radius){
 const x0=Math.abs(chain[0].position.x)*scale-along
 const y0=-chain[0].position.y*scale-inset
 const len=chain.slice(1).map(b=>b.position.length()*scale)
 const bend=POWER.slice(),thin=chain[0].name.includes("Pinky")?.84:1
 function cost(){
  let x=x0,y=y0,theta=0,error=0
  for(let i=0;i<3;i++){
   theta+=bend[i]
   const dx=Math.cos(theta),dy=Math.sin(theta)
   const t=clamp(-x*dx-y*dy,0,len[i])
   const pad=(.009-i*.0007)*thin
   const gap=(Math.sqrt((x+t*dx)**2+(y+t*dy)**2)-radius-pad)*1000
   error+=(gap<0?5:i===2?1:.28)*gap*gap+45*(bend[i]-POWER[i])**2
   x+=len[i]*dx;y+=len[i]*dy
  }
  return error
 }
 let best=cost()
 for(let step=.29;step>.009;step*=.61){
  for(let i=0;i<3;i++){
   const from=bend[i]
   let pick=from
   for(let d=-1;d<=1;d+=2){
    bend[i]=clamp(from+d*step,.22,maxAngle[i])
    const c=cost()
    if(c<best){best=c;pick=bend[i]}
   }
   bend[i]=pick
  }
 }
 return bend
}
function bind(bones,side,k){
 const name=side+'Hand',hand=bones[name]
 const chain=f=>[1,2,3,4].map(n=>bones[name+f+n])
 const fingers=digits.map(chain),thumb=chain('Thumb')
 if(!hand||fingers.some(f=>f.some(b=>!b))||thumb.slice(0,3).some(b=>!b))return null
 const scale=hand.getWorldScale(new Vector3()).x
 const fit=(x,y,r)=>fingers.map(f=>wrap(f,scale,x,y,r))
 return {hand,k,fingers,thumb,tool:fit(.118,.022,.017),pole:fit(.1,.04,.019),branch:fit(.1,.04,.026),
  string:false,release:0,angles:new Float32Array(20),init:true}
}
export function prehension(p,S,getObject,getMeal){
 let bound
 const axis=new Vector3(),pressure=new Vector3()
 function pose(a,dt,h,m,fists,bow,lit){
  const {hand,k,angles}=a
  const right=k===1
  let shape=REST,closed=1,load=0,wrapFit=null,kind='',spread=.31
  if(h){
   const both=h.o.kind==='log'||h.o.stump||h.method===3
   if(both||right===!h.hand){
    kind=h.o.kind
    closed=h.closed*(1-ease(((h.tuck||0)-.7)/.3))
    // Pre-shape in reach, then let the fingers take pressure only
    // when the original palm solver makes contact and begins the lift.
    spread=.53+.42*ease(((h.gap||0)-.025)/.23)
    load=clamp(h.carry*.35+(h.v?.length()||0)*.06+Math.sin(Math.PI*h.carry)*.48)
   }
  }else if(m){
   if(right||m.mode==='stream'){
    const t=m.t/m.duration
    shape=m.mode==='stream'?CUP:m.mode==='food'?PINCH:STONE
    closed=ease(t*7)*(1-ease((t-.8)*5))
    spread=.12
   }
  }else if(S.tool==='bow'){
   if(!right){wrapFit=a.tool;load=bow.aiming?.66:.16}
   else if(bow.aiming){shape=STRING;load=.6}
  }else if(lit&&!right){
   wrapFit=a.pole
  }else if(fists.held){
   const o=fists.held
   if(right===(fists.buttonName==='left')){
    kind=o.kind;load=fists.busy?.74:.29
   }else{
    // During a hand-off, close the receiving fingers only near the
    // object's grip. Do not disturb the independent free-hand punch.
    const grip=anchor(o).applyQuaternion(o.root.quaternion).add(o.root.position)
    const gap=grip.distanceTo(palmPoint(hand,k,o.kind==='wood'))
    if(gap<.103){kind=o.kind;closed=ease((.103-gap)/.075)}
    else if(fists.busy){a.init=true;return}
   }
  }else if(S.tool==='hands'){
   if(fists.busy||p.throwF>0){a.init=true;return}
   if(fists.open){shape=FLAT;spread=.86}
  }else if(p.sword&&!p.sword.free&&p.mainArm){
   const main=right===(p.mainArm==='R')
   const sw=p.sword
   if(main)wrapFit=a.tool
   else if(hand.userData.fieldGrip&&sw.H&&sw.axis){
    axis.copy(sw.axis).normalize()
    pressure.copy(palmPoint(hand,k,true)).sub(sw.H)
    const along=axis.dot(pressure)
    if(Math.abs(along)<.8&&pressure.addScaledVector(axis,-along).lengthSq()<.0025)wrapFit=a.tool
   }
   load=sw.workHit?1:clamp((sw.tipVel?.length()||0)*.073)
  }
  if(kind==='wood')wrapFit=a.branch
  else if(kind==='tool')wrapFit=hand.userData.fieldGrip?a.tool:a.pole
  else if(fine.has(kind))shape=PINCH
  else if(kind==='log')shape=CUP
  else if(wide.has(kind))shape=STONE

  // Keep the pads opposed to the string through draw. Let index and
  // middle slip clear on release, before the ring and little finger relax.
  if(a.string&&shape!==STRING&&!h&&!m&&S.tool==='bow')a.release=.14
  a.string=shape===STRING
  if(a.release>0){
   if(shape===REST&&!wrapFit){shape=FLAT;spread=.72}
   a.release=Math.max(0,a.release-dt)
  }
  const precision=shape===PINCH,rest=shape===REST&&!wrapFit,hook=shape===STRING
  const rate=a.init?1:1-Math.exp(-dt*(a.release>0?68:h?49:wrapFit?39:23))
  a.init=false
  for(let i=0;i<4;i++){
   const finger=a.fingers[i]
   const lag=(precision?pinchOrder:follow)[i]
   const target=wrapFit?wrapFit[i]:hook&&i===3?REST:shape
   const strength=precision?pinchStrength[i]:rest?.79+i*.15:1
   const took=ease((closed-lag)/(1-lag))
   const fan=spread*(1-took)+(wrapFit?.06:precision?.22:shape===CUP?.08:spread)*took
   const base=i*4
   angles[base+3]+=(openFan[i]*fan-angles[base+3])*rate
   for(let j=0;j<3;j++){
    // The distal joint follows the knuckle. Pad compression is small
    // under load, with most of the extra grip in the middle/ring pair.
    const t=ease((closed-lag-j*.042)/(1-lag-j*.042))
    const flex=Math.min(maxAngle[j],target[j]*strength+load*(i===0?.025:.063))
    const goal=FLAT[j]+(flex-FLAT[j])*t
    angles[base+j]+=(goal-angles[base+j])*rate
    finger[j].rotation.set(0,j===0?k*angles[base+3]:0,k*angles[base+j])
   }
  }
  const oppose=ease((closed-(precision?.03:.17))/(precision?.97:.83))
  const thumbX=wrapFit?.61:hook?.35:precision?.53:rest?.19:.42
  const thumbY=wrapFit?-.12:hook?-.09:precision?-.41:rest?.02:-.18
  angles[16]+=(.1+(thumbX-.1)*oppose-angles[16])*rate
  angles[17]+=(.1+(thumbY-.1)*oppose-angles[17])*rate
  angles[18]+=((wrapFit?.36:precision?.39:rest?.12:.23)*oppose-angles[18])*rate
  angles[19]+=((wrapFit?.18:precision?.24:.07)*oppose-angles[19])*rate
  a.thumb[0].rotation.set(angles[16],k*angles[17],0)
  a.thumb[1].rotation.set(angles[18],0,0)
  a.thumb[2].rotation.set(angles[19],0,0)
  hand.updateWorldMatrix(true,true)
 }
 return function fingers(dt,fists,bow,lit,busy){
  if(busy||!p.alive||p.ragdoll||p.hp<=0||!p.bones){
   if(bound)for(const a of bound)if(a)a.init=true
   return
  }
  if(!bound||bound[0]?.hand!==p.bones.RightHand)bound=[bind(p.bones,'Right',1),bind(p.bones,'Left',-1)]
  const h=getObject(),m=getMeal()
  for(const a of bound)if(a)pose(a,dt,h,m,fists,bow,lit)
 }
}
