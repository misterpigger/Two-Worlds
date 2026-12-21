import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {animal,hide} from './fauna.js'

import {stock} from './range.js'
import {prepare} from './basalt.js'
import {prepare as oldPrepare} from './live/basalt.js'
const $=s=>document.querySelector(s),canvas=$('canvas'),status=$('#state'),time=$('input')
const slot=Math.max(0,Math.min(29,Math.trunc(Number(new URLSearchParams(location.search).get('animal')??25)||0)))
const recent=[2,8,17,27,29,9,11,16,26].includes(slot)
const current=[2,8,17,27,29].includes(slot)
const oldDef=current?(await import('./third/range.js')).stock[slot]:stock[slot]
const before=await import(current?'./third/fauna.js':recent?'./second/fauna.js':'./live/fauna.js')
if(recent){
 $('#a').textContent='STUDY II';$('#b').textContent='STUDY III'
 const b=$('#view').children;b[0].textContent='II';b[2].textContent='III'
 $('#cam').children[4].textContent='Shoulder'
 if([17,8,27,9,26].includes(slot))$('#action').children[2].textContent=slot===27?'Rake':slot===17?'Display':slot===8?'Flare':'Ram'
}
const def=stock[slot],rex=slot===25
$('small').textContent=def.ref
$('#back').href='../#d'+slot
if(current){
 $('#a').textContent='STUDY III';$('#b').textContent='STUDY IV'
 const labels=$('#view').children;labels[0].textContent='III';labels[2].textContent='IV'
 $('#back').href='../#w'+slot
 const link=document.querySelector('a[href*="film"]')
 if(link){link.href='../#w'+slot;link.textContent='On the island'}
}
const context=canvas.getContext('webgl2',{antialias:true})
if(!context)throw Error('This viewer needs WebGL 2. Open the stills to compare both versions.')
const renderer=new T.WebGLRenderer({canvas,context})
const glExt=context.getExtension('WEBGL_debug_renderer_info')
mapSettings()
function mapSettings(){
 // Emulation can take more than a second per frame at device resolution.
 // Keep the orbit controls responsive even without a native graphics driver.
 renderer.userDataFallback=glExt&&/swiftshader|llvmpipe/i.test(context.getParameter(glExt.UNMASKED_RENDERER_WEBGL))
}
const camera=new T.PerspectiveCamera(42,1,.04,490)
const scene=new T.Scene(),world=new T.Group(),map={weak:renderer.userDataFallback},fallback=null
scene.background=new T.Color(0x323838)
scene.add(world)
const key=new T.DirectionalLight(0xffe6c0,2.69),rim=new T.DirectionalLight(0xbde2ff,1.71)
key.castShadow=true;key.shadow.mapSize.setScalar(map.weak?256:1024)
scene.add(new T.HemisphereLight(0xd8efff,0xbda288,2.1),key,key.target,rim)
rim.position.set(-2,3,-4)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
const ground=new T.Mesh(new T.PlaneGeometry(200,200).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.48}))
ground.receiveShadow=true;scene.add(ground)
const kits=rex?await Promise.all(['live/animals/Basalt.glb','animals/Basalt.glb'].map(async(path,i)=>(i?prepare:oldPrepare)((await new GLTFLoader().loadAsync(path)).scene))):[null,null]
const herd=[before.animal,animal].map((create,i)=>create(world,new T.MeshBasicMaterial({visible:false}),(i?hide:before.hide)(),i?def:oldDef,1,-4,0,2,()=>0,kits[i]))
const pace=Math.min(1.35,Math.max(.5,def.size*.67))
let reach=0,high=0,low=0,mid=0
const {sin,cos,PI}=Math,V=(...a)=>new T.Vector3(...a),cl=x=>Math.min(1,Math.max(0,x)),s=x=>cl(x)**2*(3-2*cl(x))
let action=0,t=0,mode=1,angle=1.55,elev=.11,zoom=1,focus=0,paused=false,rate=1,dirty=true,portrait,W,H
const durations=[5.7,5.6,3.8]
function step(dt,reset=false){
 const bite=action===2,turn=action===1
 const arc=turn?1.98*t/5.6:0
 const yaw=turn?.62-arc:0
 const attack=bite?s((t-.42)/.9)-s((t-1.97)/1.31):0
 const bitePhase=bite?(recent?(t<.42||t>=1.68?0:1-(t-.42)/1.26):1-s((t-.53)/1.17)):0
 const snap=bite?s((t-1.1)/.33)-s((t-1.6)/.48):0
 const x=turn?1.65+3.82*pace*(cos(yaw)-cos(.62)):1.55
 const z=turn?-3.1+3.82*pace*(sin(.62)-sin(yaw)):bite?-.8+.54*attack+.15*snap:-4+t*1.52*pace
 const gape=bite?.074+.643*(s((t-.3)/.78)-s((t-1.14)/.23))+.125*(s((t-2.1)/.44)-s((t-2.56)/.55)):.09+.029*sin(2*t)
 for(const a of herd){
  const pos=a.root.position,dx=x-pos.x,dz=z-pos.z
  a.speed=reset?0:Math.min(2.4,Math.hypot(dx,dz)/dt)
  a.omega=reset?0:(yaw-a.yaw)/dt
  a.root.rotation.y=a.yaw=yaw
  pos.set(x,0,z)
  a.control=rex?{x:turn?-.5*(1-s((t-4.25)/1.35)):bite?.28*snap:.052*sin(t*1.73),down:bite?.05+.49*attack+.23*snap:.09+.022*sin(2*t),gape,pull:snap*.24,brace:snap*.38}:null
  a.bite=rex?snap:bitePhase
  if(reset){a.resetMotion=true;a.phase=2;a.lastLift=null;a.braced=.2;for(const leg of a.legs){leg.plant=null;leg.f=1}}
  a.animate(dt,t+3)
 }
}
function restart(){
 t=0;step(1/30,true)
 for(let i=0;i<18;i++){for(const a of herd)a.skipMesh=i<17;step(1/30)}
 dirty=true
}
function resize(){
 portrait=matchMedia('(max-aspect-ratio:1/1)').matches
 const scale=Math.min(fallback?.95:map.weak?.7:1.55,devicePixelRatio,(fallback?1140:map.weak?840:2000)/canvas.clientWidth)
 renderer?.setPixelRatio(1)
 W=Math.round(canvas.clientWidth*scale);H=Math.round(canvas.clientHeight*scale)
 if(renderer)renderer.setSize(W,H,false);else{canvas.width=W;canvas.height=H};dirty=true
}
function draw(){
 const split=mode===1,w=split&&!portrait?Math.floor(W/2):W,h=split&&portrait?Math.floor(H/2):H
 const a=herd[0],pos=a.root.position,yaw=a.yaw
 const target=pos.clone().add(V(mid*sin(yaw),high*.48,mid*cos(yaw)))
 let d=reach
 if(focus===1){
  target.copy(a.face.getWorldPosition(V())).add(V(.14*sin(yaw),-.06,.14*cos(yaw)).multiplyScalar(def.size))
  d=def.size*(rex?1.65:1.55)*Math.max(1,def.snout*.82)
 }
 if(focus===2){target.copy(pos).add(V(0,.27,-.11).multiplyScalar(def.size));d=1.44*def.size}
 if(focus===3&&recent){target.copy(a.body.localToWorld(V(.225,slot===27?1.26:1.074,.44)));d=(slot===27?1.4:1.04)*def.size}
 else if(focus===3){target.copy(herd[1].body.localToWorld(V(.19,.935,1.05)));d=.91*def.size}
 if(focus===4){target.copy(a.body.localToWorld(V(.19,1.02,.08)));d=1.58*def.size}
 camera.aspect=w/h;camera.fov=32;camera.updateProjectionMatrix()
 const dist=(focus?Math.max(1,1/camera.aspect)*d:Math.max(high*1.38,d*1.15/camera.aspect))*1.89*zoom
 const theta=angle+(focus?yaw:action===1?.3*yaw:0)
 camera.position.copy(target).addScaledVector(V(sin(theta)*cos(elev),sin(elev),cos(theta)*cos(elev)),dist)
 camera.lookAt(target);camera.updateMatrixWorld()
 key.target.position.copy(target)
 key.position.copy(target).addScaledVector(V(1.7,2,1.9),d)
 Object.assign(key.shadow.camera,{left:-d,right:d,bottom:-d,top:d,near:.005,far:d*6})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.0003;key.shadow.normalBias=.001*d
 renderer?.setScissorTest(true)
 for(let i=0;i<2;i++){
  if(!split&&mode!==i*2)continue
  for(let j=0;j<2;j++)herd[j].root.visible=herd[j].shadow.visible=i===j
  const x=split&&!portrait?i*w:0,y=split&&portrait?(1-i)*h:0
  if(focus===1){
   const f=herd[i].face.getWorldPosition(V()).add(V(.19*sin(yaw),-.071,.19*cos(yaw)).multiplyScalar(def.size))
   camera.position.copy(f).addScaledVector(V(sin(theta)*cos(elev),sin(elev),cos(theta)*cos(elev)),dist)
   camera.lookAt(f);camera.updateMatrixWorld()
   key.target.position.copy(f)
   key.position.copy(f).addScaledVector(V(1.7,2,1.9),d)
  }
  if(fallback){fallback.paint(herd[i],camera,w,h,x,H-y-h);continue}
  
  renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h)
  renderer.shadowMap.needsUpdate=true
  renderer.render(scene,camera)
 }
 time.value=t/durations[action]*1000;dirty=false
}
function buttons(id,cb){
 const group=[...document.querySelectorAll('#'+id+' button')]
 group.forEach((b,i)=>b.onclick=()=>{group.forEach(x=>x.setAttribute('aria-pressed',x===b));cb(i);dirty=true})
}
buttons('view',i=>{mode=i;$('#a').hidden=i===2;$('#b').hidden=i===0;$('#divider').hidden=i!==1;$('#b').style.cssText=i===2?'left:2%;top:15px':''})
buttons('action',i=>{action=i;restart();pause(false)})
buttons('cam',i=>{focus=Math.max(0,i-1);angle=i===1?.18:i===4?1.12:1.52;elev=i===4?.025:.1;zoom=i===1?.92:1})
function pause(v){paused=v;$('#pause').textContent=v?'Play':'Pause'}
$('#pause').onclick=()=>pause(!paused)
$('#rate').onclick=e=>{rate=rate===1?.5:1;e.target.setAttribute('aria-pressed',rate===.5)}
$('#replay').onclick=()=>{restart();pause(false)}
time.oninput=()=>{
 pause(true)
 const dest=durations[action]*time.value/1000
 restart()
 while(t<dest){
  const dt=Math.min(1/40,dest-t)
  t+=dt
  for(const a of herd)a.skipMesh=t<dest-.03
  step(dt)
 }
 dirty=true
}
onkeydown=e=>{if(e.code==='Space'){e.preventDefault();pause(!paused)}if('123'.includes(e.key))$('#action').children[+e.key-1]?.click()}
let pointer
canvas.onpointerdown=e=>{pointer=[e.clientX,e.clientY,angle,elev];canvas.setPointerCapture(e.pointerId)}
canvas.onlostpointercapture=()=>pointer=null
canvas.onpointermove=e=>{if(pointer){angle=pointer[2]-(e.clientX-pointer[0])*.009;elev=Math.max(-.08,Math.min(1.2,pointer[3]+(e.clientY-pointer[1])*.006));dirty=true}}
canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.35,Math.min(2.2,zoom*Math.exp(e.deltaY*.001)));dirty=true}
onresize=resize;resize();restart()
{
 const bounds=new T.Box3()
 for(const a of herd){
  a.root.updateMatrixWorld(true)
  a.root.traverseVisible(o=>{if(o.isMesh&&o.geometry.attributes.position?.count){
    o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
  }})
 }
 high=bounds.max.y
 reach=bounds.max.z-bounds.min.z
 mid=(bounds.max.z+bounds.min.z)*.5-herd[0].root.position.z
 document.querySelectorAll('#cam button')[location.hash==='#shoulder'?4:location.hash==='#hip'?5:location.hash==='#jaw'?2:0].click()
}
// Wait for the alpha atlases before exposing the first frame.
if(map.weak)for(const a of herd)a.root.traverse(o=>{
 if(o.material?.map)o.material.map.anisotropy=1
 if(o.name.includes('remiges')||o.name.includes('rectrices'))o.castShadow=false
})
const pending=new Set()
for(const a of herd)a.root.traverse(m=>{if(m.material?.map&&!m.material.map.image)pending.add(m.material.map)})
for(let i=0;i<120&&[...pending].some(map=>!map.image);i++)await new Promise(r=>setTimeout(r,36))
let last=0
function frame(now){
 const dt=last?Math.min(.11,(now-last)/1000)*rate:0;last=now
 if(!paused&&dt>0){
 if(t+dt>durations[action])restart()
 else{const n=Math.ceil(dt*40);for(let i=0;i<n;i++){t+=dt/n;step(dt/n)}}
 dirty=true
 }
 if(dirty)draw()
 requestAnimationFrame(frame)
}
draw();status.textContent='';requestAnimationFrame(frame)
