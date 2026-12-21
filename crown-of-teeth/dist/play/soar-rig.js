import * as T from 'three'
const {sin,cos,abs,min,max,PI,exp}=Math
const TAU=2*PI,clamp=x=>max(0,min(1,x)),mix=(a,b,t)=>a+(b-a)*t
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const sides=[['Left',1],['Right',-1]]

// The five original mottled hides and their folded seams were painted
// in UV space. Decode ahead of takeoff to avoid rasterizing them in flight.
const fabrics=new Map()
function hide(kind){
 if(!fabrics.has(kind)){
  const material=new T.MeshStandardMaterial({color:0xb46430,vertexColors:true,side:T.DoubleSide,roughness:.89})
  const map=new T.TextureLoader().load('./soar-'+kind+'.webp',texture=>{
   material.color.setHex(0xffffff)
   material.map=texture;material.needsUpdate=true
  })
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  fabrics.set(kind,material)
 }
 return fabrics.get(kind)
}
if(typeof document!=='undefined'){
 const preload=()=>{for(const kind of ['wing','tail','pouch','cuff','dome'])hide(kind)}
 if(typeof requestIdleCallback==='function')requestIdleCallback(preload,{timeout:3500})
 else setTimeout(preload,1800)
}

// Grids share an index and material per surface. Positions are written in
// place so moving joints leave neither holes nor detached suspension points.
function surface(parent,name,mat,cols,rows,patches,tint){
 const g=new T.BufferGeometry(),tri=[],uv=[],rgb=[]
 const count=(cols+1)*(rows+1)*patches
 const pos=new T.BufferAttribute(new Float32Array(count*3),3)
 pos.setUsage(T.DynamicDrawUsage)
 for(let k=0;k<patches;k++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const a=uv.length/2,u=i/cols,v=j/rows
  uv.push(u,v);rgb.push(...tint(k,u,v))
  if(i&&j)tri.push(a-cols-2,a-cols-1,a,a-cols-2,a,a-1)
 }
 g.setAttribute('position',pos);g.setIndex(tri)
 g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 const normal=new T.BufferAttribute(new Float32Array(count*3),3)
 g.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage))
 const mesh=new T.Mesh(g,mat)
 mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh)
 // A central difference along the warp and weft gives the smooth
 // normal directly, without scanning the entire triangle index twice.
 const dx=vec(),dy=vec(),a=vec(),n=vec(),stride=cols+1
 return {pos,update(){
  let k=0
  for(let patch=0;patch<patches;patch++)for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
   dx.fromBufferAttribute(pos,i<cols?k+1:k).sub(a.fromBufferAttribute(pos,i?k-1:k))
   dy.fromBufferAttribute(pos,j<rows?k+stride:k).sub(a.fromBufferAttribute(pos,j?k-stride:k))
   n.crossVectors(dx,dy).normalize()
   normal.setXYZ(k++,n.x,n.y,n.z)
  }
  normal.needsUpdate=pos.needsUpdate=true
 }}
}

