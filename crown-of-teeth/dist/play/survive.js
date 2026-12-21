import {waterCapacity} from './whitewake.js'
import {cairns} from './windmarks.js'
import {flying,onDivide} from './flightline.js'
import {ranges} from './divide.js'
import {arches} from './arches.js'
import {wilds} from './wilds.js'
import {westward} from './signal.js'
import {breeze,scent} from './fieldwind.js'
import {dress as fieldDress,startLore,award,lock,seals,learned,setForce} from './lore.js'
import {outside,springWater,district} from './frontier.js'
import {atSpring} from './spring.js'
import {HOUR,ROAST,CURE,alignClock} from './sundial.js'
import {cfg} from './tuning.js'
import {fitPalm} from './palms.js'
import {carrying} from './carry.js'
import {vessel as makeVessel,pouch as makePouch} from './vessel.js'
import {monitor} from './vitals.js'
import {bodyVolume,bodySound,playSound,initSound,soundScene,coastMix,tread,vibration} from './foley.js'
import {orbitArm} from './motion400/shoulder.js'
import {variant} from './choices.js'
import {equipmentDetail} from './examine.js'
import {reviewPanel,adjustAim} from './review-panel.js'
import {train,weight,approach as followSpeed} from './companions.js'
import {land as landPrey} from './struggle.js'
import {niche} from './range.js'
import {recover as healAnimal,snapshot,restoreWounds} from './wounds.js'
import {timings} from './frame-time.js'
import {tailHits,tailStep,caught} from './impact.js'
import {injury,fallen,trace,bodyHit,physique} from './anatomy.js'
import {releases} from './release.js'
import {hunter,engage,approach as rushMotion,contact as checkStrike} from './pursuit.js'
import {jaws,mouthContact} from './jaws.js'
import {brawling,keepRoom} from './brawling.js'
import {runs,showChart,runHint} from './chart.js'
import {sightDistance,track} from './interior.js'
import {mountedWork} from './mounted.js'
import {mountTouch} from './touch.js'
import {equipment,orders} from './belt.js'
import {choice,trial,startingKit,trip,trips} from './options.js'
import {forage,avoid,steerBody} from './roam.js'
import {dress} from './castaway.js'
import {spoor} from './spoor.js'
import {pile,gear as beltGoods,placePouches,leavePouch,recover} from './recovery.js'
import {hunting} from './hunting.js'
import {rapport,resumeFooting} from './rapport.js'
import {protection,outfit} from './kit.js'
import {clearTrunks,clearFallen} from './trunk-contact.js'
import {quarry} from './quarry.js'
import {workContact} from './tool-contact.js'
import {timber} from './timber.js'
const archivePass=new URLSearchParams(location.search).get('pass')
const legacySuffix=archivePass==='a'||archivePass==='b'?'-'+archivePass:''
import {loadBasalt} from './basalt.js'
const rexFactory=legacySuffix?null:await loadBasalt()
const [{flight},{wildlife}]=await Promise.all([import('./wings'+legacySuffix+'.js'),import('./fauna'+legacySuffix+'.js')])
import {jobs,platform} from './jobs.js'
import {handling,loose,dressTool} from './hands.js'
import {brand,hearth} from './fire.js'
import {camp} from './camp.js'
import * as T from 'three'
import {v,terrain,bank,river,cl,group,mesh,mat,beam,structure} from './island.js'

