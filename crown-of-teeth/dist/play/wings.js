import {outside} from './frontier.js'
import {archHit} from './arches.js'
import {canopyHit} from './wilds.js'
import {lake} from './divide.js'
import {award} from './lore.js'
import {batch,leather,finishSeat,line} from './tack.js'
import {choice} from './options.js'
import {sculpt} from './animals/model.js'
import {hide as surface} from './fauna.js'
import * as T from 'three'
import {v,mesh,beam,group,mat,terrain,cl} from './island.js'
const {cos,sin,atan2,min,max,hypot}=Math
import {variant as style,onVariant} from './choices.js'
import {integument,bindHide} from './integument.js'
// Compressed Blender shape keys. Store normal deltas alongside position deltas
// so opening the same folded wing preserves the skin across the elbow.
const surfaces=new Map()
{
 const packed=await fetch(new URL('./animals/longiceps.bin',import.meta.url))
 const bytes=await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const view=new DataView(bytes)
 for(let off=0;off<bytes.byteLength;){
  const name=new TextDecoder().decode(new Uint8Array(bytes,off,24)).split('\0')[0]
  const n=view.getUint32(off+24,true),idx=view.getUint32(off+28,true),morph=view.getUint32(off+32,true)
  const g=new T.BufferGeometry(),pts=new Float32Array(n*3),color=pts.slice(),opened=morph&&pts.slice(),tri=new Uint16Array(idx)
  const extra=Array.from({length:Math.max(0,morph-1)},()=>pts.slice())
  off+=36
  for(let i=0;i<pts.length;i+=3){
   for(let j=0;j<3;j++,off+=2)pts[i+j]=view.getInt16(off,true)/7800
   for(let j=0;j<3;j++,off++)color[i+j]=(view.getUint8(off)/255)**2
   if(morph)for(let j=0;j<3;j++,off+=2)opened[i+j]=view.getInt16(off,true)/7800
   for(const a of extra)for(let j=0;j<3;j++,off+=2)a[i+j]=view.getInt16(off,true)/7800
  }
  for(let j=0;j<idx;j++,off+=2)tri[j]=view.getUint16(off,true)
  g.setIndex(new T.BufferAttribute(tri,1))
  g.setAttribute('position',new T.BufferAttribute(pts,3))
  g.setAttribute('color',new T.BufferAttribute(color,3))
  g.computeVertexNormals()
  if(morph){
   const open=new T.BufferGeometry()
   open.setIndex(g.index);open.setAttribute('position',new T.BufferAttribute(opened,3))
   open.computeVertexNormals()
   const flex=open.attributes.position.clone()
   for(let i=0;i<flex.count;i++){
    const x=flex.getX(i)
    flex.setY(i,flex.getY(i)+Math.max(0,x-1.11)*Math.max(0,x-1.11)*.117)
   }
   g.morphAttributes.position=[open.attributes.position,flex]
   g.morphAttributes.normal=[open.attributes.normal]
   open.setAttribute('position',flex);open.deleteAttribute('normal');open.computeVertexNormals()
   g.morphAttributes.normal.push(open.attributes.normal)
   for(const key of extra){
    const attr=new T.BufferAttribute(key,3)
    open.setAttribute('position',attr);open.deleteAttribute('normal');open.computeVertexNormals()
    g.morphAttributes.position.push(attr);g.morphAttributes.normal.push(open.attributes.normal)
   }
  }
  bindHide(g,name==='Longiceps'||name==='Mandible'?2.1:2.65)
  // Lay out the membrane and spars under tension. Sampling the folded
  // pleats in flight turned tiny patches into metre-long streaks.
  if(morph&&name!=='Leg'){
   const rest=g.attributes.resting
   for(let j=0;j<opened.length;j++)rest.array[j]=opened[j]*1.92
  }
  surfaces.set(name,g)
 }
}
function pteranodon(world,m){
 const root=group(world),body=group(root),head=group(body,0,.635,.805),skin=integument(false,false,'pteranodon'),wings=[],eyes=[]
 // Sun transmission through membrane is strongest away from the spar.
 const vane=integument(false,false,'pteranodon'),prepare=vane.onBeforeCompile
 vane.customProgramCacheKey=()=>"flightMembrane"
 vane.onBeforeCompile=(shader,renderer)=>{
  prepare(shader,renderer)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if NUM_DIR_LIGHTS > 0
    float through=max(0.,-dot(normal,directionalLights[0].direction));
    outgoingLight+=through*vec3(.39,.154,.064)*directionalLights[0].color*diffuseColor.rgb;
   #endif
   #include <opaque_fragment>
  `)
 }
 // The down on the chest is directional. Keep its flow fixed on the skin.
 const down=new T.MeshStandardMaterial({roughness:.89,vertexColors:true,side:T.DoubleSide})
 down.onBeforeCompile=shader=>{
  shader.vertexShader='attribute vec3 resting;varying vec3 fuzz;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfuzz=resting;')
  shader.fragmentShader='varying vec3 fuzz;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 p=fuzz;
   float n=188.*(p.z-.914*p.y)+9.4*cos(2.*p.z+1.29*p.y)+3.*sin(18.*p.x);
   float u=(cos(n+1.8*sin(n*.59))+sin(n*1.72+3.*p.y)+.93*cos(n*.742+p.z));
   diffuseColor.rgb*=1.+.117*u*(1.-smoothstep(.42,4.2,fwidth(n)));
  `)
 }
 const shell=mesh(body,surfaces.get('Thorax').clone(),down),base=shell.geometry.attributes.position.array.slice()
 const skull=surfaces.get('Longiceps').clone(),variant=choice('crest')
 if(variant!=='a'){
  const pos=skull.attributes.position,col=skull.attributes.color
  for(let i=0;i<pos.count;i++){
   const k=cl((-pos.getZ(i)-.084)/.44)
   if(variant==='b'){
    pos.setZ(i,pos.getZ(i)*(1-k*.19))
    const y=col.getX(i)
    col.setXYZ(i,y*(1-.64*k),col.getY(i)+y*k*.22,col.getZ(i)+y*k*.48)
   }else{
    pos.setY(i,pos.getY(i)*(1-.32*k))
    pos.setZ(i,pos.getZ(i)*(1+.12*k))
   }
  }
  skull.computeVertexNormals()
 }
 // Longitudinal keratin fibres run with the bill. Normal variation from
 // the trunk material made the bill read like a carved piece of hide.
 const keratin=new T.MeshStandardMaterial({roughness:.54,vertexColors:true,side:T.DoubleSide})
 keratin.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localP;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalP=position;')
  shader.fragmentShader='varying vec3 localP;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   vec3 p=localP;
   float lip=-.104-.092*p.z+.119*p.z*p.z;
   float tip=smoothstep(.15,.31,p.z);
   float y=(p.y-lip)/(1.11-p.z);
   float w=y+.005*sin(14.*p.z+3.*p.y);
   float streak=.038*sin(1191.*w+sin(w*412.)+p.z*36.)+.035*cos(454.*w+.4*sin(p.z*47.));
   float vein=p.y+.52*p.z+.04*sin(p.z*7.);
   float grain=.041*sin(425.*vein+2.*sin(221.*vein+p.z*6.))+.029*sin(981.*vein+cos(54.*p.z));
   diffuseColor.rgb*=1.+mix(grain,streak,tip);
   diffuseColor.rgb*=mix(vec3(1.),vec3(1.13,1.05,.88),tip);
   diffuseColor.rgb*=1.-.48*tip*(1.-smoothstep(.0008,.0038,abs(p.y-lip)));
  `)
 }
 mesh(head,skull,keratin)
 const hinge=group(head,0,-.089,-.046)
 mesh(hinge,surfaces.get('Mandible'),keratin,0,.089,.046)
 const dark=mat(0x231e19),amber=mat(0x97683c,{roughness:.31}),core=mat(0x0c1010,{roughness:.14})
 const ball=new T.SphereGeometry(1,16,12)
 const oval=(parent,material,x,y,z,w,h,b)=>{
  const o=mesh(parent,ball,material,x,y,z);o.scale.set(w,h,b);return o
 }
 for(const s of [-1,1]){
  const eye=group(head,s*.092,.001,.004)
  eye.rotation.y=-s*.12;eyes.push(eye)
  oval(eye,dark,0,0,0,.014,.023,.028)
  oval(eye,amber,s*.012,0,0,.005,.015,.016)
  oval(eye,core,s*.016,.001,.003,.003,.0105,.0105)
  oval(eye,mat(0xede8cf,{emissive:0xc2d5ee}),s*.019,.006,.008,.0014,.0024,.0024)
  oval(head,dark,s*.093,.021,.002,.014,.007,.031).rotation.x=.12
  oval(head,dark,s*.092,-.016,.002,.012,.005,.027).rotation.x=-.11
  // Shallow rolled skin over the nasal opening and the brow.
  const slit=oval(head,dark,s*.059,-.006,.167,.004,.006,.023)
  slit.rotation.set(.16,-s*.162,0)
  const fold=mat(0x584733,{roughness:.76})
  for(const arc of [1,-1]){
   const pts=[]
   for(let j=0;j<=16;j++){
    const u=j/8-1
    pts.push(v(s*(.1065-.012*u*u),.001-.004*u+arc*(.015+.002*arc)*Math.sqrt(1-u*u),.003+.026*u))
   }
   mesh(head,new T.TubeGeometry(new T.CatmullRomCurve3(pts),20,.0033,5),fold)
  }
  const side=group(body,s*.157,.064,.265)
  const pieces=[]
  for(const name of ['Flight skin','Brachium','Digit IV','Leg']){
   const leg=name==='Leg',obj=mesh(leg?body:side,surfaces.get(name),name==='Flight skin'?vane:skin,leg?0:-s*.157,leg?0:-.064,leg?0:-.265)
   obj.scale.x=s
   obj.frustumCulled=false
   pieces.push(obj)
  }
  const paw=group(body),ankle=group(body)
  oval(paw,dark,0,-.021,.001,.058,.046,.048)
  oval(ankle,dark,0,-.004,.03,.044,.024,.052)
  for(let i=-1;i<=1;i++){
   const base=v(0,0,0),bend=v(s*i*.052,-.057,i*.029+.018),claw=v(s*i*.104,-.055,i*.056+.02)
   beam(paw,dark,base,bend,.024,.016)
   beam(paw,dark,bend,claw,.017,.008)
   beam(paw,core,claw,claw.clone().add(v(s*i*.017,-.022,.028)),.009,.002)
  }
  for(let i=-1.5;i<2;i++){
   const toe=v(i*.037,-.021,.151-.011*Math.abs(i))
   beam(ankle,dark,v(i*.008,0,0),toe,.016,.009)
   beam(ankle,core,toe,toe.clone().add(v(0,-.013,.028)),.01,.001)
  }
  batch(paw);batch(ankle)
  wings.push({s,side,pieces,paw,ankle})
 }
 const saddle=group(body,0,.213,-.082)

 const hide=leather().clone(),brass=mat(0x9a7043,{metalness:.61,roughness:.5})
 oval(saddle,hide,0,0,0,.266,.052,.273)
 for(const s of [-1,1]){
  const panel=oval(saddle,hide,s*.224,-.072,-.02,.049,.107,.174)
  panel.rotation.z=-s*.49
  beam(saddle,dark,v(s*.208,-.02,.119),v(s*.26,-.127,-.092),.017)
  for(const z of [-.118,.064])oval(saddle,brass,s*.27,-.093,z,.008,.013,.013)
 }
 for(const z of [-.141,.135]){
  const tie=mesh(saddle,new T.TorusGeometry(.226,.016,7,30),m.rope,0,-.218,z)
  tie.scale.y=1.11
  for(const s of [-1,1])beam(saddle,dark,v(s*.248,0,z),v(s*.236,-.23,z),.023)
  oval(saddle,hide,0,.002,z,.231,.054,.072)
 }
 for(const side of [-1,1]){
  // Rawhide slings brace the feet ahead of the leading edge.
  const up=v(side*.231,.035,.149),brace=v(side*.332,-.435,.554)
  const bendK=v(side*.362,-.21,.43)
  beam(saddle,hide,up,bendK,.014);beam(saddle,hide,bendK,brace,.014)
  beam(saddle,dark,v(side*.27,-.434,.554),v(side*.388,-.434,.554),.018)
  beam(saddle,hide,v(side*.27,-.434,.554),v(side*.205,-.085,.249),.012)
  const start=v(side*.206,.029,.135),grip=v(side*.145,.235,.392)
  const bend=start.clone().lerp(grip,.55);bend.y-=.036
  line(saddle,hide,[start,bend,grip],.019)
  for(let n=0;n<6;n++){
   const u=(n+1)/7,a=bend.clone().lerp(grip,u)
   const wrap=mesh(saddle,new T.TorusGeometry(.019,.003,5,11),m.rope,...a.toArray())
   wrap.quaternion.setFromUnitVectors(v(0,0,1),grip.clone().sub(bend).normalize())
  }

  oval(saddle,brass,side*.206,.029,.135,.022,.021,.022)
  line(saddle,hide,[grip,v(side*.125,.168,.406),v(side*.118,.085,.252)],.013)
 }
 line(saddle,hide,[v(-.145,.235,.392),v(0,.248,.42),v(.145,.235,.392)],.019)
 for(const x of [-.102,-.087,-.072,.072,.087,.102]){
  const tie=mesh(saddle,new T.TorusGeometry(.021,.0045,5,12),m.rope,x,.243,.42-.015*Math.abs(x/.10)**2)
  tie.rotation.y=Math.PI/2
 }
 finishSeat(saddle,hide,dark,m.rope,true)
 batch(saddle)
 const fittings=Array.from({length:4},()=>group(saddle))
 for(const s of [-1,1]){
  const rail=fittings[1],ivory=mat(0xf0dcb0,{roughness:.48})
  for(const z of [-.11,.048,.15])beam(rail,m.rope,v(s*.13,.032,z),v(s*.28,-.132,z-.054),.019)
  for(let j=0;j<6;j++){
   const z=.139-j*.052
   const disc=oval(fittings[2],ivory,s*(.259-j*.001),-.038,z,.016,.06,.025)
   disc.rotation.z=.44*s
  }
  for(const k of [-1,1])for(let j=0;j<13;j++){
   const a=j*.69,b=(j+1)*.69
   const loop=(t,n)=>v(s*(.261+.012*k*Math.sin(t)),-.042+.013*k*Math.cos(t),-.19+n*.029)
   beam(fittings[3],k>0?m.rope:hide,loop(a,j),loop(b,j+1),.01)
  }
 }
 for(const g of fittings)batch(g)
 const adjust=i=>{
  hide.color.setHex([0xffcb98,0x8fafa1,0x964e32,0x63422e][i])
  brass.color.setHex([0x9a7043,0x517264,0xd7b382,0x894327][i])
  fittings.forEach((g,n)=>g.visible=n===i)
 }
 adjust(style('rig'));onVariant('rig',adjust)
 saddle.visible=false
 return {root,body,saddle,head,pose(t,fly,effort,bank,strike=0,elapsed=0,load=0,pitch=0,rider=false){
  const open=fly*fly*(3-2*fly),beat=elapsed*6.02-2.02
  const vault=4*open*(1-open)
  const soar=open*(1-vault)
  const tuck=load*(1-open)
  body.position.y=-.11*tuck+.035*open*effort*cos(beat+.67)
  body.rotation.x=open*(pitch+.022*effort*sin(beat-.55))
  // Alternate a still watch, a short head saccade, and a longer survey.
  const scan=(rider?0:1-open)*cl((sin(t*.72)-.14)*1.6)
  const turn=(rider?0:1-open)*(.24*scan-.21*cl((sin(t*1.04+2.6)-.48)*4.41))
  const breath=.52+.48*sin(t*2.52+.22*sin(t*1.1))
  body.rotation.z=bank
  head.rotation.x=.113+.009*sin(t*1.7)+.081*scan-.054*open+.546*strike-.47*body.rotation.x+.132*tuck
  head.rotation.y=turn-.17*bank
  head.rotation.z=-.49*bank-.095*scan
  hinge.rotation.x=.012*max(0,sin(t*.83))**19+.167*strike
  for(const eye of eyes)eye.scale.y=1-.94*max(0,cos(t*1.49+.32*sin(t*.71)))**286
  const lower=-.113*open-.084*scan-.122*strike+.009*breath
  const nose=(rider?.067+.105*open:0)+.05*strike+.034*scan
  head.position.set(.264*turn,.635+lower,.805+nose)
  const xyz=shell.geometry.attributes.position
  const pivot=v(0,.635,.805),point=v()
  const joint=head.quaternion.clone()
  for(let i=0;i<base.length;i+=3){
   const z=base[i+2],k=cl((z-.252)/.536),w=k*k*(3-2*k)
   const inflate=breath*max(0,1-Math.abs(z-.218)*2.6)
   point.fromArray(base,i).sub(pivot).applyQuaternion(joint).add(head.position)
   xyz.array[i]=base[i]*(1-w+.034*inflate)+point.x*w
   xyz.array[i+1]=base[i+1]*(1-w+.028*inflate)+point.y*w
   xyz.array[i+2]=z+(point.z-z)*w
  }
  xyz.needsUpdate=true
  shell.geometry.computeVertexNormals()
  for(const {s,side,pieces,paw,ankle} of wings){
   const q=root.position,c=cos(root.rotation.y),d=sin(root.rotation.y)
   const grade=(x,z)=>max(-.14,min(.14,terrain(q.x+c*s*x+d*z,q.z+c*z-d*s*x)-terrain(q.x,q.z)))
   const wrist=fly===1?0:(1-open)*grade(.44,.514)
   const heel=fly===1?0:(1-open)*grade(.285,-.568)
   const upstroke=sin(beat+.196*cos(beat))
   side.rotation.z=s*open*(.082+.57*effort*upstroke-s*.065*bank)
   side.rotation.y=s*open*(.086*effort*cos(beat)+.088*(1-effort)-.087*bank*s)
   side.rotation.x=open*(.089*effort*cos(beat)-.045)
   side.position.y=.064+wrist*.71
   pieces[3].position.y=heel*.67
   const flex=cl(.046-.79*effort*cos(beat-.47)+.185*max(0,s*bank))*soar
   for(let i=0;i<pieces.length;i++){
    const target=pieces[i].morphTargetInfluences
    target[0]=i===3?soar:soar-flex;target[1]=i===3?0:flex
    target[2]=tuck;target[3]=vault
   }
   // The carpus follows exactly the same shape keys as the wing.
   paw.position.set(s*.439,-.53,.515).lerp(v(s*1.58,.108,.358),soar)
   paw.position.addScaledVector(v(s*(1.329-.439),.149+.53,.408-.515),vault)
   paw.position.y+=flex*.117*(1.58-1.11)**2
   paw.position.x+=s*.015*tuck; paw.position.y+=wrist*.71+.11*tuck; paw.position.z-=.022*tuck
   paw.position.sub(v(s*.157,.064,.265)).applyQuaternion(side.quaternion).add(v(s*.157,.064,.265))
   paw.rotation.x=-1.21*open
   ankle.position.set(s*.285,-.589,-.578).lerp(v(s*.314,-.1,-.815),soar+.88*vault)
   ankle.position.y+=heel*.67+.11*tuck;ankle.position.z-=.022*tuck
   ankle.rotation.x=open*2.73
  }
 }}
}

// Two distant fishers use the simpler shared baked flight surfaces.
function fisher(world,skin){
 const root=group(world),body=group(root),wings=[]
 const bone=mat(0x342c28),cream=mat(0xdec592)
 mesh(body,sculpt('Skimmer mantle'),skin)
 const head=group(body,0,.55,.96)
 const skull=mesh(head,surfaces.get('Longiceps'),new T.MeshStandardMaterial({vertexColors:true,roughness:.67}))
 skull.scale.set(.93,.93,.87)
 mesh(head,surfaces.get('Mandible'),skull.material).scale.copy(skull.scale)


 for(const s of [-1,1]){
  const arm=group(body,s*.18,.08,.26),finger=group(arm,s*1.45,.08,.18)
  mesh(arm,sculpt('Skimmer upper').scale(s,1,1),skin)
  mesh(finger,sculpt('Skimmer wingtip').scale(s,1,1),skin)
  beam(arm,bone,v(),v(s*.76,.05,-.26),.072,.043)
  beam(arm,bone,v(s*.76,.05,-.26),v(s*1.45,.08,.18),.043,.032)
  beam(finger,bone,v(),v(s*1.64,-.07,-.21),.032,.024)
  beam(finger,bone,v(s*1.64,-.07,-.21),v(s*2.83,-.17,-.92),.024,.002)
  wings.push({arm,finger,s})
 }
 root.scale.setScalar(.34)
 return {root,pose(t,fly,effort,bank){
  const phase=t*9.3
  body.rotation.z=bank
  head.rotation.x=.083*sin(t*1.6)
  head.rotation.z=-.66*bank
  for(const {arm,finger,s} of wings){
   arm.rotation.z=s*(.112+effort*.51*sin(phase))
   finger.rotation.z=s*effort*.34*sin(phase-.94)
  }
 }}
}
export function flight({coast,p,S,input,cargo,blockers,built,notice,save,ikArm,ik2,herd,friend,harm}){
 const {world,materials}=coast,skin=surface(),wing=pteranodon(world,materials),q=wing.root.position
 const pads=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),coast.shade,5)
 pads.castShadow=pads.receiveShadow=pads.frustumCulled=false
 world.add(pads)
 const patch=new T.Object3D()
 let lastYaw=Infinity,lastX=Infinity,lastZ=Infinity
 function groundContact(){
  pads.visible=!air
  const heading=wing.root.rotation.y
  if(air||heading===lastYaw&&lastX===q.x&&lastZ===q.z)return
  lastYaw=heading;lastX=q.x;lastZ=q.z
  const steps=[[0,.017,.98,1.42],[.44,.558,.36,.25],[-.44,.558,.36,.25],[.285,-.494,.21,.365],[-.285,-.494,.21,.365]]
  for(let i=0;i<5;i++){
   const [u,w,a,b]=steps[i],x=q.x+u*cos(heading)+w*sin(heading),z=q.z-u*sin(heading)+w*cos(heading)
   patch.position.set(x,terrain(x,z)+.014,z)
   const pitch=(terrain(x,z-.1)-terrain(x,z+.1))*5
   const roll=(terrain(x+.1,z)-terrain(x-.1,z))*5
   patch.rotation.set(pitch,heading,roll,'XZY')
   patch.scale.set(a,1,b);patch.updateMatrix()
   pads.setMatrixAt(i,patch.matrix)
  }
  pads.instanceMatrix.needsUpdate=true
 }
 const fishers=[fisher(world,skin),fisher(world,skin)]
 const [x,z]=S.perch||[3.4,-13.4];q.set(x,terrain(x,z)+.62,z)
 wing.saddle.visible=!!S.rig
 wing.root.rotation.y=-.19;wing.pose(0,0,0,0)
 let air=false,land=false,yaw=-.75,speed=0,height=0,energy=S.energy??100,stored=[]
 function near(){return !air&&hypot(q.x-p.pos.x,q.z-p.pos.z)<3.6}
 function mount(){
  if(air){land=true;return}
  if(!S.rig||!S.fed)return notice(S.fed?'Pack · Animals · Flight harness':'Offer a roast to Pteranodon')
  if(S.bag.wood>2)return notice('Too heavy · stash timber until you carry two or fewer')
  if(energy<32)return notice('Let the wings rest')
  air=true;land=false;yaw=wing.root.rotation.y;speed=0;height=0;launch=0;flap=.92;stroke=0;rollRate=0;coastTime=0
  p.sword.mesh.visible=false;p.vel.setScalar(0);notice('W to fly · steer with the mouse · G to land')
  for(const part of ['Spine1','Head','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftArm','RightArm','LeftForeArm','RightForeArm']){
   const b=p.bones[part]
   stored.push([b,b.quaternion.clone()])
  }
 }
 let launch=0,bank=0,attack=1,used=false,lastTip=null,climb=0,flap=.6,rollRate=0,stroke=0,coastTime=0
 // Remember the last open patch in case the player requests landing
 // while directly over a roof, a rock face or a tree.
 const safe=v(x,0,z)
 function clearance(x,z){
  const sea=terrain(x,z)
  let obstacle=sea<.02?1.12:0
  for(const a of blockers){
   if(a.hp===0||Math.abs(x-a.x)>a.r+1.06||hypot(x-a.x,z-a.z)>a.r+1.06)continue
   obstacle=max(obstacle,a.kind==='palm'?6.62*a.k:3.64)
  }
  for(const a of built)if(hypot(x-a.x,z-a.z)<(a.kind==='shelter'?2.54:1.4))obstacle=max(obstacle,2.77)
  return obstacle
 }
 function command(){
  if(!air||land||attack<.86)return
  if(energy<11)return notice('Rest the wings before striking')
  energy-=7;attack=0;used=false;lastTip=null
 }
 function contact(){
  if(used||attack>.38)return
  const tip=wing.head.localToWorld(v(0,-.073,1.035)),base=wing.head.localToWorld(v(0,-.1,.21))
  const line=new T.Line3(base,tip),sweep=new T.Line3(lastTip||tip,tip)
  lastTip=tip
  if(attack<.1)return
  let best=Infinity,impact,target
  for(const a of herd){
   if(!a.root.visible||a.hp<=0||friend()===a||S.parked?.[a.id])continue
   const c=a.root.position.clone(),scale=a.scale
   if(c.distanceToSquared(q)>100)continue
   c.y+=(a.big?1.99:a.low?.96:1.14)*scale
   if(a.sleep>0)c.y-=.53*scale
   const r=(a.big?.89:a.low?.52:a.runner||a.pred?.295:.45)*scale
   for(const [center,radius] of [[c,r],[a.face.getWorldPosition(v()),(a.big?.34:a.guard?.32:.212)*scale]]){
    for(const segment of [line,sweep]){
     const point=segment.closestPointToPoint(center,true,v()),d=point.distanceTo(center)-radius
     if(d<.047&&d<best){best=d;impact=point;target=a}
    }
   }
  }
  if(target){used=true;harm(target,impact,(7+speed*1.14+max(0,-climb)*1.8)*(target.guard?.48:1))}
 }
 function ride(){
  const B=p.bones,seat=wing.saddle,R=seat.getWorldQuaternion(new T.Quaternion())
  const local=(x,y,z)=>seat.localToWorld(v(x,y,z))
  p.root.quaternion.copy(R)
  const hips=B.LeftUpLeg.getWorldPosition(v()).lerp(B.RightUpLeg.getWorldPosition(v()),.5)
  p.pos.copy(p.root.position).add(local(0,.154,-.035)).sub(hips)
  p.root.position.copy(p.pos)
  const lean=.24+.175*speed/9+.08*Math.abs(bank)
  B.Spine1.quaternion.copy(stored[0][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(lean,0,-.13*bank)))
  B.Head.quaternion.copy(stored[1][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(-lean*.73,0,-.46*bank)))
  for(const [side,k] of [['Left',1],['Right',-1]]){
   // Keep the rider's shins ahead of the leading edge. Hanging directly
   // below the hips would drive the feet through the wing roots.
   ik2(B[side+'UpLeg'],B[side+'Leg'],local(k*.326,-.358,.508),local(k*.478,.4,.603),...p.legLen)
   const toe=B[side+'Foot']
   if(toe.soleRest)toe.quaternion.copy(toe.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(R).multiply(new T.Quaternion().setFromEuler(new T.Euler(.25-toe.soleAngle,.105*k,0))).multiply(toe.soleRest))
   ikArm(B,side,local(k*.145,.235,.392),local(k*.47,.157,.025),p.armLen)
  }
 }
 let offering=false,raised=0,trust=0
 const ration=mesh(world,new T.IcosahedronGeometry(.086,1),mat(0xb86337));ration.visible=false
 function release(){offering=false;raised=trust=0;ration.visible=false}
 function feed(){
  if(S.fed)return mount()
  if(S.bag.roast<1)return notice('Bring a roast to Pteranodon')
  offering=ration.visible=true
 }
 function stop(){
  air=false;land=false
  if(clearance(q.x,q.z)>0)q.copy(safe)
  q.y=terrain(q.x,q.z)+.62
  wing.pose(0,0,0,0);S.perch=[q.x,q.z]
  for(const [j,r] of stored)j.quaternion.copy(r)
  stored=[];bank=0;attack=1;climb=0
  p.root.rotation.set(0,p.yaw,0)
  const options=[-1,1,-1.65,1.65].map(k=>[q.x+k*.88*cos(yaw),q.z-k*.88*sin(yaw)])
  const [x,z]=options.find(([x,z])=>!clearance(x,z))||[q.x,q.z]
  p.pos.set(x,terrain(x,z),z);p.root.position.copy(p.pos)
  p.sword.mesh.visible=true;p.vel.setScalar(0);save()
 }
 function update(dt,t){
  const nearBird=q.distanceToSquared(p.pos)<150*150
  wing.root.visible=air||nearBird
  for(const bird of fishers)bird.root.visible=p.pos.x>-140
  if(!nearBird&&!air&&p.pos.x<-150){
   pads.visible=false;S.energy=energy=min(100,energy+dt*2.2);return
  }
  groundContact()
  for(let i=0;i<2;i++){
   const a=t*.31+3*i,f=fishers[i],dive=Math.pow(max(0,cos(a)),12)
   f.root.position.set(15+5*cos(a),4.5+1.7*sin(a*.7)-4.1*dive,17*sin(a))
   f.root.rotation.y=atan2(-5*sin(a),17*cos(a));f.pose(t+i,1,.4+.47*cos(a),.27)
  }
  wing.saddle.visible=!!S.rig
  if(!air){energy=min(100,energy+dt*2.2);S.energy=energy;wing.pose(t,0,0,0)
   if(offering){
    if(!near()||!S.bag.roast||p.ragdoll){release();return}
    const target=p.bones.RightHand.getWorldPosition(ration.position)
    const a=atan2(target.x-q.x,target.z-q.z)
    const delta=atan2(sin(a-wing.root.rotation.y),cos(a-wing.root.rotation.y))
    wing.root.rotation.y+=delta*min(1,dt*4)
    wing.head.rotation.x+=raised*.23*sin(t*4)
    if(raised>.76&&Math.abs(delta)<.3){
     const dist=hypot(target.x-q.x,target.z-q.z)
     if(dist>2.12){notice('Move nearer the beak',.3);return}
     if(dist<1.17){notice('Back up a pace',.3);return}
     trust+=dt
     ration.position.lerp(wing.head.localToWorld(v(0,-.107,.98)),cl(trust*1.1))
     if(trust>1.16){
      S.bag.roast--;S.fed=true;S.perch=[q.x,q.z]
      award(S,'bond','Pteranodon')
      release();notice('Pteranodon fed · Pack · Animals · Flight harness');save()
     }
    }
   }
   return}
  // Forelimb spring launch. Keep the four contact points planted during
  // loading, extend the arms and only then spread the wing fingers.
  launch+=dt
  if(launch<.266&&!land){
   const f=cl(launch/.152),u=cl((launch-.152)/.114)
   const crouch=f*f*(3-2*f)*(1-u*u)
   wing.pose(t,0,0,0,0,launch,crouch,0,true)
   ride()
   return
  }
  if(launch<.266+dt&&!land){speed=2.15;climb=3.72}
  const k=input.keys
  const load=cargo.kit(null).load/9
  p.yaw+=((k.KeyA?1:0)-(k.KeyD?1:0))*dt*1.37
  const turn=atan2(sin(p.yaw-yaw),cos(p.yaw-yaw))
  // Bank into a turn before the heading catches up. The demanded
  // centripetal acceleration sets the target roll, damped at low altitude.
  const steering=1.77/(1+.24*load+.066*max(0,speed-7))
  const omega=max(-steering,min(steering,turn*2.9))
  const clearanceRoll=cl((height-.86)/2.5)
  const desired=land?0:-max(-.94,min(.94,atan2(omega*speed,9.81)))*clearanceRoll
  const dr=bank-desired,acc=rollRate+9*dr,decay=Math.exp(-9*dt)
  bank=desired+(dr+acc*dt)*decay
  rollRate=(rollRate-9*acc*dt)*decay
  const arc=-Math.tan(bank)*9.81/max(3.4,speed)
  yaw+=dt*(omega+.33*clearanceRoll*(arc-omega))
  attack+=dt
  const lift=k.Space&&!land&&height<13.9,dive=k.KeyC&&!land&&!lift&&height>1.25,effort=lift||k.KeyW
  energy=max(0,energy-dt*(lift?4.7:.48+flap*2.32+.67*Math.abs(bank))*(1+.58*load));S.energy=energy
  if(!energy)land=true
  // Surrender altitude to gain speed, spend it on climbing and banking.
  const brake=k.KeyS&&!land
  const cruise=(brake?3.2:k.KeyW?8.6:5.95)-1.24*Math.abs(bank)-.68*load
  let pace=land?min(speed,3.8)*cl((height-.27)/2.5):dive?min(12.4,cruise+3.4):lift?cruise*.83:cruise
  // Exchange part of the stored speed for height on a zoom climb.
  const reserve=cl((speed-7.5)/4)
  if(lift)pace+=.95*reserve
  // Check a corridor out to braking distance, widening it at crown
  // height. A high approach can clear the foliage. Below the canopy
  // retain steering and bleed forward speed before reaching the trunk.
  let pullUp=0
  if(!land&&launch>.52){
   const f=sin(yaw),g=cos(yaw),span=2.9-.94*Math.abs(bank)
   for(const o of blockers){
    if(o.hp===0)continue
    const x=o.x-q.x,z=o.z-q.z,along=x*f+z*g
    if(along<-.31||along>max(5,1.08*speed)+o.r)continue
    const gap=Math.abs(x*g-z*f)-o.r
    if(gap>span)continue
    const top=terrain(o.x,o.z)+.62+(o.kind==='palm'?6.62*o.k:3.64)
    const room=q.y-top
    const ahead=max(0,along-o.r-1.11),eta=ahead/max(2,speed)
    if(room>1.3+max(0,-climb)*eta)continue
    if(room> -2.35&&height>2.5){
     const need=1.04+min(1.7,Math.abs(bank)*2.1)-room
     const correction=(need-.16*climb)/max(.29,eta)
     pullUp=max(pullUp,min(4.35,correction))
     if(need>0&&gap<1.17)pace=min(pace,max(1.65,ahead*3.23/(need+.14)))
    }else if(gap<1.15){
     pace=min(pace,Math.sqrt(max(0,11.2*ahead)))
    }
   }
  }
  speed+=(pace-speed)*(1-Math.exp(-dt*(land?4.6:pace<speed-1.35?5.5:lift?2.54:1.67)))
  let X=q.x+dt*speed*sin(yaw),Z=q.z+dt*speed*cos(yaw)
  const here=clearance(q.x,q.z)
  if(land&&here>0){
   const f=min(1,3.8*dt/max(.001,hypot(safe.x-q.x,safe.z-q.z)))
   X=q.x+(safe.x-q.x)*f;Z=q.z+(safe.z-q.z)*f
  }
  let gap=clearance(X,Z)
  if(X>16||outside(X,Z,3)||X< -272&&(archHit(X,q.y+1,Z,1.5)||canopyHit(X,q.y+1,Z,1)||lake(X,Z)<1&&q.y<192.4)||gap>height&&gap>here&&(!land||!here)){
   X=q.x;Z=q.z;speed=0;gap=here
   if(!land)notice(gap>0?'Steer clear':'Climb or steer clear',.38)
  }
  if(!gap)safe.set(X,0,Z)
  const target=land?-min(3.4,.51+height*1.62):lift?3.82+1.28*reserve-.71*load:dive?-min(5.1,1.73*(height-.9)):height<2.05?1.72:height>=13.9?0:-.34-.82*Math.abs(bank)-.19*load-.43*cl((4.8-speed)/2)
  climb+=((pullUp>0?max(target,pullUp):target)-climb)*(1-Math.exp(-dt*(pullUp>0?10:6.2)))
  const floor=max(-.17,terrain(X,Z))+.62
  height=max(land?0:min(.14,max(0,launch-.266)*3.2),gap,min(14,q.y-floor+dt*climb))
  q.set(X,floor+height,Z);wing.root.rotation.y=yaw
  const peck=attack<.5?sin(attack*Math.PI*2)**2:0
  // Complete the upstroke before settling into a glide. Holding forward
  // keeps airspeed with a periodic power stroke instead of continuous flapping.
  if(lift||launch<1.3)coastTime=0
  else coastTime+=dt
  const drive=land?.25:lift||pullUp>.92||launch<1.3?.95:dive?.02:speed<3.6?.8:
   k.KeyW&&coastTime%3.78>2.62?.73:.044
  flap+=(drive-flap)*(1-Math.exp(-dt*(drive>flap?6.8:4.25)))
  stroke+=dt*(.89+.15*flap)
  const spread=cl((launch-.266)/.391)
  const close=land?cl(height*2.25):1
  const flare=land?cl(1-height/2.5):brake?.58:0
  const pitch=-climb*.072+peck*.064-.34*flare
  wing.pose(t,min(spread,close),flap,bank*spread*close,peck,stroke+.25,0,pitch,true)
  ride()
  contact()
  if(land&&height===0)stop()
 }
 return {command,near,feed,update,stop,release,get feeding(){return offering},move(y){raised=cl(raised-y*.008);p.ctrl.y=raised*.45-.23},get air(){return air},get point(){return q},get bank(){return bank},get speed(){return speed},get yaw(){return yaw},
 label:()=>offering?'Hold G · lift roast to its beak ↑':air?'Wing '+Math.ceil(energy)+'%  ·  W Fly   A/D Bank   S Brake   Space Climb   C Dive   G Land   I Cargo':near()?(S.fed?S.rig?'G   Mount Pteranodon':'G   Craft flight harness':'Hold G and lift roast'):''}
}