// A batch of swept straps, bamboo stays, wrist lashings and shroud lines.
function cords(parent,name,specs){
 const tri=[],rgb=[],rings=[],slices=6
 for(const [steps,radius,dye] of specs){
  const base=rgb.length/3,col=new T.Color(dye)
  const points=Array.from({length:steps+1},()=>vec())
  rings.push({base,steps,radius,points})
  for(let i=0;i<=steps;i++)for(let j=0;j<slices;j++){
   const k=rgb.length/3,l=j===slices-1?k-j:k+1
   const c=.85+.14*cos(i*2.7+j*2)
   rgb.push(col.r*c,col.g*c,col.b*c)
   if(i)tri.push(k-slices,k,l-slices,k,l,l-slices)
  }
 }
 const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(rgb.length),3)
 pos.setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(tri)
 const normal=new T.BufferAttribute(new Float32Array(rgb.length),3)
 g.setAttribute('normal',normal.setUsage(T.DynamicDrawUsage))
 const mesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.91}))
 mesh.name=name;mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;parent.add(mesh)
 const a=vec(),b=vec(),dir=vec()
 const cs=Array.from({length:slices},(_,j)=>cos(j*TAU/slices))
 const sn=Array.from({length:slices},(_,j)=>sin(j*TAU/slices))
 return {
  points:rings.map(r=>r.points),
  update(){
   for(const {points,steps,base,radius} of rings){
    for(let i=0;i<=steps;i++){
     const p=points[i]
     dir.subVectors(points[min(i+1,steps)],points[max(i-1,0)]).normalize()
     if(i===0)b.set(0,0,1)
     if(abs(dir.dot(b))>.98)b.set(1,0,0)
     a.crossVectors(dir,b).normalize();b.crossVectors(a,dir)
     for(let j=0;j<slices;j++){
      const k=base+i*slices+j,d=cs[j],f=sn[j]
      const x=a.x*d+b.x*f,y=a.y*d+b.y*f,z=a.z*d+b.z*f
      normal.setXYZ(k,x,y,z)
      pos.setXYZ(k,p.x+x*radius,p.y+y*radius,p.z+z*radius)
     }
    }
   }
   normal.needsUpdate=pos.needsUpdate=true
  }
 }
}
const rawhide=0xd09a55,thread=0xffdb94,oak=0x5c311e,braid=0x8c4a26
function rigging(group){
 const specs=[]
 for(const _ of sides)specs.push([32,.016,oak],[32,.005,rawhide],[32,.004,thread],
  [10,.012,oak],[12,.004,thread],[14,.006,thread],[14,.006,rawhide])
 const rig=cords(group,'Pack straps and sinew binding',specs)
 const pack=surface(group,'Hand-tooled hide pouch',hide('pouch'),20,18,1,(k,u,v)=>{
  const c=.78+.18*sin(PI*u)+.045*cos(6*PI*v)
  return [c,c,c]
 })
 return joints=>{
  const neck=joints.Neck,spine=joints.Spine2
  const lift=clamp((neck.z-spine.z-.016)*10)
  const back=(v)=>-.074-.074*v+(v*v*.084+.004)*lift
  let ix=0
  for(let j=0;j<=18;j++)for(let i=0;i<=20;i++){
   const u=i/20,v=1-j/18,co=sin(PI*v)
   const x=(u-.5)*(.179+.064*co+.023*v)
   const depth=.095*(sin(PI*u)*co)**.45
   pack.pos.setXYZ(ix++,spine.x+x,.058+.373*v,back(v)+.028-depth+.005*sin(14*v+3*u))
  }
  pack.update()
  let r=0
  for(const [side,s] of sides){
   const shoulder=joints[side+'Arm'],hip=joints[side+'UpLeg']
   for(let j=0;j<=32;j++){
    const p=rig.points[r][j]
    if(j<=12){
     const u=j/12
     p.set(mix(hip.x,shoulder.x*.614,u)+s*.012*sin(PI*u),mix(.031,shoulder.y,u),mix(-.106,shoulder.z-.103-.034*lift,u)-.022*sin(PI*u))
    }else if(j<=22){
     const u=(j-12)/10
     p.set(.614*shoulder.x+s*.007*sin(PI*u),shoulder.y+.062*sin(PI*u),shoulder.z-(.103+.034*lift)*cos(PI*u)-.019*lift*sin(PI*u))
    }else{
     const u=(j-22)/10
     p.set(mix(.614*shoulder.x,hip.x,u),mix(shoulder.y,.031,u),
      mix(shoulder.z+.103+.034*lift,.114,u)+(.028+.018*(1-lift))*sin(PI*u))
    }
    rig.points[r+1][j].copy(p).x+=s*.014
    rig.points[r+2][j].copy(p).x-=s*.014
   }
   r+=3
   for(const [n,dim] of [[10,.166],[12,.173]]){
    for(let j=0;j<=n;j++){
     const a=PI*j/n
     rig.points[r][j].set(s*dim*sin(a),.024+(n-10)*.008+.017*cos(a),.016-.157*cos(a))
    }
    r++
   }
   for(let h=0;h<2;h++){
    for(let j=0;j<=14;j++){
     const v=j/14,x=.116+.004*cos(v*5+h)
     rig.points[r][j].set(spine.x+x*s,.058+.373*v,back(v)-.005+.004*sin(2*PI*v+h)-.014*sin(v*PI))
    }
    r++
   }
  }
  rig.update()
 }
}

