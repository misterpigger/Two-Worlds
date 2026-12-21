import * as T from 'three'
import {mesh,v} from './island.js'

const {sin,cos,PI,abs}=Math
const paint=h=>new T.Color(h)
const dark=paint(0x261e1b),bone=paint(0xcab084),horn=paint(0x675444),umber=paint(0x5b3927)
const clamp=x=>Math.max(0,Math.min(1,x))
const gauss=(x,m,w)=>Math.exp(-(((x-m)/w)**2))

// Accumulate each articulated part as one indexed buffer. Main body, skull,
// lower jaw and leg muscles are modelled by the Blender section profiles.
function patches(){
 let xyz=[],rgb=[],uv=[],indices=[]
 function grid(rows,n,fn){
  const first=xyz.length/3
  for(let i=0;i<=rows;i++)for(let j=0;j<=n;j++){
   const k=first+i*(n+1)+j
   const [p,c]=fn(i/rows,j*PI*2/n)
   xyz.push(p.x,p.y,p.z);rgb.push(c.r,c.g,c.b);uv.push(j/n*.29,i/rows*.53)
   if(i&&j)indices.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
 }
 // Offset flexor and extensor profiles along a curved axis.
 function tube(a,b,c,r,end,start,tip,steps=9,n=10){
  const arc=new T.QuadraticBezierCurve3(a,b,c)
  const ref=abs(a.x-c.x)>.12?v(0,1,0):v(1,0,0)
  grid(steps,n,(u,t)=>{
   const p=arc.getPoint(u),dir=arc.getTangent(u)
   const left=ref.clone().cross(dir).normalize(),up=dir.clone().cross(left)
   const size=(r*(1-u)+end*u)*(1+.065*sin(PI*u)+.033*sin(54*u+1.6*cos(4*t)))
   p.addScaledVector(left,size*cos(t)).addScaledVector(up,size*sin(t))
   return [p,start.clone().lerp(tip,u*u).multiplyScalar(.96+.085*sin(63*u+2*sin(3*t)))]
  })
 }
 function finish(parent,material,replace){
  if(!xyz.length)return
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',xyz,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  g.setIndex(indices);g.computeVertexNormals()
  if(replace){replace.geometry.dispose();replace.geometry=g;return replace}
  return mesh(parent,g,material)
 }
 return {grid,tube,finish}
}

// Position the nares and edge of the gums to match each individual head.
// These are separate moving parts, rebuilt ahead of batching, never per frame.
function fitProfile(part,mark,nose=false){
 if(!part)return
 const g=part.geometry,p=g.attributes.position
 if(nose){
  const landmarks={wing:[.222,-.053,.091],plume:[.271,-.061,.073],scythe:[.315,-.059,.073],dome:[.336,-.046,.077],spurs:[.339,-.043,.069],bull:[.277,-.046,.12]}
  const n=landmarks[mark]
  if(!n)return
  const origin=abs(p.getX(0))
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i)-.369
   p.setXYZ(i,Math.sign(x)*(n[2]+abs(x)-origin-.23*z),p.getY(i)+.039+n[1],n[0]+z)
  }
 }else{
  const delta=mark==='bull'?-.112:mark==='twin'?.052:0
  if(!delta)return
  for(let i=0;i<p.count;i++){
   const z=p.getZ(i),t=clamp(z/.485),y=p.getY(i)
   if(y>0)continue
   p.setZ(i,z+delta*t*t*(3-2*t))
   if(mark==='bull')p.setY(i,y-.032*gauss(z,.19,.28))
  }
 }
 g.computeVertexNormals()
}
function skull({def,muzzle,jaw,skin}){
 if(["quill","mane","plume","wing","scythe"].includes(def.mark))return
 const {mark,family}=def
 fitProfile(muzzle.children.at(-1),mark,true)
 const cap=patches(),base=paint(def.color)
 if(mark==="jaw"){muzzle.userData.cusps=[];jaw.userData.cusps=[]}
 if(mark==='dome'||mark==='spurs'){
  const high=mark==='dome'
  // Graded field of small bosses over the squamosals. The immature
  // reconstruction carries longer posterior spikes and a lower central dome.
  cap.grid(21,44,(u,t)=>{
   const top=u*21/16
   const r=sin(Math.min(1,top)*PI*.5)*(1-clamp((top-1)*3.2)**2),flute=1+.075*r**5*cos(16*t)
   const x=.185*r*cos(t)*flute,z=-.052+.222*r*sin(t)*flute
   const y=.079+(high?.197:.146)*cos(Math.min(1,top)*PI*.5)-.067*z-.069*clamp((top-1)*3.2)
   const c=bone.clone().lerp(base,clamp((r-.31)*1.61))
   c.multiplyScalar(.94+.132*r*sin(13*t+1.5*sin(9*r))+.075*cos(52*r))
   return [v(x,y,z),c]
  })
  for(let j=-5;j<=5;j++){
   const a=j*.29,x=.139*sin(a),z=-.042-.162*cos(a)
   const d=high?.052+.02*cos(j*3):.065+.224*gauss(abs(j),2.1,1.04)
   cap.tube(v(x,.102,z),v(x+d*.36*sin(a),.12+d*.69,z-d*.64*cos(a)),
     v(x+d*.83*sin(a),.111+d*.7,z-d*cos(a)),.044,.003,base,bone,7)
  }
 }
 for(const s of [-1,1]){
  if(mark==='twin'){
   // Thin paired nasolacrimal blades, tapered into the roof of the snout.
   cap.grid(28,16,(u,t)=>{
    const z=-.126+u*.455
    const peak=sin(PI*u)**.58*(.22-.088*u+.018*cos(7*u))
    const y=.072-.172*u+.5*peak*(1+sin(t))
    const x=s*(.079-.035*u+cos(t)*(.009+.009*(1-sin(t)))+.024*peak)
    const c=base.clone().lerp(paint(0xb44221),clamp(.65+.63*sin(t)))
    c.lerp(bone,gauss(sin(t),.95,.11)*.72).multiplyScalar(.88+.13*cos(63*u+3*sin(t)))
    return [v(x,y,z),c]
   })
  }
  if(mark==='bull'){
   cap.tube(v(s*.078,.095,.006),v(s*.217,.128,-.009),v(s*.297,.216,-.07),.077,.003,umber,bone,19,17)
  }
  if(family!=='hunter')continue
  const rex=mark==='jaw',fish=mark==='fisher'||mark==='sail'
  const count=fish?17:rex?12:11
  for(let i=0;i<count;i++){
   const u=i/(count-1),z=.093+.339*u
   const waisted=fish?1-.21*gauss(z,.272,.084)+.24*gauss(z,.419,.042):1
   const x=s*(.066-.02*u)*(rex?1.06:mark==='quill'?.85:1)*waisted
   const y=(-.124-.011*gauss(z,.252,.07)-.012*gauss(z,.442,.04))*(rex?1.23:1)
      +(fish?.023*gauss(z,.329,.048)-.015*gauss(z,.419,.042):mark==='twin'?.017*gauss(z,.34,.044):0)
   const length=(rex?.061:fish?.031:.034)*(.84+.21*cos(i*2.7)+.21*sin(PI*u))
   const r=(rex?.0153:fish?.0073:.0112)
   if(rex)muzzle.userData.cusps.push(v(x,y-length,z-.013))
   cap.tube(v(x,y+.031,z),v(x+s*.006,y-.011,z+(rex?.009:.004)),v(x,y-length,z-(fish?.003:.013)),r,.001,horn,bone,5,6)
  }
 }
 if(family==='hunter'){
  const mandible=patches(),rex=mark==='jaw'
  const gum=paint(0x653535),wet=paint(0x984f49),deep=paint(0x381a1c)
  for(const s of [-1,1]){
   const n=rex?12:10
   for(let j=0;j<n;j++){
    const u=(j+.37)/n,z=.072+.381*u,r=rex?.012:.007
    const x=s*(rex?.059-.023*u:.048-.014*u)
    const y=rex?-.134-.027*u:-.106-.012*u
    if(rex)jaw.userData.cusps.push(v(x,y+r*(3.25+.83*sin(j*4)),z-.009))
    mandible.tube(v(x,y-.038,z),v(x+s*.003,y,z),v(x,y+r*(3.25+.83*sin(j*4)),z-.009),r,.001,horn,bone,7,8)
   }
   for(const [b,h] of [[mandible,1],[cap,-1]]){
    b.grid(23,9,(u,t)=>{
     const w=(rex?.064:.058)*(1-.32*u)
     const z=.031+(rex?.391:.412)*u
     const y=(rex?-.157:-.124)-.011*u+(rex?.016:.017)*sin(t)
     return [v(s*(w+.014*cos(t)),y-h*.006,z),gum.clone().lerp(wet,.38+.29*cos(65*u))]
    })
   }

  }
  // The tongue is restrained to the floor of the mouth.
  mandible.grid(26,16,(u,t)=>{
   const w=(rex?.062:.047)*(.56+.44*sin(PI*u))*(1-u**6)
   return [v(w*cos(t),(rex?-.123:-.098)-.027*u+w*.49*sin(t)-.005*gauss(cos(t),0,.22),-.062+.482*u),deep.clone().lerp(wet,.21+.59*u+.054*cos(u*68+t*2))]
  })
  fitProfile(mandible.finish(jaw,skin),mark)
 }
 fitProfile(cap.finish(muzzle,skin),mark)
}

