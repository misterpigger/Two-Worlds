import * as T from 'three'
import {bindHide} from './integument.js'

// The skin bytes hold a 16-bit position, square-root RGB, and a continuous
// bone coordinate. Preserve separate geometries per animal for wounds.
const cages={}
await Promise.all(['body','jaw','skull'].map(async name=>{
 const r=await fetch(new URL('./spino/'+name+'.bin',import.meta.url))
 if(!r.ok)throw Error('Missing Spinosaurus '+name)
 const zip=await r.arrayBuffer()
 const raw=new Uint8Array(zip)[0]===31?await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():zip
 const [n,t]=new Uint32Array(raw,0,2)
 const xyz=new Int16Array(raw,8,n*3),rgb=new Uint8Array(raw,8+6*n,n*3),m=new Uint8Array(raw,8+9*n,n)
 cages[name]=[Float32Array.from(xyz,x=>x/6000),Float32Array.from(rgb,x=>(x/255)**2),Float32Array.from(m,x=>x/85),new Uint16Array(raw,8+10*n,t*3)]
}))
function geometry(p,c,w,idx){
 const g=new T.BufferGeometry(),uv=new Float32Array(p.length*2/3)
 for(let i=0,j=0;i<p.length;i+=3,j+=2){uv[j]=p[i+2];uv[j+1]=p[i+1]}
 g.setIndex(new T.Uint16BufferAttribute(idx,1))
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setAttribute('muscle',new T.Float32BufferAttribute(w??new Float32Array(p.length/3),1))
 g.computeVertexNormals()
 return g
}
const part=name=>geometry(...cages[name])
const v=(...a)=>new T.Vector3(...a),cl=x=>Math.max(0,Math.min(x,1)),smooth=x=>cl(x)**2*(3-2*cl(x))
function bone(parent,name,...at){
 const b=new T.Bone()
 b.name=name;b.position.set(...at);parent.add(b);return b
}
function make(parent,geo,mat){
 const o=new T.Mesh(geo,mat)
 o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
}
// Consecutive contours use parallel-transported cross-sections. All the
// phalanges and associated keratin per grip are folded into one draw.
function surface(){
 const p=[],col=[],i=[],w=[]
 function draw(rings,base,shade=1,sides=12,weight=(t)=>0){
  const at=rings.map(([x,y,z])=>v(x,y,z)),path=new T.CatmullRomCurve3(at)
  const width=new T.CatmullRomCurve3(rings.map((u,j)=>v(u[3],u[4]??u[3],j))),N=(rings.length-1)*2
  let axis=v(1,0,0)
  for(let k=0;k<=N;k++){
   const t=k/N,q=path.getPoint(t),tangent=path.getTangent(t),r=width.getPoint(t)
   const b=v().crossVectors(tangent,axis).normalize()
   axis=v().crossVectors(b,tangent)
   for(let j=0;j<sides;j++){
    const angle=Math.PI*2*j/sides,x=Math.cos(angle),y=Math.sin(angle)
    const s=q.clone().addScaledVector(axis,r.x*x).addScaledVector(b,r.y*y),a=p.length/3,h=j===sides-1?a-sides+1:a+1
    const dye=typeof base==='function'?base(t,x,y):base,c=new T.Color(dye).multiplyScalar(shade*(.925+.074*Math.sin(13*k+7*j)))
    p.push(...s);col.push(c.r,c.g,c.b);w.push(weight(t))
    if(k)i.push(a-sides,h-sides,a,h-sides,h,a)
    if((k===0||k===N)&&j&&j<sides-1)i.push(a-j,k?a:h,k?h:a)
   }
  }
 }
 return {draw,geo:()=>geometry(p,col,w,i)}
}
const horn=t=>t<.14?0x342c28:t<.53?0x473b2f:t<.76?0x625240:0x928165
const enamel=t=>t<.12?0x543529:t<.34?0x725336:t<.83?0xb2905b:0xc2aa7a
const sole=(t,x,y)=>y<-.18?0x4c4334:0x37332a
const finish=new T.MeshStandardMaterial({roughness:.48,vertexColors:true,side:T.DoubleSide})
function legEnd(side){
 const {draw,geo}=surface()
 draw([[0,.062,-.117,.023],[0,.077,-.077,.084,.066],[0,.074,-.028,.105,.07],[0,.066,.028,.114,.051],[0,.063,.078,.073,.04],[0,.05,.106,.017]],sole)
 for(let j=-1;j<=1;j++){
  const x=j*side,z=j===0?.296:j*side===side?.239:.223,wy=j===0?1:.86
  draw([[x*.046,.068,-.024,.033],[x*.076,.059,.034,.054*wy,.052],[x*.09,.053,.08,.037*wy,.042],
    [x*.107,.048,z*.52,.042*wy,.043],[x*.123,.04,z*.682,.035*wy,.034],[x*.141,.041,z*.809,.036*wy,.039],
    [x*.155,.04,z*.968,.028*wy,.032],[x*.16,.04,z,.02,.025]],sole)
  draw([[x*.146,.047,z-.039,.018],[x*.16,.041,z-.008,.029*wy,.03],[x*.17,.037,z+.022,.026*wy,.022],
    [x*.185,.027,z+.055,.017*wy,.014],[x*.194,.011,z+.079,.003,.003]],horn,.91)
  for(let m=1;m<=6;m++){
   const k=m/7,c=x*(.079+k*.077),y=.117-.05*k,d=z*(.085+.85*k),r=.037*wy
   draw([[c-.011*x,y,d-.018,.004],[c,y,d,.032*wy,.009],[c,y-.004,d+.018,.019*wy,.004]],0x493f32,.91,8)
  }
 }
 draw([[-side*.03,.111,-.051,.032],[-side*.064,.09,-.092,.029],[-side*.082,.076,-.131,.02],[-side*.092,.052,-.173,.003]],(t)=>t<.51?0x413b30:horn(t))
 return geo()
}
// Cranial bones stay attached to the game's contact-tested skull and jaw.
// Slide a soft cheek web over the quadrate as the lower jaw abducts.
function details(muzzle,jaw,coat){
 const eyes=new T.Group();muzzle.add(eyes)
 const upper=surface(),lower=surface(),rims=surface(),eyeParts=[]
 const wet=new T.MeshStandardMaterial({roughness:.21,color:0x231913})
 const iris=new T.MeshStandardMaterial({roughness:.22,color:0x885020,metalness:.18})
 const pupil=new T.MeshStandardMaterial({roughness:.13,color:0x0e0a07})
 function sphere(parent,material,point,dims){
  const part=make(parent,new T.SphereGeometry(1,20,13),material)
  part.position.set(...point);part.scale.set(...dims);return part
 }
 for(const s of [-1,1]){
  const eye=bone(eyes,'orbit '+s,s*.115,.001,-.003)
  sphere(eye,wet,[0,0,0],[.016,.02,.023])
  sphere(eye,iris,[s*.011,.0005,.002],[.006,.012,.014])
  sphere(eye,pupil,[s*.015,.0005,.003],[.0035,.009,.0072])
  const lids=[]
  for(const sign of [-1,1]){
   const lid=surface()
   lid.draw(Array.from({length:11},(_,i)=>{
    const a=i/10,b=Math.sin(a*Math.PI)
    return [s*(.124+.004*b-.011*a),.004+.014*b*sign-.008*a,a*.065-.035,.008,.0062]
   }),sign===1?0x564028:0x3f3125)
   lids.push(make(eyes,bindHide(lid.geo(),5.3),coat))
  }
  eyeParts.push([eye,lids])
  rims.draw([[.094*s,.062,-.104,.006],[.118*s,.061,-.055,.021,.015],[.128*s,.046,-.01,.021,.015],[.106*s,.041,.046,.016],[.076*s,.029,.114,.008]],t=>t<.6?0x775331:0x684d2e)
  // Teeth do not trace a uniform saw edge. The much longer rosette
  // cones fan slightly outwards. Lower teeth fit into the narrowed waist.
  const row=[[.174,.097,-.119,.024],[.215,.093,-.114,.029],[.251,.088,-.111,.031],[.283,.086,-.108,.033],[.316,.082,-.106,.037],[.35,.078,-.105,.035],[.384,.075,-.104,.038],[.421,.069,-.104,.042],[.466,.064,-.104,.046],[.51,.062,-.104,.045],[.55,.059,-.103,.046],[.591,.058,-.104,.039],[.625,.058,-.104,.032],[.664,.057,-.103,.031],[.699,.056,-.102,.024],[.805,.067,-.089,.046],[.845,.082,-.107,.06],[.882,.083,-.123,.067],[.919,.071,-.127,.059],[.951,.052,-.119,.053],[.968,.027,-.116,.043]]
  for(const [z,x0,y0,height] of row){
   const x=x0*.893,y=y0+.008,h=height*(.73+.073*Math.cos(634*z))
   const b=h*.202+.0017,k=(z>.91?.25:-.23)*h
   upper.draw([[x*s*.88,y+.028,z,b],[s*x,y+.003,z,b],[(x+.002)*s,y-.41*h,z-.03*h,b*.67],[(x+.003)*s,y-.724*h,z+.24*k,b*.37],[(x+.006)*s,y-h,z+k*.44,.00072]],enamel,.882+.092*Math.cos(z*92),9)
  }
  for(const [z,x0,y0,height] of [[.27,.086,-.108,.023],[.332,.079,-.108,.023],[.402,.074,-.108,.024],[.49,.066,-.108,.023],[.57,.061,-.108,.028],[.647,.061,-.105,.032],[.721,.06,-.102,.039],[.751,.062,-.096,.043],[.779,.069,-.095,.035],[.824,.08,-.11,.03],[.863,.08,-.119,.024],[.9,.073,-.123,.023]]){
   const x=x0*.864,y=y0-.006,h=height*.67,b=.00635
   lower.draw([[x*s*.83,y-.027,z,b],[s*x,y,z,b],[s*(x+.002),y+h*.55,z,b*.57],[s*(x+.006),y+h,z+.003,.0007]],enamel,.92,9)
  }
 }
 lower.draw([[0,-.151,-.059,.028,.021],[0,-.13,.052,.095,.044],[0,-.131,.18,.072,.026],[0,-.13,.374,.049,.016],[0,-.128,.573,.035,.01],[0,-.119,.708,.015,.007]],t=>t<.23?0x542a24:0x794541,1,16)
 make(muzzle,upper.geo(),finish);make(muzzle,bindHide(rims.geo(),4.62),coat);make(jaw,lower.geo(),finish)
 eyes.userData.shut=u=>{
  for(const [eye,[lo,hi]] of eyeParts){
   eye.scale.y=Math.max(.004,1-u)
   lo.position.y=.012*u;hi.position.y=-.015*u
  }
 }
 return eyes
}
function fit(rig,coat,ground){
 const {legs,forearms,jaw,muzzle}=rig
 const arms=[]
 for(const l of legs){
  l.pad.geometry=bindHide(legEnd(l.sg),4.21);l.pad.material=coat;l.surfaces=[l.pad]
 }
 // Recurved thumb, long central digit, short outside digit. Radius and
 // ulna lie across the line of travel; palms face each other, not down.
 for(const [arm,s] of forearms){
  const shoulder=bone(arm,'scapula '+s, .043*s,-.09,.04)
  const elbow=bone(shoulder,'elbow '+s,.058*s,-.266,-.117)
  const wrist=bone(elbow,'carpus '+s,-.009*s,-.194,.197)
  const plane=surface(),ulna=surface(),palm=surface()
  plane.draw([[-.069*s,.163,.023,.023,.043],[-.031*s,.092,.03,.105,.147],[.001*s,-.031,.018,.118,.139],[.029*s,-.126,-.032,.094,.1],[.046*s,-.191,-.071,.068,.084],[.059*s,-.253,-.117,.067,.067],[.052*s,-.304,-.144,.034,.029],[.05*s,-.321,-.145,.009,.007]],t=>t<.39?0x625e4f:t<.63?0x655f4e:0x584e42)
  ulna.draw([[0,.032,-.039,.042],[0,0,0,.064,.071],[.008*s,-.066,.054,.072,.089],[.003*s,-.126,.113,.057,.068],[-.011*s,-.155,.178,.043,.049],[-.009*s,-.194,.197,.049,.044],[-.012*s,-.223,.21,.022,.02]],t=>t<.36?0x544d40:0x4c4235)
  palm.draw([[0,.044,-.035,.021],[0,0,0,.044,.051],[-.012*s,-.047,.015,.039,.061],[-.022*s,-.09,.022,.03,.061],[-.03*s,-.126,.017,.024,.044]],0x473e31)
  make(shoulder,bindHide(plane.geo(),3.18),coat);make(elbow,bindHide(ulna.geo(),3.74),coat);make(wrist,bindHide(palm.geo(),4.1),coat)
  const fingers=[]
  for(let n=0;n<3;n++){
   const j=1-n,base=bone(wrist,'digit '+(n+1)+' '+s,-s*(.026+.009*j),-.079,.019+.041*j)
   const f=surface(),a=[1,.72,.56][n],d=[.053,.107,.079][n],w=[.03,.024,.018][n]
   f.draw([[0,.033,0,.018],[0,0,0,w],[-.005*s,-d*.43,j*.011,w*.83],[-.022*s,-d*.742,.012*j-.014,w*.86],[-.034*s,-d,.012*j-.023,w*.64]],0x473e30)
   const k=bone(base,'ungual '+(n+1)+' '+s,-.031*s,-d*.9,.012*j-.018)
   const claw=surface()
   claw.draw([[0,.016,.005,w*.58],[0,-.013,.003,w*.96,w*1.16],[-s*.018*a,-.048*a,-.014*a,w*.69,w*.93],[-s*.041*a,-.084*a,-.049*a,w*.48,w*.52],[-s*.064*a,-.096*a,-.106*a,.0019,.002]],horn)
   make(base,bindHide(f.geo(),4.73),coat)
   make(k,claw.geo(),finish)
   fingers.push([base,k])
  }
  forelimb(arm,coat)
  arms.push({s,shoulder,elbow,wrist,fingers})
 }
 const sample=v(),anchor=v(0,1.169,1.684),web=surface()
 for(const s of [-1,1]){
  const n=17
  web.draw(Array.from({length:n+1},(_,j)=>{
   const u=j/n
   return [s*(.075-.021*Math.sin(Math.PI*u)+.003*Math.cos(23*u)),-.064-.132*u,.027+.01*u,.012,.132-.045*Math.sin(Math.PI*u)]
  }),(t,x,y)=>Math.abs(y)>.975?0x46241f:t<.23||t>.71?0x3f1f1b:0x63302a,.83,24,t=>t)
 }
 const membrane=make(muzzle,web.geo(),finish),rest=membrane.geometry.attributes.position.array.slice(),out=membrane.geometry.attributes.position,w=membrane.geometry.attributes.muscle.array
 membrane.frustumCulled=false
 rig.pose=(a,dt,t)=>{
  const theta=jaw.rotation.x,si=Math.sin(theta),co=Math.cos(theta)
  // Place the hinge behind the coronoid. Bring the tongue & soft cheek
  // with the dentary instead of leaving a gap visible from behind.
  jaw.position.y=-.132*(1-co)-.122*si
  jaw.position.z=-.122*(1-co)+.132*si
  if(a.hp>0){
   // Target tracking and the fishing dip both lower the skull. Limit
   // their combined travel to the actual reach of the vertebral chain.
   const face=rig.face,body=rig.body,p=face.position
   sample.copy(p).sub(anchor)
   if(sample.lengthSq()>1.465**2)p.copy(anchor).addScaledVector(sample.normalize(),1.465)
   p.z=Math.max(2.346,p.z)
   // Resolve the opening jaw before deforming the neck. During a low
   // strike, probe both tips and the angle of the dentary against terrain.
   if(p.y<1.38||theta>.35||face.rotation.x>.36){
    body.updateWorldMatrix(true,false)
    const m=body.matrixWorld,up=Math.max(.31,Math.abs(m.elements[5]))
    let correction=0
    for(let k=0;k<3;k++){
     if(k===0)sample.set(0,-.116,.978)
     else sample.set(0,k===1?-.169:-.192,k===1?.932:.281).applyQuaternion(jaw.quaternion).add(jaw.position)
     sample.applyQuaternion(face.quaternion).add(p).applyMatrix4(m)
     const floor=ground?ground(sample.x,sample.z):a.root.position.y
     correction=Math.max(correction,(floor+.018-sample.y)/up)
    }
    p.y+=Math.min(.91,correction)
   }
  }
  for(let i=0,k=0;i<rest.length;i+=3,k++){
   const u=w[k],y=rest[i+1]+.132,z=rest[i+2]+.122
   out.array[i+1]=rest[i+1]+u*(y*(co-1)-z*si)
   out.array[i+2]=rest[i+2]+u*(z*(co-1)+y*si)
  }
  out.needsUpdate=true;membrane.visible=theta>.037
  const impulse=cl(1.37*Math.sin(Math.PI*a.bite)+.86*theta),move=cl(a.speed*.396)
  for(const {s,shoulder,elbow,wrist,fingers} of arms){
   const f=s*Math.sin(a.phase*2*Math.PI-.818)*move
   shoulder.rotation.x=.104*f-.233*impulse
   shoulder.rotation.z=s*(.038*move+.05*impulse)
   elbow.rotation.x=-.147+.129*f-.202*impulse
   wrist.rotation.x=.093*f+.093*Math.sin(t*1.57+s)-.129*impulse
   wrist.rotation.z=s*(.124*impulse-.09)
   fingers.forEach(([base,k],i)=>{
    base.rotation.x=.146+.086*i+.072*Math.sin(t*1.73+i+s)-.39*impulse
    k.rotation.x=.106-.06*f-.11*impulse
   })
  }
 }
}
function cervical(base,face){
 // Keep the basal neural spine out of the neck. Each short cervical
 // section carries its own local normal frame; bind points behind the
 // jaw follow the quadrate in all three axes.
 const neck=[ [1.681,1.151],[1.776,1.203],[1.917,1.288],[2.013,1.384],[2.12,1.501],[2.235,1.619],[2.32,1.716],[2.417,1.802],[2.515,1.85],[2.642,1.888],[2.708,1.899],[2.77,1.911] ]
 const joints=neck.map(([z,y],i)=>({
  bind:v(0,y,z),p:v(),q:new T.Quaternion(),mix:smooth(i/(neck.length-1)),
  frame:bone(face.parent,'cervical '+i,0,y,z),matrix:new T.Matrix4()
 }))
 const n=joints.length-1,T0=v(),T1=v(),dx=v(),ref=v(),end=v(0,1.968,2.77),unity=new T.Quaternion()
 for(let i=0;i<=n;i++)joints[i].tangent=v().subVectors(joints[Math.min(n,i+1)].bind,joints[Math.max(0,i-1)].bind).normalize()
 const bound=[],mask=new Uint8Array(base.length/3)
 for(let j=0;j<base.length;j+=3){
  const z=base[j+2],y=base[j+1]
  if(z<=1.682||y>1.41&&z<1.741)continue
  let i=0
  while(i<n-1&&neck[i+1][0]<z)i++
  const u=cl((z-neck[i][0])/(neck[i+1][0]-neck[i][0]))
  mask[j/3]=1;bound.push([j,i,u])
 }
 const mid=joints.map(()=>v())
 const bend=(out,breath,load,gape)=>{
  dx.subVectors(face.position,end)
  for(let i=0;i<=n;i++){
   const b=joints[i],a=b.mix
   const aim=smooth((i-5)/4.3)
   ref.copy(b.bind).sub(end).applyQuaternion(face.quaternion).add(face.position)
   b.p.copy(b.bind).addScaledVector(dx,a)
   b.p.y+=(-.45*dx.y-.17*dx.z-.048*load)*a*(1-a)
   b.p.lerp(ref,aim)
  }
  // Relax extremes along the whole neck, preserving a rigid atlas
  // socket. Without this a steep fishing dip folds the fifth vertebra.
  const relaxation=smooth((dx.length()-.146)/.534)
  if(relaxation>0)for(let pass=0;pass<6;pass++){
   for(let i=1;i<n-1;i++){
    const a=joints[i-1].bind.distanceTo(joints[i].bind),b=joints[i+1].bind.distanceTo(joints[i].bind)
    mid[i].copy(joints[i-1].p).lerp(joints[i+1].p,a/(a+b))
   }
   for(let i=1;i<n-1;i++)joints[i].p.lerp(mid[i],.67*relaxation*(i===9?.42:1))
  }
  for(let i=0;i<=n;i++){
   const b=joints[i]
   T0.subVectors(joints[Math.min(n,i+1)].p,joints[Math.max(0,i-1)].p).normalize()
   b.q.setFromUnitVectors(b.tangent,T0).slerp(unity,1-smooth(i/2)).slerp(face.quaternion,smooth((i-6.7)/3.3))
   b.frame.position.copy(b.p);b.frame.quaternion.copy(b.q)
   b.frame.updateMatrix()
   b.matrix.makeTranslation(-b.bind.x,-b.bind.y,-b.bind.z).premultiply(b.frame.matrix)
  }
  for(const [j,i,u] of bound){
   T0.fromArray(base,j)
   T1.copy(T0).applyMatrix4(joints[i+1].matrix)
   T0.applyMatrix4(joints[i].matrix).lerp(T1,u).toArray(out,j)
  }
 }
 bend.mask=mask
 return bend
}
export const marsh={part,details,fit,cervical}