function sail(parent){
 const wing=new T.Group();wing.name='The sewn flight skin';parent.add(wing)
 const cols=30,rows=30
 const web=surface(wing,'Five-gore hide sleeves',hide('wing'),cols,rows,2,(k,u,v)=>{
  const c=(1-.36*exp(-u*16)-.29*exp(-v*30))*(.84+.16*abs(sin(PI*u*5)))
  return [c,c,c]
 })
 const tail=surface(wing,'Ankle gusset',hide('tail'),24,20,1,(k,u,v)=>{
  const c=.76+.23*sin(PI*u)
  return [c,c,c]
 })
 const specs=[]
 for(const _ of sides){
  specs.push([30,.015,oak],[30,.009,rawhide],[30,.009,oak],[30,.005,thread],
   [24,.008,rawhide],[24,.008,thread],[24,.008,rawhide],[24,.008,thread],[20,.007,rawhide])
 }
 const cuffs=surface(wing,'Laced forearm and shin guards',hide('cuff'),20,12,4,(k,u,v)=>{
  const c=.94+.085*sin(v*PI*10)
  return [c,c,c]
 })
 const stays=cords(wing,'Split cane battens and rawhide cuffs',specs)
 const a=vec(),b=vec(),c=vec(),d=vec(),tip=vec(),edge=vec(),joint=vec()
 const ends=[[],[]]
 for(const row of ends)for(let i=0;i<=20;i++)row.push(vec())
 function draw(joints,t,bank,speed){
  let q=0,r=0,guard=0
  for(let side=0;side<2;side++){
   const [key,s]=sides[side],get=n=>joints[key+n]
   const ar=get('Arm'),el=get('ForeArm'),hand=get('Hand'),hip=get('UpLeg'),knee=get('Leg'),foot=get('Foot')
   tip.copy(hand).sub(el).multiplyScalar(1.34).add(hand)
   tip.y-=.036;tip.z-=.026
   const tension=clamp(speed/24)
   const sway=.013*sin(t*8+s*1.1)+bank*s*.035
   for(let j=0;j<=rows;j++){
    const v=j/rows,h=clamp((v-.325)/.675)
    if(v<.325)a.lerpVectors(ar,hip,v/.325)
    else if(h<.5)a.lerpVectors(hip,knee,2*h)
    else a.lerpVectors(knee,foot,2*h-1)
    a.z-=.026
    // Pleats run back from the stays, cutting three shallow trailing scallops.
    const scallop=abs(sin(PI*3*v))
    edge.lerpVectors(tip,foot,v)
    edge.x+=s*(.184*sin(PI*v)-.057*scallop)
    edge.y+=.043*scallop
    edge.z+=sin(PI*v)*(sway+.052+.016*sin(t*16-15*v+s))
    for(let i=0;i<=cols;i++){
     const u=i/cols
     if(u<.27)b.lerpVectors(ar,el,u/.27)
     else if(u<.54)b.lerpVectors(el,hand,(u-.27)/.27)
     else b.lerpVectors(hand,tip,(u-.54)/.46)
     c.lerpVectors(a,edge,u)
     d.lerpVectors(ar,tip,u)
     c.x+=(b.x-d.x)*(1-v)
     c.y+=(b.y-d.y)*(1-v)
     c.z+=(b.z-d.z)*(1-v)
     const depth=sin(PI*u)*sin(PI*v)
     const lobe=abs(sin(5*PI*u))
     c.z-=depth*(.113+.023*tension+.036*lobe)
     c.z+=v*(.004+.008*(1-tension))*sin(19*u+18*t-17*v+s)*sin(PI*u)
     web.pos.setXYZ(q++,c.x,c.y,c.z)
     if(j===0){
      stays.points[r][i].copy(c)
      stays.points[r+1][i].copy(c).z-=.012
     }
     if(i===cols){
      stays.points[r+2][j].copy(c)
      stays.points[r+3][j].copy(c).z-=.008
     }
    }
   }
   r+=4
   for(const [end,base] of [[hand,el],[foot,knee]]){
    const calf=end===foot
    d.subVectors(base,end).normalize()
    b.set(0,0,1).cross(d).normalize()
    c.crossVectors(b,d)
    for(let i=0;i<=12;i++){
     const v=i/12
     joint.lerpVectors(end,base,calf?.122+.272*v:.066+.55*v)
     const rad=calf?.033+.014*v*v:.029+.022*v
     for(let j=0;j<=20;j++){
      const f=TAU*(j/20-.25)
      a.copy(joint).addScaledVector(b,rad*cos(f)-(calf?.006*s:0))
        .addScaledVector(c,(rad+(calf?.012:0))*sin(f)+(calf?.014+.008*v:0))
      cuffs.pos.setXYZ(guard++,a.x,a.y,a.z)
     }
    }
    for(const v of [.074,.935]){
     joint.lerpVectors(end,base,calf?.122+.272*v:.066+.55*v)
     const rad=calf?.034+.014*v*v:.03+.022*v
     for(let j=0;j<=24;j++){
      const f=TAU*j/24
      stays.points[r][j].copy(joint).addScaledVector(b,rad*cos(f)-(calf?.006*s:0))
        .addScaledVector(c,(rad+(calf?.012:0))*sin(f)+(calf?.014+.008*v:0))
     }
     r++
    }
   }
   for(let j=0;j<=20;j++){
    const u=j/20,p=ends[side][j]
    if(u<.5)p.lerpVectors(hip,knee,2*u)
    else p.lerpVectors(knee,foot,2*u-1)
    p.z-=.024;stays.points[r][j].copy(p)
   }
   r++
  }
  q=0
  for(let j=0;j<=20;j++)for(let i=0;i<=24;i++){
   const u=i/24,v=j/20,f=sin(PI*u)
   a.lerpVectors(ends[0][j],ends[1][j],u)
   a.y+=.059*abs(sin(2*PI*u))*v*v
   a.z+=f*(-.07*sin(PI*v)+.012*v*sin(t*14-13*v)+.011*abs(sin(4*PI*u)))
   tail.pos.setXYZ(q++,a.x,a.y,a.z)
  }
  web.update();tail.update();stays.update();cuffs.update()
 }
 return {group:wing,draw}
}

