import {animal as modern} from './fauna.js'
import {choice} from './options.js'
import {integument,bindHide} from './integument.js'
import {clearing} from './roam.js'
import {details} from './cranial-b.js'
import {sculpt,pigment} from './animals/model.js'
import {routes,profile} from './range.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {beam,mesh,mat,group,v,terrain,cl} from './island.js'
const {sin,cos,atan2,hypot,PI}=Math
// Longitudinal sections, in metres. Spine and neck heights change along each profile.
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
export function animal(world,shade,skin,def,x,z,yaw,id,ground=terrain){
 if(def.mark!=='pipe')return modern(world,shade,skin,def,x,z,yaw,id,ground)
 const {type,family,mark,size:scale,color,width,rise,snout}=def
 const runner=family==='runner',horned=family==='horned',armour=family==='armoured',plates=family==='plated'
 const low=horned||armour||plates,grace=runner||family==='hunter'
 const short=armour?.34:low?.18:0
 const big=family==='sauropod',pred=family==='hunter',root=group(world,x,ground(x,z),z)
 root.scale.setScalar(scale)
 const shadow=mesh(world,new T.PlaneGeometry((big?3.2:1.42)*scale,(big?5.2:2.91)*scale).rotateX(-PI*.5),shade)
 shadow.castShadow=shadow.receiveShadow=false
 const body=group(root),legs=[],dark=mark==='pipe'?0x655240:color,light=pred?0xe7af67:big?0xbeb399:0xe5ca91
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
 const para=mark==='pipe'
 if(para)rings.splice(0,rings.length,...walkeri)
 const forearms=[]
 const coat=skin.userData.coat??=integument()
 const shell=mesh(body,bindHide(sculpt(type+' mantle'),para?1.8:big?.84:grace?1.56:1.13),coat),geo=shell.geometry,original=geo.attributes.position.array.slice()
 const eye=big?[.255,5.48,4.1]:grace?[.154,1.58,1.34]:[.198,1.79,1.81]
 if(para)eye.splice(0,3,.152,2.063,1.845)
 eye[1]+=rise;eye[0]*=1+.31*(width-1)
 const face=group(body,0,eye[1],eye[2]),jaw=group(face),horn=mat(0x251f19),ivory=mat(0xd2b47d),crest=mat(pred?0xb5502a:0xb95d28)
 const flesh=mat(dark,{map:skin.map,bumpMap:skin.map,bumpScale:.004}),bone=mat(light,{map:skin.map})
 const k=para?1.075:big?1.54:grace?(mark==='jaw'?1.32:runner?.74:.94):horned?1.45:low?1.24:1.08
 const ball=new T.SphereGeometry(1,8,5)
 function oval(on,m,x,y,z,w,h,d,angle=0){
  let q=mesh(on,ball,m,x,y,z);q.scale.set(w,h,d);q.rotation.x=angle;return q
 }
 // Head with separate mobile mandible, nasal bridge, supraorbital
 // ridge, beak or recurved teeth. Local origin is the eye centre.
 const muzzle=group(face);muzzle.scale.setScalar(k)
 jaw.scale.setScalar(k)
 jaw.scale.z=muzzle.scale.z=k*snout
 const skullRange=distanceIndex(mesh(muzzle,bindHide(sculpt(type+' skull'),para?2.59:big?1.95:grace?2.54:2.18),coat),.024)
 const jawRange=distanceIndex(mesh(jaw,bindHide(sculpt(type+' jaw'),para?2.59:big?1.95:grace?2.54:2.18),coat),.019)
 const eyes=details(muzzle,skin,def)

 if(pred){
  // Recess the teeth behind the lip.
  for(const sg of [-1,1])for(let i=0;i<11;i++){
   const z=.119+i*.029,x=sg*(.066-.022*(z-.13)/.3)*(mark==='jaw'?1.3:1)
   const y=(-.125-.01*sin(z*9))*(mark==='jaw'?1.23:1)
   beam(muzzle,ivory,v(x,y+.017,z),v(x,y-.012-.007*sin(i*4),z-.008),.011,.001,6)
  }
 }
 // Fossil-inspired skull ornament, attached to the articulated head.
 const spike=(x,y,z,u,w,d,r=.036,m=ivory)=>beam(muzzle,m,v(x,y,z),v(u,w,d),r,.002,8)
 if(mark==='bull')for(let s of [-1,1])spike(s*.12,.074,0,s*.32,.21,-.12,.074)
 if(mark==='twin')for(let s of [-1,1])oval(muzzle,crest,s*.066,.128,.121,.026,.108,.215,-.23)
 if(mark==='dome'||mark==='spurs'||mark==='helmet'){
  oval(muzzle,mark==='helmet'?crest:bone,0,.116,-.044,.174,mark==='helmet'?.27:.159,.216,-.35)
  if(mark==='spurs')for(let i=-3;i<=3;i++)spike(i*.043,.119,-.144,i*.081,.39-.041*abs(i),-.51,.046)
 }
 // Consolidate immobile facial features into a single coloured surface.
 function batch(on,skip=[]){
  const parts=[]
  for(const o of on.children.slice()){
   if(!o.isMesh||o.material===skin||o.material===coat||skip.includes(o))continue
   o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   g.applyMatrix4(o.matrix)
   let a=new Float32Array(g.attributes.position.count*3)
   for(let j=0;j<a.length;j+=3)o.material.color.toArray(a,j)
   g.setAttribute('color',new T.BufferAttribute(a,3));parts.push(g);o.removeFromParent()
  }
  if(parts.length)mesh(on,mergeGeometries(parts),skin)
 }
 batch(muzzle,[eyes]);batch(jaw)
 const ridge=[]
 // Surface pieces follow the same bend field as the spine, including tail weapons.
 function relief(x,y,z,w,h,d,angle,lean=0,round=false){
  const g=round?new T.SphereGeometry(1,9,6):new T.OctahedronGeometry(1)
  if(!g.index)g.setIndex([...Array(g.attributes.position.count).keys()])
  g.scale(w,h,d);g.rotateX(angle);g.rotateZ(lean);g.translate(x,y,z);ridge.push(g)
 }
 if(!para)for(let i=1;i<rings.length-3;i++){
  const count=big?4:plates?2:3
  for(let j=0;j<count;j++){
   const b=j/count,e=rings[i],f=rings[i+1],z=e[0]+b*(f[0]-e[0]),topLine=e[1]+e[3]+b*(f[1]+f[3]-e[1]-e[3])
   if(z>eye[2]-.45)continue
   const heightOffset=family==='duckbill'?.158*exp(-(((z-.62)/.48)**2))-.122*exp(-(((z+.18)/.39)**2))+.106*exp(-(((z+1.16)/.85)**2)):big?.115*exp(-(((z+1.7)/1.22)**2)):pred?.09*exp(-(((z-.41)/.42)**2)):0
   const y=topLine+heightOffset
   const h=(big?.114:.066)*(.5+.6*sin(i*1.17)**2),size=.2+.8*Math.exp(-z*z*.85)
   if(plates){
    const tall=mark==='plate'||mark==='lance'&&z>.12
    for(let s of [-1,1])relief(s*.098,y+.233*size,z+s*.067,tall?.062:.037,.49*size,tall?.235*size:.063,-.29,-s*(tall?.19:.69))
   }else if(armour){
    for(let s=-2;s<=2;s++){
     const r=e[2]+b*(f[2]-e[2])
     relief(s*r*.41,y-.062*s*s*size,z,.121*size,.09*size,.195*size,-.25,-s*.37,true)
     if(abs(s)===2)relief(s*r*.51,y-.28*size,z,.054,.23*size,.066,-.34,-s*.71)
    }
   }else if(mark==='sail'||mark==='fin'){
    const sail=size*(mark==='sail'?.49:.34)
    relief(0,y+.49*sail,z,.038,sail,.25,-.16)
   }else if(mark==='comb'&&z>1){
    for(let s of [-1,1])relief(s*.08,y+.22,z,.05,.55,.091,-.85,-s*.17)
   }else if(['wing','mane','quill','plume','scythe'].includes(mark)){
    for(let s of [-1,1])relief(s*.03,y,z,.036,h*1.92,.041,-.99,-s*.4)
   }else relief(0,y,z,h*.37,h,h*.36,-.46)
  }
 }
 const tailZ=rings[0][0],tailY=rings[0][1]
 if(armour&&mark!=='thorn')for(let s of [-1,1])relief(s*.096,tailY,tailZ+.16,mark==='club'?.156:.201,.157,.304,0,0,true)
 if(plates)for(let s of [-1,1])for(let j=0;j<2;j++)relief(s*.193,tailY+.092,tailZ+.3*j,.052,.424,.061,-.79,-s*1.15)
 if(mark==='wing'||mark==='plume'||mark==='quill'||mark==='mane')for(let i=-6;i<=6;i++)relief(i*.037,tailY,tailZ+.23+abs(i)*.041,.073,.49,.017,-1.47,i*.035)
 const spines=!ridge.length?null:mesh(body,mergeGeometries(ridge),mat(plates?0xa44624:armour?0x514535:big?0x36463b:pred?0x603121:0x805324))
 const ridgePos=spines?.geometry.attributes.position.array.slice()
 for(const sg of [-1,1])for(const front of [false,true]){
  const h=(big?1.94:grace?1.06:front?1.16:low?1.26:1.3)-short
  const hip=v(sg*(big?.525:grace?.172:low?.297:.281)*width,h,front?(big?1.19:low?.68:.74):big?-.88:grace?-.04:low?-.439:-.295)
  if(para)hip.set(sg*(front?.246:.291),front?1.177:1.503,front?.89:-.528)
  if(front&&grace){
   const arm=group(body,hip.x*.81,hip.y+.09,hip.z-.06)
   oval(arm,flesh,0,-.117,-.073,.078,.191,.07,.48)
   oval(arm,flesh,0,-.28,.013,.049,.05,.172,-.28)
   for(let i=-1;i<2;i++)beam(arm,horn,v(i*.027,-.246,.126),v(i*.033,-.37,.232),.018,.002)
   if(mark==='wing'||mark==='plume'||mark==='scythe')for(let n=0;n<11;n++){
    oval(arm,mark==='wing'?crest:flesh,sg*.041,-.26-n*.014,.099-n*.032,.023,.21,.05,.95)
   }
   if(mark==='scythe'||mark==='fisher')for(let n=0;n<3;n++)beam(arm,bone,v(n*.037,-.28,.18),v(n*.042,-.61,.29),.024,.001)
   if(mark==='jaw'||mark==='bull')arm.scale.setScalar(.53)
   batch(arm);forearms.push([arm,sg]);continue
  }
  const foot=group(root),toe=para?(front?.087:.143):big?.247:grace?.112:low?.139:front?.102:.124
  if(para){
   // Compact weight-bearing manus with a blunt hoof-like pad. The longer
   // hind pes is tridactyl with flattened nails and a metatarsal cushion.
   const width=front?.078:.119
   oval(foot,flesh,0,.084,.013,width,.113,width*1.04,-.11)
   oval(foot,flesh,0,.061,.041,width*1.03,.067,width*1.21,.06)
   for(let j=-1;j<=1;j++){
    const length=front?.105:(j?.172:.222)
    const digit=oval(foot,flesh,j*width*.58,.052,length*.68,width*.454,.054,length*.62,.082)
    digit.rotation.y=j*.27
    const nail=oval(foot,horn,j*width*.78,.04,length*1.12,width*.345,.035,length*.28,.14)
    nail.rotation.y=j*.27
   }
  }else{
   oval(foot,flesh,0,.076,.026,toe,.088,toe*(big||low?1.01:1.15))
   if(big||low)oval(foot,flesh,0,.127,.005,toe*.91,.114,toe*.89)
   for(let j=-1;j<=1;j++){
    let toeZ=toe*(j?1.16:1.41)*(big||low?.73:1)
    oval(foot,flesh,toe*.56*j,.059,toeZ*.7,toe*.32,.048,toe*(low?.49:.64))
    if(grace)beam(foot,horn,v(toe*.58*j,.069,toeZ),v(toe*.76*j,.036,toeZ+.105),toe*.17,.004)
    else oval(foot,horn,toe*.52*j,.044,toeZ,toe*.236,.036,toe*.32,.26)
   }
  }
  if(mark==='thumb'&&front)beam(foot,ivory,v(0,.128,.09),v(-sg*.149,.27,.16),.047,.005)
  if(['quill','mane'].includes(mark))beam(foot,horn,v(-sg*.081,.105,.128),v(-sg*.13,.23,.27),.041,.003)
  batch(foot)
  const pad=foot.children[0]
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
   if(value && (value<0)===front && sg*original[i*3]>0){indices.push(3*i);const u=abs(value);weights.push(cl(1-abs(u-1)),cl(1-abs(u-2)),cl(u-2))}
  })
  legs.push({hip,front,foot,bind,pad,simple,indices,weights,footBind,ankleBind,delta:v(),hock:v(),paw:v(),index:legs.length,plant:null,
    lift:v(),goal:v(),f:1,heading:yaw,sg})
 }
 const velocity=v()
 const clip=cycles[family].body,stride=cycles[family].swing,pose=new Float32Array(7)
 let push=0,turnLean=0,tip=0
 function sample(phase,effort){
  const u=32*(phase%1),i=Math.floor(u),t=u-i
  for(let j=0;j<7;j++)pose[j]=effort*(clip[i][j]*(1-t)+clip[(i+1)%32][j]*t)
 }

 const mouth=para?v(0,-.243*k,.415*k*snout):v(0,(horned?-.275:big?-.24:pred?-.139:-.19)*k,(horned?.407:.446)*k*snout)
 // Bind-space coefficients turn per-vertex trigonometry into two small
 // linear blends per frame. Only nearby animals need fresh normals.
 const curves=[[geo,original],[spines?.geometry,ridgePos]].filter(([g])=>g).map(([g,base])=>{
  const pt=g.attributes.position,data=new Float32Array(pt.count*7)
  for(let i=0;i<pt.count;i++){
   const z=base[i*3+2],neck=cl((z-(big?1.12:.59))/(eye[2]-(big?1.12:.59))),tail=cl((-z-(big?.91:grace?.17:.38))/(-rings[0][0]-(big?.91:grace?.17:.38)))
   data.set([1-neck,neck*neck*(3-2*neck)*cl(1-abs(g.attributes.muscle?.array[i]||0)),tail*tail,tail*cos(z*.86),tail*sin(z*.86),tail*cos(z),tail*sin(z)],i*7)
  }
  return {pt,base,data}
 })
 const a={mouth,reach:eye[2]+mouth.z,id,root,body,shadow,face,type,pred,big,def,low,runner,guard:armour||plates||horned,phase:id,hp:big?300:pred?Math.round(68*scale):low?116:runner?37:51,yaw,scale,home:root.position.clone(),speed:0,cd:0,time:0,pain:0,bite:0,browse:0,turn:0,legs}
 root.rotation.y=yaw
 const q=root.position
 let loadPitch=0,loadRoll=0,supportLift=0,drift=0,lastX=q.x,lastZ=q.z,lastYaw=yaw,roll=0,drop=0
 const bendDir=v(),bend=v(),knee=v(),heel=v(),end=v(),H=v()
 let gaze=0,chew=0,arch=0,blade=0,weight=0,weightRate=0,crestTurn=0
 const restitution=new T.Quaternion()
 const setContact=(out,x,z)=>out.set(x,ground(x,z),z)
 function solve(feet,dt,move,bob,transferOffset,omega){
  const c=cos(a.yaw),s=sin(a.yaw),duty=para?.32+.077*move:big?.29:grace?.37+.11*move:.31+.098*move
  let falls=0,support=0
  for(const b of feet)if(b.f===1)support++
  for(const b of feet){
   const {hip,front,sg,foot}=b
   let x0=hip.x+sg*(big?.093:.046),z0=hip.z+(front?(low?.16:.09):low?-.13:-.028)
   let xx=q.x+scale*(c*x0+s*z0),zz=q.z+scale*(c*z0-s*x0)
   // Spawn, save restoration and abrupt relocation must not drag a foot across the island.
   if(!b.plant||hypot(b.plant.x-xx,b.plant.z-zz)>scale*(big?3.3:2.4)){
    b.plant=setContact(b.plant||v(),xx,zz);b.f=1;b.heading=a.yaw;b.previous=undefined
   }
   const delta=hypot(b.plant.x-xx,b.plant.z-zz)/scale
   let off=(b.foot.userData.offset??=(front?(para?.278:big?.26:.31):0)+(sg>0?.5:0))
   let ph=(a.phase+off)%1
   const pair=feet[b.index^(feet.length===4?2:1)]
   const lengthPerCycle=para?1.21+.89*move:big?1.98:grace?1.07+1.05*move:.98+.77*move
   const limit=para?.358+.203*move:(big?.42:.23)+move*(grace?.42:big?.24:.28)
   const crossed=b.previous!==undefined&&b.previous>ph
   b.previous=ph
   const pivot=abs(atan2(sin(a.yaw-b.heading),cos(a.yaw-b.heading)))
   const rolling=velocity.lengthSq()>.023*scale*scale
   // For a pivot the leading shoulder sweeps inwards well before a
   // straight stride would unload. Anticipate the centre line crossing.
   const crossRate=sg*(omega*z0+(velocity.x*c-velocity.z*s)/scale)
   const lateral=sg*((b.plant.x-q.x)*c-(b.plant.z-q.z)*s)/scale
   const squeeze=lateral<abs(x0)*.46+max(0,crossRate)*(big?.22:.126)
   const takeStep=squeeze||(rolling&&(crossed||ph<duty*.39&&delta>limit*.59))||delta>limit*1.11||pivot>.41
   const unload=para?support>2:feet.length===2&&move>.67||support>1
   if(unload&&b.f>=1&&((takeStep&&pair.f>.69)||delta>limit*1.41||pivot>.85||squeeze&&lateral<.25*abs(x0))){
    support--;b.f=0;b.lift.copy(b.plant)
    const old=b.last||{x:xx,z:zz}
    // Outside limbs follow a longer arc, inside limbs pivot or shorten.
    const forward=(velocity.x*s+velocity.z*c)/scale-omega*x0
    const rate=max(.05,hypot(forward,omega*z0+(velocity.x*c-velocity.z*s)/scale))
    const period=lengthPerCycle/rate
    b.duration=min(para?.437:big?.64:.365,max(big?.245:.116,duty*period))
    b.duration=min(b.duration,.93*limit/rate+.069,abs(omega)>.34?.29/abs(omega):1)
    b.reach=min(para?.405:big?.46:.29,.48*(1-duty)*period,limit/rate,.235/max(.01,abs(omega)))
    b.yawRate=omega
   }
   if(b.f<1){
    const first=b.f===0
    b.f=min(1,b.f+dt/b.duration)
    // Predict the hip along an arc, including the remaining swing. Ease
    // off retargeting as the heel settles, then lock it in world space.
    b.yawRate+=(omega-b.yawRate)*min(1,dt*14)
    const t=b.duration*(1-b.f)+b.reach
    const yaw=max(-.62,min(.62,b.yawRate*t)),ex=cos(a.yaw+yaw),ez=sin(a.yaw+yaw)
    const mx=cos(yaw*.5),mz=sin(yaw*.5)
    const x=q.x+scale*(ex*x0+ez*z0)+t*(velocity.x*mx+velocity.z*mz)
    const z=q.z+scale*(ex*z0-ez*x0)+t*(velocity.z*mx-velocity.x*mz)
    const alpha=first?1:(1-b.f)*min(1,dt*24)
    b.goal.x+=(x-b.goal.x)*alpha;b.goal.z+=(z-b.goal.z)*alpha
    const frame=b.f*32,key=min(31,Math.floor(frame)),tween=frame-key
    const l=stride[key],r=stride[key+1]
    const lift=l[0]+(r[0]-l[0])*tween
    const kneeDrive=l[1]+(r[1]-l[1])*tween
    const ankle=l[2]+(r[2]-l[2])*tween
    b.roll=ankle*lift
    const u=cl(.84*b.f*b.f*(3-2*b.f)+.16*(1-kneeDrive/stride[0][1])*.5)
    b.plant.lerpVectors(b.lift,b.goal,u)
    const inside=max(0,abs(x0)*.42*scale-sg*((b.plant.x-q.x)*c-(b.plant.z-q.z)*s))
    b.plant.x+=sg*c*inside;b.plant.z-=sg*s*inside
    const floor=ground(b.plant.x,b.plant.z)
    const clearance=scale*(para?(front?.075:.112)+.08*move:big?.112:.058+.104*move)*(.42+.58*cl(b.goal.distanceTo(b.lift)/scale/.4))
    b.plant.y=floor+clearance*(lift*.66+.34*sin(b.f*PI))*(1.26-.52*b.f)
    if(para){
    // Leave the toe for last and clear the long middle digit as it rolls forward.
    const tip=front?.12:.235,pp=b.heading,up=sin(PI*b.f)
    const rise=ground(b.plant.x+tip*sin(pp),b.plant.z+tip*cos(pp))-floor
    b.plant.y+=up*(max(0,rise)+scale*(front?.007:.024)*(1-b.f))
   }
   if(b.f===1)support++
    if(b.f===1&&b.lift.distanceToSquared(b.plant)>.025)a.print?.(a,b)
    b.heading+=Math.atan2(sin(a.yaw+yaw*.61-b.heading),cos(a.yaw+yaw*.61-b.heading))*min(1,dt*16)
   }
   const dx=(b.plant.x-q.x)/scale,dz=(b.plant.z-q.z)/scale
   end.set(c*dx-s*dz,(b.plant.y-q.y)/scale,s*dx+c*dz)
   foot.position.copy(end)
   if(b.f===1||b.slope===undefined){
    const x=b.plant.x,z=b.plant.z,dx=.14*sin(b.heading),dz=.14*cos(b.heading)
    b.slope=atan2(ground(x-dx,z-dz)-ground(x+dx,z+dz),.28)
    b.bank=atan2(ground(x+dz,z-dx)-ground(x-dz,z+dx),.28)
   }
   const flex=sin(b.f*PI)
   foot.rotation.set(b.slope*(1-flex)+(big?.11:.29)*sin(b.f*PI*2)+.071*flex+.26*(b.roll||0),b.heading-a.yaw,b.bank*(1-flex),'YXZ')
   if(para){
    // A long digitigrade hind foot unweights heel first. Keep the end of
    // the metatarsal joined to its pad while the toes are pitched.
    foot.rotation.x=b.slope*(1-flex)+flex*((front?.21:.325)*(1-1.42*b.f)+.077*(b.roll||0))
    end.y+=.105*(cos(foot.rotation.x)-1)
    end.z+=.105*sin(foot.rotation.x)
   }
   end.x-=transferOffset;end.y+=.105-bob;end.applyQuaternion(restitution);H.copy(hip)
   heel.copy(end);heel.y+=big?.31:.209;heel.z+=front?.024:big||low?-.082:-.145
   // Pull the hock forward with the toes on the recovery arc.
   heel.z+=.074*(b.roll||0)
   if(para){
    const trail=cl((b.footBind.z-foot.position.z)*2)
    const toeOff=(.068*trail+.084*flex)*(front?.68:1)
    heel.y+=toeOff;heel.z+=.076*flex-.06*trail
   }
   const length=hip.y-(big?.39:.29)
   const thigh=length*(big?.517:front?.52:low?.547:grace?.619:.58),shin=length*(big?.49:front?.491:low?.49:grace?.552:.51)
   bendDir.subVectors(heel,H);const d=max(.01,bendDir.length());bendDir.normalize()
   const adj=(thigh*thigh-shin*shin+d*d)/(2*d)
   bend.set(.06*sg,0,front?-1:1);bend.addScaledVector(bendDir,-bend.dot(bendDir)).normalize()
   knee.copy(H).addScaledVector(bendDir,adj).addScaledVector(bend,sqrt(max(.001,thigh*thigh-adj*adj)))
   if(front)knee.y+=pose[1]*sg*.51
   b.delta.subVectors(knee,b.bind)
   b.hock.subVectors(heel,b.ankleBind);b.paw.subVectors(end,b.footBind)
   falls+=cl((d-thigh-shin)*4)
  }
  drop+=(min(.17,falls*.089)-drop)*min(1,dt*12)
 }
 const detail=muzzle.children.filter(o=>o===eyes||o.morphTargetInfluences||pred&&o===muzzle.children.at(-1))
 let mode=true
 a.detail=d=>{
  const full=d<(mode?15:13)*Math.max(.83,Math.min(1.5,scale))
  if(full===mode)return
  mode=full;skullRange(full);jawRange(full)
  for(const b of legs){b.pad.visible=full;b.simple.visible=!full}
  for(const o of detail)o.visible=full
 }
 a.animate=(dt,t)=>{
  if(!Number.isFinite(dt)||dt<=0)return
  dt=Math.min(.33,dt)
  shadow.position.set(q.x,ground(q.x,q.z)+.027,q.z)
  shadow.rotation.set(atan2(ground(q.x,q.z-.24)-ground(q.x,q.z+.24),.48),a.yaw,atan2(ground(q.x+.24,q.z)-ground(q.x-.24,q.z),.48),'ZXY')
  if(a.hp<=0){
   roll=min(1,roll+dt*(big?.75:1.56))
   root.rotation.z=1.51*roll*roll+.115*sin(PI*roll)
   root.position.y=ground(q.x,q.z)+sin(root.rotation.z)*scale*(big?.93:.33)
   return
  }
  const distance=hypot(q.x-lastX,q.z-lastZ)
  const turn=atan2(sin(a.yaw-lastYaw),cos(a.yaw-lastYaw))
  const dv=Math.min(1,dt*11)
  velocity.x+=((q.x-lastX)/dt-velocity.x)*dv
  velocity.z+=((q.z-lastZ)/dt-velocity.z)*dv
  velocity.clampLength(0,scale*(big?2.2:5.5))
  lastX=q.x;lastZ=q.z;lastYaw=a.yaw
  drift+=(cl(distance/max(.001,dt)/(big?.58:2.5))-drift)*min(1,dt*9)
  a.turn+=(max(-1,min(1,turn/max(.001,dt)*.45))-a.turn)*min(1,dt*6)
  const effort=max(drift,abs(a.turn)*(big?1.7:.68))
  a.phase+=(min(distance/scale,dt*6.4)+abs(turn)*(para?.85:big?.88:.4))/(para?1.21+.89*drift:big?1.98:grace?1.07+1.05*drift:.98+.77*drift)
  sample(a.phase,effort)
  turnLean+=((a.turn-turnLean)*(1-exp(-dt*3.5)))
  const phase=a.phase*PI*2,breath=sin(t*1.73+id),bob=.011*breath+pose[6]-drop
  // Shift toward loaded limbs before lifting the opposite pair.
  // Weight transfer lags foot contact, while the face tracks the turn first.
  let centre=0,load=0
  for(const leg of legs){
   const w=leg.f===1?1:Math.pow(Math.cos(leg.f*PI),4)
   centre+=leg.sg*w;load+=w
  }
  const transferGoal=(big?.049:grace?.026:.034)*centre/max(1,load)
  const rate=big?7.8:grace?16:11,lag=Math.exp(-rate*dt)
  const impulse=(weightRate+rate*(weight-transferGoal))*dt
  weight=transferGoal+lag*(weight-transferGoal+impulse)
  weightRate=lag*(weightRate-rate*impulse)
  const transfer=pose[0]*.78+weight+turnLean*(big?.076:.041)*drift
  for(const [arm,side] of forearms){
   arm.rotation.x=side*.14*effort*sin(phase-.32)-.34*sin(PI*a.bite)
   arm.rotation.z=.036*sin(t*1.74+side)-.1*turnLean
  }
  a.restBlend=(a.restBlend||0)+((a.resting?1:0)-(a.restBlend||0))*min(1,dt*2.85)
  body.position.x=transfer
  // Weight passes over the support polygon. The planted side lifts
  // before the opposite ankle has reached its high point.
  if(para){
   let pitch=0,roll=0,level=0,total=0
   for(const leg of legs){
    const w=leg.f===1?1:Math.pow(cos(PI*leg.f),6)
    const h=leg.foot.position.y
    pitch+=w*(leg.front?-1:1);roll+=w*leg.sg;level+=w*h;total+=w
   }
   const response=1-exp(-dt*9)
   loadRoll+=(.031*roll-loadRoll)*response
   loadPitch+=(.022*pitch-loadPitch)*response
   supportLift+=(max(-.115,min(.105,level/max(1,total)))-supportLift)*response
  }
  body.position.y=bob+supportLift-a.restBlend*(big?.86:.49)
  // Average the substrate over the wheelbase. Leave the feet in world space.
  const span=scale*(big?1.03:grace?.36:.61),dx=sin(a.yaw)*span,dz=cos(a.yaw)*span
  const slope=atan2(ground(q.x-dx,q.z-dz)-ground(q.x+dx,q.z+dz),2*span)
  arch+=(max(-.19,min(.19,slope*(grace?.35:.8)))-arch)*(1-exp(-dt*5))
  blade+=((pose[2]+.063*a.pain-.073*a.turn*drift)-blade)*(1-exp(-dt*13))
  crestTurn+=((a.intent||0)-crestTurn)*(1-exp(-dt*(big?3.2:grace?7.4:5.7)))
  body.rotation.set(arch+loadPitch+(a.brake||0)*.036,pose[3]*.71+.042*crestTurn,blade-weight*.32+loadRoll)
  restitution.copy(body.quaternion).invert()
  solve(legs,dt,drift,body.position.y,transfer,max(-3,min(3,turn/dt)))
  const focus=a.watch&&!a.sleep&&!a.target&&!a.grazing?atan2(a.watch.x-q.x,a.watch.z-q.z)-a.yaw:0
  gaze+=(max(-.66,min(.66,atan2(sin(focus),cos(focus))))-gaze)*(1-exp(-dt*(pred?5.1:3.32)))
  let look=sin(.79*t+id)*.019+sin(phase)*drift*.042+a.turn*.118+(a.intent||0)*(big?.49:grace?.108:.173)-crestTurn*.063+gaze*(big?.81:.26)
  const graze=(a.grazing?1:0)
  a.browse+=(graze-a.browse)*min(1,dt*1.7)
  const lower=a.browse*(big?1.37:eye[1]-(horned?.69:.49))
  let nod=pose[1]+(para?loadPitch*1.04-.52*bob:0)+(big?.067:.021)*sin(t*1.46+id)-a.bite*.32-lower-.26*(a.warning||0)
  // Swing the skull about the base of the neck. As the animal feeds,
  // the snout tracks back under the brow instead of extending the neck.
  const lengthZ=para?1.14:big?2.75:grace?.78:1.12
  const restY=para?.755:big?3.07:grace?.48:horned?.22:.59
  const yShift=restY-lower
  const extension=sqrt(max(lengthZ*lengthZ*.45,lengthZ*lengthZ+restY*restY-yShift*yShift))-lengthZ
  let reach=a.bite*.16+extension*(big?.41:.76)-look*look/(2*lengthZ)
  let tilt=(horned?.1:0)+(para?.74:.3)*a.browse+.2*a.bite+.21*(a.warning||0)
  tilt+=pose[4]-arch*.76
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
  if(!Number.isFinite(face.position.lengthSq())||face.position.lengthSq()>100)face.position.set(0,eye[1],eye[2])
  const follow=a.target?1-exp(-dt*(big?2.36:5.2)):1-exp(-dt*(big?5.4:pred?11:8.8))
  face.position.lerp(v(look,eye[1]+nod,eye[2]+reach),follow)
  look=face.position.x;nod=face.position.y-eye[1];reach=face.position.z-eye[2]
  face.rotation.x+=(tilt-face.rotation.x)*follow
  if(para)face.rotation.z+=(-.63*body.rotation.z+.082*gaze+.022*a.browse*sin(chew)-face.rotation.z)*follow
  face.rotation.y+=((a.target?0:look*.32+gaze*.57+.16*(a.intent||0))-face.rotation.y)*follow
  chew+=dt*(big?4.37:pred?9:6.2)
  const meal=max(a.browse,cl(1-(t-(a.fedAt??-90))*.27))
  jaw.rotation.x=.061*meal*(.5+.5*sin(chew))+.45*sin(PI*cl(a.bite))+.13*(a.nibble||0)
  jaw.position.x=pred?0:.011*meal*cos(chew)
  const clock=(t+id*2.7)%(4.47+.73*sin(id*6.8))
  const blink=cl(1-abs(clock-.104)*(clock<.104?10:6.5))
  eyes.userData.shut(max(a.restBlend,.82*a.pain,blink*blink*(3-2*blink)))
  const wave=phase+.41,amp=(big?.23:.137)*effort
  const w0=amp*sin(wave),w1=-amp*cos(wave),w2=.063*sin(.74*t+id),w3=.063*cos(.74*t+id)
  const lift0=.05*sin(t*1.5),lift1=.05*cos(t*1.5)
  const targetTail=(armour||plates?1.09*sin(PI*a.bite):0)+turnLean*(big?3.64:grace?.77:para?1.52:1.04)+pose[5]*(big?5.6:2.4)
  push+=(targetTail-push)*(1-exp(-dt*(big?4.8:8.6)))
  tip+=(push-tip)*(1-exp(-dt*(big?2.74:5.87)))
  const swing=push
  const curl=.63*tip*tip/max(1,-rings[0][0])
  const sw=a.tailAngle||0,lowTail=a.tailLow||0
  const caT=cos(sw),saT=sin(sw)
  for(const {pt,base,data} of curves){
   const out=pt.array
   for(let j=0,b=0;j<base.length;j+=3,b+=7){
    const flex=data[b+1]
    const bow=flex*(1-flex)
    const tail=data[b+2],tailX=tail*(swing+(tip-swing)*tail)
    out[j]=base[j]*(1+.014*breath*data[b])+look*flex+tailX+w0*data[b+3]+w1*data[b+4]+w2*data[b+5]+w3*data[b+6]
    out[j+1]=base[j+1]+nod*flex-(.23*nod+.25*reach)*bow+lift0*data[b+5]+lift1*data[b+6]
    out[j+2]=base[j+2]+reach*flex+bow*nod*.26+curl*tail*tail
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
  const skinPos=geo.attributes.position.array
  for(const {indices,weights,delta,hock,paw} of legs){
   for(let i=0;i<indices.length;i++){
    const j=indices[i],w=weights[3*i],h=weights[3*i+1],f=weights[3*i+2]
    const bulge=cl(-delta.y*6)*w*.063
    skinPos[j]+=w*delta.x+h*hock.x+f*paw.x+bulge*(original[j]-.65*delta.x);skinPos[j+1]+=w*delta.y+h*hock.y+f*paw.y;skinPos[j+2]+=w*delta.z+h*hock.z+f*paw.z
   }
  }
  a.normals=(a.normals||0)+dt;if(a.normals>(dt>.07?.31:.097)){a.normals=0;geo.computeVertexNormals()}
 }
 a.animate(.016,0);return a
}
export function wildlife(coast,S){
 const skin=hide(),herd=[],day=()=>Math.floor((S.age-6)/24)
 function spawn(i,visit){
  const def=profile(i,visit),a=animal(coast.world,coast.shade,skin,def,...clearing(def,routes[i],herd,coast,S,i),i)
  const mode=choice('hide');if(mode!=='a')pigment(a,mode==='b'?'Reed':'Estuary')
  a.tag=[0,2,6].includes(i)?i:visit===0?i:visit+'-'+i
  if(S.kills.includes(a.tag))a.root.visible=a.shadow.visible=false
  herd[i]=a
 }
 for(let i=0;i<routes.length;i++)spawn(i,S.friend===i?S.friendDay??day():S.parked?.[i]?.day??day())
 let last=day()
 herd.migrate=()=>{
  if(last===day())return
  last=day()
  for(const a of herd){
   if(profile(a.id,last)===a.def||S.friend===a.id||S.parked?.[a.id])continue
   a.root.removeFromParent();a.shadow.removeFromParent();a.shadow.geometry.dispose()
   a.root.traverse(o=>{o.geometry?.dispose();if(o.material!==skin&&o.material!==skin.userData.coat)o.material?.dispose()})
   for(const o of coast.items)if(o.animal===a){o.gone=true;o.animal=null}
   spawn(a.id,last)
  }
 }
 return herd
}