import {interfaceFor} from './journal.js'
const {hypot,abs,cos,sin,min,max,atan2,PI}=Math, KEY='field-four-'+location.search
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const yawTo=(a,b)=>atan2(b.x-a.x,b.z-a.z)
const lerpAngle=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
const sounds={}
let silent=false
function audio(name,gain=.25,loop=false){
 if(silent&&!loop)return
 if(loop!==true)return silent?undefined:playSound(name,gain,loop===false?120:loop)
 const s=sounds[name]??=new Audio('./sfx/'+name+'.mp3')
 s.volume=gain;s.loop=true
 s.play().catch(()=>{});return s
}
export function survive({fpHead,aimMove,thrustKey,reachWheel,gripHand,ik2,ikArm,fitShell,coast,p,input,logic,renderer,scene,camera,swap,bleed,updateBlood}){
 const {world,items,materials,trees,lighting,solids}=coast
 dress(p)
 fitPalm(p)

 // The opaque hair core already draws both faces. The translucent
 // flyaways can use a single pass, especially on software WebGL.
 p.model.traverse(o=>{if(o.isMesh&&/MH_Part_hair_soft/.test(o.name))o.material.forceSinglePass=true})
 const pos=p.pos,canvas=renderer.domElement
 soundScene({pos,camera,bank,river,terrain,solids,trees,track})
 const demo=new URLSearchParams(location.search).get('run')==='soar'
 const drill=['rex','spikes','club','hunt'].includes(trial)
 const kitTrial=trial==='shore'&&new URLSearchParams(location.search).get('run')==='workshop'
 const timberRide=trial==="ride"&&choice("ride")==="c"&&new URLSearchParams(location.search).get("run")==="timber"
 let stored
 try{stored=JSON.parse(localStorage.getItem(KEY))}catch{}
 if(demo||drill||timberRide||kitTrial||trial==='observe')stored=null
 let S=stored||{food:54,water:49,hp:100,age:9,bag:{wood:0,stone:0,frond:0,fruit:0,meat:0,roast:0,flint:0,hide:0},built:[],picked:{},stumps:{},kills:[],seen:[],tool:'hands',axe:false}
 alignClock(S)
 startLore(S,trial==='shore'&&!kitTrial&&!new URLSearchParams(location.search).has('run'),!!stored)
 let lastRegion=null,dayIndex=Math.floor((S.age-6)/24)
 if(!stored&&trial==='shore'){
  S.ecology=15
  const visit=new URLSearchParams(location.search).get('run')
  if(kitTrial){
   Object.assign(S,{food:100,water:100,torch:true,bow:true,spear:true,axe:true,pick:true,porter:true,eyes:true})
   Object.assign(S.bag,{arrow:16,stone:3,wood:4,frond:4})
  }
  if(visit==='dusk'||visit==='moon'){
   S.age=visit==='moon'?94:21;S.torch=true;S.lit=false
   Object.assign(S.bag,{stone:3,wood:2})
  }
 }
 if(!stored&&trial==='expedition'){
  S.run=['a','b','c'].indexOf(choice('route'))
  S.food=S.water=85
  if(S.run===1){S.pick=S.axe=true;S.bag.frond=1}
  if(S.run===2)Object.assign(S.bag,{fruit:5,hide:2,frond:3,wood:1})
 }
 if(!stored&&startingKit){
  S.food=S.water=100
  if(trial==='archery'){S.spear=S.pick=S.axe=S.bow=true;S.bag.arrow=48;S.bag.dart=18;S.tool='bow'}
  if(trial==='flight'){S.fed=true;S.rig=true}
 }
 if(demo)Object.assign(S,{hp:100,age:8.55,wingsuit:true,chute:true,spyglass:true,food:100,water:100,eyes:false,view:'wide'})
 coast.outcrops(S)
 const updateRange=ranges(world,coast.weak),updatePass=arches(world),updateTrees=wilds(coast),updateMarks=cairns(world,materials)
 placePouches(S,coast)
 const blockers=[...solids,...trees]
 const solidTool=workContact(blockers,items)
 const herd=wildlife(coast,S,rexFactory),tracks=spoor(world)
 const bag=S.bag;S.sips??=0
 S.axe??=true
 for(const name of ['seed','resin','arrow','dart','leather'])bag[name]??=0
 S.trust??={};S.reserves??={};S.rations??=0
 // Cutting and running carry farther through cover than a crouched approach.
 let noise=0
 const calm=()=>!pressed&&!input.keys.ShiftLeft&&!input.keys.ShiftRight
 S.parked??={}
 let companion=null,alarmAt=-20
 function grazer(){
  let found=null,range=Infinity
  for(const b of herd)if(b.hp>0&&b.root.visible){
   const d=dist(pos,b.root.position)
   const facing=cos(p.yaw-yawTo(pos,b.root.position))
   const score=d*.38+4*(1-facing)-(t-b.fedAt<16?2.4:0)
   if(d<=(b.big?10:7.7)&&facing>.43&&score<range){range=score;found=b}
  }
  return found
 }
 function bond(a){
   if(companion&&companion!==a){
    const old=companion,at=old.root.position
    S.parked[old.id]={day:S.friendDay,x:at.x,z:at.z,yaw:old.yaw,hp:old.hp}
    if(old.deck)old.deck.visible=false
    old.pack.visible=false;old.tension?.();old.order=null
    S.friendDay=null
   }
   companion=a;S.friend=a.id;S.follow=true;S.friendDay??=S.parked[a.id]?.day??Math.floor((S.age-6)/24)
   delete S.parked[a.id]
   if(a.pack){a.pack.visible=true;social.saddle(a);platform(a,S,materials);if(a.deck)a.deck.visible=true;return}
   if(a.def.family!=='duckbill'){a.pack=group(a.body);social.saddle(a);platform(a,S,materials);return}
   const rig=group(a.body,0,1.78,.143),hide=mat(0x643e1d,{map:materials.wood.map})
   for(let side of [-1,1]){
    mesh(rig,new T.BoxGeometry(.18,.31,.53),hide,side*.448,-.35,.02)
    beam(rig,materials.rope,v(0,.061,side*.14),v(.436,-.22,side*.14),.031)
    beam(rig,materials.rope,v(0,.061,side*.14),v(-.436,-.22,side*.14),.031)
   }
   a.pack=rig;social.saddle(a)
 }
 function releaseCompanion(){
  if(!companion)return
  if(companion.deck)companion.deck.visible=false
  if(companion.hp<=0){
   // A downed companion leaves its load with the survivor rather than
   // transferring it silently to a later animal in the same spawn slot.
   const {pack}=cargo.kit(companion)
   for(const k of Object.keys(pack.bag))cargo.move(companion,k,false,true)
  }
  companion.pack.visible=false;companion.tension?.();S.trust[companion.tag]=0
  S.friend=null;S.friendDay=null;companion=null;notice('Companion released');save()
 }
 function offer(){
  if(wings.near()){
   if(p.ragdoll||!calm()||place)return
   if(S.fed&&!S.rig)return openBook('rig')
   return wings.feed()
  }
  const a=grazer()
  if(!a)return notice('Face an animal nearby')
  if(a===companion){a.order=null;S.follow=!S.follow;notice(a.def.ref+(S.follow?' following':' waiting'));save();return}
  if(S.parked[a.id]){bond(a);notice(a.def.ref+' following');save();return}
  if(calm()&&!place&&!p.ragdoll)social.begin(a)
 }
 S.mobile??=[]
 const mobile=()=>companion?.big&&S.deck&&dist(pos,companion.root.position)<4
 let openedChest=null
 const selectedChest=()=>openedChest&&!openedChest.gone?openedChest:near?.kind==='chest'&&!near.gone?near:null
 const campAt=()=>selectedChest()|| (mobile()?{record:S.mobile}:built.find(o=>o.kind==='shelter'&&dist(o,pos)<2.57))
 const cargo=train(S)
 function carried(){
  return {load:weight(bag),limit:12+(S.porter?10:0)+(seals(S)>=1?3:0),assisted:false}
 }
 function livestock(){
  const bird=S.fed&&(wings.air||wings.near()&&!social.riding)
  const a=bird?null:companion
  if(!a&&!bird)return null
  const distance=bird?0:dist(pos,a.root.position)
  const near=bird||a===social.riding||distance<(a.big?5:3.85)
  const {pack,capacity,load}=cargo.kit(a)
  return {near,bird,pack,capacity,load,distance,name:bird?'Pteranodon':a.def.ref,
   command(order){
    if(!a)return
    if(order==='Come'||order==='Wait'){
     S.follow=order==='Come';a.following=S.follow;a.order=null
    }else if(['Passive','Guard','Aggressive'].includes(order))pack.stance=order
    if(!S.follow||pack.stance==='Passive')a.lash=null
    save()
   },
   move(k,put,all){
    if(!near)return
    cargo.move(a,k,put,all);save()
   }}
 }
 function removeGoods(k,all){
  if(beltGoods.includes(k)){
   if(!S[k])return 0
   if(k===S.tool||k==='torch'&&S.lit)equipFromBelt('hands')
   S[k]=false
   if(S.lastTool===k)S.lastTool=null
   if(S.previous===k)S.previous=null
   return 1
  }
  const n=all?bag[k]:Math.min(1,bag[k])
  if(n)bag[k]-=n
  return n
 }
 function transferCache(k,put,all){
  const camp=campAt();if(!camp)return
  const cache=camp.record[5]??={}
  if(put)cache[k]=(cache[k]||0)+removeGoods(k,all)
  else if(cache[k]){
   if(beltGoods.includes(k)){
    if(S[k]||S.cast?.[k])return
    S[k]=true;cache[k]--
   }else{
    const n=all?cache[k]:1
    bag[k]=(bag[k]||0)+n;cache[k]-=n
   }
  }
  save()
 }
 coast.spill=(o,contents)=>pile(S,o,contents,coast)
 function dropGoods(k,all){
  if(wings.air||social.riding||p.ragdoll)return 'Dismount or stand first'
  let q
  for(const a of [0,.62,-.62,1.3,-1.3,2,-2,Math.PI]){
   const f=v(Math.sin(p.yaw+a),0,Math.cos(p.yaw+a))
   const at=pos.clone().addScaledVector(f,.83)
   if(terrain(at.x,at.z)<.03||yard.intercept(pos,at)||blockers.some(b=>dist(b,at)<b.r+.19&&b.hp!==0))continue
   q=at;break
  }
  if(!q)return 'Move to clear ground first'
  const contents={}
  for(const id of k?[k]:Object.keys(bag)){
   const n=removeGoods(id,all)
   if(n)contents[id]=n
  }
  if(!Object.keys(contents).length)return 'Nothing to drop'
  const existing=items.find(o=>o.kind==='pouch'&&!o.gone&&dist(o,q)<.28&&S.pouches.includes(o.rec))
  if(existing){
   const bag=existing.rec.contents
   for(const [id,n] of Object.entries(contents))bag[id]=(bag[id]||0)+n
   save();return 'Added to the pouch at your feet'
  }
  const o=pile(S,q,contents,coast)
  o.root.position.y=pos.y+.77
  hands.free(o,false,v(0,-.2,0))
  save();return 'Dropped in a pouch at your feet'
 }
 function drinkRoof(){
  const c=campAt();if(!c)return
  if(!(c.record[6]>=1))return notice('The rain basin is empty')
  S.water=100;c.record[6]-=1;notice('Drank collected rainwater');save()
 }

 let playing=false,dead=false,book=false,place=null,ghost=null,valid=false,rotation=0,runTime=0,t=0,step=0,auto=0,attack=-1,pressed=false,hit=false,placePoint=v(),tip=v(),pitch=-.16,msg='',until=0,near=null,water=false,flash=0,muted=false
 const forward=()=>v(sin(p.yaw),0,cos(p.yaw))
 const notice=(s,secs=2.4)=>{msg=s;until=t+secs}
 function save(){
  if(demo||flightline.active()||dead||!playing||drill||timberRide||kitTrial||trial==='observe')return
  if(companion)S.partner=[companion.root.position.x,companion.root.position.z]
  S.hp=p.hp;S.x=wings.air?(S.perch?.[0]??3.4):pos.x;S.z=wings.air?(S.perch?.[1]??-13.4):pos.z;S.yaw=p.yaw
  S.injuries={};S.carcasses={}
  for(const a of herd){
   if(a.carcass&&!a.carcass.gone&&a.root.visible){
    const {x,z,servings}=a.carcass
    S.carcasses[a.id]={x,z,servings,tag:a.tag,ref:a.def.ref}
   }
   const record=snapshot(a)
   if(record&&a.root.visible)S.injuries[a.id]=record
   if(S.parked[a.id])S.parked[a.id].hp=a.hp
  }
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{notice('Storage unavailable · keep this tab open')}
 }
 const belt=equipment(S,equipFromBelt),dial=orders(livestock,notice,()=>openBook(true))
 let quick=null
 function quickDown(source){
  if(quick||belt.active||bow.aiming||pressed||hands.busy||wings.air||social.riding||place||book||dead)return
  if(source==='key'&&['axe','spear','pick'].includes(S.tool)){
   quick={source,timer:null}
   return
  }
  quick={source,timer:setTimeout(()=>{if(quick)belt.open()},185)}
 }
 function quickUp(source,commit=true){
  if(!quick||quick.source!==source)return
  clearTimeout(quick.timer);quick=null
  if(belt.active)return belt.close(commit)
  if(!commit||hands.busy||!playing||book||dead)return
  if(source==='stow')return stow()
  const other=S.tool==='hands'?S.lastTool:S.previous
  const draw=other&&S[other]&&S.tool!==other?other:['bow','spear','axe','pick'].find(k=>S[k]&&S.tool!==k)
  if(draw)tool(draw)
  else if(S.tool!=='hands')tool('hands')
  else notice('Craft a tool in the field pack')
 }
 if(S.eyes==null)S.eyes=choice('aim')==='b'
 const presets={close:[2.52,.48,.54,-.346,58],wide:[3.2,.55,.22,-.12,55],high:[2.5,.32,1,-.52,58]}
 const requested=new URLSearchParams(location.search).get('cam')
 if(!Object.hasOwn(presets,S.view))S.view=Object.hasOwn(presets,requested)?requested:choice('aim')==='c'?'wide':'close'
 const defaultFov=camera.fov
 let rideHeight=0,rideTrim=0,profileCam=trial==='passage'
 function equipFromBelt(id){
  if(id!=='hands')return tool(id)
  if(hands.held)hands.release(true)
  if(hands.busy)return notice('Finish eating or drinking first')
  if(fists.held)fists.put(true)
  fists.stop()
  S.lit=false
  tool('hands')
  save()
  notice('Unarmed')
 }
 function stow(){
  if(S.tool!=='hands'||S.lit||fists.held||fists.open)return equipFromBelt('hands')
  const next=S.lastTool||['axe','spear','pick','bow'].find(k=>S[k])
  if(!next)return notice('No tools on your belt')
  tool(S.tool==='hands'?next:'hands')
 }
 function tool(id){
  if(S.cast?.[id]){
   const [x,,z]=S.cast[id].at
   return notice('Dropped '+id+' · '+Math.round(dist(pos,{x,z}))+' m away')
  }
  if(id!=='hands'&&!S[id])return notice('Bind a '+id+' in your pack first')
  bow.cancel()
  if(hands.busy||S.tool===id&&playing)return
  if(releasing||p.throwHold||p.releaseHeld){releasing=null;cast.cancel()}
  if(id==='spear'&&!S.spear)return notice('Bind a spear in the pack first')
  if(id==='pick'&&!S.pick)return notice('Craft a pick in the pack first')
  attack=-1;hit=false;pressed=false;if(id!=='hands'){
   S.lit=false
   if(S.tool!=='hands'&&S.tool!==id)S.previous=S.tool
   else if(S.tool==='hands'&&S.lastTool&&S.lastTool!==id)S.previous=S.lastTool
   S.lastTool=id
  }else if(S.tool!=='hands')S.lastTool=S.tool
  fists.stop();input.rmb=input.lmb=input.stab=false;S.tool=id;swap(id==='spear'?'spear':'axe')
  dressTool(p.sword,id,materials)
  save()
 }
 const costs={torch:{wood:1,frond:2},axe:{wood:1,stone:1,frond:1},cup:{wood:1,frond:1},weave:{frond:3},bow:{wood:2,frond:2},arrow:{wood:1,stone:1},resin:{seed:2,fruit:1},dart:{resin:1,arrow:3},saddle:{hide:2,frond:3,wood:1},scute:{hide:2,flint:3,frond:2},spear:{wood:2,stone:1,frond:1},pick:{wood:2,stone:3,frond:1},fire:{stone:3,wood:2},shelter:{wood:6,frond:4},vest:{hide:2,frond:2},edge:{flint:2,frond:1},fence:{wood:3},bandage:{frond:2,hide:1},skin:{hide:2,frond:1},rig:{hide:2,frond:3},deck:{wood:8,hide:2,frond:3},awning:{wood:3,frond:5}}
 // A fire can roast food and smoke a hide at the same time. Its record
 // holds the completion hour, so leaving the camp or sleeping is safe.
 Object.assign(costs,{
   spyglass:{flint:2,wood:2,leather:1},chute:{hide:2,frond:8,leather:3},wingsuit:{leather:4,frond:6,flint:2},
   gate:{wood:6,frond:3},hurdle:{wood:1,frond:2},drying:{wood:3,frond:3},still:{wood:2,hide:1,frond:4},
   chest:{wood:4,frond:2},foundation:{wood:4,frond:1},wattle:{wood:1,frond:2},
   doorway:{wood:2,frond:1},stockade:{wood:4,frond:2},loophole:{wood:3,frond:1},palmroof:{wood:2,frond:4},
   cure:{hide:1,wood:1,frond:1},porter:{leather:2,frond:3},
   bridle:{leather:2,flint:2,frond:2},points:{wood:1,flint:1,frond:1}
 })
 const fireAt=()=>built.find(o=>o.kind==='fire'&&dist(o,pos)<2.1&&!o.record[8])
 function requires(k){
  const gated=lock(S,k)
  if(gated&&!gated.id)return 'Travel · Reach level '+gated.level
  if(k==='wingsuit'&&!S.chute)return 'Make a parachute first'
  if(gated)return 'Skills · '+gated.name+' · level '+gated.level
  if(['wattle','doorway','palmroof','stockade','loophole'].includes(k)&&!built.some(o=>o.kind==='foundation'))return 'Raise a timber frame first'
  if(S.cast?.[k])return 'Recover your thrown '+k
  if(k==='scute'&&!S.vest)return 'Make a hide jerkin first'
  if(k==='saddle'&&(!social.rideable(companion)||dist(pos,companion.root.position)>=4))return 'Stand beside a trained mount'
  if(k==='bridle'&&!S.saddle)return 'Fit a riding saddle first'
  if(k==='awning'&&!S.deck)return 'Fit a back platform first'
  if(k==='rig'&&!S.fed)return 'Feed Pteranodon one roast first'
  if(['deck','awning'].includes(k)&&(!companion?.big||dist(pos,companion.root.position)>=4))return 'Approach your trained sauropod'
  if(k==='cure'&&!fireAt())return 'Stand beside a fire with an empty rack'
  if(k==='points'&&!S.edge)return 'Make a flint edge for knapping'
  if(k==='bandage'&&p.hp>=100)return 'Already at full health'
  return ''
 }
 const freePlan=k=>kitTrial&&(lodgePieces.includes(k)||yardPieces.includes(k))
 const can=k=>!requires(k)&&(freePlan(k)||Object.entries(costs[k]).every(([id,n])=>bag[id]>=n))
 function pay(k){if(freePlan(k))return;for(let [id,n] of Object.entries(costs[k]))bag[id]-=n}
 const fireLamp=new T.PointLight(0xffaa57,0,11);world.add(fireLamp)
 const built=[]
 const wings=flight({coast,p,S,input,cargo,blockers,built,notice,save,ikArm,ik2,herd,friend:()=>companion,
  harm(a,pt,damage){
   if(!a||a===companion||S.parked[a.id]||a.hp<=0)return
   injury(a,bodyHit(a,pt.clone().add(v(0,2,0)),pt),'bite',damage,items,bleed);audio('hitLeather-0',.32)
   notice(a.def.ref+(a.hp<=0?' down':' · '+Math.ceil(damage)+' damage'))
  }
 })
 const carry=carrying(p,S,input)
 const cast=releases({aimPitch:()=>pitch,p,S,items,world,herd,materials,blockers,built,friend:()=>companion,bleed,notice,audio,tool,save,forward})
 const splitStone=quarry({items,S,world,materials,save,chips,notice,audio})
 const hands=handling({audio,impact:cast.impact,p,S,gripHand,solids:blockers,built,save,pickup,notice})
 const teeth=jaws({items,herd,S,notice,audio,bleed,blockers,built})
 const fists=brawling({aimPitch:()=>pitch,p,S,hands,gripHand,herd,items,bleed,audio,notice,friend:()=>companion,forward,blockers,built})
 const brandish=brand({world,S,p,forward,gripHand,blockers,built,herd,items,bleed,audio,notice,friend:()=>companion})
 const lamp=brandish.lamp
 const walkTick=westward(S,p,world,save,notice,audio)
 const handLight=()=>playing&&S.torch&&S.lit&&!p.ragdoll&&p.hp>0&&!social.riding&&!social.perch&&!wings.air&&!hands.busy&&!fists.open&&!fists.held&&!social.feeding&&!wings.feeding&&S.tool==='hands'&&!place
 const social=rapport({ik2,gripHand,work:(a,alt)=>strikeMount(a,alt),world,p,S,notice,forward,ikArm,save,herd,input,materials,blockers,built,accept:a=>{
  award(S,'bond',a.def.ref);bond(a);if(a.deck)a.deck.visible=true;notice(a.def.ref+' joined · '+(niche[a.def.mark]||jobs[a.def.family]),4);save()
 }})
 const bow=hunting({p,S,world,herd,materials,blockers,built,forward,friend:()=>companion,notice,items,save,audio,bleed,gripHand})
 // Cache a separate, unstrung pose for slung equipment. Never parent the
 // active physical weapon to the player's spine.
 const stowed=new Map()
 function sling(){
  const item=!flightline.active()&&!flightline.glass&&S.tool==='hands'&&S.lastTool&&S[S.lastTool]&&playing&&!S.eyes&&!p.ragdoll?S.lastTool:null
  for(const [id,m] of stowed)m.visible=id===item
  if(!item)return
  if(!stowed.has(item)){
   const o=group(world)
   if(item==='bow'){
    const arc=bow.backBow();o.add(arc);arc.position.set(.09,0,0);arc.rotation.set(0,-PI/2,0)
   }else{
    dressTool({mesh:o,len:item==='spear'?1.26:.61},item,materials)
    for(const c of o.children){c.visible=true;c.position.y=item==='spear'?-.48:-.13}
   }
   for(const y of [-.11,.09])beam(o,materials.rope,v(-.064,y,.08),v(.067,y,.08),.016)
   stowed.set(item,o)
  }
  const o=stowed.get(item)
  p.bones.Spine2.getWorldPosition(o.position)
  o.position.addScaledVector(forward(),-.224)
  o.position.y-=.107
  o.rotation.set(.025,p.yaw,-.665,'YXZ')
 }
 const vessel=()=>makeVessel(world,materials,!!S.skin)
 const samples=kitTrial?{cup:makeVessel(world,materials),waterskin:makeVessel(world,materials,true),pouch:makePouch(world,materials)}:{}
 for(const o of Object.values(samples))o.visible=false
 function sip(){
  if(!S.skin&&!S.cup)return notice('Bind a water cup in your pack')
  const cap=waterCapacity(S)
  if(water){
   if(S.sips===cap)return notice('Already full · E to drink')
   hands.consume(vessel(),()=>{S.sips=cap;notice(S.skin?'Waterskin filled · '+cap+' drinks':'Cup filled · 1 drink');save()},'fill')
  }else if(S.sips){
   if(S.water>98)return notice('Already hydrated')
   hands.consume(vessel(),()=>{S.water=min(100,S.water+46);S.sips--;notice(S.skin?'Waterskin · '+S.sips+' left':'Cup empty');save()},'sip')
  }else notice('Fill your vessel at the stream')
 }
 const yard=camp(coast,S,built,herd)
 let why='',plannedYaw=0
 function build(record){
  const o=yard.assemble(record),center=o.root,k=o.kind
  if(k==='shelter'){
   const compact=record[0]==='palmroof',cx=compact?.707:.85,bx=compact?-.804:-1.19
   mesh(center,new T.BoxGeometry(.77,.37,.37),materials.wood,cx,.12,.65)
   for(let x of [cx-.26,cx+.26])mesh(center,new T.BoxGeometry(.056,.398,.42),materials.rope,x,.13,.65)
   mesh(center,new T.CylinderGeometry(.26,.195,.39,14),materials.wood,bx,.07,.64)
   o.basin=mesh(center,new T.CylinderGeometry(.244,.234,.015,14),mat(0x376c75,{roughness:.2}),bx,.273,.64)
   o.basin.visible=record[6]>=1
  }
  if(k==='fire'){
   o.spit=group(center)
   for(const x of [-.48,.48])beam(o.spit,materials.wood,v(x,0,0),v(x,.84,0),.034)
   beam(o.spit,materials.wood,v(-.6,.79,0),v(.6,.79,0),.021)
   o.roast=mesh(o.spit,new T.IcosahedronGeometry(.17,1),mat(0xbf5d45),0,.79,0)
   o.roast.scale.set(1.36,.83,.91);o.roast.visible=!!record[7]
   o.rack=group(center,0,0,-.44)
   for(const x of [-.38,.38])beam(o.rack,materials.wood,v(x,0,-.03),v(x,.98,0),.024)
   beam(o.rack,materials.wood,v(-.43,.93,0),v(.43,.93,0),.022)
   const skin=new T.PlaneGeometry(.63,.69,12,12),points=skin.attributes.position
   for(let i=0;i<points.count;i++){
    const x=points.getX(i),y=points.getY(i)
    points.setXYZ(i,x*(.92+.11*cos(y*18)+.05*sin(i*1.6)),y+.015*sin(x*48),.023*sin(x*29+y*6)-y*.085)
   }
   skin.computeVertexNormals()
   o.leather=mesh(o.rack,skin,mat(0x99532b,{side:T.DoubleSide,roughness:.89,map:materials.wood.map}),0,.565,0)
   o.leather.visible=!!record[8]
   o.flame=hearth(center)
  }
 }
 const lodgePieces=['foundation','wattle','doorway','loophole','stockade','palmroof','fence']
 const yardPieces=['fence','hurdle','gate','drying','still','chest','foundation']
 let blueprints=lodgePieces
 let buildReach=2,part=null,salvaging=null,salvageTime=0
 const partNames={gate:'Corral gate',hurdle:'Pole hurdle',still:'Water collector',drying:'Drying rack',chest:'Storage chest',foundation:'Timber frame',wattle:'Wattle',doorway:'Door',stockade:'Log wall',loophole:'Window',palmroof:'Palm roof',shelter:'Shelter',fence:'Fence'}
 function buildTarget(){
  return !place&&!p.ragdoll&&!hands.busy&&!fists.held&&!social.riding&&!social.perch&&!wings.air?yard.target(pos,p.yaw,pitch):null
 }
 function recycle(dt){
  part=buildTarget()
  if(!salvaging)return
  if(part!==salvaging||!input.keys.KeyK||pressed||bow.aiming){salvaging=null;return}
  if((salvageTime+=dt)<1.15)return
  salvaging=null
  const k=part.record[0],issue=yard.dismantle(part)
  if(issue)return notice(issue)
  const recovered=[]
  if(!freePlan(k))for(const [id,n] of Object.entries(costs[k])){
   const refund=Math.floor(n*.6)
   if(refund){bag[id]+=refund;recovered.push(refund+(id==='frond'?' fibre':' '+id))}
  }
  audio('crush-2',.2)
  notice('Dismantled '+partNames[k]+(recovered.length?' · Recovered '+recovered.join(' and '):''))
  part=null;scan();save()
 }
 function workLabel(){
  if(!salvaging&&['still','drying'].includes(near?.kind))return ''
  if(near?.kind==='doorway'&&!place&&!social.riding&&!wings.air&&!salvaging)
   return 'E  '+(near.record[9]===0?'Open door':'Close door')+(part===near?'   ·   Hold K to dismantle':'')
  if(!part||place||part.gone||social.riding||wings.air)return ''
  if(salvaging)return 'Dismantling '+partNames[part.record[0]]+' · '+Math.floor(100*salvageTime/1.15)+'%'
  if(part===near&&part.kind==='chest')return 'Hold K to dismantle'
  const d=part.leaf?'E  '+(part.record[9]===0?'Open door':'Close door'):partNames[part.record[0]]
  return (part===near&&part.leaf?d:partNames[part.record[0]])+'   ·   Hold K to dismantle'
 }
 function placeUpdate(){
  plannedYaw=p.yaw+rotation
  placePoint.copy(pos).addScaledVector(forward(),buildReach)
  const {b,y,reason}=yard.check(place,placePoint.x,placePoint.z,plannedYaw,pos,Math.round(rotation*4/PI))
  plannedYaw=b.a
  why=reason;valid=!why
  placePoint.set(b.x,y,b.z);ghost.position.copy(placePoint);ghost.rotation.y=plannedYaw
  ghost.userData.preview.color.setHex(valid?0xa5fec7:0xff6246)
 }
 function endPlace(){
  if(ghost){ghost.removeFromParent();ghost.userData.preview.dispose()}
  ghost=null;place=null
 }
 let newSite=kitTrial&&location.hash==='#build'
 const firstFooting=()=>{
  // Only for the free workshop's first frame. Never alter the terrain or
  // steer the view on subsequent placement attempts.
  for(const d of [1.98,2.44,2.96,3.45,3.68]){
   for(let i=0;i<60;i++){
    const a=p.yaw+.105*i*(i%2?1:-1)
    if(yard.check('foundation',pos.x+sin(a)*d,pos.z+cos(a)*d,a,pos).reason)continue
    return {yaw:a,reach:d}
   }
  }
 }
 function craft(k){
  if(!can(k)||S[k])return
  audio('craft',.19,{recipe:k})
  if(yard.modular(k)||yardPieces.includes(k)||['chest','fire','shelter','fence'].includes(k)){
   endPlace();blueprints=yardPieces.includes(k)&&!lodgePieces.includes(k)?yardPieces:lodgePieces;place=k;rotation=0;buildReach=k==='shelter'?3:1.98;ghost=yard.preview(k)
   if(newSite&&k==='foundation'){
    const site=firstFooting()
    if(site){p.yaw=site.yaw;buildReach=site.reach}
   }
   newSite=false
   closeBook();placeUpdate();return
  }
  pay(k);award(S,'craft',k)
  if(k==='cure'){
   const fire=fireAt()
   fire.record[8]=S.age+CURE;fire.leather.visible=true
   notice('Hide smoking · return to the fire in 20 seconds',4)
   save();closeBook();return
  }
  if(k==='torch'){S.lit=true;tool('hands')}
  if(k==='points'){const yieldCount=seals(S)>=2?4:3;bag.arrow+=yieldCount;S.glass=(S.glass||0)+yieldCount;S.sleepAmmo=false}
  else if(['arrow','resin','dart'].includes(k)){bag[k]+=k==='resin'?1:3;if(k!=='resin')S.sleepAmmo=k==='dart'}
  else if(k==='bandage'){p.hp=min(100,p.hp+38)}
  else S[k]=true
  if(['axe','spear','pick','bow'].includes(k))tool(k)
  if((k==='saddle'||k==='bridle')&&companion)social.saddle(companion)
  if(['vest','weave','scute'].includes(k))wear()
  if(k==='deck'||k==='awning')platform(companion,S,materials)
  save();openBook()
 }
 function wear(){outfit(p,S,fitShell,materials)}
 function logSite(o,ready=false){
  const a=S.stumps[o.id]
  if(o.body){coast.unStatic(o.body);o.body=null}
  o.hp=0
  if(a.done){o.root.visible=false;return}
  o.dir=a.dir;o.kind='falling'
 }
 const {down,hitTree,crosscut,ram,shoulder,advance}=timber({trees,p,riding:()=>social.riding,world,items,materials,S,save,notice,audio,chips,logSite})
 const strikeMount=mountedWork({items,herd,materials,S,notice,audio,bleed,chips,chipFlint,ram,save,blockers,built,yard})
 function pickup(o){
  const n=o.kind
  if(n==='tool')return cast.recover(o)
  if(n==='shaft'){bow.retrieve(o);save();return}
  if(n!=='pouch'&&n!=='flint')award(S,'gather',n)
  const discovery=Object.values(trips).find(t=>t.kind===n)
  if(discovery){
   o.gone=true;o.root.visible=false;S.picked[o.id]=999999
   if(n==='shell'){S.cup=true}
   else {S.bag.arrow+=6;S[n]=(S[n]||0)+6}
   notice(discovery.reward,4)
  }else if(n==='pouch'){notice(recover(S,o)?'Recovered your supplies':'Duplicate equipment left in pouch')}else if(n==='frond'&&o.stump){o.stump.crown=true;o.gone=true;o.root.visible=false;bag.frond+=6;notice('Palm thatch · six fronds')}else if(n==='log'){
   let a=S.stumps[o.trunk.id];a[o.i]=true;o.gone=true;o.root.visible=false;bag.wood+=3;if(!a.joints)bag.frond+=2
   if(a[0]&&a[1]&&a[2]){a.done=true;o.trunk.root.visible=false}
   notice('Timber +3')
  }else if(n==='flint'){
   o.root.removeFromParent();o.root.geometry.dispose();o.gone=true;bag.flint++;notice('Flint +1')
  }else{
   o.root.visible=false;o.gone=true;if(o.id!=null)S.picked[o.id]=Math.floor(S.age/24)+1
   bag[n]+=2;notice(n==='seed'?'Dusk pods +2':n==='frond'?'Palm fibre +2':n==='stone'?'Stone +2':n==='fruit'?'Palm fruit +2':'Wood +2 · driftwood sticks')
  }
  save()
 }
 function eat(){
  const k=bag.roast?'roast':bag.fruit?'fruit':null
  if(!k){notice(bag.meat?'Cook the meat at a fire':'Find orange fruit under palms');return}
  const portion=mesh(world,new T.IcosahedronGeometry(.064,2),mat(k==='fruit'?0xc35616:0x83371b))
  portion.scale.set(1,k==='fruit'?1.25:.75,k==='fruit'?.95:1.6)
  hands.consume(portion,()=>{
  bag[k]--;S.food=min(100,S.food+(k==='fruit'?19:48));S.water=min(100,S.water+(k==='fruit'?9:0));p.hp=min(100,p.hp+(k==='fruit'?2:14));notice(k==='fruit'?'Ate palm fruit':'Ate roasted meat');save()
  })
 }
 function use(){
  if(place){
   placeUpdate();if(!valid)return notice(why)
   if(!can(place))return notice(requires(place)||'Gather the remaining supplies')
   const {x,z}=placePoint,params=[place,x,z,plannedYaw]
   if(place==='gate'||place==='doorway'||place==='shelter')params[9]=0
   pay(place);build(params);S.built.push(params);award(S,'build',place);audio('craft',.2,{recipe:place})
   notice(({gate:'Corral gate · E to swing both leaves',hurdle:'Fence extended',drying:'Rack raised · E to stretch a hide',still:'Collector set · rain and dawn dew fill the bowl',chest:'Chest placed · E to open',foundation:'Frame raised · fit walls or a roof in Build',wattle:'Wattle wall fitted',doorway:'Door hung · Face it and press E',stockade:'Log wall fitted',loophole:'Window fitted',palmroof:'Roof tied · rest, stash supplies or collect rain',shelter:'Shelter raised · rest here at dusk'})[place]||'Built '+place)
   if((input.keys.ShiftLeft||input.keys.ShiftRight)&&can(place)){
    if(['wattle','stockade','loophole','doorway'].includes(place))rotation=0
    placeUpdate()
   }else endPlace()
   save();return
  }
  if(mobile()&&S.awning&&!loose(near))near={kind:'shelter'}
  if(!near)return notice('Move closer to a resource')
  const o=near,k=o.kind
  if(k==='drying'||k==='still'){
   const note=yard.work(o,S.bag)
   if(note){audio('craft',.15);notice(note);save()}
   return
  }
  if(o.joins?.length)return notice('Chop across the trunk at each third')
  if(loose(o)){pressed=false;hit=true;attack=-1;hands.start(o);return}
  if(k==='chest'){
   if(!openedChest){openedChest=o;o.open=true;audio('craft',.13)}
   return
  }
  if(k==='doorway'){
   if(!yard.toggle(o,pos))return notice('Clear the doorway first')
   audio('craft',.11,{recipe:'doorway'});save();return
  }
  if(k==='basalt')return notice('Strike the dark seam with a stone pick')
  if(k==='water')return hands.consume(null,()=>{S.water=100;notice('Drank fresh water');save()},'stream')
  if(k==='shelter'){
   if(S.age%24>6&&S.age%24<17)return notice('Rest between dusk and sunrise')
   if(S.food<15||S.water<16)return notice('Eat and drink before bed')
   if(herd.some(b=>b.pred&&b!==companion&&b.root.visible&&b.hp>0&&dist(b.root.position,pos)<8))return notice('A hunter is too close')
   if(o.record?.[10])S.restAt=o.record[10]
   S.age=Math.ceil((S.age-6)/24)*24+6.15;S.food-=12;S.water-=14;p.hp=min(100,p.hp+28);notice(o.record?.[10]?'Morning · this camp is now home':'Morning · rested until sunrise')
  }else if(k==='fire'){
   if(o.record[8]&&S.age>=o.record[8]){
    o.record[8]=0;o.leather.visible=false;bag.leather+=2;award(S,'cook','hide');notice('Smoked leather +2 · pack straps or a bridle')
   }else if(o.record[7]){
    if(S.age<o.record[7])return notice('Still roasting')
    o.record[7]=0;o.roast.visible=false;bag.roast++;award(S,'cook','roast');notice('Roast +1  ·  H to eat')
   }else{
    if(!bag.meat||!bag.wood)return notice(o.record[8]?'Still smoking · '+Math.ceil((o.record[8]-S.age)*HOUR)+' s':'Roast meat with wood · smoke hide in Camp recipes')
    bag.meat--;bag.wood--;o.record[7]=S.age+ROAST;o.roast.visible=true;notice('Roasting  ·  return in ten seconds')
   }
  }else if(k==='carcass')return notice('Use the axe · draw it across the hide')
  else if(['palm','vein'].includes(k))notice('Hold left mouse · lift, then drag down')
  save()
 }
 function scan(){
  const previous=near;near=null;let best=Infinity
  for(let o of items){
   const d=dist(o,pos)
   if(o.inHand||o.bound||o.kind==='shaft'&&o.root.position.y>pos.y+1.86)continue
   if(o.gone||d>(o.kind==='shelter'?2.45:o.kind==='palm'?1.77:o.kind==='basalt'?o.r+1.43:1.93)||['falling','felled','fence','hurdle','gate','foundation','wattle','doorway','loophole','stockade'].includes(o.kind))continue
   const view=cos(yawTo(pos,o)-p.yaw)
   let s=d-(d<.53?.15:.59)*view+(o.kind==='palm'?.35:o.kind==='pouch'?-.75:o.kind==='tool'?-.8:o.kind==='shaft'?-.62:0)
   if(previous===o)s-=.07
   if(s<best){best=s;near=o}
  }
  water=springWater(pos.x,pos.z)||atSpring(pos)||abs(pos.x-river(pos.z))<2.5&&pos.z>-17&&pos.z<27
  if(near?.kind==='chest'&&cos(yawTo(pos,near)-p.yaw)<.45)near=null
  if(water&&(!near||best>.86))near={kind:'water',spring:atSpring(pos)}
  // Keep the closer ground target when looking down past a chest.
  const onGround=near&&loose(near)&&dist(near,pos)<1.12&&pitch<-.25
  if(built.length&&!place&&!onGround){
   let score=.7
   for(const c of built)if(c.kind==='chest'&&!c.gone&&dist(c,pos)<1.86){
    const aim=cos(yawTo(pos,c)-p.yaw)-.11*dist(pos,c)
    if(aim>score){near=c;score=aim}
   }
   const door=yard.doorAt(pos,p.yaw,pitch)
   if(door&&(near?.kind!=='chest'||pitch>-.38))near=door
  }
 }
 // Mouse displacement moves the guard. Only deliberate motion starts
 // a cutting stroke. A held button has no repeating attack cycle.
 let travel=0,stroke=0,sideTravel=0,armed=true,sideSign=0,lastCutSide=0
 const edge=v()
 function blade(sw,out){
  return out.copy(sw.T).addScaledVector(sw.axis,sw.len*(S.tool==='pick'?-.224:-.129))
   .addScaledVector(sw.edge,S.tool==='pick'?.201:.134)
 }
 let lateral=false,work=0,wind=0,returnWindow=0
 function strike(across=false){
  if(!armed||p.stamina<6||place||p.ragdoll)return
  if(attack>=0&&attack<.18){
   // A definite reversal can start while the previous cut recovers.
   // Preserve only its remaining travel time, never repeat a held input.
   if(S.tool==='axe'&&across&&lastCutSide===-sideSign&&attack>=.08)returnWindow=.105
   return
  }
  returnWindow=0
  armed=false;attack=0;hit=false;tip.copy(p.sword.T);blade(p.sword,edge)
  lastCutSide=across?sideSign:0;lateral=across;work=wind;wind=0
  if(!across&&S.tool==='axe'){
   // Transfer weight into a low cut only when the downswing is aimed
   // along a grounded trunk. The hand still has to bring the edge through.
   const f=forward(),reach=pos.clone().addScaledVector(f,1.14)
   for(const o of items)if(o.kind==='log'&&!o.gone&&o.joins?.some(j=>dist(reach,j.pt)<.69)){
    p.crouchK=.97;break
   }
  }
  p.useStamina(S.tool==='spear'?4:(S.tool==='axe'?[5,4,4,8]:[5,7,5,4])[variant(S.tool==='axe'?'chop':'mine')])
  audio('swingCleaver-'+(Math.random()*5|0),.15)
 }
 function guide(dx,dy){
  const axe=S.tool==='axe',q=p.ctrl,from=q.y
  if(axe){
   solidTool.stroke(dx,dy)
   // Pass overflow to the same hand box used by Bloodmoor. Retain some
   // turn authority inside it too, including when the edge is committed.
   const before=p.pitch
   const startX=q.x
   aimMove(dx,dy)
   // Assist inside the hand box only. Overflow already rotates the
   // player at Bloodmoor speed. Adding both made long turns jump.
   p.yaw-=(q.x-startX)*(.00069/.0021)
   pitch=max(-1.36,min(1.553,pitch+p.pitch-before))
   p.pitch=pitch*.54
  }else{
   const [side,lift,camber]=[[1,1,0],[.73,1.28,0],[1.18,.88,-.43],[1.21,.8,.18]][variant('mine')]
   q.x=max(-.5,min(.5,q.x+(dx*side+dy*camber)*.00285))
   q.y=max(-.46,min(.55,q.y-dy*.0034*lift))
  }
  if(dy<0){
   wind=cl(wind-dy/138);travel+=Math.max(0,q.y-from);stroke=0
   if(travel>.19&&q.y>.115){armed=true;travel=0}
  }
  if(dy>0){stroke+=Math.max(0,from-q.y);travel=0}
  const sign=Math.sign(dx)
  if(sign&&sign!==sideSign){sideSign=sign;sideTravel=0}
  sideTravel+=abs(dx)*.0034
  if(axe&&lastCutSide&&sign===-lastCutSide&&sideTravel>.235&&abs(dx)>abs(dy))armed=true
  if(stroke>.084||sideTravel>.235&&abs(dx)>abs(dy)){
   strike(stroke<=.084);sideTravel=0;stroke=0
  }
 }
 function drive(dt){
  // The inherited arena also writes guard angles from cursor coordinates
  // after pointer lock changes. Only relative strokes drive this controller.
  input.locked=true;input.mx=input.my=null
  // The survival release uses arena momentum and owns retrieval.

  const q=p.ctrl,spear=S.tool==='spear'
  input.lmb=pressed
  if(spear){
   // The inherited playerInput owns extension, guard return and edge turning.
   if(attack>=0)attack+=dt
   return
  }
  input.stab=false
  if(attack>=0)attack+=dt
  if(returnWindow>0){
   if(!pressed||S.tool!=='axe'||sideSign!==-lastCutSide||travel>.05)returnWindow=0
   else if(attack>=.18){returnWindow=0;strike(true)}
   else returnWindow-=dt
  }
  if(!pressed&&(!spear&&attack>=0&&attack<.12&&!hit)){
   // Carry the last deliberate mouse stroke through release for the
   // inertia of the tool. A click without displacement cannot swing.
   q.z=.49
  }else if(!pressed){
   q.x+=(.11-q.x)*dt*6;q.y+=(.045-q.y)*dt*6
   if(!spear)q.z=.43
  }else{
   q.z=.49
   // Keep the haft under control during a vertical cut. Sideways
   // strokes are free to travel across the guard.
   if(S.tool!=='axe'&&!lateral&&attack>=0&&attack<.29)q.x+=(.025-q.x)*Math.min(1,dt*5)
  }
 }
 const fragments=[],chipG=new T.OctahedronGeometry(.043),flake=new T.TetrahedronGeometry(.045)
 const sliver=new T.ConeGeometry(.019,.158,5)
 function chips(pt,m){
  const rock=m===materials.rock,style=variant(rock?'mine':'chop')
  const count=(rock?[8,15,7,10]:[9,15,12,17])[style]
  const f=forward(),side=v(f.z,0,-f.x)
  for(let i=0;i<count;i++){
   const b=mesh(world,rock?i%2?flake:chipG:sliver,m)
   b.position.copy(pt);b.castShadow=false
   const size=.28+.64*Math.random()
   b.scale.set(size,size*(rock?.33+Math.random()*.61:1.55),size*(.32+.44*Math.random()))
   const lateral=(style===2?1.12:.17)+(Math.random()-.5)*3
   const u=v(0,.63+Math.random()*(style===1?3.5:2.1),0).addScaledVector(side,lateral).addScaledVector(f,-.21-Math.random()*1.1)
   fragments.push({b,u,age:0,turn:5+Math.random()*18,rest:terrain(pt.x,pt.z)+.012})
  }
 }
 function chipFlint(x,z,source){
    const shard=mesh(world,new T.OctahedronGeometry(.143),materials.rock,x,terrain(x,z)+.075,z)
    shard.scale.set(1,.6,1.5);items.push({kind:'flint',x,z,root:shard,source})
 }
 function contact(dt){
  let sw=p.sword
  if(!sw||S.tool==='hands'||S.tool==='bow')return
  const old=tip.clone(),before=edge.clone();tip.copy(sw.T);blade(sw,edge)
  const spear=S.tool==='spear',brace=spear&&input.stab&&p.ctrl.z>.61
  if(hit||attack<0||attack>.49&&!brace||p.ragdoll||hands.busy||social.feeding)return
  const line=new T.Line3(old,tip),f=forward()
  const impact=sw.workHit
  const speed=min(12,max(old.distanceTo(tip)/dt,impact?.speed||0))
  const pierce=spear&&p.ctrl.z>.455&&tip.clone().sub(old).normalize().dot(sw.axis)>.42
  const setPoint=brace&&(attack>.49||!pierce||speed<.76)
  if(spear){
   if(!setPoint&&(speed<(pierce?.76:2.1)||!pierce&&!lateral))return
  }else{
   // Measure the head, not mouse events. No attack from raising the tool
   // or from the very first low-speed change of direction.
   const descent=(old.y-tip.y)/dt
   const chopping=S.tool==='axe'&&['palm','log'].includes(impact?.o.kind)&&impact.speed>1.05
   if(!chopping&&(speed<2.08||!(impact?.speed>1.78)&&(!lateral?descent<1.38:Math.hypot(old.x-tip.x,old.z-tip.z)/dt<1.93)))return
  }
  const sweep=new T.Line3(before,edge),bit=new T.Line3(tip.clone().addScaledVector(sw.axis,-.15),edge)
  const closest=pt=>{
   const n=line.closestPointToPoint(pt,true,v())
   if(!spear)for(const h of [sweep,bit]){
    const a=h.closestPointToPoint(pt,true,v())
    if(a.distanceToSquared(pt)<n.distanceToSquared(pt))n.copy(a)
   }
   return n
  }
  if(S.tool==='axe'&&impact?.o.kind==='log'&&crosscut(sweep,speed,pos,impact)){hit=true;return}
  if(S.tool==='axe'||S.tool==='pick')for(const o of items){
   if(o.kind!=='carcass'||o.gone||dist(o,pos)>1.88||dist(o,tip)>.99)continue
   hit=true;o.cuts=(o.cuts||0)+1;audio('hitLeather-0',.33)
   if(o.cuts<2)return notice('Cut again to separate the hide')
   const cut=S.tool==='pick',yieldBonus=S.edge?2:0
   const meat=cut?5+yieldBonus:3,hide=cut?1:3+yieldBonus+(learned(S,'quarter')?2:0)
   for(const part of o.animal.parts||[])part.node.removeFromParent()
   bag.meat+=meat;bag.hide+=hide;o.animal.root.visible=false;o.gone=true;S.kills.push(o.animal.tag);const bonus=fieldDress(S,o.animal.def.ref)
   notice('Meat +'+meat+'  ·  Hide +'+(hide+bonus)+(bonus?'  ·  Hunt mark earned':''));save();return
  }
  if(!spear)for(const o of built){
   if(!o.contacts.length||dist(o,pos)>4.1)continue
   const head=new T.Line3(sw.H.clone().lerp(tip,.7),tip)
   const post=o.contacts.find(q=>{
    const pt=v(q.x,tip.y,q.z)
    return min(dist(closest(pt),q),dist(head.closestPointToPoint(pt,true,v()),q))<q.r+.224
   })
   if(post&&tip.y<o.root.position.y+2.05){
    hit=true;audio('crush-2',.36);chips(tip,materials.wood)
    const broken=yard.damage(o,speed*4.8,p.yaw)
    notice(broken?'Frame broken · salvage the logs':Math.ceil(o.record[4])+' strength remaining')
    save();return
   }
  }
  for(let o of items){
   if(!['palm','vein','basalt'].includes(o.kind)||dist(o,pos)>(o.kind==='basalt'?o.r+1.58:2.2)||o.gone)continue
   const pt=v(o.x,tip.y,o.z),n=closest(pt)
   const contactPoint=n.clone()
   if(!spear){
    const socket=sw.H.clone().lerp(tip,.7)
    const head=new T.Line3(socket,tip)
    const a=head.closestPointToPoint(pt,true,v())
    if(a.distanceTo(pt)<n.distanceTo(pt))contactPoint.copy(a)
   }
   if(o.kind!=='vein'){
    if(impact?.o!==o)continue
    contactPoint.copy(impact.point)
   }else if(contactPoint.distanceTo(pt)>.95||n.y<terrain(o.x,o.z)-.04)continue
   if(o.kind==='palm'&&S.tool!=='axe'&&!spear&&!lateral&&contactPoint.y>terrain(o.x,o.z)+1.4){notice('Move closer · cut lower on the trunk');continue}
   hit=true
   if(o.kind==='basalt'){
    if(S.tool!=='pick')return notice('Use a pick to split the seam')
    noise=1;return splitStone(o,pos,impact,work,(old.y-tip.y)/dt)
   }
   if(o.kind==='vein'){
    if(S.tool!=='pick')return notice('Hard flint · craft a pick')
    const x=pos.x+f.x*.7,z=pos.z+f.z*.7
    if(items.some(piece=>!piece.gone&&piece.source===o))return notice('Gather the loose flint before striking again')
    noise=.94;award(S,'mine',o.id);chipFlint(x,z,o)
    if(o.rich)for(const d of [-.33,.33])chipFlint(x+f.z*d,z-f.x*d,o)
    chips(n,materials.rock);notice('Flint chipped free · lift it from the ground');audio('block-1');return
   }
   if(S.tool!=='axe')return notice('Use the axe · 1')
   noise=1
   // Only the component driving into wood should get full credit.
   // A fast scrape along the bark still chips it.
   const intoWood=impact.speed*.78+.22*Math.min(speed,impact.speed+2)
   const impulse=Math.min(11,intoWood*(.89+.21*work)*(S.edge?1.18:1))
   hitTree(o,contactPoint,p.yaw,impulse,impact,lateral,work)
   if(o.kind==='falling'){award(S,'fell','palm');save()}
   sw.Tv?.multiplyScalar(.38);p.ctrl.y=Math.max(-.1,p.ctrl.y)
   return
  }
  for(let a of herd){
   if(a===companion||S.parked[a.id]||a.hp<=0||!a.root.visible||dist(a.root.position,pos)>(a.big?12:5)*a.scale+2)continue
   // A held point can be run onto. Count only velocity along the
   // shaft and only the incoming surface. One impact per extension.
   const incoming=setPoint?-a.speed*(sin(a.yaw)*sw.axis.x+cos(a.yaw)*sw.axis.z):0
   if(setPoint&&incoming<1.38)continue
   const contact=setPoint?trace(a,tip.clone().addScaledVector(sw.axis,-.135),tip):trace(a,old,tip)||(spear?trace(a,sw.H.clone().lerp(tip,.78),tip):trace(a,before,edge)||trace(a,bit.start,bit.end))
   if(!contact)continue
   hit=true;const pick=S.tool==='pick'
   const force=setPoint?min(43,incoming*8.9)*setForce(S,setPoint,incoming):spear&&!pierce?Math.min(18,speed*1.48):(spear?20:pick?8:11)+speed*(spear?2.26:pick?1.51:1.95)+(S.edge?5:0)
   if(!spear){
    // Use the blade's incoming direction instead of the socket-to-edge
    // direction when the first contact is on the broad face of the axe.
    const delta=edge.clone().sub(before)
    if(delta.lengthSq()>.0002)contact.dir.copy(delta.normalize())
    const rebound=cl(speed/9)*(pick?.44:.68)
    sw.Tp.lerp(sw.T,.81).addScaledVector(contact.dir,dt*rebound)
    sw.tipVel?.multiplyScalar(.16)
    p.ctrl.y+=.087*rebound
   }
   const result=injury(a,contact,spear&&!pierce&&!setPoint?"club":S.tool,force,items,bleed)
   if(a.weapon==='crush'&&a.hp>0&&(pierce||setPoint)&&result.damage>24&&['head','neck'].includes(result.zone)){
    a.flinch=Math.min(.57,result.damage*.011);a.bite=0;a.cd=Math.max(a.cd,a.flinch+.26)
    // Give ground on the struck side. The head leads, then the
    // shoulders unload, then the outside foot can redirect the body.
    const impact=a.root.worldToLocal(contact.point.clone())
    a.veering=-(Math.sign(impact.x)||a.side||1)
    a.circle=a.flinch+1.36
    a.recoil.addScaledVector(f,1.3)
   }
   audio(result.zone==='armour'?'block-1':'hitLeather-0',.44)
   notice(a.def.ref+'  ·  '+result.zone+'  ·  '+(a.hp>0?Math.round(result.damage)+(result.stage?' · '+result.stage:''):'down'))
   return
  }
 }
 function fauna(dt){
  rideHeight+=(rideTrim-rideHeight)*(1-Math.exp(-dt*9))
  teeth.step(social.riding,dt)
  if(teeth.active(social.riding)){
   const a=social.riding
   // Keep the drop in view from the optional side camera until the
   // released prey has had time to reach the ground.
   a.followDrop=teeth.engaged?1:Math.max(0,(a.followDrop||0)-dt*.78)
   a.liftFrame=(a.liftFrame||0)+(cl(a.followDrop*3)-(a.liftFrame||0))*(1-Math.exp(-dt*5))
   a.framing=(a.framing||0)+(.46-(a.framing||0))*(1-Math.exp(-dt*5.31))
  }
  const windField=S.lore?breeze(pos,S.age):null
  tracks.tick(herd,dt,storm(),pos,windField)
  noise=max(0,noise-dt*.46)
  const running=(input.keys.ShiftLeft||input.keys.ShiftRight)&&p.vel.lengthSq()>3
  const disturbance=max(noise,running?.68:p.crouch?.03:.19)
  for(let a of herd){
   if(!a.shell&&legacySuffix)physique(a,{shell:a.body.children[0],jaw:a.face.children[0],muzzle:a.face.children[1]})
   a.shadow.visible=a.root.visible;if(!a.root.visible)continue
   const q=a.root.position,d=flightline.active()?q.distanceTo(pos):dist(q,pos)
   if(d>45&&a!==companion&&a.hp>0&&!a.bloodLoss&&!a.haul&&!a.grapple&&!a.sleep&&!a.fight)continue
   if(a.hp<=0&&!a.landedSound&&a.fall?.age>.45){a.landedSound=true;if(d<15)audio('fall',.43*cl(1-d/16)*Math.min(1.3,a.scale),{animal:a})}
   a.sleep=max(0,(a.sleep||0)-dt)
   a.drowsy=a.sleep?1:max(0,(a.drowsy||0)-dt*.016)
   a.scent=scent(windField,pos,q,d,storm())
   healAnimal(a,S.age)
   if(a.lash)tailStep(a,dt)
   if(a.pred){
    a.withdrawBite=max(0,(a.withdrawBite||0)-dt)
    a.circle=Math.max(0,(a.circle||0)-dt)
    a.flinch=Math.max(0,(a.flinch||0)-dt)
    const close=a.tracking|| (a.weapon==='crush'?cl((4.36-d/a.scale)/1.62):+(d<a.scale*2.85))
    a.tracking=0
    // A hunting Rex sights the shoulders on the player's actual slope.
    // Avoid driving its muzzle through the ground on a rising approach.
    const grade=a.weapon==='crush'?max(-.13,min(.23,(pos.y-q.y)*.31)):0
    const lower=a.hp>0&&!a.grapple&&!a.haul&&a!==companion&&!wings.air?close*cl((a.scale-.86)*.81-grade)*(1-.38*cl(a.flinch*4))*(1-.58*cl(a.withdrawBite*3)):0
    a.huntDown=(a.huntDown||0)+(lower-(a.huntDown||0))*(1-Math.exp(-7*dt))
   }
   if(a.sweep)a.sweep=max(0,a.sweep-dt/.96)
   a.cd-=dt;a.pain=max(0,a.pain-dt*4);a.bite=max(0,a.bite-dt*2.65);a.time-=dt
   if(a.hp>0&&a.bloodLoss>0&&!S.parked[a.id]){
    if(a.bleeding&&d<25&&a.bloodLoss>.12&&t>(a.nextDrop||0)){
     a.nextDrop=t+.12+.35/(a.bloodLoss+.22)
     bleed(a.bleeding(),v(0,-1,0),Math.min(5,Math.ceil(a.bloodLoss*2)),.22,.31)
    }
    const rate=a.bloodLoss
    a.hp-=dt*rate;a.bloodLoss=max(0,rate-dt*.17)
    if(a.wounds)for(const w of a.wounds)if(w.flow){
     w.loss+=dt*w.flow
     w.flow*=a.bloodLoss/rate
    }
    if(a.hp<=0){
     fallen(a,items)
     if(a===companion){if(social.riding)social.toggle(a);releaseCompanion()}
    }
   }
   if(a.hp>0){
    const home=dist(a.home,q)
    let {angle,speed}=forage(a,t,S.age%24)
    a.grazing=!a.pred&&!speed&&d>(a.big?4:5)&&a.time<=0
    if(home>6.7&&!a.pred){speed=a.big?.48:.73;a.grazing=false}
    if(a.big&&a.cd<0&&d<24){call(76,2,.078,a);a.cd=30+a.id*18}
    if(d<12&&!S.seen.includes(a.type)){S.seen.push(a.type);award(S,'sight',a.def.ref);notice('Sighted  ·  '+a.def.ref)}
    if(home>(a.big?5:7)||terrain(q.x,q.z)<-.06)angle=yawTo(q,a.home)
    a.challenged=max(0,(a.challenged||0)-dt)
    if(social.riding===a||S.parked[a.id])a.hunt=null
    const action=rushMotion(a,dt)
    const interaction=action?action:a===social.perch||S.parked[a.id]||a.trialRest>t&&a.time<=0&&!a.pain?{angle:a.yaw,speed:0}:social.riding===a?social.steer(a,dt):social.respond(a,dt,t)
    a.resting=!!a.sleep&&!interaction
    a.watch=!interaction&&d<(a.pred?11:a.big?10:6)&&d>1.3&&cos(yawTo(q,pos)-a.yaw)>-.23?pos:null
    if(interaction){angle=interaction.angle;speed=interaction.speed}
    else if(a.sleep){speed=0;angle=a.yaw;a.grazing=false}
    else if(a===companion){
     const {stance}=cargo.kit(a).pack
     speed=followSpeed(a,d,S.follow,S.built.some(([k,x,z])=>(k==='shelter'||k==='doorway')&&Math.hypot(pos.x-x,pos.z-z)<5)?2.5:0)
     const follow=speed>0
     angle=follow?yawTo(q,pos):a.yaw
     a.grazing=!a.pred&&!follow&&sin(t*.67)>0
     if(a.order){
      const {target,expires}=a.order,range=dist(q,target),palm=target.kind==='palm'
      if(expires<t||!palm&&target.kind!=='vein'){
       a.order=null;notice('No clear approach')
      }else{
       a.grazing=false
       angle=yawTo(q,target);speed=range>2.15*a.scale?2.16:0
       if(!palm&&!speed)angle+=PI
       if(!speed&&cos(angle-a.yaw)>.94){
        if(!a.order.at){a.order.at=t+.2;a.bite=1}
        if(t>=a.order.at){
         a.order=null;a.work=t+8
         const point=v(target.x,terrain(target.x,target.z)+.66,target.z)
         if(palm){
          ram(target,yawTo(q,target),1.31*a.scale)
          notice(target.hp?'The trunk held':'Timber!')
         }else{
          if(items.some(piece=>!piece.gone&&piece.source===target)){notice('Gather the loose flint first');continue}
          for(let n=-1;n<=1;n++)chipFlint(target.x+n*.33,target.z-.74,target)
          chips(point,materials.rock);audio('block-1');notice('Three loose flint shards')
         }
        }
       }
      }
     }
     if(stance!=='Passive'&&(a.pred||a.def.family==='plated'||a.weapon==='club'||a.runner||a.big||a.guard||a.def.family==='duckbill')){
      let enemy,range=a.runner?19:!S.follow?2.45*a.scale:stance==='Aggressive'?14:7
      for(const h of herd){
       if(h===a||h.sleep>0||S.parked[h.id]||!h.root.visible||h.hp<=0||!h.pred&&(stance!=='Aggressive'||a.runner))continue
       const gap=dist(h.root.position,q)
       if(gap<range&&(!S.follow||dist(h.root.position,pos)<(stance==='Aggressive'||a.runner?18:5))){enemy=h;range=gap}
      }
      if(enemy&&a.runner&&a.cd<=0){a.cd=6;call(216,.51,.08,a);notice(a.def.ref+' call · hunter '+Math.round(dist(pos,enemy.root.position))+' m away')}
      if(enemy&&!a.runner&&!a.order){
       const range=dist(q,enemy.root.position)
       a.grazing=false
       angle=yawTo(q,enemy.root.position);speed=S.follow&&range>1.97*a.scale?3:0
       if(a.weapon==='club'||a.def.family==='plated'||a.big){
        if(range<3.06*a.scale){
         angle+=PI;speed=0
         if(!a.lash&&a.cd<=0&&cos(angle-a.yaw)>.86){
          a.lash={age:0,hit:new Set(),angle:0,target:enemy};a.cd=1.84
         }
        }
       }else if(hunter(a)&&range<2.34*a.scale&&cos(angle-a.yaw)>.86&&a.cd<=0){engage(a,enemy,.96)
       }else if(!hunter(a)&&range<2.2*a.scale&&cos(angle-a.yaw)>.69&&a.cd<=0){const grazer=a.def.family==='duckbill';a.bite=1;a.cd=grazer?3:1.82;injury(enemy,bodyHit(enemy,a.face.getWorldPosition(v())),a.weapon,a.power*(grazer?.55:1),items,bleed)

       }
      }
     }
    }else if(a.pred&&t-a.fedAt<14){speed=0;angle=yawTo(q,pos)}
    else if(a.pred){
     const night=S.age%24>18||S.age%24<6
     const hidden=p.crouch&&!running&&noise<.1&&d>2.9&&(!bag.meat||d>5)
     const detection=sightDistance(a,pos,night,hidden?(cos(yawTo(q,pos)-a.yaw)<.15?.41:.67):1)*(1+a.scent*(hidden?.31:.12))
     const carrying=bag.meat>0?3.5:0
     // A hunter can approach the edge of firelight. Attacking it or carrying
     // meat can draw it in. Do not bite through the back of a lean-to.
     const hearth=built.find(b=>b.kind==='fire'&&dist(b,pos)<5.1)
     const wary=hearth&&!carrying&&a.time<=0
     const alert=!wings.air&&!wary&&(home<14&&d<detection+carrying+disturbance*6||a.time>0)
     if(wary&&dist(hearth,q)<6.1){angle=yawTo(hearth,q);speed=1.83;a.bite=0}
     else if(!alert){
      let prey=null,range=9
      for(const b of herd)if(!S.parked[b.id]&&!b.big&&!b.pred&&!b.guard&&b.hp>0&&b.root.visible&&dist(q,b.root.position)<range){range=dist(q,b.root.position);prey=b}
      if(prey&&home<9&&!(a.rest>t)){
       angle=yawTo(q,prey.root.position);speed=range<5?2.52:.75
       if(a.weapon==='crush'){
        a.tracking=cl((4.36-range/a.scale)/1.62)
        if(range<2.17*a.scale)speed=0
        if(range<2.43*a.scale&&a.cd<=0){a.bite=1;a.cd=1.46}
        if(a.bite>.18&&a.bite<.67){
         const h=mouthContact(a,prey)
         if(h){
          a.bite=.14;a.rest=t+4
          injury(prey,h,'crush',a.power*.48,items,bleed)
          prey.fleeBite=2.5;prey.attacker=a
          if(prey.hp<=0&&prey===companion)releaseCompanion()
         }
        }
       }else if(hunter(a)){
        const spacing=a.scale*a.reach+.4*prey.scale
        speed=min(3.92,max(-.96,(range-spacing+.05)*4))
        if(range<spacing+.46&&a.cd<=0&&cos(angle-a.yaw)>.894&&!yard.intercept(q,prey.root.position)){
         engage(a,prey,.78)
        }
       }else if(range<1.82&&a.cd<=0){
        a.cd=2.3;a.bite=1;a.rest=t+7;injury(prey,bodyHit(prey,a.face.getWorldPosition(v())),a.weapon,a.power*.78,items,bleed)
        if(prey.hp<=0){

         if(prey===companion)releaseCompanion()
        }
       }
      }
     }
     if(alert){
      angle=yawTo(q,pos)
      // A wounded hunter turns past the point before coming back in.
      // Step off the line on the sound side; let the head keep tracking.
      const flank=cl((a.circle||0)*1.46)*cl(1-a.flinch*3)
      if(flank>0)angle+=a.veering*1.12*flank
      if(a.flinch>0)angle+=a.veering*cl(a.flinch*4)*.52
      speed=a.flinch>0?-1.35:flank>.38?1.98:d>(a.reach-.17)*a.scale?3.04:0
      if(a.weapon==='crush'){
       // Brake into biting range. Once the jaws meet resistance, plant,
       // withdraw and reorient before driving the skull forward again.
       if(a.withdrawBite>0)speed=-1.38*cl(a.withdrawBite*4)
       else if(speed>0&&flank<.42)speed=min(speed,max(0,(d-2.23*a.scale)*4.65))
      }
      if(flank<.42&&a.cd<0&&d<(a.weapon==='crush'?2.4:1.94)*a.scale){a.cd=2.25;a.bite=1;call(114,.44,.22,a)}
      if(a.bite>.31&&a.bite<.68&&d<(a.weapon==="crush"?2.4:2.03)*a.scale&&!yard.intercept(q,pos)&&abs(lerpAngle(a.yaw,angle,1)-a.yaw)<.86){
       const bite=caught(a,p)
       if(bite&&!social.riding){
        a.bite=.28;flash=.67
        if(a.weapon==='crush'){
         a.withdrawBite=.62
         a.speed=min(0,a.speed)
         bow.cancel()
        }
        const part=bite.name,limb=/Leg|Arm/.test(part)
        const wound=a.power*(part==='Head'?1.53:limb?.66:.97)*(1-protection(S))
        p.hp-=wound;audio('hitLeather-1',.36)
        const away=v(sin(angle),0,cos(angle)),force=Math.min(3.2,a.power*.053)
        p.vel.addScaledVector(away,force);p.shove(away,force*1.24)
        bleed(bite.at,away,11,.48,.65)
        if(limb){
         const trauma=p.mauling??={}
         trauma[part]=(trauma[part]||0)+wound
         if(trauma[part]>42&&a.power>31&&!p.detached?.has(part))p.sever(part,away.clone().multiplyScalar(2.4),.56,null,away,bite.at)
        }
        if(p.hp<=0&&!p.ragdoll)p.makeRagdoll(away.multiplyScalar(2),bite.at,.21)
       }
      }
     }
    }else if(!a.big){
     const curious=a.type==='Crownback'&&calm()&&bag.fruit>0&&d<6&&!companion
     if(curious){
      angle=yawTo(q,pos);speed=0;a.grazing=t-a.fedAt<6
     }
     const bearing=yawTo(q,pos)
     const sight=cl(.56+cos(bearing-a.yaw)*.55)
     const flush=curious?1.6:1.72+1.38*sight+4.13*disturbance+max(-.45,a.scent*1.29)
     // Sight triggers awareness. Once aware, remember the danger
     // radius even when turning the head takes it out of view.
     if(d<flush+2.32)a.awareUntil=t+3.1
     const observed=(a.awareUntil||0)>t&&t-(a.fedAt??-99)>6
     const alertRadius=curious?1.6:3.1+4.13*disturbance
     if(observed){
      a.grazing=false
      if(!a.guard&&!curious&&d<alertRadius+.46)a.withdraw=true
      if(d>alertRadius+1.26||curious)a.withdraw=false
      if(a.withdraw){angle=bearing+PI;speed=.83}
      else{
       // Keep flank vision on the survivor without pivoting the entire
       // torso to follow every small change to their position.
       const delta=atan2(sin(bearing-a.yaw),cos(bearing-a.yaw))
       angle=a.guard?bearing:a.yaw+Math.sign(delta)*max(0,abs(delta)-.81)
       speed=0
      }
     }else a.withdraw=false
     if(!a.guard&&d<flush&&!curious)a.flee=t+1.38
     let threat=d<flush||a.time>0||(!curious&&a.flee>t)?pos:null
     for(const b of herd)if(b!==companion&&!S.parked[b.id]&&b.pred&&b.hp>0&&b.root.visible&&dist(q,b.root.position)<5.7)threat=b.root.position
     a.alert=max(0,(a.alert||0)-dt)
     if(threat&&threat!==pos){
       if(d<14&&t-alarmAt>30&&a.alert<=0){alarmAt=t;call(210,.51,.074,a);notice(a.def.ref+' alarm · a hunter is close')}
       a.alert=3
     }
     if(a.def.mark==='scythe'&&threat&&threat!==pos&&dist(q,threat)<2.96*a.scale){
      a.grazing=false;angle=yawTo(q,threat);speed=dist(q,threat)>2.34*a.scale?.49:0
      if(a.cd<=0&&dist(q,threat)<2.16*a.scale&&cos(angle-a.yaw)>.91){
       const challenger=herd.find(x=>x.root.position===threat)
       if(challenger&&!challenger.sleep)engage(a,challenger,.56)
      }
     }else if(a.guard&&a.disengage>t&&a.time<=0&&(!threat||threat===pos)){
      a.grazing=false;angle=yawTo(q,a.home);speed=home>2.5?1.62:0;a.warning=0
     }else if(threat&&!(threat===pos&&t-a.fedAt<13)){
      a.grazing=false;angle=yawTo(threat,q);speed=a.runner?4.6:3.23
      // An actual rush from a predator or pursuer earns a burst. The same
      // steering and ground speed gates as the saddle govern the gait.
      if(a.def.mark==='pipe'&&!legacySuffix){
       if(dist(threat,q)<4.4||a.time>0)a.burstUntil=t+1.25
       if(a.burstUntil>t)speed=5.12
      }
      if(a.guard){
       const horns=a.def.family==='horned',r=dist(threat,q)
       if(horns)angle+=PI
       speed=r<3?.04:.46
       // A horned grazer holds its ground before a rush. Retreat clears the warning.
       if(horns&&threat===pos){
        const fire=built.some(b=>b.kind==='fire'&&dist(b,q)<5)
        if((fire||home>5.3)&&a.time<=0){
         a.disengage=t+7.5;a.warning=0
        }
        a.warning=cl((a.warning||0)+dt*(r<2.95||a.time>0?1.35:-1))
        if(a.warning>.92&&r>1.27)speed=2.67
        else speed=0
       }
       if(!horns&&threat!==pos&&r<3.15*a.scale){
        speed=0
        if(!a.lash&&a.cd<=0&&cos(a.yaw-angle)>.81){
         const hunter=herd.find(h=>h.root.position===threat)
         if(hunter){a.lash={age:0,hit:new Set(),angle:0,target:hunter};a.cd=2.4}
        }
       }else if(r<2.24&&a.cd<=0&&cos(a.yaw-angle)>.64&&(threat!==pos||a.time>0||r<1.47)){
        a.cd=2.4;a.bite=1;call(86,.56,.14,a)
        if(threat===pos){
         const dir=v().subVectors(pos,q);dir.y=0;dir.normalize()
         p.vel.addScaledVector(dir,2.7);p.shove(dir,2.2);a.disengage=t+12;a.warning=0;p.hp-=8*(1-protection(S));flash=.45
        }else{const hunter=herd.find(h=>h.root.position===threat);if(hunter){injury(hunter,bodyHit(hunter,q.clone().add(v(0,a.scale,0))),a.weapon,a.power*.81,items,bleed);hunter.rest=t+9}}
       }
      }
     }
    }
    if(!a.challenged&&!a.resting&&!interaction&&a!==companion&&!(a.warning>.6)&&!a.bite&&!a.grapple&&!(a.fleeBite>0)){
     const path=avoid(a,angle,speed,herd,blockers,dt)
     angle=path.angle;speed=path.speed
    }
    if(a.pred||speed>.35)a.grazing=false
    if(d>3.6||a.sleep||interaction||a===companion)a.warning=max(0,(a.warning||0)-dt*1.62)
    if(a.shun>0&&!interaction&&!a.sleep){
     a.shun-=dt;angle=a.escape;speed*=.66;a.grazing=false
    }
    if(!action&&(a.grapple||a.fleeBite>0)&&a.attacker?.hp>0&&!a.sleep){
     const predator=a.attacker,away=yawTo(predator.root.position,q)
     a.fleeBite-=dt;a.grazing=false
     if(a.grapple){
      // Push off the planted side, then drive diagonally out of the tooth row.
      const turn=sin(away-a.yaw)>=0?1:-1
      angle=a.grapple.yaw+turn*(.094+.152*a.grapple.load)+.44*(a.fight?.turn||0)
      speed=cl((a.grapple.age-.12)*4)*(.12+1.54*a.grapple.load)
     }else{
      const angry=a.guard||a.pred||a.big
      angle=angry&&!a.big?away+PI:away
      // Clear the jaws before turning the tail through the escape arc.
      if(a.breakSide)angle+=a.breakSide*.87*cl((a.fleeBite-.62)/1.33)
      else if(a.fight&&a.fleeBite>1.14)angle=a.yaw
      speed=angry?1.64:a.runner?5.7:4.62
      const path=avoid(a,angle,speed,herd,blockers,dt)
      angle=path.angle;speed=path.speed
      if(a.def.mark==='pipe')a.burstUntil=t+1.1
     }
    }
    if(a.haul){speed=0;angle=a.yaw;a.grazing=false;a.watch=null;a.speed=0}
    const before=a.yaw
    if(a===companion){
     const {load,capacity}=cargo.kit(a)
     speed*=1-.24*(load/capacity)**2
    }
    if(a.impactBrake&&!a.grapple&&!a.haul){speed*=1-a.impactBrake;angle=lerpAngle(a.yaw,angle,1-.94*a.impactBrake)}
    speed*=(a.load??1)*(1-.88*(a.shock||0))*steerBody(a,angle,dt,social.riding===a)
    const heading=(before+a.yaw)*.5
    a.drive=speed
    function divert(o){
     if(a.shun>0)return
     const away=yawTo(o,q),side=sin(away-a.yaw)
     a.escape=away+(side>0?-1:1)*.86;a.shun=a.big?2.2:.81
    }
    if(a.pain>.17)speed*=.08
    if(!a.sleep)speed*=1-a.drowsy*.63
    a.speed+=(speed-a.speed)*min(1,dt*(action?14.1:a.big?1.93:a.guard?3.63:5.52))
    let next=q.clone().addScaledVector(v(sin(heading),0,cos(heading)),dt*a.speed)
    if(a.hunt||a.challenged)for(const b of herd){
     if(a===b||!(a.hunt?.target===b||b.hunt?.target===a)||b.hp<=0)continue
     const away=next.clone().sub(b.root.position).setY(0),d=away.length()
     const face=(o,sign)=>cl(sign*(sin(o.yaw)*away.x+cos(o.yaw)*away.z)/max(.001,d))
     const room=(o,f)=>o.scale*(o.big?.74:o.def.mark==='scythe'?.5+.18*f:.41+.49*f)
     const depth=room(a,face(a,-1))+room(b,face(b,1))-d
     if(depth>0&&d>.001)next.addScaledVector(away,min(dt*1.72,depth*b.mass/(b.mass+a.mass))/d)
    }
    if(a.grapple?.tow)next.addScaledVector(a.grapple.tow,dt)
    if(a.recoil){next.addScaledVector(a.recoil,dt);a.recoil.multiplyScalar(Math.exp(-dt*(a.haul?.22:8)));if(a.recoil.lengthSq()<.001)a.recoil=null}
    if(a.weapon==='crush'||a.big){
     const pad=.37*a.scale
     const f=v(sin(a.yaw),0,cos(a.yaw))
     // Keep the rib cage out of trees and out of prey during a drive.
     for(const b of herd){
      if(a===b||!b.root.visible||S.parked[b.id]||b.hp<=0)continue
      const gap=next.clone().sub(b.root.position).setY(0)
      const minGap=pad+b.scale*(b.big?.71:.38)+a.scale*cl(-gap.clone().normalize().dot(f))*.77
      if(gap.lengthSq()<minGap**2)next.addScaledVector(gap.normalize(),Math.min(.075,minGap-dist(next,b.root.position)))
     }
     for(const o of blockers)if(o.hp!==0){
      const vx=next.x-o.x,vz=next.z-o.z
      if(vx*vx+vz*vz>(o.r+5.73)**2)continue
      const u=Math.max(-.51,Math.min(a.big?1.56:o.kind==='palm'?1.11:1.94,-(vx*f.x+vz*f.z)/a.scale))
      const x=vx+f.x*u*a.scale,z=vz+f.z*u*a.scale
      const d=Math.hypot(x,z)||.01,k=Math.min(.09,o.r+(a.big?.76:u>.97?.48:pad)-d)
      if(k>0&&o.kind==='palm'){
       const nx=-x/d,nz=-z/d
       if(shoulder(a,o,nx,nz,heading,dt,speed))continue
       const normal=Math.max(0,sin(heading)*nx+cos(heading)*nz)
       a.speed*=Math.exp(-23*dt*normal*normal)
      }
      if(k>0){next.x+=x*k/d;next.z+=z*k/d}
     }
    }
    if(!a.big||a===companion){
     for(let b of built){
      if(b.kind==='fire'&&dist(next,b)<1.28){divert(b);next.copy(q);continue}
      const cross=b.contacts.find(o=>dist(next,o)<o.r+.54)
      if(!cross)continue
      const gap=max(.001,dist(next,cross)),k=(cross.r+.54-gap)/gap
      next.x+=(next.x-cross.x)*k;next.z+=(next.z-cross.z)*k
      if(a.pred&&a!==companion&&d<5&&a.cd<=0&&(a.time>0||bag.meat||!built.some(b=>b.kind==='fire'&&dist(b,pos)<5.1))){
       a.cd=2.05;a.bite=1;audio('crush-1',.38)
       if(yard.damage(b,29,a.yaw))notice('A hunter broke through')
      }else divert(cross)
     }
     for(let o of blockers){
      if(o.hp<=0)continue
      let gap=dist(next,o)
      const thrown=a.haul&&!a.grapple
      const pad=o.r+(a.fight?.52*a.scale:.38)
      if(gap<pad){
       const nx=(next.x-o.x)/max(.01,gap),nz=(next.z-o.z)/max(.01,gap)
       next.x+=nx*(pad-gap);next.z+=nz*(pad-gap);divert(o)
       if(thrown&&a.recoil){
        // Slide along the outside rather than spending the next frames
        // pushing airborne prey through the same trunk.
        const inward=max(0,-a.recoil.x*nx-a.recoil.z*nz)
        a.recoil.x+=nx*inward*1.12;a.recoil.z+=nz*inward*1.12
        if(inward>1.3){
         a.trauma=min(.8,.11*inward)
         a.fight.r+=min(2,inward*.42)*Math.sign(nx*cos(a.yaw)-nz*sin(a.yaw))
         audio('hitLeather-0',min(.55,inward*.08))
        }
       }
      }
     }
    }
    if(next.x<-272&&onDivide(next,q,.54*a.scale))a.speed=0
    if(social.riding===a&&outside(next.x,next.z,.5)){
     next.copy(q);a.speed=0;notice('End of the trail · turn inland',1)
    }
    if(terrain(next.x,next.z)<(a.big?-.52:-.35)){
     a.shun=a.big?3:.95;a.escape=yawTo(q,a.home)
     // Do not translate sideways up the bank while still facing the water.
     if(terrain(next.x,next.z)<terrain(q.x,q.z))next.copy(q)
    }
    if(a.haul){
     const h=a.haul
     h.age+=dt
     if(!a.grapple){
      h.vy-=9.81*dt
      h.h+=h.vy*dt+terrain(q.x,q.z)-terrain(next.x,next.z)
      if(h.h<=0){
       h.h=0
       a.trauma=Math.min(.55,Math.abs(h.vy)*.055)
       landPrey(a,-h.vy)
       a.haul=null
       for(const leg of a.legs)leg.previous=undefined
      }
     }
    }
    q.copy(next);q.y=terrain(q.x,q.z)+(a.haul?.h||0);a.root.rotation.y=a.yaw
    let radius=a.big?1.19:.7
    if(!social.riding&&!social.perch&&!wings.air&&d<radius)pos.addScaledVector(v(pos.x-q.x,0,pos.z-q.z).normalize(),min(3*dt,radius-d))
   }
   a.clock=(a.clock||0)+dt
   a.detail(d)
   // Preserve leg timing at distance for large animals, whose feet
   // can be several metres closer to the camera than the pelvis.
   const range=d/Math.max(.94,a.scale*(a.big?1.38:1))
   const interval=a.hp<=0&&!a.fall||a.fall?.age<1.65?0:range>32?.196:range>21?.116:range>12?.065:range>6?.032:0
   if(a.hunt||a.challenged||a.lash||a.fight||a.clock>=interval){a.animate(a.clock,t);a.clock=0}
   if(a.footfall&&a.footfall.serial!==a.heardStep)tread(a,pos,t,a.footfall.y>3?2:abs(a.footfall.x-bank(a.footfall.z))<11?0:1,muted||document.hidden||!playing||dead||book)
   if(!flightline.active()&&!social.riding&&!social.perch&&!wings.air&&!a.grapple&&a.root.visible)keepRoom(p,a,dt)
  }
  // Wait for both skins to reach this frame. A miss still costs the recovery.
  for(const a of herd)if(a.hunt&&a.root.visible){
   const b=checkStrike(a,items,bleed,(q,r)=>yard.intercept(q,r))
   if(b){
    audio('hitLeather-1',.33,{animal:b})
    if(a.pred)a.rest=t+1.68
    if(b.hp<=0&&b===companion)releaseCompanion()
   }
  }
  // All skins must have their current pose before the contact pass.
  for(const a of herd)if(a.root.visible&&a.hp>0&&a.weapon==='crush'){
   clearFallen(a,herd,dt)
   clearTrunks(a,trees,shoulder,dt,a.drive||0)
  }
  for(const a of herd)if(a.lash&&a.hp>0)tailHits(a,herd,S,items,bleed,notice,audio,[...blockers,...built.flatMap(o=>o.contacts)])
  teeth.resolve()
  const rex=social.riding
  if(rex?.weapon==='crush'){
   clearFallen(rex,herd,0)
   clearTrunks(rex,trees,null,dt,0)
  }
 }
 // Wash falls away inland. The upper canopy masks wind, while a
 // shelter cuts the rain. The comparison plays each mix in place.
 const beds=['surf','wind','day','crickets','rain','fire']
 const balances=[
  [.17,.042,.032,.056,.16,.22],
  [.064,.055,.107,.145,.12,.19],
  [.108,.174,.017,.024,.22,.165],
  [.044,.014,.017,.035,.086,.28]
 ]
 const storm=()=>S.age%24>14.3&&S.age%24<16.4
 const drops=new Float32Array(650*3)
 for(let i=0;i<drops.length;i++)drops[i]=(Math.random()-.5)*20
 const g=new T.BufferGeometry
 // One batch of short motion-aligned streaks, attenuated close to the eye.
 const streaks=new Float32Array(2*drops.length)
 g.setAttribute('position',new T.BufferAttribute(streaks,3).setUsage(T.DynamicDrawUsage))
 const rain=new T.LineSegments(g,new T.LineBasicMaterial({color:0xcfdee2,opacity:.25,transparent:true,depthWrite:false}))
 rain.frustumCulled=false;world.add(rain)
 function weather(dt){
  rain.visible=storm()&&!built.some(b=>b.kind==='shelter'&&yard.contains(b.box,pos,0))
  if(rain.visible){
   rain.position.copy(pos)
   for(let i=0,k=0;i<drops.length;i+=3,k+=6){
    let x=drops[i],y=drops[i+1]-dt*15,z=drops[i+2]
    x+=dt*(1.68+.46*sin(.8*t))
    if(x>10)x-=20
    if(y< -2)y+=12
    drops[i]=x;drops[i+1]=y
    const length=(.072+.036*sin(i*57))*cl((x*x+z*z-.12)*.76)
    streaks[k]=x;streaks[k+1]=y;streaks[k+2]=z
    streaks[k+3]=x-length*.121;streaks[k+4]=y+length;streaks[k+5]=z
   }
   g.attributes.position.needsUpdate=true
  }
  let closest=10,lit=null
  for(let o of built)if(o.flame){
   o.flare=o.flame(t,fireLamp)
   if(dist(o,pos)<closest){closest=dist(o,pos);lit=o}
  }
  if(!handLight())brandish.hide()
  if(lit)fireLamp.position.copy(lit.root.position).y+=.84
  fireLamp.intensity=lit?4.8*lit.flare*cl((10-closest)/2):0
  const listen=panel.opened&&panel.topic==='ambience'
  const mix=coastMix(balances,listen)
  const shore=cl(1-abs(pos.x-bank(pos.z))/29),h=S.age%24
  const day=cl(h-5.8)*cl(18.9-h),cover=storm()&&!rain.visible
  const mask=storm()?.24:1
  const levels=[shore,(.47+.53*shore)*(cover?.38:1),day*mask*(1-.46*shore),(1-day)*mask*(1-.4*shore),storm()?(cover?.31:1):0,cl(1-closest/9)]
  for(let i=0;i<beds.length;i++){
   const s=sounds['amb-'+beds[i]]
   if(!s)continue
   const dest=mix[i]*levels[i]
   s.volume=muted||book&&!listen||dead?0:s.volume+(dest*cfg.amb*.01-s.volume)*(listen?.39:.085)
  }
 }
 let ending=0
 const vitals=monitor()
 const quiet=()=>{}
 document.addEventListener('visibilitychange',()=>bodyVolume(!document.hidden&&playing&&!book&&!dead&&!muted))
 function checkHealth(dt){
  if(kitTrial){p.hp=100;S.food=100;S.water=100;return true}
  if(!S.food||!S.water)p.hp-=dt*1.3
  else if(p.hp>0&&S.food>67&&S.water>67)p.hp=min(100,p.hp+.28*dt)
  if(p.hp>0&&p.alive)return true
  if(p.ragdoll&&!dead){
   S.eyes=false;fists.stop()
   if(!ending)ending=1.1
  }
  dead=true;flightline.pause();bodyVolume(false);document.exitPointerLock?.();if(!ending)ui.end()
  return false
 }
 function debris(dt){

  for(let i=fragments.length-1;i>=0;i--){
   const e=fragments[i];e.b.position.addScaledVector(e.u,dt);e.u.y-=9.8*dt;e.b.rotation.x+=dt*e.turn;e.b.rotation.z+=dt*e.turn*.71
   if(e.b.position.y<e.rest){
    e.b.position.y=e.rest;e.u.x*=.6;e.u.z*=.6;e.u.y=Math.abs(e.u.y)*.18;e.turn*=.33
   }
   if((e.age+=dt)>.7){e.b.removeFromParent();fragments.splice(i,1)}
  }
 }
 const flightline=flying({p,world,S,terrain,camera,herd,input,notice,demo,save,audio,
  stow(){
   bow.cancel();fists.stop();belt.close();dial.end(false);S.lit=false;brandish.hide()
   pressed=false;attack=-1;input.rmb=input.lmb=input.stab=false
   if(S.tool!=='hands')tool('hands')
  }})
 let landingSpeed=0,heardFoot=0,lastFoot=-1
 function motion(dt){
  flightline.restore()
  if(openedChest){
   if(openedChest.gone||dist(openedChest,pos)>2.2||dead){openedChest.open=false;openedChest=null}
   else if(openedChest.lid.rotation.x>1.3){openBook('stash');return}
  }
  cast.step(dt)
  approach+=((social.riding||wings.air||bow.aiming||social.feeding||hands.busy?0:goal)-approach)*(1-Math.exp(-dt*12))
  lowerView+=((p.crouch&&!hands.busy?.36:0)-lowerView)*(1-Math.exp(-dt*12))
  t+=dt;S.age+=dt/HOUR;runTime+=dt;auto+=dt
  if(S.lore){
   const area=district(pos.x,pos.z),d=Math.floor((S.age-6)/24)
   if(area&&area!==lastRegion)award(S,'region',area.id)
   lastRegion=area
   if(d>dayIndex){dayIndex=d;award(S,'dawn',d)}
  }
  const last=pos.clone()
  bow.resetPose()
  advance(dt)
  flightline.tick(t,dt)
  if(flightline.active()){
   flightline.step(dt)
   if(!flightline.active()){pitch=-.14;landingSpeed=0;scan()}
   S.food=max(0,S.food-dt*.15);S.water=max(0,S.water-dt*.22)
   bow.pose(dt,pitch,true)
   herd.migrate(pos);fauna(dt);yard.update(dt,storm());checkHealth(dt);return
  }
  const wasFlying=wings.air
  wings.update(dt,t)
  if(wasFlying&&!wings.air)resumeFooting(p)
  bow.tick(dt)
  walkTick(dt,t,companion,handLight()?lamp.position:null)
  if(wings.air){
   bow.pose(dt,pitch,true)
   S.food=max(0,S.food-dt*.15);S.water=max(0,S.water-dt*.22)
   herd.migrate(pos);fauna(dt);yard.update(dt,storm())
   if(!checkHealth(dt))return
   if(auto>5){auto=0;save()}return
  }
  if(social.riding||social.perch){
   herd.migrate(pos);fauna(dt);if(social.perch)social.onBack(dt);else if(social.riding)social.seat();bow.pose(dt,pitch,true);yard.update(dt,storm());debris(dt);updateBlood(dt)
   S.food=max(0,S.food-dt*.17);S.water=max(0,S.water-dt*.23)
   if(!checkHealth(dt))return
   if(auto>5){auto=0;save()}return
  }
  // Ease in and out with continuous velocity, even on a cancelled reach.
  const goalView=hands.held&&!hands.held.tuck?1:0,omega=goalView?10:9
  const difference=reachView-goalView,k=reachRate+omega*difference,decay=Math.exp(-dt*omega)
  reachView=goalView+(difference+dt*k)*decay
  reachRate=(reachRate-dt*omega*k)*decay
  drive(dt);hands.guide()
  const working=p.sword&&!hands.busy&&!place&&!p.ragdoll&&['pick','axe','spear'].includes(S.tool)
  const cut=S.tool==='spear'?sideTravel>0:stroke>.001||sideTravel>.205
  carry(dt,working,pitch,cut||attack>=0&&attack<.12)
  p.shoreContact=working?solidTool.fit:null
  if(working){p.sword.workHit=null;solidTool.scan(p.sword,S.tool)}
  logic(dt);cast.kick(dt);hands.update(dt);updateBlood(dt);yard.update(dt,storm())
  if(S.tool==='hands'&&!hands.busy&&!social.feeding&&!wings.feeding&&!p.ragdoll){
   const f=forward(),side=v(f.z,0,-f.x)
   for(const [hand,k] of [['Left',1],['Right',-1]]){
    // Measure from each moving shoulder. Fixed world heights forced the arms
    // up and out when crouching, particularly on a slope.
    const low=cl(p.crouchAmt||0),speed=Math.min(1,p.vel.length()*.36)
    const m=p.duel,run=(m?.runBlend||0)*(1-low)
    const along=p.vel.dot(f),across=p.vel.dot(side)
    const stride=Math.hypot(along,across),strafe=cl((Math.abs(across)/max(.2,stride)-.29)*1.47)
    const swing=k*(p.armSw||0)*(m?.travelArm??1)*(1-.78*strafe),pass=k*(m?.freeSwing||0)*(1-.46*strafe)
    const base=p.bones[hand+'Arm'].getWorldPosition(v())
    // The wrist rises across the chest opposite the leading knee. Drive
    // the elbow behind the ribs on the return, with the same stride clock.
    const target=base.clone().addScaledVector(side,k*(.079+.036*low-.114*run*max(0,pass)+.046*strafe*speed)-across*.018)
    const hang=.536-.073*low-.105*speed-.061*swing*swing
    target.y-=hang+run*(.335-.156*pass-.066*pass*pass-hang)
    target.addScaledVector(f,(.074+.106*low+.257*swing)*(1-run)+run*(.209+.244*pass))
    const elbow=base.clone().addScaledVector(side,k*(.126-.052*run)).addScaledVector(f,-.36)
    elbow.y-=.257+.167*run*pass
    ikArm(p.bones,hand,target,elbow,[.31,.27])
   }
  }
  social.pose(dt)
  bow.pose(dt,pitch,hands.busy||wings.feeding||social.feeding||place)
  if(p.sword)p.sword.mesh.visible=!['hands','bow'].includes(S.tool)&&!hands.busy&&!wings.feeding&&!social.feeding&&!place
  for(const o of built)if(o.roast&&o.record[7]){
   o.roast.rotation.x=t*1.75
   o.roast.material.color.setHex(S.age<o.record[7]?0xba5943:0x753418)
  }
  if(pos.x<-272&&onDivide(pos,last,.34))p.vel.setScalar(0)
  // Let the fighter walk the graded trail but stop uphill movement on
  // near-vertical faces. Never glue the character to a falling slope.
  if(pos.x< -272&&terrain(pos.x,pos.z)>terrain(last.x,last.z)+max(.024,dist(last,pos)*1.17)){
   pos.copy(last);p.vel.setScalar(0)
  }
  if(terrain(pos.x,pos.z)<-.48||outside(pos.x,pos.z)){pos.copy(last);p.vel.setScalar(0);notice('Edge of the coast · turn inland',1)}
  contact(dt);herd.migrate(pos);fauna(dt)
  if(S.tool==='hands'&&!hands.busy&&!social.feeding&&!wings.feeding)fists.pose(dt,pitch)
  if(handLight())brandish.tick(dt,pitch,t);else brandish.hide()
  hands.fingers?.(dt,fists,bow,handLight(),social.feeding||wings.feeding||place)
  debris(dt)
  const walking=dist(last,pos)
  // Use the physical contact event. Keep a distance fallback only
  // for characters outside the leg controller.
  const motor=p.duel,plant=motor?.landings||0
  const footDown=motor?plant>heardFoot:(step+=walking)>(walking>.051?1.01:.74)
  heardFoot=plant
  if(motor)step=0
  if(walking>.065&&S.scute)p.useStamina(walking*.38)
  const {load,limit}=carried()
  const strain=cl((load-limit)/22)
  if(walking>.045&&strain)p.useStamina(walking*strain*2.1)
  p.loadStrain=strain
  const grounded=p.pos.y<terrain(pos.x,pos.z)+.16
  if(!grounded){
   landingSpeed=Math.max(landingSpeed,(last.y-p.pos.y)/dt);step=0
  }else if(landingSpeed>2.65){
   audio('fall',Math.min(.45,.052*landingSpeed),{speed:landingSpeed});step=0;landingSpeed=0
  }else{
   landingSpeed=0
   if(footDown&&walking>.003&&t-lastFoot>.146){step=0;lastFoot=t;audio('stepDirt',.14+Math.min(.08,walking))}
  }
  S.food=max(0,S.food-dt*.109-walking*.028);S.water=max(0,S.water-dt*.159-walking*.041)
  for(const fire of built)if(fire.leather?.visible){
   const f=cl(1-(fire.record[8]-S.age)/CURE)
   fire.leather.material.color.setRGB(.52-.29*f,.17-.10*f,.075-.047*f)
  }
  if(storm())for(let b of built)if(b.basin&&b.kind!=='still'){
   b.record[6]=min(2,(b.record[6]||0)+dt/18);b.basin.visible=b.record[6]>=1
  }
  if(storm()&&!(mobile()&&S.awning)&&!built.some(b=>b.kind==='shelter'&&yard.contains(b.box,pos,0)))S.food=max(0,S.food-dt*.052)
  if(!checkHealth(dt))return
  if(S.age>=78&&!S.milestone){S.milestone=true;notice('Three nights survived · the coast is yours to explore',7)}
  flash=max(0,flash-dt*1.34)
  if(auto>5){
   auto=0
   for(let o of items)if(o.gone&&!o.stump&&!o.quarried&&['fruit','stone','wood','seed','frond'].includes(o.kind)&&S.picked[o.id]&&S.picked[o.id]<=Math.floor(S.age/24)){o.root.visible=true;o.gone=false;delete S.picked[o.id]}
   save()
  }
  if(place)placeUpdate()
  scan();recycle(dt)
 }
 function call(base,duration,gain,animal){
  if(!muted)playSound('call',gain*1.95,{base,duration,animal})
 }
 // Some embedded browsers decline pointer lock after closing a panel.
 // Look still works over the canvas. Subsequent clicks can restore full rotation.
 function lockView(){
  if(document.documentElement.classList.contains('shore-touch'))return
  if(!document.pointerLockElement)try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
 }
 let firstLaunch=true
 function resume(){
  initSound()
  if(openedChest){openedChest.open=false;openedChest=null}
  playing=true;book=false
  ui.show();panel.attach();save()
  for(let n of beds)audio('amb-'+n,0,true)
  canvas.style.cursor='none'
  if(firstLaunch){
   firstLaunch=false
   if(location.hash.startsWith('#compare-')&&!kitTrial)for(let i=0;i<5;i++)motion(1/60)
   panel.initial()
   if(kitTrial&&location.hash==='#build'){
    pitch=-.24
    return openBook()
   }
  }
  if(!panel.opened)lockView()
 }
 let releasing=null
 function still(){
  flightline.pause()
  bodyVolume(false)
  brandish.pause()
  releasing=null;cast.cancel()
  if(quick)quickUp(quick.source,false)
  dial.end(false);belt.close()
  teeth.cancel();fists.pause();hands.release(true);hands.finishMeal();bow.cancel();social.stop();wings.release()
  for(let k of Object.keys(input.keys))input.keys[k]=false
  input.rmb=input.stab=input.lmb=pressed=false;attack=-1;hit=true
  for(let s of Object.values(sounds))s.volume=0
 }
 function openBook(animal=false){
  if(!playing||dead||panel.opened)return
  still();endPlace();book=true;canvas.style.cursor='';document.exitPointerLock?.();save();ui.pack(animal)
 }
 function closeBook(){book=false;resume()}
 function chart(){
  if(document.getElementById('chart'))return closeBook()
  if(book||place||wings.air)return
  still();book=true;canvas.style.cursor='';document.exitPointerLock?.();save()
  showChart(S,p,herd,trees,save,closeBook)
 }
 function respawn(){
  if(demo)return location.reload()
  S.food=70;S.water=77;S.hp=100;const home=built.find(b=>b.kind==='shelter'&&b.record[10]===S.restAt)||built.find(b=>b.kind==='shelter')
  S.x=home?home.x-.55*sin(home.box.a):0;S.z=home?home.z-.55*cos(home.box.a):-8;S.yaw=home?home.box.a+PI:0;S.age=24*Math.floor(S.age/24+1)+6.2
  leavePouch(S,pos)
  localStorage.setItem(KEY,JSON.stringify(S));location.reload()
 }
 function restart(){if(demo)return location.reload();if(confirm('Erase this coast, its buildings and your pack?')){localStorage.removeItem(KEY);location.reload()}}
 const ui=interfaceFor({save,dropGoods,freePlan,livestock,companion:()=>companion,p,S,stored,craft,can,costs,requires,carried,resume,closeBook,restart,respawn,tool:equipFromBelt,eat,campAt,transferCache})
 dressTool(p.sword,'axe',materials)
 if(kitTrial)tool('axe')
 const detail=equipmentDetail({renderer,scene,camera,bow})
 const panel=reviewPanel({detail,
  lab:kitTrial, save,active:()=>playing&&!book&&!dead&&!place,
  unlock(){still();book=true;canvas.style.cursor='';document.exitPointerLock?.();document.body.classList.add('reviewing')},
  back(){for(const o of Object.values(samples))o.visible=false;document.body.classList.remove('reviewing');resume()},
  show(id){
   if(!kitTrial||social.riding||social.perch||wings.air||place||!book)return
   for(const o of Object.values(samples))o.visible=false
   if(!['flame','torch'].includes(id)){
    S.lit=false
    if(S.age>=18)S.age=9
    if(id!=='sand'&&id!=='sky'&&id!=='palm')pitch=-.15
   }
   const gear={chop:'axe',mine:'pick',arrow:'bow',throw:'spear',torch:'hands',flame:'hands',punch:'hands',harvest:'hands',stick:'hands',stone:'hands'}
   if(['axe','pick','spear','bow'].includes(id)||gear[id]){
    S.eyes=!['punch','harvest','stick','stone','throw','chop','mine'].includes(id)
    S.lit=['torch','flame'].includes(id)
    if(S.lit){S.age=21;pitch=.025}
    if(!S.lit&&S.age>=18)S.age=9
    tool(gear[id]||id)
   }
   if(['run','walk','wrap','weave','vest','scute'].includes(id)){
    S.lit=false;S.eyes=false;tool('hands')
    if(['wrap','weave','vest','scute'].includes(id)){
     for(const layer of ['weave','vest','scute'])S[layer]=layer===id
     wear()
    }
   }
   if(['shelter','campfire','fence','mine','chop'].includes(id)){
    const o={campfire:'fire',mine:'basalt',chop:'palm'}[id]||id
    const target=items.filter(a=>a.kind===o&&!a.gone).sort((a,b)=>dist(pos,a)-dist(pos,b))[0]
    if(target){S.eyes=true;p.yaw=yawTo(pos,target);pitch=o==='fire'?-.31:o==='basalt'?-.21:-.11}
   }
   if(samples[id]){
    const o=samples[id],q=pos.clone().addScaledVector(forward(),.84)
    o.visible=true;o.position.copy(q);o.position.y=terrain(q.x,q.z)+({cup:.082,waterskin:.211,pouch:.002})[id]
    S.eyes=true;tool('hands');pitch=-1.05
   }
   if(['axe','spear','pick','bow','arrow'].includes(id))pitch=.045
   if(['sand','sky','rock','water','grass','plants','palm','bark','fibre','fruit','seed','stick','stone'].includes(id)){
    S.eyes=true;tool('hands')
    const kind={stick:'wood',stone:'stone',seed:'seed',fibre:'frond',fruit:'fruit',palm:'palm',bark:'palm',rock:'basalt'}[id]
    const focus=kind&&items.filter(o=>o.kind===kind&&!o.gone&&!o.stump).sort((a,b)=>dist(pos,a)-dist(pos,b))[0]
    if(focus){
     p.yaw=yawTo(pos,focus)
     pitch=id==='palm'?.75:id==='bark'?.08:id==='rock'?-.21:-atan2(pos.y+1.425-focus.root.position.y,dist(pos,focus))
    }
   }
   if(id==='water'){p.yaw=Math.PI*.58;pitch=-.09}
   if(id==='sky')pitch=.32
   if(id==='sand')pitch=-.48
   if(id==='palm')pitch=.65
  }
 })
 if(!stored&&trial==='route'){
  const [x,z,r]=trip.start
  pos.set(x,terrain(x,z),z);p.yaw=r;pitch=-.11;S.bow=true;S.bag.arrow=5
 }
 if(!stored&&trial==='archery'){
  tool('bow');pitch=-.022
  if(choice('gear')==='a'&&new URLSearchParams(location.search).get('from')==='gear')tool('hands')
 }
 if(!stored&&trial==='expedition'){
  p.yaw=[2.84,-1.89,-.39][S.run]
  if(S.run===1)tool('pick')
 }
 if(!stored&&trial==='flight'){pos.set(.74,terrain(.74,-14.74),-14.74);p.yaw=1.27}
 if(demo){flightline.reset();pitch=-.28}
 if(stored){pos.set(S.x,terrain(S.x,S.z),S.z);p.yaw=S.yaw;p.hp=S.hp;tool(S.tool);if(protection(S))wear()}
 for(let o of items.slice()){
  if(o.kind==='palm'&&S.stumps[o.id]){logSite(o,true);if(o.root.visible)down(o)}
  if(o.kind==='palm'&&S.picked['crown'+o.id]>Math.floor(S.age/24))o.root.children[0].children[1].scale.multiplyScalar(.72)
  if(!o.stump&&['glass','shell','plume','wood','stone','fruit','seed','frond'].includes(o.kind)&&S.picked[o.id]>Math.floor(S.age/24)){o.root.visible=false;o.gone=true}
 }
 for(const o of items)hands.restore(o)
 for(let a of herd)if(S.kills.includes(a.tag))a.root.visible=a.shadow.visible=false
 if(kitTrial){
  for(const [k,theta,d] of [['shelter',-1.6,6],['fire',-1.05,3.8],['fence',-2.42,5]]){
   for(let j=0;j<90;j++){
    const angle=theta+.055*(j%20)*(j%2?-1:1),r=d+Math.floor(j/20)
    const x=pos.x+sin(angle)*r,z=pos.z+cos(angle)*r
    if(yard.check(k,x,z,angle).reason)continue
    const rec=[k,x,z,angle];S.built.push(rec);build(rec);break
   }
  }
 }else for(let rec of S.built)build(rec)
 if(S.friend!=null&&herd[S.friend]?.root.visible){
  const follow=S.follow
  bond(herd[S.friend]);S.follow=follow
  const [x,z]=S.partner||[pos.x+1,pos.z+1];companion.root.position.set(x,terrain(x,z),z)
 }
 for(const a of herd){
  const at=S.parked[a.id];if(!at)continue
  a.root.position.set(at.x,terrain(at.x,at.z),at.z)
  a.yaw=a.root.rotation.y=at.yaw;a.hp=at.hp
 }
 for(const a of herd){
  const dead=S.carcasses?.[a.id]
  if(dead&&dead.tag===a.tag&&dead.ref===a.def.ref&&a.root.visible){
   a.root.position.set(dead.x,terrain(dead.x,dead.z),dead.z)
   fallen(a,items);a.carcass.servings=dead.servings
  }else restoreWounds(a,S.injuries?.[a.id],S.age)
 }
 if(trial==='observe'){
  const reviewHide=location.hash.startsWith('#compare-hide-')
  const a=herd[2],x=reviewHide?2.45:.2,z=-8.7
  a.root.position.set(x,terrain(x,z),z);a.home.copy(a.root.position);a.yaw=a.root.rotation.y=reviewHide?1.05:1.42
  a.trialRest=t+10
  const gap=a.big?9.8:a.pred?5.5*a.scale:5.7*a.scale
  pos.set(x,terrain(x,z+gap),z+gap);p.yaw=PI;
  if(reviewHide){
   // A clear, broadside starting point for the explicit hide test.
   // Keep the left part of the frame free for the rating controls.
   const spacing=a.big?1.52:1.19
   const dx=.46*gap*spacing,dz=.90*gap*spacing
   pos.set(x-dx,terrain(x-dx,z+dz),z+dz)
   p.yaw=yawTo(pos,a.root.position)+(camera.aspect>1.24?.24:0)
  }
  pitch=a.big?.18:-.046;S.eyes=true
 }
 if(!stored&&trial==='passage'){
  const a=herd[2],x=.14,z=-10
  S.food=S.water=100;S.saddle=true
  a.root.position.set(x,terrain(x,z),z);a.yaw=a.root.rotation.y=p.yaw=0
  pos.copy(a.root.position);bond(a);social.toggle(a);pitch=-.13
 }
 if(drill){
  const a=herd[6],prey=herd[2]
  const ridge=trial==='rex'&&prey.big
  const x=ridge?-26:.23,z=ridge?-30:-11.6
  const forward=trial==='rex'||trial==='hunt',d=trial==='hunt'?10:trial==='rex'&&prey.big?7:trial==='rex'&&prey.guard?4.52:trial==='rex'&&prey.pred?4.61:forward?4.72:(trial==='club'?2.58:3.26)*a.scale
  S.food=S.water=100;S.bridle=S.saddle=true
  a.root.position.set(x,terrain(x,z),z);a.home.copy(a.root.position);a.yaw=a.root.rotation.y=forward?0:PI
  if(trial==='hunt'){
   a.time=5;pos.set(x+2,terrain(x+2,z+d),z+d);p.yaw=yawTo(pos,a.root.position)
   if(new URLSearchParams(location.search).get('weapon')==='bow'){
    // Start broadside so the first decision is when to draw.
    a.yaw=a.root.rotation.y=-1.24
    S.bow=true;bag.arrow=8;S.sleepAmmo=false;S.eyes=true
    pitch=.109;tool('bow')
   }else{pitch=.12;S.spear=true;tool('spear')}
   if(new URLSearchParams(location.search).get('ground')==='ridge'){
    a.root.position.set(-28,terrain(-28,-23),-23);a.home.copy(a.root.position)
    for(const animal of herd)if(animal!==a)animal.root.visible=animal.shadow.visible=false
    a.yaw=a.root.rotation.y=-.14
    pos.set(-18.2,terrain(-18.2,-22),-22);p.yaw=yawTo(pos,a.root.position)
    pitch=.117;S.eyes=true
   }
  }else{
   prey.root.position.set(x,terrain(x,z+d),z+d);prey.home.copy(prey.root.position)
   prey.yaw=prey.root.rotation.y=1.48;prey.trialRest=t+24
   pos.copy(a.root.position);bond(a);social.toggle(a);pitch=-.21
   if(!forward)p.yaw=PI
   if(trial==='rex'&&(prey.pred||prey.guard||prey.big)){
    teeth.step(a,0)
    a.control.down=a.control.ty=prey.pred?.81:prey.def.mark==='club'?.98:.74
    if(prey.big){
     profileCam=true
     for(const other of herd)if(other!==a&&other!==prey)other.root.visible=other.shadow.visible=false
     if(!location.search.includes('run=living'))fallen(prey,items)
    }
   }
   if(trial==='rex'&&new URLSearchParams(location.search).get('run')==='timber'){
    const trunk=trees[0],z=trunk.z-9.7
    a.root.position.set(trunk.x,terrain(trunk.x,z),z);a.home.copy(a.root.position)
    pos.copy(a.root.position)
    prey.root.position.set(-5.3,terrain(-5.3,1),1);prey.home.copy(prey.root.position)
   }
  }
 }
 if(!stored&&trial==='ride'){
  const mode=choice('ride'),a=herd.find(h=>h.def.ref==={a:'Deinonychus',b:'Triceratops',c:'Brachiosaurus'}[mode])
  S.food=S.water=100;S.bridle=S.saddle=true
  if(a.big){S.deck=true;if(timberRide)S.awning=true}
  const x=a.big?-.75:a.pred?.49:-1.25,z=a.big?-1:a.pred?-11.6:-5.55-a.reach*a.scale
  a.root.position.set(x,terrain(x,z),z);a.yaw=a.root.rotation.y=0
  if(a.big)a.yaw=a.root.rotation.y=p.yaw=.62
  if(a.pred){
   const prey=herd.find(h=>h.def.ref==='Gallimimus')
   prey.root.position.set(x,terrain(x,z+1.94),z+1.94);prey.yaw=1.36;prey.trialRest=t+14
  }
  if(timberRide){
   const o=trees[0],z=o.z-9.7
   a.root.position.set(o.x,terrain(o.x,z),z);a.home.copy(a.root.position)
   a.yaw=a.root.rotation.y=p.yaw=0
  }
  pos.copy(a.root.position);bond(a);social.toggle(a);pitch=-.19
 }
 function armRelease(){
  if(releasing===p.sword)cast.manual()
 }
 function handle(e){
  e.stopImmediatePropagation()
  if(playing&&!dead&&!book){
   if(e.code==='KeyR'&&demo&&e.type==='keydown'&&!e.repeat){
    if(!social.riding&&!wings.air&&!place){flightline.reset();pitch=-.28}
    return
   }
   if(e.code==='KeyN'&&S.spyglass&&!flightline.active()&&!social.riding&&!wings.air&&!place){
    if(e.type==='keydown'){if(!e.repeat)flightline.glassDown(t);return}
    if(!flightline.glassUp()){S.eyes=!S.eyes;save()}
    return
   }
   if(e.type==='keydown'&&!e.repeat&&['Space','KeyP'].includes(e.code)&&!social.riding&&!social.perch&&!wings.air&&!place&&!p.ragdoll&&!p.rec&&!hands.busy&&!fists.held&&!bow.aiming&&!belt.active){
    if(flightline.request(e.code==='KeyP')){e.preventDefault();return}
   }
   if(flightline.active()&&e.code!=='KeyU'){
    if(e.type==='keydown'&&e.code==='Escape')openBook()
    else input.keys[e.code]=e.type==='keydown'
    return
   }
  }
  if(panel.handle(e))return
  if(book&&e.type==='keydown'&&!e.repeat){
   if(['Space','Enter'].includes(e.code)&&e.target?.closest?.('#book'))return
   if(e.code==='KeyH'&&document.getElementById('eat')){document.getElementById('eat').click();return}
   if(/^Digit[0-4]$/.test(e.code)){
    const k=['hands','axe','spear','pick','bow'][Number(e.code[5])]
    document.querySelector('#swapbar [data-arm="'+k+'"]')?.click();return
   }
  }
  if(e.code==='AltLeft'&&S.tool==='spear'&&!social.riding&&!wings.air){
   e.preventDefault()
   if(e.type==='keyup')thrustKey(false)
   else if(playing&&!book&&!place&&!dead&&!e.repeat&&!hands.busy){armRelease();thrustKey(true);armed=true;strike()}
   return
  }
  if(e.type==='keyup'){if(e.code==='KeyI')dial.end(true);if(e.code==='KeyT')teeth.release();if(e.code==='KeyQ'){
   if(playing&&!dead&&!book&&releasing&&!hands.busy&&!social.riding&&!wings.air&&!place){
    if(releasing===fists.held)fists.launch()
    else if(releasing===p.sword)cast.launch()
   }
   releasing=null;quickUp('key')
  };if(e.code==='KeyZ')quickUp('stow');if(e.code==='Dial')belt.close(true);if(e.code==='KeyC')p.crouch=false;if(e.code==='KeyE'&&!hands.mouse&&!hands.held?.retain)hands.release();if(e.code==='KeyG'){social.release();wings.release()}input.keys[e.code]=false;return}
  if(e.repeat)return
  if(e.code==='KeyP'&&e.shiftKey){
   if(playing&&!dead)save()
   document.exitPointerLock?.()
   if(drill){location.assign('../#hip');return}
   if(trial==='observe'){const n=Number(new URLSearchParams(location.search).get('animal'));location.assign([2,8,17,27,29].includes(n)?'../#w'+n:'../archive.html#d'+n);return}
   if(archivePass){location.assign('../#'+(trial==='flight'?'fly':'d1'));return}
   location.assign('./review.html#'+encodeURIComponent(new URLSearchParams(location.search).get('from')||'crest'))
   return
  }
  if(e.code==='Tab')e.preventDefault()
  if(e.code==='Enter'&&!playing)return resume()
  if(!playing||dead)return
  const c=e.code
  if(c==='KeyO'&&(trial==='passage'||teeth.active(social.riding))&&!book){profileCam=!profileCam;S.eyes=false;return}
  if(c==='KeyM')return chart()
  if((c==='KeyN'||c==='KeyV')&&!book){
   if(profileCam){profileCam=false;S.eyes=false;S.view='close'}
   else if(c==='KeyN')S.eyes=!S.eyes
   else if(S.eyes){S.view='close';S.eyes=false}
   else if(S.view==='high')S.eyes=true
   else S.view=S.view==='close'?'wide':'high'
   notice(S.eyes?'First person':{close:'Close view',wide:'Wide view',high:'High view'}[S.view]);save();return
  }
  if(dial.held){if(c==='Escape')dial.end(false);return}
  if(c==='KeyI'&&!book&&!place&&livestock()){
   if(livestock().bird)return openBook(true)
   if(!pressed&&!hands.busy&&!belt.active&&!teeth.held)dial.start()
   return
  }
  if(wings.air&&!book){
   if(c==='KeyG')wings.feed()
   if(c==='KeyT')wings.command?.()
   input.keys[c]=true
   return
  }
  if(social.riding&&!book&&['KeyB','Tab','Escape'].includes(c))return openBook(true)
  if(['KeyB','KeyI','Tab','Escape'].includes(c)){e.preventDefault();return place?endPlace():book?closeBook():openBook()}
  if(book)return
  if(social.perch){if(c==='KeyJ')social.toggle();else input.keys[c]=true;return}
  if(place&&c==='KeyQ'){
   blueprints=blueprints===lodgePieces?yardPieces:lodgePieces
   notice(blueprints===lodgePieces?'Building · Lodge':'Building · Yard')
   return
  }
  if(c==='KeyC'&&place){buildReach=buildReach>3.1?1.32:buildReach+.64;placeUpdate();return}
  if(c==='KeyC')p.crouch=true
  input.keys[c]=true
  if(place&&/^Digit[1-7]$/.test(c)){
   const k=blueprints[Number(c.slice(-1))-1]
   if(!can(k))return notice(requires(k)||'Gather '+Object.entries(costs[k]).filter(([id,n])=>n>bag[id]).map(([id,n])=>(n-bag[id])+' '+(id==='frond'?'fibre':id)).join(' and '))
   endPlace();place=k;rotation=0;ghost=yard.preview(k);placeUpdate();return
  }
  if(c==='KeyK'&&!place){
   salvaging=buildTarget();salvageTime=0
   if(!salvaging)notice('Face a wall, look up at a roof or down at a timber frame')
   return
  }
  if(hands.held?.retain&&c==="KeyG")return hands.release(true)
  if(hands.busy||wings.feeding||social.feeding)return
  if(!social.riding&&S.tool==='hands'&&!place){
   if(c==='KeyG'){
    const a=grazer(),food=a?.pred?bag.roast:bag.fruit
    const grip=['stone','wood'].includes(near?.kind)&&a!==companion&&!S.parked[a?.id]&&!food
    if(fists.open||fists.held||!wings.near()&&(!a||grip))return fists.toggle()
   }
   if(c==='KeyR'&&(fists.held||['stone','wood'].includes(near?.kind)))return fists.grab(near)
   if(c==='KeyE'&&fists.held)return fists.put(true)
   if(c==='KeyE'&&fists.busy)return
   if(fists.held&&['KeyJ','KeyG','KeyH','KeyY','KeyT'].includes(c))fists.put()
  }
  if(c==='KeyJ'&&!place){
   teeth.cancel();bow.cancel();pressed=false;attack=-1;social.toggle(companion)
   if(social.riding||social.perch){
    // Button releases while riding belong to the mount. Do not retain
    // a weapon guard or a pending punch when the rider steps off.
    input.stab=input.rmb=input.lmb=false;fists.pause()
   }
   return
  }
  if(social.riding){if(teeth.active(social.riding)&&c==='KeyT')return teeth.start(social.riding);if(c==='KeyT'||c==='KeyR')social.command(c==='KeyR');return}
  if(c==='KeyY'){
   if(companion&&cargo.kit(companion).load>0)return notice('Empty the saddlebags first · I')
   releaseCompanion()
  }
  if(c==='KeyT'&&companion){
   const a=companion
   if(a.def.mark==='wing'&&dist(pos,a.root.position)<12&&a.hp>0&&!a.sleep){
    if(a.work>t)return
    a.work=t+2;a.bite=.64
    return strikeMount(a,true)
   }
   if(dist(pos,a.root.position)>5)return notice('Call your companion closer')
   if(a.order||a.work>t)return notice('Give it a moment')
   const kind={horned:'palm',armoured:'vein'}[a.def.family]
   if(!kind)return notice((niche[a.def.mark]||jobs[a.def.family]))
   const target=items.find(o=>o.kind===kind&&dist(o,pos)<2.32&&cos(yawTo(pos,o)-p.yaw)>.1)
   if(!target)return notice(kind==='vein'?'Face a flint seam':'Face a standing palm')
   a.order={target,expires:t+9};notice(a.def.ref+' approaching · step aside')
  }
  if(c==='KeyR'&&S.tool!=='bow'&&!place&&!hands.busy&&!fists.held&&!pressed&&!releasing){quick={source:'key'};return quickUp('key')}
  if(c==='KeyQ'){
   if(!place&&!social.riding&&!wings.air&&(fists.held||['axe','spear','pick'].includes(S.tool))){
    releasing=fists.held||p.sword
    if(fists.held)fists.wind();else cast.wind(pressed||input.stab)
    return
   }
   return quickDown('key')
  }
  if(c==='Digit5'){bow.cancel();if(campAt()?.record[6]>=1&&!S.sips)drinkRoof();else sip()}
  if(c==='KeyE'){bow.cancel();use()}
  if(c==='KeyG'){bow.cancel();offer()}
  if(c==='Digit7'&&!place){
   if(!S.torch)return notice('Bind a torch in Camp · 1 wood and 2 palm fibre')
   if(fists.held)return notice('Free your hand first · E to pack')
   if(fists.open){fists.pause();S.lit=false}
   if(S.tool!=='hands'){tool('hands');S.lit=true}else S.lit=!S.lit
   if(S.lit)audio('spark',.26)
   save();return notice(S.lit?'Torch lit · Hold left and swing':'Torch stowed')
  }
  if(c==='KeyL')drinkRoof()
  if(c==='KeyH'||c==='Digit6'){bow.cancel();eat()}
  if(c==='KeyR'){if(place)rotation+=PI/4;else if(S.bow&&!bow.aiming)S.sleepAmmo=!S.sleepAmmo}
  if(c==='KeyZ')return quickDown('stow')
  if(c==='Dial'&&!place&&!bow.aiming&&!pressed&&!belt.active)belt.open()
  if(c==='KeyX'&&!place)return fists.held?fists.transfer():stow()
  if(c==='Digit4')tool('bow')
  if(c==='Digit0')return equipFromBelt('hands')
  if(c==='Digit1')tool('axe')
  if(c==='Digit2')tool('spear')
  if(c==='Digit3')tool('pick')
  if(c==='Space')p.jumpReq=true
  if(c==='KeyF')p.kickReq=true
  if(c==='KeyU'){silent=muted=!muted;bodyVolume(!muted);notice(muted?'Sound off':'Sound on')}
  if(c==='KeyX')endPlace()
 }
 for(let k of ['keydown','keyup'])window.addEventListener(k,handle,true)
 for(let name of ['mousedown','mouseup','mousemove','contextmenu'])window.addEventListener(name,e=>{
  if(name==='contextmenu')e.preventDefault()
  if(e.target!==canvas&&name!=='mouseup'&&!document.pointerLockElement)return
  e.stopImmediatePropagation()
  if(!playing||book||dead)return

  if(flightline.active()){
   if(name==='mousemove')flightline.move(e.movementX,e.movementY)
   if(name==='mousedown')lockView()
   return
  }
  if(flightline.glass){
   if(name==='mousemove'){p.yaw-=e.movementX*.00063;pitch=max(-1.36,min(1.553,pitch-e.movementY*.00054));p.pitch=pitch*.54}
   return
  }
  if(name==='mousemove'&&adjustAim()!==1&&!pressed&&!hands.busy&&!dial.held&&!belt.active){
   e={movementX:e.movementX*adjustAim(),movementY:e.movementY*adjustAim(),button:e.button,buttons:e.buttons}
  }
  if(dial.held){if(name==='mousemove')dial.move(e.movementX,e.movementY);return}
  if(social.perch){
   if(name==='mousemove'&&Number.isFinite(e.movementX+e.movementY)){
    p.yaw-=e.movementX*.0027
    pitch=max(-1.36,min(1.553,pitch-e.movementY*.0024));p.pitch=pitch*.54
   }
   return
  }
  if(e.button===1&&name==='mouseup')return quickUp('middle')
  if(e.button===1&&name==='mousedown'){e.preventDefault();return quickDown('middle')}
  if(e.button===2&&name==='mousedown'&&S.tool==='bow'&&!social.riding){bow.cancel();return}
  if(belt.active){if(name==='mousemove')belt.move(e.movementX,e.movementY);return}
  if(name==='mousedown'&&e.isTrusted)lockView()
  if(wings.air&&name==='mousedown'&&e.button===0)return wings.command?.()
  if(teeth.active(social.riding)){
   if(name==='mousedown'&&e.button===0)return teeth.start(social.riding)
   if(name==='mouseup'&&e.button===0)return teeth.release()
   if(name==='mousemove'&&teeth.move(e.movementX,e.movementY))return
   if(name!=='mousemove')return
  }
  if(social.riding&&name==='mousedown')return social.command(e.button===2)
  if((wings.air||social.riding)&&name!=='mousemove')return
  if(wings.feeding){if(name==='mousemove')wings.move(e.movementY);return}
  if(social.feeding){if(name==='mousemove')social.move(e.movementY);return}
  if(S.tool==='bow'&&!hands.busy&&!place&&e.button===0){
   if(name==='mousedown')return bow.start()
   if(name==='mouseup')return bow.release()
  }
  if(name==='mouseup'&&(e.button===2||e.button===0))fists.button(e.button,false)
  if(hands.busy){
   if(name==='mouseup'&&hands.held?.button===e.button&&hands.held.lift<.84)return hands.release(true)
   if(name==='mouseup'&&e.button===0&&hands.mouse)hands.release();if(name==='mousemove')hands.move(e.movementX,e.movementY);return}
  if(name==='mousedown'&&e.button===0&&!place)armRelease()
  if(S.tool==='spear'&&!place){
   if(name==='mousedown'||name==='mouseup'){
    if(e.button===2)input.rmb=name==='mousedown'
    if(e.button===0){pressed=name==='mousedown';input.lmb=pressed;sideTravel=0}
   }
   if(name==='mousemove'){
    const before=p.pitch
    aimMove(e.movementX,e.movementY)
    pitch=max(-1.36,min(1.553,pitch+(input.rmb?-e.movementY*.0022:p.pitch-before)))
    p.pitch=max(-1.15,min(.93,pitch*.68))
    if(pressed&&!input.rmb&&!input.stab){
     // A small correction of the aim is not a new blow.
     sideTravel+=Math.hypot(e.movementX,e.movementY)
     if(sideTravel>23){armed=true;strike(true);sideTravel=0}
    }
   }
   return
  }
  if(S.tool==='hands'&&!place){
   if(handLight()&&brandish.input(name,e))return
   if((name==='mousedown'||name==='mouseup')&&(e.button===0||e.button===2))return fists.button(handLight()&&e.button===2?0:e.button,name==='mousedown',near)
   if(name==='mousemove'){
    const before=p.pitch
    if(fists.move(e.movementX,e.movementY)){pitch=max(-1.36,min(1.553,pitch+p.pitch-before));return}
   }
  }
  if(name==='mousedown'&&e.button===0){if(place){use();return}
   if(pressed)return;pressed=true;returnWindow=0;armed=true;lastCutSide=0;wind=travel=stroke=sideTravel=0;}
  if(name==='mouseup'&&e.button===0)pressed=false
  if(name==='mousemove'){
   if(!Number.isFinite(e.movementX+e.movementY))return
   if(pressed&&S.tool!=='spear'){
    guide(e.movementX,e.movementY)
   }else{p.yaw-=e.movementX*.0027;pitch=max(-1.36,min(1.553,pitch-e.movementY*.0024));p.pitch=pitch*.54}
  }
 },true)
 document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement&&book)document.exitPointerLock();else if(!document.pointerLockElement)still()})
 addEventListener('pagehide',save);addEventListener('blur',()=>{if(playing&&!book&&!dead)openBook(!!wings.air||!!social.riding)})
 const fitOrbit=orbitArm()
 let reachView=0,reachRate=0,framing=0,approach=0,goal=0,lowerView=0
 // Use the same character and camera path for shoulder distance changes.
 addEventListener('wheel',e=>{
  if(!playing||book||dead)return
  e.preventDefault();e.stopImmediatePropagation()
  if(flightline.active())return
  if(flightline.glass)return flightline.zoomWheel(e.deltaY)
  if(place){buildReach=max(1.25,min(3.68,buildReach-Math.sign(e.deltaY)*.18));placeUpdate();return}
  if(teeth.active(social.riding)&&!S.eyes&&!profileCam){
   rideTrim=Math.max(-.83,Math.min(1.95,rideTrim+Math.sign(e.deltaY)*.18));return
  }
  if(S.tool==='spear'&&!social.riding&&!wings.air&&!hands.busy&&!place){
   reachWheel(e.deltaY)
   if(e.deltaY<0){armed=true;strike()}
   return
  }
  if(S.tool==='hands'&&!social.riding&&!wings.air&&!hands.busy&&!place&&(fists.open||fists.held||fists.busy||S.eyes))return fists.reach(e.deltaY)
  goal=Math.max(-.52,Math.min(1,goal-Math.sign(e.deltaY)*.2))
 },{capture:true,passive:false})
 const meter=timings(renderer)
 let displayScale=-1,filter=''
 const ceiling=()=>Math.min(2,Math.min(devicePixelRatio,1.24)*cfg.scale/100)
 function render(){
  const targetScale=cfg.auto?cfg.scale:-cfg.scale
  if(displayScale!==targetScale){
   if(displayScale!==-1||!cfg.auto||cfg.scale!==100)renderer.setPixelRatio(ceiling())
   displayScale=targetScale
  }
  const tone=cfg.color===100&&cfg.contrast===100?'none':'saturate('+cfg.color+'%) contrast('+cfg.contrast+'%)'
  if(filter!==tone){canvas.style.filter=tone;filter=tone}
  renderer.toneMappingExposure=.0099*cfg.exposure
  rain.material.opacity=cfg.rain*.0025
  const f=forward(),target=pos.clone(),view=presets[S.view]
  if(wings.air&&!S.eyes&&!legacySuffix){
   const lag=atan2(sin(wings.yaw-p.yaw),cos(wings.yaw-p.yaw))
   const angle=p.yaw+max(-.44,min(.44,lag*.58))
   f.set(sin(angle),0,cos(angle))
  }
  const shoulderView=playing&&!wings.air&&!social.riding&&!S.eyes
  const width=renderer.domElement.clientWidth||innerWidth,height=renderer.domElement.clientHeight||innerHeight
  const portrait=panel.opened&&width<680&&height>width
  const frameH=portrait?Math.ceil(height*.426):height
  const aspect=width/frameH
  if(camera.aspect!==aspect){camera.aspect=aspect;camera.updateProjectionMatrix()}
  // Keep the hands and the working end of a tool in a narrow field of view.
  const eyeFov=S.eyes?Math.max(defaultFov,68):defaultFov
  const fpFov=S.eyes&&camera.aspect<1?Math.min(113,2*Math.atan(Math.tan(eyeFov*PI/360)*1.23/camera.aspect)*180/PI):eyeFov
  const fov=Math.min(118,cfg.view+(shoulderView?Math.min(96,view[4]*Math.max(1,1+(1-camera.aspect)*.55)):fpFov))
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
  target.y+=1.29-.52*reachView+.18*approach-lowerView
  if(social.riding)target.y+=.26
  if(wings.air&&!legacySuffix)target.copy(wings.point).add(v(0,.82,0)).addScaledVector(f,1.35)
  sling()
  if(!playing&&demo){
   camera.position.set(pos.x-5.8,pos.y+3.89,pos.z+1.6);camera.lookAt(pos.x+9,pos.y-.92,pos.z)
  }else if(!playing){
   camera.position.set(-.92,2.23,-11.7);camera.lookAt(3.95,2.14,-3)
  }else{
   // Only the platform saddle needs deck clearance. A large animal
   // nearby must never drag the camera sideways or change zoom.
   framing=social.riding?.big?Math.max(1,social.riding.scale/1.48):0
   target.y+=framing*.94
   const shoulder=wings.air&&!legacySuffix?-.92*wings.bank:social.feeding?1.32:(shoulderView?view[1]:.77)+.095*approach
   const origin=target.clone().add(v(-shoulder*f.z,0,shoulder*f.x))
   const radius=wings.air&&legacySuffix?7.8:wings.air?(S.view==='wide'?13:S.view==='high'?10.7:9.55)+.12*wings.speed:social.riding?5.7:view[0]-1.29*approach
   const aimPitch=pitch-(wings.air&&S.view==='high'?.31:0)
   const dest=origin.clone().addScaledVector(f,-radius*cos(aimPitch));dest.y-=radius*sin(aimPitch)
   if(shoulderView){
    const fade=(1-.22*reachView)*(S.view==='high'?Math.max(.15,Math.min(1,1+pitch/1.05)):1)
    dest.y+=view[2]*fade
    origin.y+=(view[2]+view[0]*Math.tan(view[3]))*fade
   }
   if(!wings.air&&framing>.002){
    dest.addScaledVector(f,-3.38*framing);dest.y+=framing*2.61
    const offset=-5.1
    dest.x-=offset*f.z*framing;dest.z+=offset*f.x*framing
   }
   // A reach shortens the boom along its own axis. A fixed world-space
   // push would overshoot the shoulder pivot when looking down.
   if(shoulderView)dest.lerp(origin,.1*reachView)
   dest.y=max(dest.y,terrain(dest.x,dest.z)+.34)
   if(shoulderView)fitOrbit(t,target,dest,origin,herd,blockers)
   const path=new T.Line3(target,dest)
   if(!shoulderView)for(let o of blockers){
    if(wings.air||o.hp<=0)continue
    const c=v(o.x,0,o.z),w=path.closestPointToPointParameter(c,true)
    if(w>.06&&dist(path.at(w,v()),c)<o.r+.16){
      let keep=max(.88,dest.distanceTo(target)*w-o.r-.19)
      if(keep<dest.distanceTo(target))dest.sub(target).setLength(keep).add(target)
    }
   }
   camera.position.copy(dest);camera.lookAt(origin)
   if(shoulderView&&pitch>.23){
    // Once the boom meets the ground, orbit the view axis independently
    // of the camera's height so looking up doesn't stop at the ground.
    const blend=cl((pitch-.23)/.41),axis=camera.getWorldDirection(v())
    axis.lerp(f.clone().multiplyScalar(cos(pitch)).add(v(0,sin(pitch),0)),blend*blend*(3-2*blend))
    camera.lookAt(dest.clone().add(axis))
   }
   for(const a of herd)if(!S.kills.includes(a.tag)){
    const local=a.root.worldToLocal(dest.clone())
    const z=local.z
    const tail=a.big&&z< -1.7&&z> -9&&local.y<3&&abs(local.x)<.87+min(1,a.turn*a.turn)
    if(a===social.riding&&a.big&&(tail||abs(local.x)<1.6&&abs(z)<3.5&&local.y<3.7)){
     camera.position.y=max(camera.position.y,a.root.position.y+(tail?3.18:4.6)*a.scale)
     camera.lookAt(origin)
    }
    a.body.visible=shoulderView||a.big||a===social.riding||!(abs(local.x)<.78&&abs(z)<2.4&&local.y<2.1)
    for(const leg of a.legs)leg.foot.visible=a.body.visible&&!leg.lost
   }
  }
  if(playing&&!S.eyes&&drill&&social.riding&&trial!=='rex'&&S.view==='close'){
   const at=social.riding.root.position
   camera.position.copy(at).add(v(-5.71*f.z-4.1*f.x,2.52,5.71*f.x-4.1*f.z))
   camera.lookAt(at.clone().addScaledVector(f,-1.34).add(v(0,1.3,0)))
  }
  if(playing&&!S.eyes&&teeth.active(social.riding)){
   const a=social.riding,q=a.root.position,axis=v(sin(a.yaw),0,cos(a.yaw))
   // The saddle follows the thorax heading. Independent head tracking must
   // never swing the camera sideways or carry it into the rider.
   const wide=S.view==='wide',high=S.view==='high'
   if(profileCam){
    const snout=a.face.localToWorld(a.mouth.clone()),seek=a.framing||0
    camera.position.copy(q).addScaledVector(axis,1.55+seek*2.35+3.46*(a.liftFrame||0)).addScaledVector(v(axis.z,0,-axis.x),4.39+.65*(a.liftFrame||0))
    camera.position.y+=3.96-.82*seek
    const focus=q.clone().add(v(0,2.81,0)).lerp(snout,.94+seek*.05)
    focus.y-=(a.liftFrame||0)*Math.max(0,focus.y-q.y-1.6)*.54
    camera.lookAt(focus)
   }else{
    const down=Math.max(0,a.control?.down||0)
    camera.position.copy(q).addScaledVector(axis,wide?-5.98:high?-4.5:-2.76+1.23*down)
    camera.position.y+=rideHeight+(high?12.4:wide?8.7+.51*down:6.96+.21*down)
    camera.position.y=max(camera.position.y,terrain(camera.position.x,camera.position.z)+1.15)
    const focus=q.clone().addScaledVector(axis,high?4.18:6.75-.91*down)
    focus.y+=high?1.37:2.58-.86*down
    focus.addScaledVector(v(axis.z,0,-axis.x),.65*(a.control?.x||0))
    camera.lookAt(focus)
   }
  }else if(trial!=='passage')profileCam=false
  if(playing&&p.ragdoll&&!social.riding&&!wings.air){
   const pelvis=(p.ragdoll.P?.Hips||p.pos).clone()
   const nearest=herd.filter(a=>a.pred&&a.root.visible&&dist(pos,a.root.position)<8).sort((a,b)=>dist(pos,a.root.position)-dist(pos,b.root.position))[0]
   const chase=nearest?nearest.root.position.clone().sub(pelvis).setY(0).normalize():f
   const aim=pelvis.clone().addScaledVector(chase,.92).add(v(0,.57,0))
   camera.position.copy(pelvis).addScaledVector(chase,-2.36).add(v(-chase.z*3.13,2.1,chase.x*3.13))
   camera.position.y=max(camera.position.y,terrain(camera.position.x,camera.position.z)+.5)
   camera.lookAt(aim)
  }
  if(playing&&profileCam&&social.riding&&!teeth.active(social.riding)){
   const q=social.riding.root.position
   camera.position.copy(q).add(v(6.11,1.75,-.42))
   camera.lookAt(q.clone().add(v(0,1.63,-.88)))
  }
  if(playing&&S.eyes&&!p.ragdoll){
   const eye=p.bones.Head.getWorldPosition(v())
   // Lean the viewpoint past the collar when inspecting the floor.
   const dip=cl((-pitch-.55)/.85)
   camera.position.copy(eye).addScaledVector(f,.062+.164*dip*dip*(3-2*dip))
   camera.position.y+=.054
   // Ease down only through the unused look range. Never cross the vertical.
   const angle=pitch-Math.min(.25,Math.max(0,pitch+1.36)*.38)*reachView
   camera.lookAt(camera.position.clone().addScaledVector(f,cos(angle)).add(v(0,sin(angle),0)))
  }
  if(playing&&wings.air&&!S.eyes&&!legacySuffix)camera.rotateZ(-.09*wings.bank)
  if(playing&&!p.ragdoll)bow.sight(camera)
  // The head and the drawn bow each move the eye independently. Resolve
  // the *final* sight position against both moving rows of the jaws.
  if(playing&&S.eyes&&!p.ragdoll&&!wings.air&&!social.riding){
   for(const a of herd){
    if(!a.root.visible||a.weapon!=='crush'||dist(a.root.position,pos)>3.2*a.scale)continue
    for(const part of [a.muzzle,a.jaw]){
     const eye=part.worldToLocal(camera.position.clone())
     const upper=part===a.muzzle
     const ry=upper?.235:.177
     const y=(eye.y+(upper?.047:.233))/ry
     const x=eye.x/(eye.z<.1?.296:.233)
     const r2=x*x+y*y
     if(r2>=1||eye.z<-.32||eye.z>.68)continue
     const front=.36+.23*Math.sqrt(1-r2)
     if(eye.z<front){
      const offset=part.localToWorld(eye.setZ(front)).sub(camera.position)
      camera.position.add(offset.clampLength(0,.14))
     }
    }
   }
  }
  if(playing&&!dead&&!book)flightline.draw(!muted&&!document.hidden,pitch)
  camera.updateMatrixWorld()
  weather(1/60)
  if(playing&&!dead&&!book)vibration(camera,t)
  lighting(t,S.age,storm(),pos,herd,Math.min(1,lamp.intensity/14+fireLamp.intensity/4.8*cl(1-fireLamp.position.distanceTo(pos)/7)))
  updateRange(camera);updatePass(camera,1/60);updateTrees(camera);updateMarks(camera,t,S.age)
  if(playing&&!dead&&!book)bodyVolume(!muted&&!document.hidden)
  if(playing&&!dead&&!book)ui.hud({vitals:vitals(t,p.hp,S.water,S.food,p.stamina,muted||document.hidden?quiet:bodySound),blueprints,work:workLabel(),task:runHint(S,p,herd)||(S.untilRun>S.age?S.accomplished:''),trail:p.crouch&&!wings.air&&!social.riding&&!place?tracks.read(pos,p.yaw):'',grip:flightline.hint()||(social.perch?'A / D  Step off · Space  Jump · J  Sit down':teeth.active(social.riding)?(teeth.engaged?teeth.hint():teeth.eating?'Swallowing':teeth.held?'Release to open the jaws · Hold I  Orders · Tap I  Cargo · J  Dismount':"Mouse guides head · Hold to bite · A/D turn · Hold I  Orders · Tap I  Cargo · J  Dismount" ):social.label()||(!place&&!wings.air&&companion?.seat&&companion.hp>0&&dist(pos,companion.root.position)<=3.5?'Hold I  Orders · Tap I  Cargo  ·  J  Mount '+companion.def.ref:'')||bow.label()||hands.label()||(fists.held?'Hold '+fists.buttonName+' and sweep · X switch hand · Q release · E pack':fists.open?'Open hands · Hold either button and lift · G fists':S.tool==='hands'&&!place&&!social.riding&&!wings.air&&!wings.near()&&['wood','stone'].includes(near?.kind)?'Tap to punch · Hold and sweep · G grip · E + lift to pack':'')||(!place&&(wings.air||!loose(near)?wings.label():wings.near()?wings.label()+'   ·   Hold E + lift to collect':''))||(mobile()&&S.awning&&!loose(near)?'B  Cargo   ·   E  Rest   ·   G  Follow / wait':'')),grazer:grazer(),camp:campAt(),near,place,valid,why,msg:t<until?msg:'',flash,storm:storm()})
  coast.ridingDepth.value=(social.riding||wings.air)&&!S.eyes?camera.position.distanceTo(pos)+.95:0
  fpHead(p,playing&&(flightline.glass||!flightline.active()&&S.eyes)&&!p.ragdoll)
  if(portrait)renderer.setViewport(0,panel.east?0:height-frameH,width,frameH)
  if(detail.active)detail.paint(portrait,frameH,width,panel.east)
  else {
   // Visibility also represents life and harvesting state during ticks.
   // Cull for rendering only and restore the same values afterwards.
   const culled=[]
   if(flightline.glass)for(const o of [p.root,p.sword?.mesh])if(o?.visible){o.visible=false;culled.push(o)}
   for(const a of herd){
    const d=a.root.position.distanceToSquared(camera.position)
    const limit=flightline.glass?320:pos.x< -265?125:89
    if(d>(limit+8*a.scale)**2){
     for(const o of [a.root,a.shadow])if(o.visible){o.visible=false;culled.push(o)}
    }else if(d>45*45)a.detail(Math.sqrt(d))
   }
   meter.start()
   try{renderer.render(scene,camera)}finally{for(const o of culled)o.visible=true}
   meter.stop()
  }
  if(portrait)renderer.setViewport(0,0,width,height)
 }
 for(let i=0;i<32;i++)logic(1/60)
 p.sword.mesh.visible=!['hands','bow'].includes(S.tool)
 scan();ui.title();render()
 let last=performance.now(),acc=0,rendered=0,windowStart=last,count=0
 function frame(now){
  meter(now,playing&&!book&&!dead)
  if(!playing&&now-rendered<60){requestAnimationFrame(frame);return}
  rendered=now
  if(playing&&!book&&!dead){
   count++
   if(now-windowStart>1700){
    const fps=1000*count/(now-windowStart),ratio=renderer.getPixelRatio()
    if(cfg.auto&&fps<34&&ratio>Math.min(.73,ceiling()))renderer.setPixelRatio(Math.max(Math.min(.73,ceiling()),ratio-.15))
    else if(cfg.auto&&fps>56&&ratio<ceiling())renderer.setPixelRatio(Math.min(ceiling(),ratio+.05))
    count=0;windowStart=now
   }
  }else{count=0;windowStart=now}
  let dt=max(0,min(.112,(now-last)/1000));last=max(last,now)
  if(ending>0){
   acc+=dt
   while(acc>=1/60&&ending>0){
    logic(1/60);updateBlood(1/60);acc-=1/60;ending-=1/60
   }
   render()
   if(ending<=0)ui.end()
  }
  if(panel.opened&&!dead){
   if(kitTrial&&!detail.active){
    acc+=dt
    while(acc>=1/60&&!dead){motion(1/60);acc-=1/60}
   }
   render()
  }
  if(!book&&!dead){
   if(playing){
    acc+=dt
    while(acc>=1/60&&!dead){motion(1/60);acc-=1/60}
   }else{t+=dt;for(let a of herd)a.animate(dt,t)}
   render()
  }
  requestAnimationFrame(frame)
 }
 mountTouch({canvas,S,read:()=>({demo,gliding:flightline.active(),high:pos.y-terrain(pos.x,pos.z)>.19||Math.abs(pos.x+1696)<9&&Math.abs(pos.z)<9,air:wings.air,riding:social.riding,part,place,companion,near,carrying:!!fists.held,feeding:wings.feeding||social.feeding,wing:wings.near(),grazer:grazer()})})
 /* tests */
 requestAnimationFrame(frame)
}