function parachute(parent,scale){
 const dome=new T.Group();dome.name='Vented hide canopy';parent.add(dome)
 const gores=16,cols=8,rows=18
 const cloth=surface(dome,'Sixteen bias-cut gores',hide('dome'),cols,rows,gores,(k,u,v)=>{
  const c=(.88+.22*sin(PI*u))*(1-.28*exp(-v*38)-.2*exp((v-1)*23))
  const dye=[[1.24,1.29,1.1],[.7,.5,.5],[1.24,1.63,1.61],[.82,.74,.65]][k%4]
  return dye.map(x=>x*c)
 })
 const specs=[]
 for(let i=0;i<gores;i++)specs.push([rows,.012,oak],[cols,.023,oak],[cols,.01,thread],
  [cols,.014,rawhide],[4,.007,thread],[2,.013,braid])
 for(const _ of sides)specs.push([4,.017,oak],[3,.009,thread],[5,.009,rawhide],[4,.013,oak])
 const lines=cords(dome,'Gore tapes, skirt rope, toggles and shrouds',specs)
 const point=vec(),joint=vec(),hand=vec()
 const risers=[vec(),vec()],grips=[vec(),vec()]
 const scratch=vec()
 function segment(points,a,b,bow=0){
  for(let i=0;i<points.length;i++){
   const k=i/(points.length-1)
   points[i].lerpVectors(a,b,k).z-=sin(PI*k)*bow
  }
 }
 function draw(joints,body,t,age,bank,flare){
  const progress=clamp(age/.57)
  const open=progress*progress*(3-2*progress)
  const stretch=1+.088*sin(PI*clamp((age-.45)/.42))
  const size=(.085+.915*open)*stretch
  const lift=3.88+1.02*open+.077*sin(2*t)-.19*flare
  const roll=.45*bank+.025*sin(2.4*t)
  const lateral=.71*bank+.073*sin(2*t),trail=-.24-.48*flare-.63*(1-open)
  for(const [key,s] of sides){
   const i=s>0?0:1
   const grab=grips[i].lerpVectors(joints[key+'HandMiddle1'],joints[key+'HandMiddle3'],.49)
   grab.multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position)
   risers[i].set(s*.39+.14*bank,2.5+.036*sin(2*t)-.16*flare,0)
   risers[i].y-=s*bank*.15
  }
  let q=0,r=0
  for(let k=0;k<gores;k++){
   for(let j=0;j<=rows;j++){
    const v=j/rows,phi=.087+1.315*v
    for(let i=0;i<=cols;i++){
     const u=i/cols,a=(k+u-.5)*TAU/gores
     const f=sin(PI*u),w=sin(phi),x=sin(a),z=cos(a)
     const ripple=sin(6*a-5*v+3*t)*.016+sin(7*a-4*t)*.013
     const radius=(w+.042*f*w+ripple*v*v)*size
     point.x=2.67*x*radius
     point.y=lift-(1-cos(phi))*2.02+.107*f*w+.078*f*v*v+.027*sin(3*a+5*t)*v
     point.z=1.84*z*radius+trail-.08*v+.16*(1-v)
     point.y-=roll*point.x+.12*point.z
     point.y-=flare*.32*max(0,-z)*w
     point.x+=lateral
     cloth.pos.setXYZ(q++,point.x,point.y,point.z)
     if(!i)lines.points[r][j].copy(point)
     if(!j)lines.points[r+3][i].copy(point)
     if(j===rows){
      lines.points[r+1][i].copy(point)
      lines.points[r+2][i].copy(point).y-=.021
     }
    }
   }
   const join=lines.points[r][rows],i=k>0&&k<=gores/2?0:1
   const riser=risers[i]
   segment(lines.points[r+4],join,riser,.044*(1-open))
   scratch.lerpVectors(join,riser,.066)
   segment(lines.points[r+5],join,scratch)
   r+=6
  }
  for(const [key,s] of sides){
   const i=s>0?0:1,grab=grips[i],riser=risers[i]
   joint.copy(joints[key+'Arm'])
   joint.x*=.614;joint.y+=.046
   joint.multiplyScalar(scale).applyQuaternion(body.quaternion).add(body.position)
   segment(lines.points[r++],joint,riser)
   segment(lines.points[r++],riser,grab)
   segment(lines.points[r++],grab,lines.points[(s>0?8:9)*6][rows],.036)
   hand.subVectors(joints[key+'HandIndex1'],joints[key+'HandPinky1']).applyQuaternion(body.quaternion).setLength(.087)
   scratch.copy(grab).sub(hand)
   hand.add(grab)
   segment(lines.points[r++],hand,scratch)
  }
  cloth.update();lines.update()
 }
 return {group:dome,draw}
}