function arms({def,forearms,skin}){
 const {mark}=def
 const tiny=mark==='bull'||mark==='jaw'
 const feathers=['quill','mane','plume','wing','scythe'].includes(mark)
 const base=paint(({quill:0x55382e,mane:0x5e3a34,plume:0x766350,wing:0x944432,scythe:0x633f32,spurs:0x745a3b,dome:0x694930,bull:0x623b2c,twin:0x68513c})[mark]??def.color)
 const shoulder={quill:[.132,1.219,.598,1.1],mane:[.176,1.246,.61,1.24],plume:[.092,1.22,.651,.95],wing:[.151,1.247,.574,.89],scythe:[.201,1.54,.545,1.31],twin:[.142,1.21,.594,1.08],bull:[.262,1.31,.701,.37],dome:[.189,1.169,.683,.82],spurs:[.155,1.179,.665,.78]}[mark]
 for(const [arm,s] of forearms||[]){
  const p=patches(),old=arm.children[0]
  if(old&&!old.isMesh)continue
  // Scapula to elbow, then forward to the carpus. The palms face inward.
  const wrist=v(s*.075,-.243,.151),elbow=v(s*.077,-.257,-.132)
  const shade=base.clone().lerp(horn,.26)
  if(mark==='jaw'){
   p.tube(v(-s*.083,.12,.026),v(s*.135,-.084,-.057),elbow,.136,.054,base,shade,15,16)
   p.grid(9,12,(u,t)=>{
    const r=.057*sin(u*PI)
    return [elbow.clone().add(v(r*cos(t),.056*cos(u*PI),r*sin(t))),shade]
   })
  }else p.tube(v(-s*.041,.076,.044),v(s*.204,-.078,-.084),elbow,.133,.067,base,shade,14,14)
  p.tube(elbow.clone().add(v(0,0,-.038)),v(s*.166,-.317,-.05),wrist,.054,.041,shade,base)
  p.tube(wrist.clone().add(v(0,-.01,-.041)),v(s*.074,-.25,.182),v(s*.054,-.306,.215),.05,.033,base,shade)
  const digits=mark==='jaw'?2:mark==='bull'?4:3
  for(let i=0;i<digits;i++){
   const offset=(i-(digits-1)/2)*.034
   const root=v(s*.055,-.295+offset,.198+offset*.63)
   const knuckle=v(s*.054,-.346+offset,.251+offset*1.13)
   p.tube(root,v(s*.053,-.32+offset,.241+offset),knuckle,.02,.014,shade,horn,4,7)
   const d=mark==='scythe'?.347:mark==='fisher'&&i===0?.209:mark==='bull'?.019:.077
   p.tube(knuckle,v(s*.043,-.354+offset-d*.42,.27+offset+d*.34),
    v(s*.016,-.35+offset-d,.244+offset*1.65+d*.21),d>.15?.022:.014,.001,horn,d>.15?bone:dark,8,7)
  }
  if(feathers){
   // Secondary coverts fan from the shoulder to the elbow. The rachis and
   // bars run along the vane. The near-black primary tips overlap at rest.
   for(let j=0;j<21;j++){
    const u=j/20
    const l=(mark==='plume'?.164:mark==='wing'?.253:.229)*(.9+.49*u+.054*cos(3*j))
    p.grid(7,6,(r,t)=>{
     const width=.049*(.18+sin(PI*r)**.63)*(1-r**6)
     const x=s*(.088+.133*sin(u*2.7)+.032*r+width*.29*cos(t))
     const y=-u*.244+.015-.146*r+.028*r*r+width*sin(t)
     const z=.054-.105*u-l*r-width*sin(t)*.49
     const c=base.clone().lerp(dark,.58*r).lerp(bone,.32*gauss(r,.72+.03*sin(j*.36),.06)).multiplyScalar(.69+.19*cos(j*2.1)+.26*r)
     return [v(x,y,z),c]
    })
   }
   const length=mark==='wing'?.467:mark==='quill'?.434:mark==='mane'?.365:.186
   for(let j=0;j<17;j++){
    const u=j/16,l=length*(1.55-.86*u)+.012*cos(j*4)
    p.grid(8,6,(r,t)=>{
     const width=.041*(.12+sin(PI*r)**.72)*(1-r**6)*(.92+.08*sin(r*66+j))
     const x=s*(.112+.112*r+.036*u+width*.16*cos(t))
     const y=-.257-.047*u-r*(.209+.105*u-.094*r)+width*sin(t)
     const z=.167-.303*u-l*r-width*sin(t)*.72
     const c=base.clone().lerp(dark,.62*r).lerp(bone,.45*gauss(r,.76+.031*cos(j),.068)).multiplyScalar(.89+.1*cos(t*3)+.122*sin(j*6.9))
     return [v(x,y,z),c]
    })
   }
  }
  const muscle=p.finish(arm,skin,old)
  if(mark==='jaw'){
   // Blend the deltoid into the pectoral girdle and expose the thumb.
   const pos=muscle.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const u=-pos.getY(i),f=clamp((u-.086)/.19)
    pos.setXYZ(i,pos.getX(i)+s*(.035*f-.073*(1-f)),pos.getY(i)-.071*f,pos.getZ(i)+.051*f)
   }
   muscle.geometry.computeVertexNormals()
  }
  const scale=tiny?(mark==='jaw'?.647:.351):mark==='scythe'?1.26:mark==='wing'?1.1:mark==='plume'?.83:1
  if(shoulder)arm.position.set(s*shoulder[0],shoulder[1],shoulder[2])
  arm.scale.setScalar(shoulder?.[3]??scale)
 }
}
function pads({def,legs,skin}){
 if(!['jaw','bull','fisher','twin','sail','scythe','plume','dome','spurs','wing'].includes(def.mark))return
 const broad=def.mark==='jaw'||def.mark==='scythe'
 for(const {pad,sg} of legs){
  const p=patches(),tone=paint(def.color).lerp(horn,.59)
  p.grid(12,16,(u,t)=>{
   const w=sin(u*PI),h=.077-.079*cos(PI*u)
   return [v(.113*w*cos(t),h,.018+.134*w*sin(t)),tone.clone().lerp(dark,.51*(1-u))]
  })
  for(const toe of [-1,0,1]){
   const len=toe===0?.254:toe===sg?.19:.205,X=toe*(broad?.119:.095)
   p.grid(18,10,(u,t)=>{
    const w=(broad?.056:.046)*(.58+.42*cos(.9*u))*(1+.092*cos(21*u))*(1-.79*u**8)
    const x=X*(.23+.82*u)+w*cos(t)
    const h=.053+w*.89*sin(t)+.005*cos(18*u)+.019*(1-u)**3
    return [v(x,h,.02+u*len),tone.clone().multiplyScalar(.79+.14*cos(21*u)+.16*sin(t))]
   })
   p.tube(v(X*.94,.063,len*.88),v(X*1.14,.087,len+.061),v(X*1.23,.019,len+.098),.031,.001,horn,dark,10,9)
  }
  if(def.mark==='scythe'){
   // A low medial hallux gives this broad, weight-bearing foot four toes.
   const knuckle=v(-sg*.129,.041,-.086)
   p.tube(v(-sg*.046,.081,-.008),v(-sg*.092,.052,-.071),knuckle,.057,.032,tone,horn,9,10)
   p.tube(knuckle,v(-sg*.193,.075,-.091),v(-sg*.205,.017,-.095),.027,.001,horn,dark,8,9)
  }
  p.finish(null,skin,pad)
  if(['plume','wing','spurs'].includes(def.mark))pad.geometry.scale(.77,.94,.93)
 }
}
function sickles({def,legs,skin}){
 if(def.mark!=='mane'&&def.mark!=='quill')return
 // Only the two outer walking digits bear weight. The medial ungual
 // stays raised clear of the substrate, continuous with the first knuckle.
 const shade=paint(0x483a32)
 for(const {pad,sg} of legs||[]){
  if(!pad?.isMesh)continue
  const p=patches()
  p.grid(9,12,(u,t)=>{
   const w=sin(u*PI)
   return [v(.105*w*cos(t),.082-.084*cos(PI*u),.023+.119*w*sin(t)),shade]
  })
  for(let toe=0;toe<2;toe++){
   const x=sg*toe*.078,z=toe?.16:.192
   const nail=v(x,.05,z)
   p.tube(v(x*.45,.072,.034),v(x*.92,.038,z*.66),nail,.046,.026,shade,horn,7,9)
   p.tube(nail,v(x*1.1,.065,z+.042),v(x*1.26,.016,z+.088),.023,.002,horn,dark,7,8)
  }
  const knuckle=v(-sg*.083,.146,.146)
  p.tube(v(-sg*.061,.084,.047),v(-sg*.096,.086,.117),knuckle,.043,.039,shade,horn)
  const l=def.mark==='mane'?.025:0
  p.tube(knuckle,v(-sg*.104,.309+l,.263+l),v(-sg*.093,.088,.273+l),.036,.001,dark,horn,16,9)
  p.finish(null,skin,pad)
 }
}
export function decorate(a){
 if(a.def.family!=='hunter'&&a.def.family!=='runner')return
 skull(a);if(['jaw','fisher'].includes(a.def.mark))arms(a);pads(a);sickles(a)
 if(a.def.mark==='jaw')cheek(a)
}

