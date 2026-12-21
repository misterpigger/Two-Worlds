import {strikePose} from './pursuit.js'
import {attachArms} from './mantle-arms.js'
import {featherCoat,trimMantle} from './mantle.js'
import {marsh} from './spino.js'
import {makeStride,articulate,trackway,solveHock,balanceTail} from './stride.js'
import {haunch} from './haunch.js'
import {respond,compress} from './animal-impact.js'
import {effort as resist,flail} from './struggle.js'
import {cervical,updateHideNormals} from './cervical.js'
import {physique,indent,collapse} from './anatomy.js'
import {decorate as theropod} from './theropods.js'
import {decorate as defended,ridgeHide} from './defended.js'
import {choice} from './options.js'
import {integument,bindHide} from './integument.js'
import {clearing} from './roam.js'
import {details,facialPart} from './cranial.js'
import {sculpt,pigment} from './animals/model.js'
import {routes,profile,stock,residents,territories} from './range.js'
import * as T from 'three'
import {footShape} from './pes.js'
import {mesh,mat,group,v,terrain,cl} from './island.js'
const {sin,cos,atan2,hypot,PI}=Math
// Longitudinal sections, in metres. Spine and neck heights change along each profile.
// Axial rest poses shared by the Blender exporter, feeding and animation.
const axial={"high":[3.62,6.17,1.36,[[-6.85,1.49,0.018,0.02],[-5,1.64,0.108,0.142],[-3,1.72,0.26,0.33],[-1.72,1.84,0.5,0.66],[-0.83,1.94,0.76,0.93],[0,2.1,0.89,1.06],[1.06,2.31,0.78,1.04],[1.67,2.55,0.56,0.77],[2,3.01,0.421,0.56],[2.28,3.76,0.326,0.497],[2.55,4.55,0.253,0.414],[2.78,5.2,0.219,0.354],[3,5.75,0.194,0.287],[3.22,6,0.17,0.247],[3.45,6.09,0.164,0.19]]],"whip":[6.56,2.37,1.05,[[-10.6,2.02,0.009,0.009],[-9.5,1.83,0.036,0.034],[-7.6,1.58,0.075,0.088],[-5.48,1.52,0.13,0.171],[-3.4,1.61,0.268,0.34],[-1.69,1.98,0.49,0.672],[-0.9,2.1,0.712,0.97],[0,1.96,0.79,0.919],[1.14,1.91,0.73,0.886],[1.92,1.96,0.48,0.47],[2.72,2.28,0.315,0.321],[3.53,2.23,0.239,0.278],[4.54,2.18,0.18,0.224],[5.49,2.09,0.156,0.188],[6.02,2.17,0.145,0.165],[6.42,2.32,0.132,0.153]]],"deep":[5.1,3.57,1.23,[[-8.23,1.63,0.012,0.013],[-6.35,1.64,0.084,0.093],[-4.74,1.668,0.144,0.186],[-3.37,1.72,0.29,0.357],[-1.95,1.99,0.558,0.705],[-0.91,2.08,0.923,1.031],[0.03,1.99,0.97,1.045],[1.08,2.02,0.853,0.983],[1.87,2.213,0.591,0.615],[2.63,2.622,0.416,0.492],[3.23,2.918,0.314,0.392],[3.89,3.11,0.255,0.344],[4.48,3.28,0.209,0.277],[4.91,3.48,0.174,0.194]]],"comb":[3.96,2.94,1.09,[[-6.32,1.58,0.014,0.017],[-4.81,1.41,0.138,0.152],[-3.36,1.5,0.249,0.351],[-1.8,1.95,0.474,0.713],[-0.85,2.087,0.746,0.948],[0,1.96,0.841,0.961],[1.13,1.9,0.712,0.854],[1.82,2.055,0.46,0.452],[2.44,2.26,0.322,0.346],[2.94,2.56,0.224,0.287],[3.31,2.756,0.178,0.234],[3.77,2.888,0.147,0.171]]]}
const long=[[-6.9,1.82,.016,.016],[-5,1.47,.13,.14],[-3,1.44,.31,.41],[-1.7,1.86,.54,.71],[-.8,2,.81,1.01],[0,1.92,.91,1.06],[1.12,1.98,.79,.94],[1.9,2.35,.5,.59],[2.66,3.53,.33,.41],[3.23,4.9,.24,.27],[3.65,5.37,.21,.25],[4.03,5.39,.29,.34],[4.32,5.42,.175,.167],[4.49,5.4,.095,.097],[4.53,5.41,.02,.03]]
const walkeri=[[-4.82,1.03,.004,.006],[-4.61,1.066,.022,.031],[-4.12,1.161,.064,.094],[-3.4,1.275,.111,.168],[-2.81,1.371,.136,.241],[-2.18,1.456,.19,.3],[-1.51,1.536,.271,.412],[-1.1,1.556,.355,.504],[-.83,1.545,.406,.562],[-.527,1.495,.443,.625],[-.224,1.443,.451,.695],[.115,1.398,.437,.693],[.391,1.366,.461,.658],[.63,1.337,.405,.577],[.892,1.313,.345,.491],[1.098,1.352,.282,.416],[1.263,1.471,.232,.367],[1.436,1.693,.194,.314],[1.617,1.873,.164,.252],[1.781,2.01,.128,.16]]
const graze=[[-2.9,1.25,.012,.014],[-1.8,1.23,.12,.19],[-.7,1.29,.31,.39],[-.12,1.24,.46,.59],[.54,1.13,.43,.51],[1.07,1.26,.3,.36],[1.49,1.61,.195,.23],[1.73,1.74,.21,.24],[1.96,1.77,.153,.131],[2.03,1.75,.11,.082],[2.09,1.71,.02,.02]]
const hunt=[[-2.38,1.03,.012,.012],[-1.5,1.07,.068,.091],[-.7,1.15,.14,.21],[0,1.09,.25,.33],[.57,1.07,.23,.33],[.93,1.26,.134,.19],[1.09,1.49,.132,.18],[1.31,1.53,.165,.198],[1.49,1.56,.115,.095],[1.57,1.54,.024,.02]]
const cycles=await (await fetch(new URL('./animals/cycles.json',import.meta.url))).json()
export function hide(){
 const tex=id=>{
  const map=new T.TextureLoader().load(new URL('./animals/'+id+'.jpg',import.meta.url).href)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
 }
 return mat(0xffffff,{vertexColors:true,map:tex('hide'),normalMap:tex('scale'),normalScale:new T.Vector2(.68,.68),roughness:.64,side:T.DoubleSide})
}
// Joint-space animation. Store stance contacts in world space so a turning
// body cannot tow a supporting foot. The knee is solved from both ends.
const {min,max,sqrt,exp,abs}=Math
// Retain the UV seam and original normals while removing subpixel detail.
// The far index buffers reuse all uploaded vertex attributes.
function distanceIndex(o,cell){
 const g=o.geometry,full=g.index,p=g.attributes.position,uv=g.attributes.uv
 const pool=new Map(),to=[],simple=[]
 for(let i=0;i<p.count;i++){
  const hash=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/cell)).join('/')+'/'+(uv.getX(i)<.285)
  if(!pool.has(hash))pool.set(hash,i)
  to.push(pool.get(hash))
 }
 for(let i=0;i<full.count;i+=3){
  const a=to[full.array[i]],b=to[full.array[i+1]],c=to[full.array[i+2]]
  if(a!==b&&b!==c&&c!==a)simple.push(a,b,c)
 }
 const far=new T.Uint16BufferAttribute(simple,1)
 return active=>g.setIndex(active?full:far)
}
export function animal(world,shade,skin,def,x,z,yaw,id,ground=terrain,basalt=null){
 const {type,family,mark,size:scale,color,width,rise,snout}=def
 const gait=makeStride(mark),track=gait?.refined?trackway(mark):null
 const runner=family==='runner',horned=family==='horned',armour=family==='armoured',plates=family==='plated'
 const low=horned||armour||plates,grace=runner||family==='hunter'
 const short=armour?.34:low?.18:0
 const big=family==='sauropod',pred=family==='hunter',root=group(world,x,ground(x,z),z)
 root.scale.setScalar(scale)
 const shadow=mesh(world,new T.PlaneGeometry((big?3.2:1.42)*scale,(big?5.2:2.91)*scale).rotateX(-PI*.5),shade)
 shadow.castShadow=shadow.receiveShadow=false
 const body=group(root),legs=[],dark=mark==='pipe'?0x655240:color
 const rings=(big?long:grace?hunt:graze).map(([z,y,w,h])=>{
   const neck=cl((z-(big?1.12:.59))/(big?2.98:grace?.75:1.22)),tail=cl(-z/1.8)
   return [z*(1+(mark==='whip'?.28:low?-.23:0)*tail),y+rise*neck-short*(1-neck),w*(1+(width-1)*(1-.69*neck)),h*(1+(width-1)*.43)]
 })
 if(!big){rings[0][0]*=1.09;rings[0][1]+=.14}
 if(horned)for(const e of rings){
   e[1]-=.083*exp(-(((e[0]+.3)/.57)**2))-.08*exp(-(((e[0]-.78)/.42)**2))
   e[3]*=1-.16*exp(-(((e[0]+.18)/.58)**2))+.19*exp(-(((e[0]-.74)/.43)**2))
 }
 if(armour)for(const e of rings){e[1]+=.06*exp(-(((e[0]-.7)/.5)**2));e[3]*=.87;e[2]*=1.08}
 for(const e of rings){
  const z=e[0],gauss=(x,w)=>exp(-(((z-x)/w)**2))
  if(big){e[1]+=.33*gauss(1.18,.99)-.11*gauss(-1,.95);e[3]+=.113*gauss(1.18,.99)-.104*gauss(-.77,.78)}
  if(family==='duckbill'){e[0]*=1+.37*cl(-z*.68);e[1]+=.016*gauss(-.46,.65)+.066*gauss(.75,.66)}
  if(grace){e[0]*=1+.24*cl(-z);e[1]+=.17*gauss(-1.18,1.1)}
  if(horned)e[1]+=.16*gauss(-.3,.71)-.13*gauss(1.5,.42)
 }
 const wheelbaseStride=big?({high:2.22,whip:1.88,deep:1.69,comb:1.63})[mark]:1
 const sail=mark==='sail',para=mark==='pipe',rex=mark==='jaw'
 if(big)rings.splice(0,rings.length,...axial[mark][3])
 if(para)rings.splice(0,rings.length,...walkeri)
 const forearms=[]
 const coat=skin.userData['scales-'+mark]??=integument(para,rex,mark)
 const shell=mesh(body,bindHide(basalt?.trunk??(sail?marsh.part('body'):balanceTail(mark,trimMantle(def,sculpt(type+' mantle')))),para?1.09:big?.84:rex?2.14:grace?1.56:1.13),coat),geo=shell.geometry,original=geo.attributes.position.array.slice()
 const eye=big?[.255,5.48,4.1]:grace?[.154,1.58,1.34]:[.198,1.79,1.81]
 if(rex)eye.splice(0,3,.153,1.505,1.736)
 if(para)eye.splice(0,3,.152,2.063,1.845)
 if(big){eye[1]=axial[mark][1];eye[2]=axial[mark][0]}else eye[1]+=rise;eye[0]*=1+.31*(width-1)
 if(gait?.y){eye[1]=gait.y;eye[2]=gait.z}
 if(sail)eye.splice(0,3,.123,1.968,2.77)
 const face=group(body,0,eye[1],eye[2]),jaw=group(face)
 const k=sail?1:para?1.075:big?axial[mark][2]:grace?(rex?1.202:runner?.74:.94):horned?1.45:low?1.24:1.08
 // Head with separate mobile mandible, nasal bridge, supraorbital
 // ridge, beak or recurved teeth. Local origin is the eye centre.
 const muzzle=group(face);muzzle.scale.setScalar(k)
 jaw.scale.setScalar(k)
 jaw.scale.z=muzzle.scale.z=sail?1:k*snout
 const skullRange=distanceIndex(mesh(muzzle,bindHide((sail?marsh.part('skull'):facialPart(def,'skull')??sculpt(type+' skull')),para?1.69:big?1.95:rex?4.7:grace?2.54:2.18),coat),.024)
 const jawRange=distanceIndex(mesh(jaw,bindHide((sail?marsh.part('jaw'):facialPart(def,'jaw')??sculpt(type+' jaw')),para?1.69:big?1.95:rex?4.7:grace?2.54:2.18),coat),.019)
 const eyes=sail?marsh.details(muzzle,jaw,coat):details(muzzle,skin,def)

 // Curved osteoderms share the dynamic mantle's spine deformation.
 const spines=plates||armour?ridgeHide(def,geo):null
 if(spines){
  bindHide(spines.geometry,2.1)
  spines.material.dispose()
  spines.material=coat
  body.add(spines)
 }
 const ridgePos=spines?.geometry.attributes.position.array.slice()
 for(const sg of [-1,1])for(const front of [false,true]){
  const h=(big?1.94:grace?1.06:front?1.16:low?1.26:1.3)-short
  const hip=v(sg*(big?.525:grace?.172:low?.297:.281)*width,h,front?(big?1.19:low?.68:.74):big?-.88:grace?-.04:low?-.439:-.295)
  if(sail)hip.set(sg*(front?.244:.235),front?1.146:1.18,front?1.397:-.04)
  if(rex)hip.set(sg*(front?.212:.219),front?1.086:1.338,front?.954:-.04)
  if(para)hip.set(sg*(front?.246:.291),front?1.177:1.503,front?.89:-.528)
  if(front&&grace){
   const arm=group(body,hip.x*(rex?1:.83),hip.y+(rex?0:.09),hip.z-(rex?0:.04))
   forearms.push([arm,sg]);continue
  }
  const foot=group(root),toe=para?(front?.087:.143):big?.247:grace?.112:low?.139:front?.102:.124
  // Theropods supply their own digital pads and scythe claws in decorate().
  const pad=mesh(foot,grace?new T.BufferGeometry():footShape(def,front,sg,toe,dark),skin)
  const far=new T.IcosahedronGeometry(1,1)
  far.scale(toe,.107,toe*1.34);far.translate(0,.088,.054)
  const tint=new T.Color(dark),data=new Float32Array(far.attributes.position.count*3)
  for(let j=0;j<data.length;j+=3)tint.toArray(data,j)
  far.setAttribute('color',new T.BufferAttribute(data,3))
  const simple=mesh(foot,far,skin);simple.visible=false
  const bind=v(hip.x+sg*.025,hip.y-(hip.y-(big?.39:.29))*.49,hip.z+(front?-.11:grace?.21:.092))
  const footBind=v(hip.x+sg*(big?.093:.046),.105,hip.z+(front?(low?.16:.09):low?-.13:-.028))
  const ankleBind=footBind.clone().add(v(0,big?.31:.209,front?.024:big||low?-.082:-.145))
  const indices=[],weights=[]
  geo.attributes.muscle.array.forEach((value,i)=>{
   if((value||basalt&&abs(original[3*i+2])<1.05&&original[3*i+1]<1.49) && (value<0)===front && sg*original[i*3]>0){indices.push(3*i);const u=abs(value);weights.push(cl(1-abs(u-1)),cl(1-abs(u-2)),cl(u-2))}
  })
  legs.push({hip,front,foot,bind,pad,simple,indices,weights,footBind,ankleBind,delta:v(),hock:v(),paw:v(),index:legs.length,plant:null,
    lift:v(),goal:v(),f:1,heading:yaw,sg})
 }
 const rig={def,body,muzzle,jaw,root,skin,face,k,forearms,legs}
 if(sail)marsh.fit(rig,coat,ground);else if(grace)theropod(rig)
 if(horned||plates||armour)defended(rig)
 const coatMotion=featherCoat({def,body,face,root,skin,geo,original})
 const armMotion=attachArms(rig,coat,original,geo)
 const velocity=v()
 const clip=gait?.body||cycles[family].body,stride=gait?.swing||cycles[family].swing,pose=new Float32Array(7)
 let jawLoad=0,jawTuck=0,backDrive=0,turnDrive=0,shoulderDrop=0,push=0,run=0,runTarget=false,turnLean=0,tip=0,lagTail=0,lagTip=0
 function sample(phase,effort){
  const u=32*(phase%1),i=Math.floor(u),t=u-i
  for(let j=0;j<7;j++)pose[j]=effort*(clip[i][j]*(1-t)+clip[(i+1)%32][j]*t)
 }

 const mouth=sail?v(0,-.116,.855):para?v(0,-.243*k,.415*k*snout):v(0,(horned?-.275:big?-.24:pred?-.139:-.19)*k,(horned?.407:({bull:.345,wing:.361,twin:.495}[mark]??.446))*k*snout)
 // Bind-space coefficients turn per-vertex trigonometry into two small
 // linear blends per frame. Only nearby animals need fresh normals.
 // Tail coordinates follow each exported silhouette, including the
 // proportionally longer thagomizer and the stiffer ankylosaur shaft.
 let caudal=0
 for(let j=2;j<original.length;j+=3)caudal=min(caudal,original[j])
 const curves=[[geo,original],[spines?.geometry,ridgePos]].filter(([g])=>g).map(([g,base])=>{
  const pt=g.attributes.position,data=new Float32Array(pt.count*7)
  for(let i=0;i<pt.count;i++){
   const z=base[i*3+2],baseNeck=sail?1.68:big?1.12:rex?.23+.096*cl((1.45-base[i*3+1])*2.42):.59,neck=cl((z-baseNeck)/(eye[2]-baseNeck)),tail=cl((-z-(big?.91:grace?.17:.38))/(-caudal-(big?.91:grace?.17:.38)))
   data.set([1-neck,neck*neck*(3-2*neck)*cl(1-abs(g.attributes.muscle?.array[i]||0)),tail*tail,tail*cos(z*.86),tail*sin(z*.86),tail*cos(z),tail*sin(z)],i*7)
  }
  // Anatomical insertion at the back of the skull. Store the smooth
  // falloff once, including shorter necks and long-necked browsers.
  const pins=[]
  for(let i=0;i<pt.count;i++){
   const d=eye[2]-base[i*3+2],u=cl(1-(d-.106*k)/((rex?.29:.39)*k))
   if(u>0)pins.push(i*3,u*u*(3-2*u)*cl(1-abs(g.attributes.muscle?.array[i]||0)))
  }
  return {pt,base,data,pins:new Float32Array(pins)}
 })
 // Anchor the scapula to the animated chest. Bind once using the
 // undeformed skin, then read the same vertex after bending and breathing.
 const bendNeck=sail?marsh.cervical(original,face):rex?cervical(original,face,eye,geo.attributes.muscle.array):null
 const shoulderPins=rex?forearms.map(([arm,side])=>{
  let best=Infinity,index=0
  for(let i=0;i<original.length;i+=3){
   const d=(original[i]-.248*side)**2+(original[i+1]-1.12)**2+(original[i+2]-.942)**2
   if(d<best){best=d;index=i}
  }
  return {arm,index,bind:arm.position.clone().sub(v().fromArray(original,index))}
 }):[]
 const bones=gait&&articulate(gait,legs,curves,caudal)
 const a={bones,mouth,reach:eye[2]+mouth.z,id,root,body,shadow,face,type,pred,big,def,low,runner,guard:armour||plates||horned,phase:id,hp:big?300:pred?Math.round(68*scale):low?116:runner?37:51,yaw,scale,home:root.position.clone(),speed:0,cd:0,time:0,pain:0,bite:0,browse:0,turn:0,legs}
 a.strikeTips=rig.strikeTips
 physique(a,{shell,muzzle,jaw,spines,eyes})
 if(sail){a.heart.set(0,1.133,1.096);a.stride=.898}
 if(big){
  let base=-.91
  for(let i=2;i<original.length;i+=3)base=min(base,original[i])
  a.tailSpan=(-.91-base)*scale
 }
 root.rotation.y=yaw
 const q=root.position
 let loadPitch=0,loadRoll=0,supportLift=0,drift=0,lastX=q.x,lastZ=q.z,lastYaw=yaw,drop=0
 const bendDir=v(),bend=v(),knee=v(),heel=v(),end=v(),H=v()
 let gaze=0,chew=0,arch=0,blade=0,weight=0,weightRate=0,crestTurn=0
 const restitution=new T.Quaternion()
 const setContact=(out,x,z)=>out.set(x,ground(x,z),z)
 function solve(feet,dt,move,bob,transferOffset,omega){
  const c=cos(a.yaw),s=sin(a.yaw),duty=track?track.duty:gait?gait.duty+.089*move:para?.32+.077*move:big?.29:grace?.37+.11*move:.31+.098*move
  let falls=0,support=0
  // Schedule the most stretched or soon to be crossed foot first. A
  // fixed loop order gives one flank priority in every tight turn.
  const quadruped=feet.length===4
  let order=feet
  if(track){
   order=a.sequence??=feet.slice()
   for(const b of order){
    const x=(b.foot.position.x-b.footBind.x),z=(b.foot.position.z-b.footBind.z)
    const vx=(velocity.x*c-velocity.z*s)/scale+omega*b.footBind.z
    const vz=(velocity.x*s+velocity.z*c)/scale-omega*b.footBind.x
    b.urgency=hypot(x-vx*.098,z-vz*.098)+.024*(b===track.next)
   }
   if(order[0].urgency<order[1].urgency)order.reverse()
  }
  // Prefer the foot furthest behind its hip in the direction of travel.
  if(basalt){
   let best=.001
   a.releaseFoot=null
   for(const l of feet){
    if(!l.plant||l.f!==1)continue
    const px=(l.plant.x-q.x)/scale,pz=(l.plant.z-q.z)/scale
    const dx=l.footBind.x-(px*c-pz*s),dz=l.footBind.z-(pz*c+px*s)
    const vx=(velocity.x*c-velocity.z*s)/scale+omega*l.footBind.z
    const vz=(velocity.x*s+velocity.z*c)/scale-omega*l.footBind.x
    const trail=hypot(dx+vx*.25,dz+vz*.25)
    const angle=abs(atan2(sin(a.yaw-l.heading),cos(a.yaw-l.heading)))
    const score=trail+.21*angle-(l===a.lastLift?.124:0)
    if(score>best){best=score;a.releaseFoot=l}
   }
   if(best<.305)a.releaseFoot=null
   if(a.control?.gape>.25&&!a.lastLift&&velocity.lengthSq()>.035)a.releaseFoot=feet[0]
   a.braced=(a.braced||0)+dt
   if(a.braced<.085||a.bite>.045)a.releaseFoot=null
  }
  if(quadruped){
   order=a.sequence??=feet.slice()
   for(const b of order){
    const x=b.footBind.x,z=b.footBind.z
    const u=b.foot.position.x-x,w=b.foot.position.z-z
    const sx=(velocity.x*c-velocity.z*s)/scale+omega*z,sz=(velocity.x*s+velocity.z*c)/scale-omega*x
    b.urgency=hypot(u-.12*sx,w-.12*sz)+max(0,.224-b.sg*(x+u-.135*sx))*2
    b.rate=hypot(sx,sz)
   }
   order.sort((l,r)=>r.urgency-l.urgency)
   // If a planted forefoot is being crowded as steering reverses,
   // shorten the ongoing swing so its mate is free for a catch step.
   for(const b of order)if(b.f===1){
    const x=b.foot.position.x,z=b.foot.position.z
    const closing=b.sg*(omega*z+(velocity.x*c-velocity.z*s)/scale)
    if(closing<=.05)continue
    const remaining=(x*b.sg-(para?.21:.66*Math.abs(b.footBind.x)))/closing
    if(remaining>.29)continue
    for(const l of order)if(l.f<1&&l.front===b.front){
     const window=max(.067,remaining+.018)
     l.duration=min(l.duration,max(.09,window/(1-l.f)))
     l.reach=min(.163,l.reach)
    }
    b.urgency+=1
   }
   // As speed rises the planted ankle can reach full extension before
   // the other leg has completed its old walking arc. Bring that landing
   // forward while the pelvis is still supported by the forequarters.
   if(para&&run>0)for(const b of order){
    if(b.front||b.f!==1)continue
    const l=feet[b.index^2]
    if(l.f>=1)continue
    const trailing=b.footBind.z-b.foot.position.z
    const spare=(.785-trailing)/max(.2,b.rate)
    if(spare<l.duration*(1-l.f)){
     l.duration=min(l.duration,max(.068,max(.026,spare)/(1-l.f)))
    }
   }
   order.sort((l,r)=>r.urgency-l.urgency)
  }
  for(const b of feet)if(b.f===1)support++
  for(const b of order){
   const {hip,front,sg,foot}=b
   let x0=hip.x+sg*(big?.093:.046),z0=hip.z+(front?(low?.16:.09):low?-.13:-.028)
   if(track){
    const narrowing=track.heavy?.15:.56
    x0*=1-narrowing*cl(move*1.35)*(1-.68*abs(a.turn))
    z0+=.078*move
   }
   if(a.fight){
    x0+=sg*(.134*a.fight.brace+.083*a.fight.landing)
    z0+=(front?.118:-.092)*a.fight.brace
   }
   // On a lateral impact, send the near foot into the direction of
   // travel first. A long walking swing would keep the opposite leg
   // planted behind the pelvis until the animal had already turned.
   const catchLoad=a.jolt&&a.jolt.age<.42&&!a.grapple&&!a.haul?a.jolt.scale:0
   const catchStep=catchLoad>.34&&a.jolt.age<.21&&sg===a.jolt.side&&a.jolt.amount>.16
   if(catchStep){
    x0+=sg*.109*catchLoad
    z0+=a.jolt.forward*.118*catchLoad
   }
   if(rex)z0+=sg*(basalt?.072:.142)*(1-move)
   let xx=q.x+scale*(c*x0+s*z0),zz=q.z+scale*(c*z0-s*x0)
   // Spawn, save restoration and abrupt relocation must not drag a foot across the island.
   if(!b.plant||hypot(b.plant.x-xx,b.plant.z-zz)>scale*(big?3.3:2.4)){
    b.plant=setContact(b.plant||v(),xx,zz);b.f=1;b.heading=a.yaw;b.previous=undefined
   }
   const delta=hypot(b.plant.x-xx,b.plant.z-zz)/scale
   let off=(b.foot.userData.offset??=(front?(para?.278:big?.26:.31):0)+(sg>0?.5:0))
   let ph=(a.phase+off)%1
   const pair=feet[b.index^(feet.length===4?2:1)]
   const lengthPerCycle=rex?1.41+.84*move:para?1.14+.762*move:big?wheelbaseStride:gait?gait.length(move):grace?1.07+1.05*move:.98+.77*move
   const limit=rex?.338+.288*move:para?.305+.198*move+(front?0:.152*run):(big?.42:.23)+move*(grace?.42:big?.24:.28)
   const crossed=b.previous!==undefined&&b.previous>ph
   b.previous=ph
   const pivot=abs(atan2(sin(a.yaw-b.heading),cos(a.yaw-b.heading)))
   const rolling=velocity.lengthSq()>.023*scale*scale
   // For a pivot the leading shoulder sweeps inwards well before a
   // straight stride would unload. Anticipate the centre line crossing.
   const crossRate=sg*(omega*z0+(velocity.x*c-velocity.z*s)/scale)
   const lateral=sg*((b.plant.x-q.x)*c-(b.plant.z-q.z)*s)/scale
   const squeeze=lateral<abs(x0)*(para?.71:.46)+max(0,crossRate)*(big?.22:.126)
   const planned=track&&(!track.next||track.next===b)
   const takeStep=track?(planned&&track.remaining<=.001||squeeze||pivot>.41||delta>.548):basalt?b===a.releaseFoot:para&&!front&&run>.3?(delta>.47||squeeze||pivot>.41):para?(squeeze||pivot>.44||b.urgency>limit+.026||rolling&&crossed&&b.urgency>.215):squeeze||(rolling&&(crossed||ph<duty*.39&&delta>limit*.59))||delta>limit*1.11||pivot>.41
   // At running speed the hind pair alternate independently. A supporting
   // hind foot stays locked until the other one actually makes contact.
   const powered=para&&run>.05&&!front
   // A short airborne phase belongs to a running stride. Keep the heavy
   // marsh hunter and clawed browser supported even on a tight turn.
   const allowFlight=track?(track.run>.34&&abs(omega)<1.9&&pair.f>.61):gait&&mark!=='sail'&&mark!=='scythe'&&move>.78&&velocity.lengthSq()>4.5*scale*scale&&abs(omega)<.84&&pair.f>.81
   const unload=gait?support>1||allowFlight:rex?support>1:powered?pair.f===1:quadruped?support>2&&(pair.f>.73||b.urgency>limit*1.38||squeeze):move>.67||support>1
   if(a.haul&&a.haul.h>.11*scale){
    // Reset the next landing below the hip. Never play a stride in the air.
    setContact(b.plant,xx,zz);b.f=1;b.roll=0;b.heading=a.yaw
   }else if(unload&&b.f>=1&&(track?(takeStep||catchStep&&delta>.157):((takeStep&&(para||pair.f>.69))||catchStep&&delta>.157||delta>limit*1.41||pivot>.85||squeeze&&lateral<.25*abs(x0)))){
    if(basalt)a.lastLift=b;
    support--;b.f=0;b.lift.copy(b.plant)
    const old=b.last||{x:xx,z:zz}
    // Outside limbs follow a longer arc, inside limbs pivot or shorten.
    const forward=(velocity.x*s+velocity.z*c)/scale-omega*x0
    const rate=max(.05,hypot(forward,omega*z0+(velocity.x*c-velocity.z*s)/scale))
    const period=lengthPerCycle/rate
    b.duration=min(para?.437:big?.64:.365,max(big?.245:.116,duty*period))
    b.duration=min(b.duration,.93*limit/rate+.069,abs(omega)>.34?.29/abs(omega):1)
    b.reach=min(para?.405:big?.46:.29,.48*(1-duty)*period,limit/rate,.235/max(.01,abs(omega)))
    if(para){
     b.duration=min(.34,max(.133,.68/max(1.55,rate+.42)))
     b.reach=min(.39,(.341+(front?0:.185*run))/max(.5,rate),.26/max(.05,abs(omega)))
     if(!front&&run>.12)b.duration=min(.233,max(.134,1.08/rate))
    }
    if(rex){
     b.duration=basalt?min(.555,max(.325,.665-.21*rate-.053*abs(omega))):min(.55,max(.176,.418*period))
     b.reach=basalt?min(.366,.315/max(.1,rate),.24/max(.01,abs(omega))):min(.448,.28*period,.306/max(.01,abs(omega)))
    }
    if(track){
     track.next=pair
     track.remaining=track.interval+max(-.132,min(0,track.remaining))
     b.duration=min(track.heavy?.519:.384,max(.075,duty*track.cycle/max(.23,track.speed)))
     b.reach=min(.39,.484*(1-duty)*track.cycle/max(.26,track.speed),.27/max(.01,abs(omega)))
    }
    b.yawRate=omega
   }
   if(b.f<1){
    if(catchLoad>.28&&!big){
     b.duration=min(b.duration,.25-.091*catchLoad)
     b.reach=min(b.reach,.179-.068*catchLoad)
    }
    if(track){
     const hz=max(.21,track.speed,velocity.length()/scale)
     const period=track.cycle/hz
     b.duration=min(b.duration+.01*dt,max(.075,duty*period),.46/max(.01,abs(omega)))
     b.reach=min(.397,.48*(1-duty)*period,.32/max(.01,abs(omega)))
    }
    const first=b.f===0
    if(quadruped){
     b.duration=min(b.duration,max(.13,(big?.84:.695+(!front?.57*run:0))/(.46+b.rate)))
     b.reach=min(b.reach,(big?.49:.36+(!front?.19*run:0))/max(.5,b.rate))
    }
    b.f=min(1,b.f+dt/b.duration)
    // Predict the hip along an arc, including the remaining swing. Ease
    // off retargeting as the heel settles, then lock it in world space.
    b.yawRate+=(omega-b.yawRate)*min(1,dt*14)
    const t=b.duration*(1-b.f)+b.reach
    const yaw=max(-.62,min(.62,b.yawRate*t)),ex=cos(a.yaw+yaw),ez=sin(a.yaw+yaw)
    const mx=cos(yaw*.5),mz=sin(yaw*.5)
    const lead=basalt&&a.control?.gape>.24?.39:0;const x=q.x+ez*lead+scale*(ex*x0+ez*z0)+t*(velocity.x*mx+velocity.z*mz)
    const z=q.z+ex*lead+scale*(ex*z0-ez*x0)+t*(velocity.z*mx-velocity.x*mz)
    const alpha=first?1:track?(1-b.f*b.f)*min(1,dt*38):basalt?(1-b.f)**2*min(1,dt*11):(1-b.f)*min(1,dt*(para?14:24))
    b.goal.x+=(x-b.goal.x)*alpha;b.goal.z+=(z-b.goal.z)*alpha
    const frame=b.f*32,key=min(31,Math.floor(frame)),tween=frame-key
    const l=stride[key],r=stride[key+1]
    const lift=l[0]+(r[0]-l[0])*tween
    const kneeDrive=l[1]+(r[1]-l[1])*tween
    const ankle=l[2]+(r[2]-l[2])*tween
    b.roll=ankle*lift
    const u=para||rex?b.f*b.f*(3-2*b.f):cl(.84*b.f*b.f*(3-2*b.f)+.16*(1-kneeDrive/stride[0][1])*.5)
    b.plant.lerpVectors(b.lift,b.goal,u)
    const inside=max(0,abs(x0)*(quadruped?.61:.42)*scale-sg*((b.plant.x-q.x)*c-(b.plant.z-q.z)*s))
    b.plant.x+=sg*c*inside;b.plant.z-=sg*s*inside
    const floor=ground(b.plant.x,b.plant.z)
    const clearance=scale*(para?(front?.075:.112)+.08*move:big?.112:gait?gait.clearance*(1+1.16*move):.058+.104*move)*(.42+.58*cl(b.goal.distanceTo(b.lift)/scale/.4))
    b.plant.y=floor+(basalt?.81:1)*clearance*(lift*.66+.34*sin(b.f*PI))*(1.26-.52*b.f)
    if(para){
    // Leave the toe for last and clear the long middle digit as it rolls forward.
    const tip=front?.12:.235,pp=b.heading,up=sin(PI*b.f)
    const rise=ground(b.plant.x+tip*sin(pp),b.plant.z+tip*cos(pp))-floor
    b.plant.y+=up*(max(0,rise)+scale*(front?.007:.024)*(1-b.f))
   }
   if(b.f===1){
    support++;a.braced=0
    if((big||rex||a.scale>=1.55)&&!a.haul&&!a.sleep&&a.hp>0&&!b.lost&&!(b.hurt>=1)){
     const step=b.lift.distanceTo(b.plant)/scale
     if(step>.139&&(velocity.lengthSq()>.003||abs(omega)>.04||catchLoad>.2)){
      const event=a.footfall??={serial:0}
      event.serial++;event.side=sg;event.front=front
      event.x=b.plant.x;event.y=b.plant.y;event.z=b.plant.z
      event.speed=hypot(velocity.x,velocity.z)
      event.load=cl((step-.1)*1.78)*cl(1-(b.hurt||0))
     }
    }
   }
    if((!front||run<.05)&&!a.haul&&b.f===1&&b.lift.distanceToSquared(b.plant)>.025)a.print?.(a,b)
    b.heading+=Math.atan2(sin(a.yaw+yaw*.61-b.heading),cos(a.yaw+yaw*.61-b.heading))*min(1,dt*16)
   }
   const dx=(b.plant.x-q.x)/scale,dz=(b.plant.z-q.z)/scale
   end.set(c*dx-s*dz,(b.plant.y-q.y)/scale,s*dx+c*dz)
   // During lift-off the ordinary ground planner keeps predicting touchdown.
   // It exerts no load on the chest and leaves no print while carried.
   const carry=front?(a.sprint||0):0
   b.loaded=b.f===1&&carry<.03
   if(carry){
    const wave=sg*sin(2*PI*a.phase-.6)
    end.x+=(sg*.242-end.x)*carry
    end.y+=(.52+.049*wave-end.y)*carry
    end.z+=(1.235+.122*wave-end.z)*carry
   }
   let claw=0
   if(a.haul&&a.fight){
    const u=a.fight.air
    b.loaded=a.haul.h<.115*scale&&b.f===1
    end.y=max(end.y,-.116)
    claw=flail(a.fight,b,end,body)
    const floor=ground(q.x+scale*(c*end.x+s*end.z),q.z+scale*(c*end.z-s*end.x))
    end.y=max(end.y,(floor-q.y)/scale+.24*sin(claw*u))
   }
   if(b.hurt){
    end.y+=b.hurt*(.038+.133*sin(b.f*PI))
    end.z+=(b.footBind.z-end.z)*b.hurt*.31
    if(b.hurt>=1)b.loaded=false
   }
   if(track&&!claw)end.x=sg*max(.041,sg*end.x)
   foot.position.copy(end)
   if(b.f===1||b.slope===undefined){
    const x=b.plant.x,z=b.plant.z,dx=.14*sin(b.heading),dz=.14*cos(b.heading)
    b.slope=atan2(ground(x-dx,z-dz)-ground(x+dx,z+dz),.28)
    b.bank=atan2(ground(x+dz,z-dx)-ground(x-dz,z+dx),.28)
   }
   const flex=sin(b.f*PI)
   // Load flattens the plantar cushion before weight transfers off the foot.
   const load=b.loaded&&!a.haul?cl(1-(b.hurt||0)):0
   b.padLoad=(b.padLoad||0)+(load-(b.padLoad||0))*(1-exp(-dt*(load?27:16)))
   const spread=(big?.028:.041)*b.padLoad
   foot.scale.set(1+spread,1-1.6*spread,1+.6*spread)
   foot.rotation.set(b.slope*(1-flex)+(big?.11:.29)*sin(b.f*PI*2)+.071*flex+.26*(b.roll||0),b.heading-a.yaw,b.bank*(1-flex),'YXZ')
   if(claw){
    const u=a.fight.air
    foot.rotation.x+=(claw-foot.rotation.x)*u
    foot.rotation.z+=u*(.14*sg+body.rotation.z)
    foot.rotation.y+=u*(body.rotation.y+.125*sg)
   }
   if(rex){
    // A planted foot may be *lower* than the hip's ground plane.
    // Pitch off the middle toe and recover with the hock folded.
    const shift=basalt?flex*(.67-1.10*b.f):flex*(.48-.81*b.f)*(.71+.29*move)
    foot.rotation.x=b.slope*(1-flex)+shift
    if(b.f<1){
     const reach=(basalt?.402:.352)*foot.scale.z,x=b.plant.x+reach*scale*sin(b.heading),z=b.plant.z+reach*scale*cos(b.heading)
     const floor=(ground(x,z)-q.y)/scale
     if(basalt){
      // Check both ends of the foot before solving the hock, including
      // the middle claw's extra reach as it curls in mid-swing.
      const heel=-.13, pitch=sin(foot.rotation.x)
      const back=(ground(b.plant.x+heel*scale*sin(b.heading),b.plant.z+heel*scale*cos(b.heading))-q.y)/scale
      const curl=.095*flex**4-.17*flex*max(0,1-2*b.f)
      foot.position.y=max(end.y,back+heel*pitch-.006,floor+reach*pitch+.329*curl-.004,floor+.26*pitch+.187*curl+.002)
     }else foot.position.y+=max(0,(floor+reach*sin(foot.rotation.x)-end.y)*flex)
    }
    end.y=foot.position.y+.105*(cos(shift)-1)
    end.z+=.105*sin(shift)
   }
   if(para){
    // A long digitigrade hind foot unweights heel first. Keep the end of
    // the metatarsal joined to its pad while the toes are pitched.
    foot.rotation.x=b.slope*(1-flex)+flex*((front?.21:.325)*(1-1.42*b.f)+.077*(b.roll||0))
    foot.rotation.x+=(.47-foot.rotation.x)*carry
    end.y+=.105*(cos(foot.rotation.x)-1)
    end.z+=.105*sin(foot.rotation.x)
   }
   if(gait){
    foot.rotation.x=b.slope*(1-flex)+flex*gait.roll*(1.29-1.94*b.f)
    if(track&&!claw&&!a.haul){
     const turnToe=cl(-(foot.position.z+.206)*3.68)
     const lever=track.fast||track.bird?.276:.315
     const roll=turnToe*turnToe*(3-2*turnToe)*(.172+.171*track.run)
     foot.rotation.x+=roll*(1-flex)
     const z=foot.rotation.x,tip=lever*cos(z),px=scale*sin(b.heading),pz=scale*cos(b.heading)
     const toeFloor=(ground(b.plant.x+tip*px,b.plant.z+tip*pz)-q.y)/scale
     const backFloor=(ground(b.plant.x-.1*px,b.plant.z-.1*pz)-q.y)/scale
     foot.position.y=end.y=max(end.y,toeFloor+lever*sin(z)-.005,backFloor-.1*sin(z)-.005)
     foot.position.z+=lever*(1-cos(roll))
     end.z=foot.position.z
    }
    end.y+=.105*(cos(foot.rotation.x)-1)
    end.z+=.105*sin(foot.rotation.x)
   }
   end.x-=transferOffset;end.z-=body.position.z;end.y+=.105-bob;end.applyQuaternion(restitution);H.copy(hip)
   heel.copy(end);heel.y+=big?.31:.209;heel.z+=front?.024:big||low?-.082:-.145
   // Pull the hock forward with the toes on the recovery arc.
   heel.z+=.074*(b.roll||0)
   if(track){
    // When an impact or sudden reversal outruns the planted toes, break
    // traction rather than elongating the shank. Project the contact back
    // into the hip reach envelope before placing the ankle.
    const maxReach=gait.femur+gait.tibia+gait.hock-.023
    const excess=end.distanceToSquared(H)-maxReach*maxReach
    if(excess>0){
     bendDir.copy(end)
     const lat=end.x-H.x,fore=end.z-H.z
     const vertical=sqrt(max(.01,maxReach*maxReach-lat*lat))
     const y=max(-vertical+.009,min(vertical-.009,end.y-H.y))
     const z=sqrt(max(.001,vertical*vertical-y*y))
     end.z=H.z+max(-z,min(z,fore))
     end.y=H.y+y
     bendDir.sub(end).applyQuaternion(body.quaternion)
     foot.position.sub(bendDir)
    }
    solveHock(gait,H,end,heel,flex,cl(-end.z*1.98))
   }
   else if(gait){
    const sweep=-.58+flex*.38-.21*cl(-end.z*1.6)
    heel.y=end.y+gait.hock*cos(sweep)+.028*flex
    heel.z=end.z+gait.hock*sin(sweep)
   }
   if(rex){
    const trail=cl(-end.z*1.65)
    heel.y+=.072+.08*flex+.056*trail
    heel.z+=.087*flex-.075*trail
   }
   if(para){
    const trail=cl((b.footBind.z-foot.position.z)*2)
    const toeOff=(.068*trail+.084*flex)*(front?.68:1)
    heel.y+=toeOff;heel.z+=.076*flex-.06*trail
   }
   const length=hip.y-(big?.39:rex?.369:.29)
   const thigh=gait?gait.femur:length*(big?.517:front?.52:low?.547:grace?.619:.58),shin=gait?gait.tibia:length*(big?.49:front?.491:low?.49:grace?.552:.51)
   bendDir.subVectors(heel,H);const d=max(.01,bendDir.length());bendDir.normalize()
   const adj=(thigh*thigh-shin*shin+d*d)/(2*d)
   bend.set(.06*sg,0,front?-1:1);bend.addScaledVector(bendDir,-bend.dot(bendDir)).normalize()
   knee.copy(H).addScaledVector(bendDir,adj).addScaledVector(bend,sqrt(max(.001,thigh*thigh-adj*adj)))
   if(front)knee.y+=pose[1]*sg*.51
   if(b.chain)b.chain.solve(H,knee,heel,end)
   else {b.delta.subVectors(knee,b.bind)
    b.hock.subVectors(heel,b.ankleBind);b.paw.subVectors(end,b.footBind)}
   falls+=cl((d-thigh-shin)*4)
  }
  drop+=(min(.17,falls*.089)-drop)*min(1,dt*12)
 }
 const mantleRange=distanceIndex(shell,big?.114:.066)
 const detail=muzzle.children.filter(o=>o===eyes||o.morphTargetInfluences||pred&&o===muzzle.children.at(-1))
 let mode=true
 a.detail=d=>{
  if(sail)return
  const full=d<(mode?8:6.8)*Math.max(.83,Math.min(1.7,scale))||!!a.cuts||!!a.parts||!!a.grapple
  if(armMotion){
   const fine=d<19*max(1,scale)||full
   for(const [arm] of forearms)if(arm.userData.fan)arm.userData.fan.visible=fine
   if(coatMotion)coatMotion.visible(fine,full)
  }
  if(full===mode)return
  mode=full;skullRange(full);jawRange(full)
  if(!a.parts&&!a.cuts){mantleRange(full);if(full)geo.computeVertexNormals()}
  for(const [arm] of forearms){arm.visible=!!armMotion||full||mark==="jaw";arm.userData.resolution?.(full)}
  for(const b of legs){b.pad.visible=full;b.simple.visible=!full}
  for(const o of detail)o.visible=full
 }
 // The last rings stay in skull space during motion and collapse.
 function bindNape(){
  face.updateMatrix()
  const R=face.matrix.elements
  for(const {pt,base,pins} of curves){
   const out=pt.array
   for(let i=0;i<pins.length;i+=2){
    const j=pins[i],alpha=pins[i+1]
    const x=base[j],y=base[j+1]-eye[1],z=base[j+2]-eye[2]
    out[j]+=(R[0]*x+R[4]*y+R[8]*z+R[12]-out[j])*alpha
    out[j+1]+=(R[1]*x+R[5]*y+R[9]*z+R[13]-out[j+1])*alpha
    out[j+2]+=(R[2]*x+R[6]*y+R[10]*z+R[14]-out[j+2])*alpha
   }
  }
 }
 let clockTime=0
 a.animate=(dt,t)=>{
  clockTime=t
  if(a.resetMotion){
   if(track){
    track.speed=track.run=loadPitch=loadRoll=supportLift=0
    track.next=null;track.remaining=.067
    for(const l of legs){l.plant=null;l.f=1}
   }
   velocity.setScalar(0);lastX=q.x;lastZ=q.z;lastYaw=a.yaw;drift=drop=weight=weightRate=turnDrive=turnLean=push=tip=lagTip=lagTail=a.turn=0;a.resetMotion=false}
  if(!Number.isFinite(dt)||dt<=0)return
  dt=Math.min(.33,dt)
  // Keep the contact shadow under the ribs as the pelvis rolls. The
  // animated origin is more than a metre away on a fallen adult.
  const {x:sx,z:sz}=a.fall?.centre||q
  shadow.position.set(sx,ground(sx,sz)+.027,sz)
  shadow.rotation.set(atan2(ground(sx,sz-.24)-ground(sx,sz+.24),.48),a.yaw,atan2(ground(sx+.24,sz)-ground(sx-.24,sz),.48),'ZXY')
  if(a.hp<=0){
   // Start the fall from the final driven pose. Preserve the bend of
   // the neck and tail until the weight has passed the supporting feet.
   if(!a.fall)a.releasePose=curves.map(({pt})=>pt.array.slice())
   if(!collapse(a,dt,ground)){
    a.releasePose=null
    if(a.cuts)for(const cut of a.cuts)cut.refresh()
    return
   }
   const neck=face.position
   for(const {pt,base,data} of curves){
    const out=pt.array
    for(let i=0,k=0;i<out.length;i+=3,k+=7){
     const f=data[k+1]
     out[i]=base[i]+neck.x*f+data[k+2]*tip
     out[i+1]=base[i+1]+(neck.y-eye[1])*f
     out[i+2]=base[i+2]+(neck.z-eye[2])*f
    }
    pt.needsUpdate=true
   }
   // The live neck uses rotating sections. Retain the same section
   // radii on the way down rather than compressing a linear neck skin.
   if(bendNeck){
    face.updateMatrix()
    bendNeck(geo.attributes.position.array,0,0,jaw.rotation.x)
   }else bindNape()
   muscles(dt)
   const t=cl(a.fall.age/.39),u=t*t*(3-2*t)
   if(a.releasePose&&t<1)curves.forEach(({pt},i)=>{
    const from=a.releasePose[i],out=pt.array
    for(let j=0;j<out.length;j++)out[j]=from[j]+(out[j]-from[j])*u
   })
   else a.releasePose=null
   if(rex)rig.web(a.jaw.rotation.x)
   if(sail)rig.pose(a,dt,t)
   return
  }
  a.shock=Math.max(0,(a.shock||0)-dt*.57)
  resist(a,dt)
  const impact=respond(a,dt)
  const fight=a.fight
  const distance=hypot(q.x-lastX,q.z-lastZ)
  const turn=atan2(sin(a.yaw-lastYaw),cos(a.yaw-lastYaw))
  const dv=1-exp(-dt*(track?34:para?18.5:11))
  velocity.x+=((q.x-lastX)/dt-velocity.x)*dv
  velocity.z+=((q.z-lastZ)/dt-velocity.z)*dv
  velocity.clampLength(0,scale*(track?(track.bird?15.6:12):big?2.2:5.5))
  lastX=q.x;lastZ=q.z;lastYaw=a.yaw
  drift+=((a.haul?0:1)*cl(distance/max(.001,dt)/(big?.58:2.5))-drift)*min(1,dt*9)
  a.turn+=(max(-1,min(1,turn/max(.001,dt)*.45))-a.turn)*min(1,dt*6)
  // Gate lift-off on measured forward travel. Blocked movement, braking
  // and a tight pivot bring the hands down before a new plant is needed.
  if(para){
   const speed=(velocity.z*cos(a.yaw)+velocity.x*sin(a.yaw))/scale
   const support=legs.some(l=>!l.front&&l.f===1)
   if(speed<3.49||abs(a.turn)>.57||a.grazing||a.resting||a.sleep)runTarget=false
   else if(speed>4.03&&support&&abs(a.turn)<.42)runTarget=true
   run+=(runTarget?1:-1)*dt*(runTarget?2.85:3.85)
   run=cl(run)
   a.sprint=run*run*(3-2*run)
  }
  const gather=a.sprint||0
  const effort=max(drift,abs(a.turn)*(big?1.7:.68))
  if(!a.haul)a.phase+=track?track.advance(a,dt,distance,turn):basalt?(distance/scale*.985+abs(turn)*.104):(min(distance/scale,dt*6.4)/a.stride+abs(turn)*(para?.85:big?.88:.4))/(para?1.14+.762*drift+.4*gather:big?wheelbaseStride:gait?gait.length(drift):grace?1.07+1.05*drift:.98+.77*drift)
  sample(a.phase,effort)
  turnLean+=((a.turn-turnLean)*(1-exp(-dt*3.5)))
  const phase=a.phase*PI*2,breath=sin(t*1.73*a.breath+id),bob=.011*breath+pose[6]-drop
  // Shift toward loaded limbs before lifting the opposite pair.
  // Weight transfer lags foot contact, while the face tracks the turn first.
  let centre=0,load=0
  for(const leg of legs){
   const w=(leg.front?1-gather:1)*(leg.f===1?1:Math.pow(Math.cos(leg.f*PI),4))
   const support=w*(1-(leg.hurt||0)*.89)
   centre+=leg.sg*support;load+=support
  }
  // Pelvic motion is coupled to the planted ankle and the stance change.
  const rollOver=rex?drift*(1-cl(load*.5)):0
  if(rex){
   // A loaded jaw pulls at the base of the neck. Transfer the weight
   // gradually into the thorax, with delayed return after release.
   const c=a.control
   turnDrive+=((c?.x||0)-turnDrive)*(1-exp(-dt*6.8))
   shoulderDrop+=(max(0,(c?.down??a.huntDown??0)-.36)-shoulderDrop)*(1-exp(-dt*7))
   backDrive+=((c?.pull||0)+.56*(c?.brace||0)-backDrive)*(1-exp(-dt*9))
   // As the jaw closes the adductors load the back of the skull.
   // Take the impulse in the chest, then recover through the tail.
   const effort=c?cl(1-c.gape/.72):cl(a.bite*2)
   jawLoad+=(effort-jawLoad)*(1-exp(-dt*12))
   if(basalt)a.gripLoad=c?max(jawLoad,.67*cl(c.pull||0)):a.bite
   jawTuck+=(jawLoad-jawTuck)*(1-exp(-dt*5))
   const response=1-exp(-dt*9.4)
   loadRoll+=(-.046*centre*drift+.04*turnLean-loadRoll)*response
   loadPitch+=(.034*rollOver-.027*drift+.066*cl((a.flinch||0)*3)-loadPitch)*response
   supportLift+=(-.045*rollOver+.014*drift-supportLift)*response
  }
  const transferGoal=(basalt?.079:big?.049:rex?.058:grace?.026:.034)*centre/max(1,load)
  const rate=big?7.8:grace?16:11,lag=Math.exp(-rate*dt)
  const impulse=(weightRate+rate*(weight-transferGoal))*dt
  weight=transferGoal+lag*(weight-transferGoal+impulse)
  weightRate=lag*(weightRate-rate*impulse)
  const transfer=pose[0]*.78+weight+(rex?.032*turnDrive:0)+turnLean*(big?.076:.041)*drift
  if(!armMotion)for(const [arm,side] of forearms){
   arm.rotation.x=basalt?-.082*side*drift*sin(phase-.62)-.18*a.gripLoad:side*.14*effort*sin(phase-.32)-.34*sin(PI*a.bite)
   arm.rotation.z=.036*sin(t*1.74+side)-.1*turnLean
   if(gait)gait.hands(arm,side,phase,t,effort,a.bite,turnLean)
   if(fight){
    arm.rotation.x+=-.35*fight.stretch+side*.77*fight.turn
    arm.rotation.z+=side*(.21*fight.stretch+.29*fight.force)
   }
   if(rex){
    arm.rotation.x+=.57*loadPitch-.12*backDrive-side*.14*turnDrive
    arm.rotation.z-=.59*loadRoll
   }
  }
  a.restBlend=(a.restBlend||0)+((a.resting?1:0)-(a.restBlend||0))*min(1,dt*2.85)
  a.trauma*=exp(-dt*5)
  let hitch=0
  if(a.load<1)for(const l of legs)if(l.hurt)hitch+=l.hurt*(l.loaded?.067:.013)
  body.position.x=transfer
  // Weight passes over the support polygon. The planted side lifts
  // before the opposite ankle has reached its high point.
  if(para){
   let pitch=0,roll=0,level=0,total=0
   for(const leg of legs){
    const w=(leg.front?1-gather:1)*(leg.f===1?1:Math.pow(cos(PI*leg.f),6))
    const h=leg.foot.position.y
    pitch+=w*(leg.front?-1:1);roll+=w*leg.sg;level+=w*h;total+=w
   }
   const response=1-exp(-dt*9)
   loadRoll+=(.031*roll-loadRoll)*response
   loadPitch+=(.022*pitch-loadPitch)*response
   supportLift+=(max(-.115,min(.105,level/max(1,total)))-supportLift)*response
  }
  // Pitch about the hip sockets, keeping their world-space height stable.
  if(track){
   const flight=cl(1-load),roll=cl(1-load*.5)
   const rollAim=track.heavy?.018:.034
   const response=1-exp(-dt*(track.bird?24:16))
   const trail=track.speed*track.speed*scale/9.81
   const tilt=max(-.125,min(.125,a.turn*min(.19,.035+.121*trail)))
   loadRoll+=(-rollAim*centre*drift-tilt-loadRoll)*response
   loadPitch+=(.068*track.run+.012*drift-.018*flight-loadPitch)*response
   supportLift+=(-.025*drift-.031*track.run+.041*flight-.014*roll-supportLift)*response
  }
  const rear=gather*(.171+.018*cos(phase*2))
  body.position.z=1.503*sin(rear)-.528*(1-cos(rear))
  if(track)body.position.z-=1.06*sin(loadPitch)
  body.position.y=(basalt?.029*rollOver-.038*backDrive:0)+bob-hitch+supportLift+1.503*(1-cos(rear))+.528*sin(rear)-gather*(.085+.041*cos(phase*2-.5))-a.restBlend*(big?.86:.49)
  if(a.shock){
   body.position.y-=.214*a.shock**1.4

  }

  // Average the substrate over the wheelbase. Leave the feet in world space.
  const span=scale*(big?1.03:grace?.36:.61),dx=sin(a.yaw)*span,dz=cos(a.yaw)*span
  const slope=atan2(ground(q.x-dx,q.z-dz)-ground(q.x+dx,q.z+dz),2*span)
  arch+=(max(-.19,min(.19,slope*(grace?.35:.8)))-arch)*(1-exp(-dt*5))
  blade+=((pose[2]+.063*a.pain-.073*a.turn*drift)-blade)*(1-exp(-dt*13))
  crestTurn+=((a.intent||0)-crestTurn)*(1-exp(-dt*(big?3.2:grace?7.4:5.7)))
  const evade=rex?(a.veering||0)*cl((a.flinch||0)*4):0
  const dip=shoulderDrop*.18-backDrive*.048+.044*(jawLoad-jawTuck)
  body.rotation.set(dip+arch+loadPitch+.087*a.shock-rear+(a.brake||0)*.036,turnDrive*.14+pose[3]*.71+.042*crestTurn+(rex?.098*crestTurn+.126*evade:0),blade-weight*.32+loadRoll-.055*(a.injuredSide||0)*a.shock+(a.side||1)*a.trauma*.126)
  const pounce=armMotion&&a.bite>0&&a.hp>0?strikePose(a):null
  if(pounce){
   const {gather,drive,pull,side,rake}=pounce
   const centre=v(0,1.12,0).applyQuaternion(body.quaternion)
   // Match the sweep to prey height. Pivot at the ribs, keeping both
   // feet underneath rather than sliding the claw tips into the target.
   const lowRake=rake?cl(-pounce.height*1.35):0
   body.rotation.x+=-.046*gather+(.085+.135*lowRake)*drive-.042*pull
   body.rotation.y+=side*(rake?.212:.067)*(gather-drive+.37*pull)
   body.rotation.z+=side*(rake?.096:.05)*(drive-.44*pull)
   body.position.add(centre.sub(v(0,1.12,0).applyQuaternion(body.quaternion)))
   body.position.y-=.064*gather+(.026+.086*lowRake)*drive
   body.position.z+=.109*drive-.038*gather-.027*pull
  }
  if(fight){
   // Swing about the rib cage, not the origin under the soles.
   const spine=para?1.54:1.13
   const centre=v(0,spine,0).applyQuaternion(body.quaternion)
   body.rotation.x+=fight.pitch
   body.rotation.y+=fight.yaw
   body.rotation.z+=fight.bank
   body.position.add(centre.sub(v(0,spine,0).applyQuaternion(body.quaternion)))
   body.position.y-=fight.dip
  }
  if(impact){
   const spine=big?2:para?1.47:low?.96:1.04
   const centre=v(0,spine,0).applyQuaternion(body.quaternion)
   body.rotation.x+=impact.pitch
   body.rotation.y+=impact.yaw
   body.rotation.z+=impact.bank
   body.position.add(centre.sub(v(0,spine,0).applyQuaternion(body.quaternion)))
   body.position.y-=impact.lower
   body.position.x+=impact.amount*impact.lateral*.093
   body.position.z+=impact.amount*impact.forward*.086
  }
  restitution.copy(body.quaternion).invert()
  solve(legs,dt,drift,body.position.y,body.position.x,max(-3,min(3,turn/dt)))
  const focus=a.watch&&!a.sleep&&!a.target&&!a.grazing?atan2(a.watch.x-q.x,a.watch.z-q.z)-a.yaw:0
  gaze+=(max(-.66,min(.66,atan2(sin(focus),cos(focus))))-gaze)*(1-exp(-dt*(pred?5.1:3.32)))
  // Short shifts of attention, with long holds between them. Larger
  // animals scan less often and finish transferring weight first.
  const scanPhase=t*(.46+.33*a.breath)+id*2.39
  const pause=(1-drift)*(1-a.browse)*(1-a.restBlend)*(a.target||a.watch||a.bite||a.pain||a.sleep?0:1)
  const survey=cl((sin(scanPhase)-.11)*2.1)*pause
  let look=(big?.229:pred?.087:.137)*survey*sin(scanPhase*.51)+sin(.79*t+id)*.019+sin(phase)*drift*.042+a.turn*.118+(a.intent||0)*(big?.49:grace?.108:.173)-crestTurn*.063+gaze*(big?.81:.26)
  const graze=!pred&&a.grazing?1:0
  if(pred)a.browse=0
  a.browse+=(graze-a.browse)*min(1,dt*1.7)
  const lower=a.browse*(big?min(1.37,eye[1]-1.34):eye[1]-(horned?.69:.49))
  const strike=rex?sin(PI*cl(a.bite)):a.bite
  let nod=pose[1]+(para?loadPitch*1.04-.52*bob:0)+(big?.067:.021)*sin(t*1.46+id)-strike*(rex?.126:.32)-lower-.26*(a.warning||0)
  // Swing the skull about the base of the neck. As the animal feeds,
  // the snout tracks back under the brow instead of extending the neck.
  const lengthZ=para?1.14:big?eye[2]-1.12:grace?.78:1.12
  const restY=para?.755:big?eye[1]-2.12:grace?.48:horned?.22:.59
  const yShift=restY-lower
  const extension=sqrt(max(lengthZ*lengthZ*.45,lengthZ*lengthZ+restY*restY-yShift*yShift))-lengthZ
  let reach=strike*(rex?.073:.16)+extension*(big?.41:.76)-look*look/(2*lengthZ)
  let tilt=(horned?.1:0)+(para?.74:.3)*a.browse+(rex?.09:.2)*strike+.21*(a.warning||0)
  tilt+=pose[4]-arch*.76+rear*.82-.072*survey
  if(gait){
   const head=gait.head(pounce?pounce.drive:sin(PI*cl(a.bite)),drift)
   nod+=.32*strike-gait.duck*head
   tilt+=gait.pitch*head-.2*strike
   reach+=.11*head-.16*strike
   if(gait.flight)reach+=.027*effort*sin(phase*2-.42)
  }
  if(pounce){
   const {offset,height,gather,drive,pull,side,rake}=pounce
   look+=offset*.72+side*(.064*pull-.048*gather)
   reach-=.107*gather+.05*pull
   nod+=.027*gather+.071*pull+(rake?0:height*.58)
   tilt-=(rake?0:height*.45)+.11*gather+.09*pull
  }
  if(track){
   // Fix gaze on the target while the spine banks under it.
   nod+=eye[2]*loadPitch-.46*bob
   look+=eye[1]*loadRoll
   tilt-=loadPitch*.88
  }
  nod-=.168*gather
  if(a.browse>.001&&!big){
   const ahead=(a.reach+reach)*scale
   const faceGround=(ground(q.x+ahead*sin(a.yaw),q.z+ahead*cos(a.yaw))-q.y)/scale
   const lipY=mouth.y*cos(tilt)-mouth.z*sin(tilt)
   nod+=a.browse*(faceGround+.08-lipY-(horned?.69:.49)+arch*a.reach+.023*sin(5.4*t+id))
  }
  if(para){
   // During a bite the neck curves down from the shoulders and the
   // beak draws back. Pull away from the limit of lateral extension.
   reach-=.26*a.browse
   look+=.081*a.browse*sin(1.94*t+id)
  }
  if(a.restBlend){nod-=a.restBlend*(big?3.53:eye[1]-.94);tilt+=a.restBlend*.19}
  if(a.target){
   const goal=body.worldToLocal(a.target.clone())
   tilt=.16+(big?.46:0)+.036*sin(t*4.65)
   const tip=mouth.clone().applyAxisAngle(v(1,0,0),tilt)
   look=max(-.72,min(.72,goal.x))
   nod=max(-eye[1]+.23,min(.84,goal.y-tip.y-eye[1]+.026*sin(t*5)))
   reach=max(big?-1.35:-.72,min(big?1.35:.72,goal.z-tip.z-eye[2]))
  }
  const aim=a.control
  if(rex&&!aim&&!a.target){
   // Anticipate a turn with the snout and keep the eye line
   // steady while the shoulder girdle takes weight.
   look+=.28*(a.intent||0)-.44*weight
   reach-=.084*Math.abs(a.intent||0)
   const flanking=cl((a.circle||0)*1.46)*cl(1-(a.flinch||0)*3)
   look-=(a.veering||0)*flanking*.38
   tilt+=.108-.041*(a.huntDown||0)
   nod+=.027*breath-drift*.072-.54*bob
  }
  if(a.huntDown){
   nod-=(rex?.628:.84)*a.huntDown;reach-=(rex?.111:.018)*a.huntDown;tilt+=.37*a.huntDown
  }
  if(evade){
   look+=.364*evade
   reach-=.116*abs(evade)
   tilt-=.114*abs(evade)
  }
  if(aim){
   // The jaw sweeps a smaller arc below the chest than at eye level.
   const yawReach=aim.x*(basalt?.94-.31*cl(aim.down)**2:1-.26*cl(aim.down)**2)
   look=yawReach*.699-turnDrive*.189
   // Bend about the cervicothoracic joint. Elevating the nose shortens reach.
   nod=-aim.down*.747+(aim.lift||0)+(aim.pull||0)*.113
   reach=.058-.17*(aim.stop||0)-.31*(aim.brace||0)-.202*aim.down**2-.248*yawReach**2-(aim.pull||0)*.19
   // Rotate about the hips before applying the residual aim in chest
   // space. Preserve tooth position when reaching low under load.
   reach=max(reach,-.39+.11*cl(abs(look)+abs(nod)-.61))
   const h=eye[1]+nod,z=eye[2]+reach
   nod+=z*sin(dip)+h*(cos(dip)-1)
   reach+=z*(cos(dip)-1)-h*sin(dip)
   // Stabilise the gaze over alternating hip rise, retaining a small
   // stride component. Resist lateral footfall while gripping.
   nod-=drift*.48*(bob+supportLift)
   nod-=aim.sag||0;look+=aim.tug||0
   look-=weight*(aim.lock?.86:.51)
   tilt=.156+.39*aim.down-.195*aim.gape-dip-.52*loadPitch
  }
  if(basalt&&aim){
   // Drive the closing motion from measured jaw load. The AI attack
   // timer stays zero while mounted. Absorb the impulse on contact.
   const thrust=max(0,jawLoad-jawTuck)*(1-cl(aim.brace||0))
   tilt+=.09*thrust-.055*aim.gape
   nod-=.047*thrust
   reach+=.071*thrust
  }
  if(a.shock){
   nod-=.38*a.shock
   tilt+=.27*a.shock
   look+=.21*(a.injuredSide||0)*a.shock
  }
  if(fight){
   nod+=.126*fight.stretch+.24*fight.thrust-.19*fight.coil-.18*fight.landing
   look+=.37*fight.turn+.096*fight.stretch*(a.side||1)
   tilt+=.19*fight.coil-.235*fight.thrust+.14*fight.landing
   reach-=.09*fight.coil
  }
  if(impact){
   nod+=impact.nod;tilt-=impact.nod*.83
   reach+=impact.reach;look+=impact.look
  }
  if(!Number.isFinite(face.position.lengthSq())||face.position.lengthSq()>100)face.position.set(0,eye[1],eye[2])
  const follow=pounce?1-exp(-dt*24):aim?1-exp(-dt*(aim.lock?27:16)):a.target?1-exp(-dt*(big?2.36:5.2)):1-exp(-dt*(big?5.4:pred?11:8.8))
  face.position.lerp(v(look,eye[1]+nod,eye[2]+reach),follow)
  if(rex){
   // Constrain the distance to the shoulder after steering, including
   // reversals and when the teeth are stalled against struggling prey.
   const p=face.position
   const side=p.x*p.x+(p.y-1.42)**2
   const length=1.438-.071*cl(backDrive+(aim?.stop||0))
   p.z=max(p.z,.26+sqrt(max(.49,length*length-side)))
  }
  look=face.position.x;nod=face.position.y-eye[1];reach=face.position.z-eye[2]
  face.rotation.x+=(tilt-face.rotation.x)*follow
  if(rex)face.rotation.z+=(-.68*body.rotation.z+.045*turnLean+.042*(aim?.x||0)-face.rotation.z)*follow
  if(track)face.rotation.z+=(-.8*body.rotation.z+.045*a.turn-face.rotation.z)*follow
  if(para)face.rotation.z+=(-.63*body.rotation.z+.082*gaze+.022*a.browse*sin(chew)-face.rotation.z)*follow
  face.rotation.y+=((aim?aim.x*(basalt?.57-.09*cl(aim.down)**2:.61)-turnDrive*.14:a.target?0:look*.32+gaze*.57+.16*(a.intent||0))-face.rotation.y)*follow
  chew+=dt*(big?4.37:pred?9:6.2)
  const meal=max(a.browse,cl(1-(t-(a.fedAt??-90))*.27))
  jaw.rotation.x=.061*meal*(.5+.5*sin(chew))+(pounce?(pred?.54:.17)*pounce.gape:.45*sin(PI*cl(a.bite)))+.13*(a.nibble||0)
  if(fight)jaw.rotation.x+=(pred?.44:.17)*fight.force+.073*fight.stretch
  if(rex&&!aim){
   const windup=cl((a.huntDown||0)*1.28+drift*.51)*(1-cl(a.flinch*3||0))
   jaw.rotation.x+=windup*(.343+.054*sin(chew*.53))*(1-cl(a.bite*2))
  }
  if(impact)jaw.rotation.x+=impact.open
  if(aim)jaw.rotation.x=.807*aim.gape
  if(pred){
   const theta=jaw.rotation.x
   jaw.position.y=k*(-.14*(1-cos(theta))-.104*sin(theta)*snout)
   jaw.position.z=k*(-.104*snout*(1-cos(theta))+.14*sin(theta))
  }
  if(rex)rig.web?.(jaw.rotation.x)
  if(sail)rig.pose(a,dt,t)
  if(para){
   const angle=jaw.rotation.x
   jaw.position.y=k*(-.13*(1-cos(angle))-.08*sin(angle))
   jaw.position.z=k*(-.08*(1-cos(angle))+.13*sin(angle))
  }
  jaw.position.x=pred?0:.011*meal*cos(chew)
  const clock=(t+id*2.7)%(4.47+.73*sin(id*6.8))
  const blink=cl(1-abs(clock-.104)*(clock<.104?10:6.5))
  eyes.userData.shut(max(a.restBlend,.82*a.pain,blink*blink*(3-2*blink)))
  const wave=phase+.41,amp=(big?.23:.137)*effort
  const w0=amp*sin(wave),w1=-amp*cos(wave),w2=.063*sin(.74*t+id),w3=.063*cos(.74*t+id)
  const lift0=.05*sin(t*1.5)+(fight?.14*fight.coil:0),lift1=.05*cos(t*1.5)-(fight?.19*fight.force:0)
  const targetTail=(basalt?-.62*a.turn:0)+(impact?.twine||0)+(fight?-.92*fight.turn-.46*fight.yaw:0)+turnDrive*.37+backDrive*.12*turnLean+(a.lash?0:armour||plates?1.09*sin(PI*a.bite):0)+turnLean*(big?3.64:grace?.77:para?1.52:1.04)+pose[5]*(big?5.6:2.4)
  push+=(targetTail-push)*(1-exp(-dt*(big?4.8:8.6)))
  tip+=(push-tip)*(1-exp(-dt*(big?2.74:5.87)))
  // Tapered tail acts as a counterbalance. Let the base start the
  // turn while the last third continues its previous arc.
  lagTail+=(tip-lagTail)*(1-exp(-dt*5.7))
  lagTip+=(lagTail-lagTip)*(1-exp(-dt*6.6))
  if(a.skipMesh){
   // The sharp edges are child nodes of the finger bones. Keep a live
   // contact arc even when distance throttles feather deformation.
   if(a.hunt?.rake)armMotion?.(a,dt,clockTime)
   return
  }
  const swing=push
  const curl=(para?.59*lagTip*lagTip:.63*tip*tip)/max(1,-rings[0][0])
  const sw=a.tailAngle||0,lowTail=a.tailLow||0
  const caT=cos(sw),saT=sin(sw)
  for(const {pt,base,data} of curves){
   const out=pt.array
   for(let j=0,b=0;j<base.length;j+=3,b+=7){
    if(bendNeck&&bendNeck.mask[j/3])continue
    const flex=data[b+1]
    const bow=flex*(1-flex)
    const tail=data[b+2],tailX=tail*(swing+(tip-swing)*tail+(para||rex||sail?(lagTip-tip)*tail*tail:0))
    out[j]=base[j]*(1+.014*breath*data[b])+look*flex+tailX+w0*data[b+3]+w1*data[b+4]+w2*data[b+5]+w3*data[b+6]
    out[j+1]=base[j+1]+.51*gather*tail+nod*flex-(.23*nod+.25*reach)*bow+lift0*data[b+5]+lift1*data[b+6]
    out[j+2]=base[j+2]+reach*flex+bow*nod*(rex?-0.013:.26)+curl*tail*tail
    if(a.lash&&base[j+2]<-.54){
     const u=base[j+2]+.54,bend=cl(-u/1.76)
     const theta=a.lash.angle*bend*bend*(3-2*bend)
     const ca=cos(theta),sa=sin(theta)
     out[j]=base[j]*ca-u*sa
     out[j+2]=-.54+u*ca+base[j]*sa
    }
    if(big&&lowTail&&base[j+2]<-.91){
     const u=base[j+2]+.91,bend=cl(-u/1.26),mix=bend*bend*(3-2*bend)
     const lateral=base[j]
     out[j]+=(lateral*(caT-1)-u*saT)*mix
     out[j+2]+=(u*(caT-1)+lateral*saT)*mix
     out[j+1]-=1.15*lowTail*cl(-u/3.15)
    }
   }
   pt.needsUpdate=true
  }
  if(bendNeck){
   face.updateMatrix()
   bendNeck(geo.attributes.position.array,breath,cl(backDrive+.45*jawLoad),jaw.rotation.x)
  }else bindNape()
  if(bones)bones.pose(dt,wave,tip+.28*turnLean,.51*gather+.046*breath)
  muscles(dt)
 }
 function muscles(dt){
  const skinPos=geo.attributes.position.array
  for(const leg of legs){
   const {indices,weights,delta,hock,paw,hip,bind,ankleBind,footBind,sg}=leg
   const ar=para||grace?atan2(bind.z+delta.z-hip.z,hip.y-bind.y-delta.y)-atan2(bind.z-hip.z,hip.y-bind.y):0
   const sh=para||grace?atan2(ankleBind.z+hock.z-bind.z-delta.z,bind.y+delta.y-ankleBind.y-hock.y)-atan2(ankleBind.z-bind.z,bind.y-ankleBind.y):0
   const hockTurn=para||grace?atan2(footBind.z+paw.z-ankleBind.z-hock.z,ankleBind.y+hock.y-footBind.y-paw.y)-atan2(footBind.z-ankleBind.z,ankleBind.y-footBind.y):0
   const sa=sin(ar),ss=sin(sh),sk=sin(hockTurn),ca=cos(ar)-1,cs=cos(sh)-1,ck=cos(hockTurn)-1
   const tension=leg.loaded?cl((1-(leg.hurt||0))*(.21+Math.abs(a.speed)/4+Math.abs(a.omega||0)*.24)):0
   leg.contract=((leg.contract||0)+(tension-(leg.contract||0))*(1-exp(-dt*(tension?15:8))))
   const loaded=.017+.104*leg.contract
   if(basalt){haunch(leg,original,skinPos);continue}

   for(let i=0;i<indices.length;i++){
    const j=indices[i],w=weights[3*i],h=weights[3*i+1],f=weights[3*i+2]
    const bulge=(cl(-delta.y*5)*.046+leg.contract*(.053*w+.031*h))*(w+h*.47)
    skinPos[j]+=w*delta.x+h*hock.x+f*paw.x+bulge*(original[j]-.65*delta.x);skinPos[j+1]+=w*delta.y+h*hock.y+f*paw.y;skinPos[j+2]+=w*delta.z+h*hock.z+f*paw.z
    if(para||grace){
     const u=1-w-h-f
     const radius=original[j+2]-(u*hip.z+w*bind.z+h*ankleBind.z+f*footBind.z)
     const upper=cl(w*.52+u),middle=w*.48+h*.52,lower=h*.48+f
     skinPos[j+1]+=radius*cl(w*1.6+h+f)*(upper*sa+middle*ss+lower*sk)
     skinPos[j+2]+=radius*cl(w*1.6+h+f)*(upper*ca+middle*cs+lower*ck)
     skinPos[j]+=w*(original[j]-hip.x)*(loaded+.13*abs(sa))+.029*w*sg*abs(ss)
    }else{
     skinPos[j]+=w*((original[j]-hip.x)*(big?.042:.069)+sg*.008)*leg.contract
     skinPos[j+2]+=h*leg.contract*.009
    }
   }
  }
  compress(a,skinPos)
  indent(a)
  a.pinch?.step(dt)
  for(const {arm,index,bind} of shoulderPins)arm.position.fromArray(skinPos,index).add(bind)
  if(a.cuts)for(const fit of a.cuts)fit()
  a.tension?.()
  armMotion?.(a,dt,clockTime)
  coatMotion?.(a,dt,clockTime)
  a.normals=(a.normals||0)+dt
  if(rex&&(a.control||a.huntDown)){a.normals=0;updateHideNormals(geo)}
  else if(a.normals>(dt>.07?.31:.097)){a.normals=0;geo.computeVertexNormals()}
 }
 if(basalt)basalt.mount(a,rig,coat);a.animate(.016,0);return a
}
export function wildlife(coast,S,rexFactory){
 const skin=hide(),herd=[],day=()=>Math.floor((S.age-6)/24)
 const url=new URLSearchParams(location.search)
 const opponent={lift:2,armour:5,plates:6,carcass:12,living:12}
 const specimen=url.get('test')==='observe'?stock[Number(url.get('animal'))]:url.get('test')==='rex'?stock[opponent[url.get('run')]]:null
 const test=url.get('test')
 const stable=S.ecology===15&&(!test||test==='shore')
 const sites=stable?territories:routes
 const encounter=(i,visit)=>stable?stock[residents[i]]:test==='rex'&&i===6?stock[25]:test==='spikes'&&i===6?stock[6]:test==='club'&&i===6?stock[5]:test==='hunt'&&i===6?stock[25]:i===2&&specimen?specimen:profile(i,visit)
 function spawn(i,visit){
  const def=encounter(i,visit),a=animal(coast.world,coast.shade,skin,def,...clearing(def,sites[i],herd,coast,S,i),i,terrain,def.mark==='jaw'?rexFactory?.():null)
  const mode=choice('hide');if(mode!=='a')pigment(a,mode==='b'?'Reed':'Estuary')
  a.tag=stable||[0,2,6].includes(i)?i:visit===0?i:visit+'-'+i
  if(S.kills.includes(a.tag))a.root.visible=a.shadow.visible=false
  herd[i]=a
 }
 for(let i=0;i<sites.length;i++)spawn(i,S.friend===i?S.friendDay??day():S.parked?.[i]?.day??day())
 let last=day()
 herd.migrate=(player=S)=>{
  if(last===day())return
  // Only replace harvested wild animals. Leave living, wounded, tamed
  // or unbutchered animals in place, even when a day rolls over.
  if(stable){
   last=day()
   for(const a of herd){
    if(a.root.visible||S.friend===a.id||S.parked?.[a.id])continue
    if(Math.hypot(sites[a.id][0]-player.x,sites[a.id][1]-player.z)<9)continue
    S.kills=S.kills.filter(k=>k!==a.tag)
    for(const o of coast.items)if(o.animal===a){o.gone=true;o.animal=null}
    for(const part of a.parts||[])part.node.removeFromParent()
    a.root.removeFromParent();a.shadow.removeFromParent()
    a.root.traverse(o=>o.geometry?.dispose())
    a.shadow.geometry.dispose()
    spawn(a.id,last)
   }
   return
  }
  last=day()
  for(const a of herd){
   if(encounter(a.id,last)===a.def||S.friend===a.id||S.parked?.[a.id])continue
   for(const part of a.parts||[])part.node.removeFromParent()
   a.root.removeFromParent();a.shadow.removeFromParent();a.shadow.geometry.dispose()
   a.root.traverse(o=>{o.geometry?.dispose();if(o.material!==skin&&!Object.values(skin.userData).includes(o.material))o.material?.dispose()})
   for(const o of coast.items)if(o.animal===a){o.gone=true;o.animal=null}
   spawn(a.id,last)
  }
 }
 return herd
}