export function soarRig(p,world){
 const {bones:b,model,root}=p
 const group=new T.Group()
 group.name='Hide flight gear';group.visible=false
 root.add(group)
 const body=new T.Group()
 group.add(body)
 // Bones occupy centimetres in Armature, cloth uses metres in bind space.
 const bodyScale=model.scale.x
 const skin=new T.Group();body.add(skin);skin.scale.setScalar(bodyScale)
 const joints={},before=[]
 for(const [name,bone] of Object.entries(b)){
  if(!/^(Hips|Spine\d?|Head|Neck|(Left|Right)(Shoulder|Arm|ForeArm|Hand.*|UpLeg|Leg|Foot|ToeBase))$/.test(name))continue
  joints[name]=vec()
  before.push({name,bone,q:new T.Quaternion(),from:new T.Quaternion(),previous:new T.Quaternion(),pos:vec(),rest:new T.Quaternion().fromArray(bone.userData.bq)})
 }
 let age=0,last='ground',posed=false,wing,chute,harness
 const turn=new T.Quaternion(),zAxis=vec(0,0,1),xAxis=vec(1,0,0)
 const inverse=new T.Matrix4(),angles=new T.Euler()
 const startPos=vec(),startTurn=new T.Quaternion()
 let duration=0
 function restore(){
  if(!posed)return
  for(const {bone,pos,q} of before){bone.position.copy(pos);bone.quaternion.copy(q)}
  posed=false
  group.visible=false
  b.Hips.updateWorldMatrix(true,true)
 }
 function pose(state,dt=1/60){
  const {mode='ground',time:t=0,bank=0,pitch=0,flare=0,speed=0}=state
  restore()
  if(mode==='ground'||p.ragdoll){
   last='ground';age=0
   return
  }
  if(mode!==last){
   // During canopy opening the pelvis swings underneath the suspension
   // lines a fraction later than the hands reach for the steering lines.
   age=0
   duration=last==='ground'?.34:mode==='chute'?.39:.235
   startPos.copy(body.position);startTurn.copy(body.quaternion)
   if(last==='ground'){
    startPos.copy(b.Hips.position).multiplyScalar(bodyScale/100)
    startTurn.copy(b.Hips.quaternion)
   }
   for(const {from,previous,bone} of before)from.copy(last==='ground'?bone.quaternion:previous)
   last=mode
  }
  age+=dt;posed=true
  const overhead=mode==='chute',free=mode==='free',glide=mode==='wing'
  if(glide&&!wing)wing=sail(skin)
  if(overhead&&!chute)chute=parachute(group,bodyScale)
  if(!harness)harness=rigging(skin)
  if(wing)wing.group.visible=glide
  if(chute)chute.group.visible=overhead
  group.visible=true
  for(const {bone,q,pos,rest} of before){
   q.copy(bone.quaternion);pos.copy(bone.position)
   bone.quaternion.copy(rest)
  }
  const flex=sin(2.3*t),bob=sin(3.21*t),swing=sin(5.6*age)*exp(-age*2.7)
  const leap=clamp(((state.launch||0)-.22)/.34)
  const pitchUp=overhead?.13+.15*flare+.18*swing:glide?.21+.1*flare+.84*pitch+.69*leap*leap:.37+.48*pitch
  const roll=overhead?-.23*bank+.04*flex:-bank
  body.position.set(overhead?-.15*bank:0,(overhead?1.12-.04*flex:1.04)+.011*bob,0)
  body.quaternion.setFromAxisAngle(xAxis,-pitchUp)
    .multiply(turn.setFromAxisAngle(zAxis,roll))
    .multiply(turn.setFromAxisAngle(xAxis,overhead?0:PI/2))
  if(age<duration){
   const f=age/duration
   const lag=1-f*f*(3-2*f)
   body.quaternion.slerp(startTurn,lag)
   body.position.lerp(startPos,lag)
  }
  b.Hips.position.copy(body.position).multiplyScalar(100/bodyScale)
  b.Hips.quaternion.copy(body.quaternion)
  b.Spine.position.set(.2,9.78,1.5)
  b.Spine.rotation.set(overhead?.11:-.067+.012*bob,.05*bank,-.029*bank)
  b.Spine1.rotation.set(overhead?.12:-.072,.09*bank,.02*flex)
  b.Spine2.rotation.set(overhead?.04:-.08-.04*flare,.037*bank,.015*bob)
  b.Neck.rotation.set(overhead?.06:-.36+.024*flex,.16*bank,0)
  b.Head.rotation.set(overhead?.12:-.49+.12*pitch+.025*bob,.33*bank+.037*sin(1.7*t),.17*bank)
  for(const [key,s] of sides){
   const rot=(n,x,y,z,order='XYZ')=>b[key+n].quaternion.setFromEuler(angles.set(x,y,z,order))
   const loose=sin(t*3.1+s),pull=clamp(.65*bank*s+.94*flare)
   if(overhead){
    rot('Shoulder',0,-.05*s,.13*s)
    rot('Arm',.36,.06*s,s*(.29-.53*pull+.04*loose),'ZYX')
    rot('ForeArm',0,-.35*s,s*(1.55+.43*pull),'ZYX')
    rot('Hand',.08,.19*s,-.22*s)
    rot('UpLeg',-.61-.23*flare+.09*loose-.31*swing,.14*s,s*.11)
    rot('Leg',.99-.29*flare+.14*loose+.14*swing,0,0)
    rot('Foot',.27+.1*loose,0,0)
   }else{
    rot('Shoulder',0,.026*s,-.04*s)
    rot('Arm',.12,.04*s-.06*bank,s*((free?.11:-.12)+.025*loose)-.065*bank,'ZYX')
    rot('ForeArm',0,-.093*s+.12*bank,s*((free?.59:-.065)+.032*bob),'ZYX')
    rot('Hand',-.17*s,.057*s,s*(.077+.043*loose))
    rot('UpLeg',-.079-.081*bank*s-.027*loose,.073*s,s*(free?.185:.281)+.053*bank)
    rot('Leg',(free?.64:.166)+.51*leap+.067*loose+.054*bank*s,0,0)
    rot('Foot',.59+.039*bob,0,.03*s)
   }
   for(const digit of ['Index','Middle','Ring','Pinky']){
    for(let i=1;i<=3;i++){
     const finger=b[key+'Hand'+digit+i]
     if(finger)finger.rotation.z=-s*(overhead?1.14:glide?.39:.135)
    }
   }
  }
  for(const {bone,previous,from} of before){
   if(age<duration&&bone!==b.Hips){
    const f=clamp(1.34*age/duration)
    bone.quaternion.slerp(from,1-f*f*(3-2*f))
   }
   previous.copy(bone.quaternion)
  }
  // Sample the final joint matrices once. Express all attachments relative
  // to the pelvis, preserving the avatar's selected size and root motion.
  b.Hips.updateWorldMatrix(true,true)
  inverse.copy(b.Hips.matrixWorld).invert()
  for(const {bone,name} of before)joints[name].setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inverse).multiplyScalar(.01)
  harness(joints)
  if(glide)wing.draw(joints,t,bank,speed)
  if(overhead)chute.draw(joints,body,t,age,bank,flare)
 }
 // At the lip, bind the closed harness to the walking pose. Folded
 // panels deploy on launch without replacing any locomotion bone.
 pose.ready=()=>{
  if(posed||p.ragdoll)return
  if(!harness)harness=rigging(skin)
  if(wing)wing.group.visible=false
  if(chute)chute.group.visible=false
  group.visible=true
  body.position.copy(b.Hips.position).multiplyScalar(bodyScale/100)
  body.quaternion.copy(b.Hips.quaternion)
  b.Hips.updateWorldMatrix(true,true)
  inverse.copy(b.Hips.matrixWorld).invert()
  for(const {bone,name} of before)joints[name].setFromMatrixPosition(bone.matrixWorld).applyMatrix4(inverse).multiplyScalar(.01)
  harness(joints)
 }
 pose.fold=()=>{if(!posed)group.visible=false}
 pose.restore=restore
 return pose
}