// Commissure attached to both moving rami. In the closed position the
// membrane folds inward behind the cheek rather than spanning the teeth.
function cheek(a){
 const {face,jaw,k,def}=a,geo=new T.BufferGeometry(),pts=[],tints=[],ix=[],weights=[]
 for(const side of [-1,1]){
  for(let i=0;i<=12;i++)for(let j=0;j<=9;j++){
   const u=i/12,f=j/9,z=-.112+.267*u
   const c=paint(0x371b1d).lerp(paint(0xa34b44),u*.62+.29*cos(f*PI)**2)
   c.multiplyScalar(.94+.146*sin(u*38+5*f))
   const id=weights.length
   weights.push({side,u,f,z})
   pts.push(0,0,0);tints.push(c.r,c.g,c.b)
   if(i&&j)ix.push(id-11,id-10,id,id-11,id,id-1)
  }
 }
 const pos=new T.Float32BufferAttribute(pts,3)
 geo.setAttribute('position',pos);geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));geo.setIndex(ix)
 const lining=mesh(face,geo,new T.MeshStandardMaterial({roughness:.36,vertexColors:true,side:T.DoubleSide}))
 lining.frustumCulled=lining.castShadow=false
 let old=-1
 a.web=angle=>{
  lining.visible=angle>.06
  if(!lining.visible||Math.abs(old-angle)<.001)return
  old=angle
  const ca=cos(angle),sa=sin(angle)
  for(let i=0;i<weights.length;i++){
   const {side,u,f,z}=weights[i],Z=z*k*def.snout
   const fold=sin(PI*f)*(.031-.017*angle+.009*sin(u*25+f))
   const x=(.132-.061*u-fold)*k
   const top=(-.113-.029*u)*k,low=(-.169-.012*u)*k
   pos.setXYZ(i,side*x,top+(jaw.position.y+ca*low-sa*Z-top)*f,Z+f*(jaw.position.z+sa*low+ca*Z-Z)-.047*sin(PI*f)*u)
  }
  pos.needsUpdate=true;geo.computeVertexNormals()
 }
}