// Fuse each complete forelimb into one GPU-skinned surface. The bending
// allowance is graded around radiocarpal and interphalangeal joints.
function forelimb(root,coat){
 const bones=[],parts=[],positions=[],pigments=[],indices=[],binds=[],weights=[]
 root.updateWorldMatrix(true,true)
 const toLocal=root.matrixWorld.clone().invert()
 root.traverse(o=>{if(o.isBone)bones.push(o);if(o.isMesh)parts.push(o)})
 const u=v(),m=new T.Matrix4()
 for(const piece of parts){
  const bone=piece.parent,index=bones.indexOf(bone),parent=bones.indexOf(bone.parent),start=positions.length/3
  const g=piece.geometry,{position,color}=g.attributes
  m.multiplyMatrices(toLocal,piece.matrixWorld)
  for(let j=0;j<position.count;j++){
   u.fromBufferAttribute(position,j)
   const range=index===1?.121:index===2?.071:.041
   const hinge=parent<0?0:.46*smooth(1-u.length()/range)
   u.applyMatrix4(m)
   positions.push(u.x,u.y,u.z);pigments.push(color.getX(j),color.getY(j),color.getZ(j))
   binds.push(index,Math.max(0,parent),0,0)
   weights.push(1-hinge,hinge,0,0)
  }
  for(const i of g.index.array)indices.push(i+start)
  piece.removeFromParent();g.dispose()
 }
 const geo=bindHide(geometry(positions,pigments,null,indices),3.83)
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(binds,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 const arm=new T.SkinnedMesh(geo,coat)
 arm.castShadow=arm.receiveShadow=true
 root.add(arm);arm.updateWorldMatrix(true,false)
 arm.bind(new T.Skeleton(bones))
 arm.frustumCulled=false
 return arm
}
