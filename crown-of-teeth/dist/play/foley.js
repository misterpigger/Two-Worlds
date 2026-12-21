import {cfg} from './tuning.js'
import {variant} from './choices.js'

// Each bank has four designs and three takes per design. Decode once,
// then play slices directly on the audio thread, with no HTML media churn.
export const soundOptions=[
 ['sound-hit','Body impacts','Fist and hide|Deep thump|Sharp slap|Heavy club'],
 ['sound-step','Footfalls','Soft sand|Dry earth|Leaf litter|Bare rock'],
 ['sound-air','Swing','Broad sweep|Quick jab|Heavy rush|Long whistle'],
 ['sound-wood','Chopping','Bark split|Green wood|Dry splinters|Hollow trunk'],
 ['sound-ore','Mining','Stone chip|Hard seam|Loose scree|Boulder crack'],
 ['sound-jaw','Biting','Heavy clamp|Tooth strike|Soft tissue|Bone crunch'],
 ['sound-rend','Tearing','Wet pull|Ripping hide|Deep rupture|Tendon snap'],
 ['sound-lift','Gathering','Hand rub|Dry scrape|Leaves|Grit'],
 ['sound-string','Bow release','Gut string|Split cane|Heavy stave|Tight sinew'],
 ['sound-fall','Landing','Sand thud|Deep impact|Earth and leaves|Double thump'],
 ['sound-craft','Crafting','Cord pull|Dry grass|Knapped edge|Peg and mallet'],
 ['sound-spark','Torch ignition','Tinder|Breath|Pitch crackle|Resin rush'],
 ['sound-voice','Animal calls','Chest rumble|Double alarm|Resonant bellow|Breathy bark']
]
const length={hit:.48,step:.56,air:.49,wood:.68,ore:.74,jaw:.58,rend:.8,lift:.36,voice:2.4,string:.54,fall:.88,craft:.72,spark:.81}
const group={hitLeather:'hit',stepDirt:'step',swingCleaver:'air',crush:'wood',block:'ore',bite:'jaw',tear:'rend',pickup:'lift',call:'voice',string:'string',fall:'fall',craft:'craft',spark:'spark'}
const banks=new Map(),sequence={},last={},active=new Set()
let ctx,bus,preview,cue=0
function load(key){
 if(!banks.has(key)){
  const url=new URL('./foley/'+key+'.mp3?v=24',import.meta.url)
  banks.set(key,fetch(url).then(r=>{if(!r.ok)throw Error(key);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).catch(()=>{banks.delete(key);return null}))
 }
 return banks.get(key)
}
export function initSound(){
 if(!globalThis.AudioContext)return
 try{
  if(!ctx){
   ctx=new AudioContext()
   bus=ctx.createDynamicsCompressor()
   bus.threshold.value=-12;bus.ratio.value=4;bus.knee.value=9;bus.attack.value=.004;bus.release.value=.15
   bus.connect(ctx.destination)
   for(const k of Object.keys(length))load(k)
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  return true
 }catch{return false}
}
const blend=[],spatial=new Set()
const clamp=x=>Math.min(1,Math.max(0,x))
let scene,spatialTick=0
export function soundScene(refs){scene=refs}

// Keep A and B available in isolation in the review panel. In play,
// crossfade the two beds over the same transition as the dune material.
export function coastMix(balances,listen){
 if(ctx&&spatial.size&&ctx.currentTime>=spatialTick){
  for(const s of spatial)position(s)
  spatialTick=ctx.currentTime+.046
 }
 const mode=variant('ambience')
 if(listen||mode>=2||!scene)return balances[mode]
 const {pos,bank}=scene
 const inland=clamp((bank(pos.z)-pos.x-6)/17)
 const w=inland*inland*(3-2*inland)
 for(let i=0;i<balances[0].length;i++)blend[i]=balances[0][i]+(balances[1][i]-balances[0][i])*w
 return blend
}

function surface(){
 const {pos:{x,z},bank,river,terrain,track}=scene
 if(terrain(x,z)<.045)return 4
 if(Math.hypot(x+32,z+12)<5.4)return 3
 if(bank(z)-x<10)return 0
 if(track?.(x,z)<1.3||Math.abs(x-river(z))<2.8||z<-19)return 1
 return 2
}

function design(key,event){
 const a=event.animal
 if(key==='step'&&scene)return surface()
 if(key==='fall'){
  // Keep the old C take accessible only as a review reference.
  if(a)return a.big||a.scale>=1.35?3:a.scale<.78?0:1
  if(event.speed>=7.7)return 3
  return event.speed>=5.4&&scene&&surface()!==0?1:0
 }
 if(key==='craft'&&event.recipe){
  if(['axe','pick','spear','edge','arrow','points','dart','scute'].includes(event.recipe))return 2
  if(['shelter','fence','fire','deck','cup','porter'].includes(event.recipe))return 3
  if(['weave','torch','bandage','resin','awning'].includes(event.recipe))return 1
  return 0
 }
 if(key==='voice'){
  if(a?.runner)return 1
  if(a?.def?.ref==='Parasaurolophus'||a?.def?.ref==='Corythosaurus')return 2
  if(a?.big||a?.weapon==='crush'||a?.def?.ref==='Tyrannosaurus')return 0
  if(a)return 3
  return event.base>172?1:event.base<100?0:3
 }
 return variant('sound-'+key)
}

// Coarse horizontal obstruction test, only when a call or collapse
// starts. A rock removes more high frequencies than a palm trunk.
function blocked(list,x,z,dx,dz,d2){
 if(!list||d2<2.25)return false
 for(const o of list){
  if(!o.r||o.fallen||o.hp<=0||o.root?.visible===false)continue
  const u=o.x-x,v=o.z-z,t=(u*dx+v*dz)/d2
  if(t>.03&&t<.97&&(u-t*dx)**2+(v-t*dz)**2<o.r*o.r)return true
 }
 return false
}
function position(s){
 // Camera orientation with listener anchored to the player's body.
 // Camera pullback and orbit must never move the acoustic listener.
 const m=scene.camera.matrixWorld.elements,p=scene.pos,r=s.animal.root.position
 const x=r.x-p.x,y=r.y-p.y+s.height-1.42,z=r.z-p.z,t=ctx.currentTime
 if(!Number.isFinite(x+y+z))return
 const {pan}=s
 pan.positionX.setTargetAtTime(m[0]*x+m[1]*y+m[2]*z,t,.016)
 pan.positionY.setTargetAtTime(m[4]*x+m[5]*y+m[6]*z,t,.016)
 pan.positionZ.setTargetAtTime(m[8]*x+m[9]*y+m[10]*z,t,.016)
}
function localize(animal,amp,fall){
 if(!animal?.root?.position||!scene?.camera?.matrixWorld||!ctx.createPanner||spatial.size>=3)return
 const {pos,solids,trees}=scene
 const dx=animal.root.position.x-pos.x,dz=animal.root.position.z-pos.z,d2=dx*dx+dz*dz
 const muffled=blocked(solids,pos.x,pos.z,dx,dz,d2)?1750:blocked(trees,pos.x,pos.z,dx,dz,d2)?4100:12000
 const filter=ctx.createBiquadFilter(),pan=ctx.createPanner()
 filter.type='lowpass';filter.Q.value=-.1
 filter.frequency.value=Math.min(muffled,14000/(1+.049*Math.sqrt(d2)))
 pan.panningModel='HRTF';pan.distanceModel='inverse'
 // Fall gain is already distance-compensated by the simulation.
 pan.refDistance=4;pan.rolloffFactor=fall?0:.46
 amp.connect(filter);filter.connect(pan);pan.connect(bus)
 const s={animal,pan,filter,height:fall?.25:(animal.scale||1)*(animal.big?2.45:1.4)}
 position(s);spatial.add(s)
 return s
}

function start(key,gain,event,trial){
 if(!key||!(gain>0)||!initSound())return
 const t=ctx.currentTime,style=trial?variant('sound-'+key):design(key,event)
 if(!trial){
  if(t-(last[key]??-10)<(key==='voice'?.86:.039))return
  last[key]=t
 }
 const pick=trial?0:((sequence[key]??0)+1+(Math.random()>.5?1:0))%3
 if(!trial)sequence[key]=pick
 const id=cue
 load(key).then(buffer=>{
  if(!buffer||(!trial&&ctx.currentTime-t>.24)||(trial&&cue!==id))return
  if(active.size>=14)active.values().next().value.stop()
  const src=ctx.createBufferSource(),amp=ctx.createGain(),now=ctx.currentTime
  let factor=1
  if(key==='lift')gain*=.48
  if(!trial){
   if(key==='voice'){
    const a=event.animal
    factor=a?Math.max(.76,Math.min(1.25,Math.pow(1.07/(a.scale||1),.31))):1
   }else if(key==='string'){
    const draw=clamp(event.draw??1)
    factor=.76+.31*draw;gain*=.47+.62*draw
   }else if(key==='fall')factor=style===3?.9:1
   else if(key==='step')factor=.96+.12*clamp((gain-.14)/.08)
   else if(key==='hit'||key==='wood'||key==='ore')factor=1.13-.36*gain
  }
  src.buffer=buffer;src.playbackRate.value=trial?1:factor*(.964+.072*Math.random())
  amp.gain.value=Math.min(.91,gain*1.21)*(key==='step'?.71:1)*cfg.sounds*.01
  src.connect(amp)
  const space=trial?null:localize(event.animal,amp,key==='fall')
  if(!space)amp.connect(bus)
  active.add(src)
  if(trial)preview=src
  src.onended=()=>{
   if(preview===src)preview=null
   active.delete(src);src.disconnect();amp.disconnect()
   if(space){space.pan.disconnect();space.filter.disconnect();spatial.delete(space)}
  }
  const span=length[key]
  src.start(now,(style*3+pick)*span,span-.008)
 })
}
export function previewSound(key){
 const bank=key.replace(/^sound-/,'')
 if(!Object.hasOwn(length,bank))return
 cue++
 preview?.stop()
 start(bank,.45,{},true)
}
export function playSound(name,gain=.25,context=120){
 start(group[name.split('-')[0]],gain,typeof context==='number'?{base:context}:context||{},false)
}

// Short, dry body sounds share the effects compressor. No looping sources
// continue after a pause. A single mono noise bed supplies the airflow.
let bodyBus,wind
export function bodyVolume(enabled){
 if(!ctx||!bodyBus)return
 const g=bodyBus.gain,wanted=enabled?cfg.sounds*cfg.body*.0001:0
 if(bodyBus.level!==wanted){
  bodyBus.level=wanted;g.setTargetAtTime(wanted,ctx.currentTime,.012)
 }
}
export function bodySound(key,amount){
 if(!ctx||ctx.state!=='running'||!cfg.sounds||!cfg.body)return
 if(!bodyBus){
  bodyBus=ctx.createGain();bodyBus.gain.value=cfg.sounds*cfg.body*.0001;bodyBus.connect(bus);bodyVolume(true)
  wind=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const data=wind.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 const start=ctx.currentTime+.005,variation=.94+.12*Math.random()
 function note(delay,len,from,to,vol,attack,q=0){
  const t=start+delay,amp=ctx.createGain(),g=amp.gain
  g.setValueAtTime(0,t);g.linearRampToValueAtTime(vol*amount,t+attack)
  g.exponentialRampToValueAtTime(.0001,t+len);amp.connect(bodyBus)
  let src,f
  if(q){
   src=ctx.createBufferSource();src.buffer=wind
   const filter=ctx.createBiquadFilter();filter.type='bandpass'
   filter.Q.value=q;f=filter.frequency;src.connect(filter);filter.connect(amp)
  }else{src=ctx.createOscillator();f=src.frequency;src.connect(amp)}
  f.setValueAtTime(from*variation,t);f.exponentialRampToValueAtTime(to*variation,t+len)
  if(q)src.start(t,Math.random()*.95);else src.start(t)
  src.stop(t+len+.01)
 }
 if(key==='heart'){
  for(const [t,hz,v] of [[0,96,.31],[.205,119,.19]]){
   note(t,.23,hz,41,v,.023);note(t,.156,hz*1.83,76,v*.28,.016)
   note(t,.13,264,95,v*.7,.02,.8)
  }
 }else if(key==='breath'){
  note(0,.41,1150,1980,.27,.15,1.3);note(.015,.39,560,940,.18,.11,1)
  note(.42,.56,1220,475,.43,.115,1.55);note(.43,.45,440,280,.32,.076,.9)
 }else if(key==='pain'){
  note(0,.33,730,2070,.59,.044,1.1);note(0,.38,340,155,.54,.055,2)
  note(.057,.39,164,88,.079,.041);note(.058,.29,322,168,.043,.039)
 }else if(key==='throat'){
  note(0,.105,2150,900,.19,.012,2.4);note(.125,.22,335,118,.57,.047,3.8)
  note(.24,.18,188,410,.41,.026,2.8);note(.42,.51,980,510,.25,.079,1.46)
 }
}

import {footSound,footForce} from './tread.js'
const pads=new Map(),beats=[]
let nextStep=0
export function tread(a,pos,t,material,mute){
 const event=a.footfall
 if(!event||a.heardStep===event.serial)return
 a.heardStep=event.serial
 if(a.hp<=0||a.sleep||a.haul)return
 const {gain,rate,kick}=footForce(a,event,pos)
 if(kick>.0003&&cfg.rumble>0){
  if(beats.length===6)beats.shift()
  beats.push({t,kick,side:event.side})
 }
 if(mute||gain<.014||!ctx||ctx.state!=='running'||ctx.currentTime<nextStep||!cfg.heavy||!cfg.sounds||spatial.size>=3)return
 const take=event.serial%3,key=material*3+take
 if(!pads.has(key)){
  const wave=footSound(ctx.sampleRate,material,take)
  const pad=ctx.createBuffer(1,wave.length,ctx.sampleRate)
  pad.copyToChannel(wave,0);pads.set(key,pad)
 }
 const amp=ctx.createGain(),src=ctx.createBufferSource()
 amp.gain.value=gain*cfg.heavy*cfg.sounds/10000
 src.buffer=pads.get(key);src.playbackRate.value=rate
 src.connect(amp)
 const s=localize({root:{position:{x:event.x,y:event.y,z:event.z}}},amp,true)
 if(!s)return
 src.onended=()=>{spatial.delete(s);s.pan.disconnect();s.filter.disconnect();amp.disconnect();src.disconnect()}
 nextStep=ctx.currentTime+.072;src.start()
}
export function vibration(camera,t){
 let y=0,x=0
 for(let i=beats.length-1;i>=0;i--){
  const b=beats[i],age=t-b.t
  if(age<0||age>.39){beats.splice(i,1);continue}
  const k=b.kick*Math.exp(-age*12)
  y-=Math.sin(age*57)*k;x+=b.side*Math.sin(age*33)*k*.23
 }
 const cap=v=>Math.max(-.021,Math.min(.021,v*cfg.rumble*.01))
 camera.position.y+=cap(y)
 camera.position.x+=cap(x)
}

// Air moving over the stitched trailing edges. Use the same audio bus as
// footsteps so mute and changing devices don't create a second sound mix.
export function slipstream(){
 let hiss,filter,source,last=false
 return function wind(air,clearance=99){
  if(!ctx||!bus)return
  if(!air&&!last)return
  if(!hiss){
   const b=ctx.createBuffer(2,ctx.sampleRate*3,ctx.sampleRate)
   for(let j=0;j<2;j++){
    const ch=b.getChannelData(j)
    for(let i=0;i<ch.length;i++)ch[i]=2*Math.random()-1
   }
   source=ctx.createBufferSource();source.buffer=b;source.loop=true
   filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=1.36
   hiss=ctx.createGain();hiss.gain.value=0
   source.connect(filter).connect(hiss).connect(bus);source.start()
  }
  const time=ctx.currentTime
  last=!!air
  if(!air){hiss.gain.setTargetAtTime(0,time,.047);return}
  const v=Math.min(1.35,air.speed/38),pass=Math.max(0,1-clearance/34)
  const ripple=Math.sin(time*5+Math.sin(time*2.7))+.37*Math.sin(time*14)
  filter.frequency.setTargetAtTime(148+v*v*925+ripple*45+pass*640,time,.094)
  hiss.gain.setTargetAtTime((.07+.106*v+.032*Math.abs(air.bank)+.021*ripple+.055*pass)*v*cfg.amb*.01,time,.13)
 }
}
