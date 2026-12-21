import {choice} from './options.js'
import {sculpt} from './animals/model.js'
import {hide as surface} from './fauna-b.js'
import * as T from 'three'
import {v,mesh,beam,group,mat,terrain,cl} from './island.js'
const {cos,sin,atan2,min,max,hypot}=Math
import {integument,bindHide} from './integument.js'
// Compressed Blender shape keys. Store normal deltas alongside position deltas
// so opening the same folded wing preserves the skin across the elbow.
const surfaces=new Map()
{
 const packed=await fetch(new URL('./animals/longiceps-b.bin',import.meta.url))
 const bytes=await new Response(packed.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const view=new DataView(bytes)
 for(let off=0;off<bytes.byteLength;){
  const name=new TextDecoder().decode(new Uint8Array(bytes,off,24)).split('\0')[0]
  const n=view.getUint32(off+24,true),idx=view.getUint32(off+28,true),morph=view.getUint32(off+32,true)
  const g=new T.BufferGeometry(),pts=new Float32Array(n*3),color=pts.slice(),opened=morph&&pts.slice(),tri=new Uint16Array(idx)
  off+=36
  for(let i=0;i<pts.length;i+=3){
   for(let j=0;j<3;j++,off+=2)pts[i+j]=view.getInt16(off,true)/7800
   for(let j=0;j<3;j++,off++)color[i+j]=(view.getUint8(off)/255)**2
   if(morph)for(let j=0;j<3;j++,off+=2)opened[i+j]=view.getInt16(off,true)/7800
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
  }
  surfaces.set(name,bindHide(g,name==='Longiceps'||name==='Mandible'?9.4:5.7))
 }
}
function pteranodon(world,m){
 const root=group(world),body=group(root),head=group(body,0,.635,.805),skin=integument(),wings=[],eyes=[]
 const shell=mesh(body,surfaces.get('Thorax'),skin),base=shell.geometry.attributes.position.array.slice()
 const skull=surfaces.get('Longiceps'),variant=choice('crest')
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
 mesh(head,skull,skin)
 const hinge=group(head,0,-.089,-.046)
 mesh(hinge,surfaces.get('Mandible'),skin,0,.089,.046)
 const dark=mat(0x291e15),amber=mat(0xb68441,{roughness:.32,emissive:0x1d0f04}),core=mat(0x261d15,{roughness:.17})
 const ball=new T.SphereGeometry(1,16,12)
 const oval=(parent,material,x,y,z,w,h,b)=>{
  const o=mesh(parent,ball,material,x,y,z);o.scale.set(w,h,b);return o
 }
 for(const s of [-1,1]){
  const eye=group(head,s*.087,.001,.004)
  eye.rotation.y=-s*.12;eyes.push(eye)
  oval(eye,dark,0,0,0,.017,.031,.034)
  oval(eye,amber,s*.014,0,0,.009,.023,.024)
  oval(eye,core,s*.021,.001,.003,.005,.0145,.0145)
  oval(eye,mat(0xede8cf,{emissive:0xc2d5ee}),s*.024,.008,.009,.0025,.004,.004)
  oval(head,dark,s*.09,.023,.002,.016,.009,.038).rotation.x=.12
  oval(head,dark,s*.09,-.02,.002,.012,.006,.03).rotation.x=-.11
  oval(head,dark,s*.05,-.012,.158,.005,.006,.025).rotation.x=.15
  const side=group(body,s*.157,.064,.265)
  const pieces=[]
  for(const name of ['Flight skin','Brachium','Digit IV','Leg']){
   const leg=name==='Leg',obj=mesh(leg?body:side,surfaces.get(name),skin,leg?0:-s*.157,leg?0:-.064,leg?0:-.265)
   obj.scale.x=s
   obj.frustumCulled=false
   pieces.push(obj)
  }
  const paw=group(body),ankle=group(body)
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
  wings.push({s,side,pieces,paw,ankle})
 }
 const saddle=group(body,0,.226,-.012)
 oval(saddle,dark,0,0,0,.266,.052,.273)
 for(const z of [-.141,.135]){
  const tie=mesh(saddle,new T.TorusGeometry(.226,.016,7,30),m.rope,0,-.218,z)
  tie.scale.y=1.11
  for(const s of [-1,1])beam(saddle,dark,v(s*.248,0,z),v(s*.236,-.23,z),.023)
  oval(saddle,mat(0x654126),0,.017,z,.241,.069,.076)
 }
 for(const side of [-1,1]){
  beam(saddle,m.rope,v(side*.206,.029,.135),v(side*.145,.235,.392),.015)
  beam(saddle,m.rope,v(side*.145,.235,.392),v(side*.116,.113,.437),.016)
 }
 saddle.visible=false
 return {root,body,saddle,head,pose(t,fly,effort,bank,strike=0){
  const open=fly*fly*(3-2*fly),beat=t*5.96
  // Alternate a still watch, a short head saccade, and a longer survey.
  const scan=(1-open)*cl((sin(t*.72)-.14)*1.6)
  const turn=(1-open)*(.24*scan-.21*cl((sin(t*1.04+2.6)-.48)*4.41))
  const breath=.52+.48*sin(t*2.52+.22*sin(t*1.1))
  body.rotation.z=bank
  head.rotation.x=.175+.012*sin(t*1.7)+.192*scan-.054*open+.55*strike
  head.rotation.y=turn
  head.rotation.z=-.66*bank-.095*scan
  hinge.rotation.x=.042*max(0,sin(t*.83))**13+.127*strike
  for(const eye of eyes)eye.scale.y=1-.94*max(0,cos(t*1.49+.32*sin(t*.71)))**286
  const lower=-.136*open-.084*scan-.148*strike+.009*breath
  const nose=.205*open+.082*strike+.034*scan
  head.position.set(.264*turn,.635+lower,.805+nose)
  const xyz=shell.geometry.attributes.position
  for(let i=0;i<base.length;i+=3){
   const z=base[i+2],k=cl((z-.282)*1.94),w=k*k*(3-2*k)
   const inflate=breath*max(0,1-Math.abs(z-.218)*2.6)
   xyz.array[i]=base[i]*(1+.036*inflate)+w*(head.position.x+turn*(z-.805))
   xyz.array[i+1]=base[i+1]*(1+.032*inflate)+w*(lower-(z-.805)*(.21*scan+strike*.49))
   xyz.array[i+2]=base[i+2]+w*nose
  }
  xyz.needsUpdate=true
  for(const {s,side,pieces,paw,ankle} of wings){
   const q=root.position,c=cos(root.rotation.y),d=sin(root.rotation.y)
   const grade=(x,z)=>max(-.14,min(.14,terrain(q.x+c*s*x+d*z,q.z+c*z-d*s*x)-terrain(q.x,q.z)))
   const wrist=fly===1?0:(1-open)*grade(.44,.514)
   const heel=fly===1?0:(1-open)*grade(.285,-.568)
   const upstroke=sin(beat-.18*cos(beat))
   side.rotation.z=s*open*(.041+.433*effort*upstroke-s*.125*bank)
   side.rotation.y=s*open*(.066*effort*cos(beat)-.045*bank*s)
   side.rotation.x=open*(.089*effort*cos(beat)-.045)
   side.position.y=.064+wrist*.71
   pieces[3].position.y=heel*.67
   const flex=cl(.112-.74*effort*cos(beat-.31))*open
   for(let i=0;i<pieces.length;i++){
    const target=pieces[i].morphTargetInfluences
    target[0]=i===3?open:open-flex;target[1]=i===3?0:flex
   }
   paw.position.set(s*.439,-.533+wrist,.515).lerp(v(s*1.58,.108,.358),open)
   paw.position.sub(v(s*.157,.064,.265)).applyQuaternion(side.quaternion).add(v(s*.157,.064,.265))
   paw.rotation.x=-1.21*open
   ankle.position.set(s*.285,-.589+heel,-.578).lerp(v(s*.314,-.1,-.815),open)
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
 beam(head,cream,v(0,-.022,.08),v(0,-.132,.9),.119,.005,9)
 beam(head,bone,v(0,-.1,.094),v(0,-.153,.87),.078,.004,9)
 beam(body,bone,v(0,0,-.51),v(0,.14,-2.1),.067,.007)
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
export function flight({coast,p,S,input,blockers,built,notice,save,ikArm,ik2,herd,friend,harm}){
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
  if(!S.rig||!S.fed)return notice('Offer a roast with G and fit a flight harness in B')
  if(S.bag.wood>2)return notice('Too heavy · stash timber until you carry two or fewer')
  if(energy<32)return notice('Let the wings rest')
  air=true;land=false;yaw=p.yaw;speed=0;height=.1;launch=0
  p.sword.mesh.visible=false;p.vel.setScalar(0);notice('W to fly · steer with the mouse · G to land')
  for(const part of ['Spine1','Head','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','LeftFoot','RightFoot','LeftArm','RightArm','LeftForeArm','RightForeArm']){
   const b=p.bones[part]
   stored.push([b,b.quaternion.clone()])
  }
 }
 let launch=0,bank=0,attack=1,used=false,lastTip=null,climb=0,flap=.6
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
  const tip=wing.head.localToWorld(v(0,-.076,1.067)),base=wing.head.localToWorld(v(0,-.1,.21))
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
  const lean=.235+.083*speed/7
  B.Spine1.quaternion.copy(stored[0][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(lean,0,-.13*bank)))
  B.Head.quaternion.copy(stored[1][1]).multiply(new T.Quaternion().setFromEuler(new T.Euler(-lean*.73,0,-.46*bank)))
  for(const [side,k] of [['Left',1],['Right',-1]]){
   ik2(B[side+'UpLeg'],B[side+'Leg'],local(k*.32,-.438,-.174),local(k*.63,.114,.465),...p.legLen)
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
      release();notice('Pteranodon fed · bind a flight harness in B');save()
     }
    }
   }
   return}
  const k=input.keys,turn=atan2(sin(p.yaw-yaw),cos(p.yaw-yaw))
  const desired=cl((turn+1.12)/2.24)*2-1
  bank+=(-.45*desired-bank)*(1-Math.exp(-dt*5.2))
  yaw+=dt*max(-1.55,min(1.55,turn*2.35))
  attack+=dt
  const lift=k.Space&&!land,effort=lift||k.KeyW
  energy=max(0,energy-dt*(lift?4.7:effort?2.8:1.35));S.energy=energy
  if(!energy)land=true
  speed+=((land?0:k.KeyW?7.1:k.KeyS?1.6:4.15)-speed)*min(1,dt*3.3)
  let X=q.x+dt*speed*sin(yaw),Z=q.z+dt*speed*cos(yaw)
  const here=clearance(q.x,q.z)
  if(land&&here>0){
   const f=min(1,3.8*dt/max(.001,hypot(safe.x-q.x,safe.z-q.z)))
   X=q.x+(safe.x-q.x)*f;Z=q.z+(safe.z-q.z)*f
  }
  let gap=clearance(X,Z)
  if(X>16||Math.abs(Z)>32||X< -39||gap>height&&gap>here&&(!land||!here)){
   X=q.x;Z=q.z;speed=0;gap=here
   if(!land)notice(gap>0?'Steer clear':'Climb or steer clear',.38)
  }
  if(!gap)safe.set(X,0,Z)
  const target=land?-min(3.4,1+height*1.5):lift?3.4:k.KeyC?-2.8:height<2.1?2.65:-.12
  climb+=(target-climb)*(1-Math.exp(-dt*6.2))
  const floor=max(-.17,terrain(X,Z))+.62
  height=max(land?0:.14,gap,min(14,q.y-floor+dt*climb))
  q.set(X,floor+height,Z);wing.root.rotation.y=yaw
  const peck=attack<.5?sin(attack*Math.PI*2)**2:0
  flap+=((effort?.96:land?.31:.12)-flap)*(1-Math.exp(-dt*4.6))
  launch=cl(launch+dt*2.7)
  wing.pose(t,land?min(launch,cl(height*1.52)):launch,flap,bank,peck)
  ride()
  contact()
  if(land&&height===0)stop()
 }
 return {command,near,feed,update,stop,release,get feeding(){return offering},move(y){raised=cl(raised-y*.008);p.ctrl.y=raised*.45-.23},get air(){return air},get point(){return q},
 label:()=>offering?'Hold G · lift roast to its beak ↑':air?'Wing '+Math.ceil(energy)+'%  ·  W Fly   Space Climb   C Dive   Click Strike   G Land':near()?(S.fed?S.rig?'G   Mount Pteranodon':'B   Make flight harness':'Hold G and lift roast'):''}
}
