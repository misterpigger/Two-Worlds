import * as T from 'three'
const {sin,cos,abs,PI,exp,max}=Math
const TAU=2*PI,phi=2.39996323
const tint=c=>new T.Color(c)
const vector=(...v)=>new T.Vector3(...v)
const mix=(from,to,t)=>tint(from).lerp(tint(to),t)
function noise(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// A plant uses a single indexed mesh, including petioles, fruit and bark.
// Solid parts sample the opaque strip on the right of the frond atlas.
function plant(){
 const points=[],col=[],uv=[],idx=[]
 function add(p,color,light=1,u=.991,v=.47){
  const n=points.length/3
  points.push(p.x,p.y,p.z);col.push(color.r*light,color.g*light,color.b*light);uv.push(u,v)
  return n
 }
 function strip(n,stride){
  idx.push(n-stride-1,n-stride,n,n-stride-1,n,n-1)
 }
 function tube(start,end,radius,to,side,base,tip){
  const axis=end.clone().sub(start).normalize()
  const x=axis.clone().cross(abs(axis.x)>.8?vector(0,0,1):vector(1,0,0)).normalize()
  const z=x.clone().cross(axis)
  for(let i=0;i<side;i++){
   const a=TAU*i/side,normal=x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a))
   const n=add(start.clone().addScaledVector(normal,radius),base,.93+.17*normal.y)
   add(end.clone().addScaledVector(normal,to),tip,.94+.21*normal.y)
   const k=i===0?n+2*(side-1):n-2
   idx.push(k,k+1,n+1,k,n+1,n)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',points,3],['color',col,3],['uv',uv,2]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  g.setIndex(idx);g.computeVertexNormals();return g
 }
 return {add,strip,tube,finish,face:(a,b,c)=>idx.push(a,b,c)}
}

// Each atlas column has paired leaflets with a stiff midrib, folded edges
// and age-dependent broken tips. Keep the centre rib intact under mipmaps.
export function palmMap(weak){
 const canvas=document.createElement('canvas'),s=weak?1024:1536
 canvas.width=canvas.height=s
 const c=canvas.getContext('2d'),rand=noise(417358)
 c.scale(s/1536,s/1536)
 for(let row=0;row<3;row++){
  const mid=250+500*row
  for(const side of [-1,1])for(let i=0;i<63;i++){
   const t=i/63
   if(rand()<.012+row*row*.031)continue
   const gap=.5+.5*rand(),base=1391-t*1309+gap*7
   const width=(13+rand()*9)*(1-.36*t)
   const vane=sin(PI*(.131+.857*t))**.61
   const tip=rand()<.023+.06*row?.47+rand()*.36:1
   const d=(194+42*rand())*vane*tip,dy=(105+72*rand()+48*sin(6*t))*(1-.28*t)*tip
   const light=161+71*rand(),edge=rand()<.12*row
   c.save();c.translate(mid,base);c.scale(side,1)
   const g=c.createLinearGradient(0,0,d,-dy)
   g.addColorStop(0,'#616950')
   g.addColorStop(.21,'rgb('+[light*.9,light+10,light*.77]+')')
   g.addColorStop(.76,'rgb('+[light*.94,light+13,light*.91]+')')
   g.addColorStop(1,edge?'#c1984e':'#d7e3a8')
   c.fillStyle=g
   const curve=dy*(.29+rand()*.24)
   c.beginPath();c.moveTo(0,width*.56)
   c.quadraticCurveTo(d*.76,-curve+width,d,-dy)
   c.quadraticCurveTo(d*.76,-curve-width,0,-width*.7);c.fill()
   c.fillStyle='rgba(40,57,15,.26)'
   c.beginPath();c.moveTo(0,width*.62)
   c.quadraticCurveTo(d*.76,-curve+width,d,-dy)
   c.quadraticCurveTo(d*.76,-curve,0,0);c.fill()
   c.strokeStyle='rgba(255,244,183,.55)';c.lineWidth=1.35
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(d*.76,-curve,d,-dy);c.stroke()
   c.restore()
  }
  const rib=c.createLinearGradient(mid-14,0,mid+14,0)
  rib.addColorStop(0,'#9b794b');rib.addColorStop(.59,'#efdd98');rib.addColorStop(1,'#81693a')
  c.fillStyle=rib;c.beginPath();c.moveTo(mid-15,1536);c.lineTo(mid-4,442);c.lineTo(mid,18)
  c.lineTo(mid+4,442);c.lineTo(mid+15,1536);c.fill()
 }
 c.fillStyle='white';c.fillRect(1501,0,35,1536)
 // Veins occupy a narrow opaque column alongside the common solid strip.
 for(let k=0;k<8;k++){
  c.strokeStyle=k%2?'#babb95':'#d7e3ca';c.lineWidth=1.3
  c.beginPath();c.moveTo(1504+2*k,1536)
  c.quadraticCurveTo(1502+2*k,670,1505+2*k,0);c.stroke()
 }
 for(let i=0;i<180;i++){
  c.fillStyle=i%3?'#5c631b33':'#ba954866'
  c.fillRect(1504+12*rand(),rand()*1536,2,7+26*rand())
 }
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// The crownshaft is buried over the tapered trunk. Fronds attach in a
// spiral from the oldest drooping skirts to upright emerging leaves.
export function palmCrown(weak,variant,style=0){
 const rand=noise(3831+variant*9)
 const {add,strip,tube,finish,face}=plant()
 const rings=[[-.42,.112,0x563321],[-.19,.233,0x64482c],[.04,.264,0x64552d],[.37,.157,0x5d7426],[.51,.005,0x95a73a]]
 const sides=weak?8:12
 for(let j=0;j<rings.length;j++){
  const [height,width,tone]=rings[j]
  for(let i=0;i<=sides;i++){
   const k=i/sides*TAU,u=k+.23*j,size=width*(1+.07*sin(5*k))
   const n=add(vector(size*cos(u),height+.035*cos(k*4),size*sin(u)),tint(tone),.79+.2*cos(k*3-j*.9))
   if(i&&j)strip(n,sides+1)
  }
 }
 const date=style===2,swept=style===3
 const count=style===1?0:(date?(weak?26:31):swept?17:weak?21:25)+variant%3
 const wind=(swept?.52:.11)+.093*variant
 if(style===1){
  // Palmate blades spread from stiff, ridged petioles. A pleated fan
  // opens along a conical surface and splits into free, drooping tips.
  const total=weak?15:18,rays=weak?10:17
  for(let i=0;i<total;i++){
   const h=i/total,a=phi*i+variant*.44,dx=cos(a),dz=sin(a)
   const side=vector(dz,0,-dx),out=vector(dx,0,dz),rise=-.47+1.91*h
   const root=vector(0,-.17+h*.46,0),d=1.13+.48*rand()-.49*h**4
   const neck=root.clone().addScaledVector(out,d*cos(rise))
   neck.y+=d*(.29+sin(rise))
   const color=i<2?mix(0x815326,0xa0984a,rand()):mix(0x204538,0x879a48,h*.83+rand()*.14)
   tube(root,neck,.063,.029,weak?4:6,tint(0x705631),color)
   const size=(1.34+.31*rand())*(1-.39*h**5)
   const roll=rand()-.5
   function point(r,u,depth){
    const t=r*2.39
    const p=neck.clone().addScaledVector(side,sin(t)*size*u)
    p.addScaledVector(out,cos(t)*size*u*cos(rise))
    p.y+=size*u*(sin(rise)*cos(t)+.15+roll*sin(t)*.5)-depth*u*u
    return p
   }
   for(let j=0;j<rays;j++){
    const c=j/rays-.5,m=(j+.5)/rays-.5,n=(j+1)/rays-.5
    const depth=(.39+.32*rand())*(1-.61*h)
    const u=.91+.15*rand()-.12*abs(m)
    const s=rand()<.11?.74:.84+rand()*.13
    const dry=rand()<.052?mix(0xa98233,0x6a5326,rand()):color
    const b=add(neck,color,.43,1510/1536,.02)
    add(point(c,.61,.43),color,.74,1505/1536,.57)
    add(point(m,.72,.28),color,1.3,1511/1536,.68)
    add(point(n,.61,.43),color,.81,1517/1536,.57)
    add(point(m-.19/rays,s*u,depth),dry,.94,1505/1536,.96)
    add(point(m,u+.04,depth),dry,1.25,1511/1536,.99)
    add(point(m+.19/rays,s*u,depth),dry,1.04,1517/1536,.96)
    // The pair of triangles at the base share an elevated central vein.
    face(b,b+1,b+2);face(b,b+2,b+3)
    face(b+1,b+4,b+5);face(b+1,b+5,b+2)
    face(b+2,b+5,b+6);face(b+2,b+6,b+3)
   }
  }
 }
 for(let j=0;j<count;j++){
  const t=(j+.37*rand())/count,a=phi*j+rand()*.32
  const dx=cos(a),dz=sin(a),tilt=.09*(rand()-.5)
  const low=j<4,dry=j<(date?6:swept?4:2+variant%3),young=j>count-5
  const col=dry?2:low||rand()<.31?1:0
  const tone=dry?mix(0x98603f,0xdbb774,rand()):low?mix(0x696b31,0x9a8b48,rand()):mix(date?0x36554d:swept?0x4f5726:0x335438,date?0x9dab91:swept?0xb9a246:0xb5c56b,t*t*.75+rand()*.18)
  const len=(date?2.54:swept?3.11:3.53+rand()*1.04)*(1-.4*t**5)*(low?.85:1)
  const init=(date?.03+1.47*t:swept?.4+.51*t:.48+.57*t)+tilt
  const arc=date?.49+.27*rand()+(low?.62:0):(2.18-1.69*t+.53*rand()+.31*(variant===2?1:0))+(low?.72:0)+(swept?.48*(1-dx):0)
  const lean=rand()-.5,roll=rand()-.5
  const breadth=(date?.24+.08*rand():.338+.218*rand())*(young?.68:1)
  const steps=date?(weak?5:7):weak?(young?6:9):13
  let x=.065*dx,z=.065*dz,y=-.19+.57*t
  for(let i=0;i<=steps;i++){
   const u=i/steps,dir=init-arc*(i-.5)/steps
   if(i){
    const range=len/steps*cos(dir)
    x+=dx*range+wind*u*len/steps;z+=dz*range
    y+=len/steps*sin(dir)
   }
   const width=breadth*(.67+.31*sin(u*PI))*(1+.12*sin(6*u+a)+.051*sin(i*8+a))
   const twist=roll*sin(u*6+a)+.21*cos(a+u*3)+(dry?.47*u*sin(8*u+a):0.)+.21*variant*u
   for(let side=-1;side<=1;side++){
    const drift=side*width+lean*u*u
    const down=abs(side)*width*(young?.28:.49+.15*cos(i*.84+a))
    const fold=side*width*twist-down
    const p=vector(x+drift*dz-dx*sin(dir)*fold,y+cos(dir)*fold,z-drift*dx-dz*sin(dir)*fold)
    const n=add(p,tone,(.48+.92*u+.24*t)*(side?1:1.28),(col*500+250+247*side)/1536,u)
    if(i&&side!==-1)strip(n,3)
   }
   if(!i){
    const base=vector(0,y-.12,0),tip=vector(x+dx*.44,y+sin(init)*.49,z+dz*.44)
    tube(base,tip,.069,.019,weak?3:5,tint(0x544227),mix(0x706031,0xc4b457,t))
   }
  }
 }
 // Frayed remains of old petioles hang down below the crown.
 for(let j=0;j<11;j++){
  const a=j*phi,h=.17+.23*rand()
  const d=vector(cos(a),0,sin(a)),q=d.clone().multiplyScalar(.145)
  q.y=-.057-.19*rand()
  tube(q,q.clone().addScaledVector(d,.17).add(vector(0,-h,0)),.066,.006,3,tint(0x39271a),mix(0x916138,0xbb996c,rand()))
 }
 if(variant!==2){
  for(let i=0;i<(weak?3:6);i++){
   const a=i*phi,center=vector(.31*cos(a),-.21-.28*rand(),.31*sin(a))
   const hue=mix(0xd37317,0xa0a335,rand())
   tube(vector(0,-.04,0),center,.044,.023,3,tint(0x514825),hue)
   for(let j=0;j<=4;j++)for(let k=0;k<=5;k++){
    const u=j/4*PI,w=k*TAU/5,h=.115*sin(u)*(1+.054*cos(3*w)+.15*cos(u))
    const q=center.clone().add(vector(cos(w)*h,.173*cos(u),sin(w)*h))
    const n=add(q,hue,.7+.19*sin(u)+.14*sin(w))
    if(j&&k)strip(n,6)
   }
  }
 }
 return finish()
}

// Keep the trunk axis aligned with the game's physical bent-stem model.
// Close the wood under the palm heart instead of leaving a cut disc on top.
export function palmTrunk(weak){
 const height=5.6,sides=weak?12:19,sections=weak?26:36
 const g=new T.CylinderGeometry(.132,.215,height,sides,sections)
 g.translate(0,2.79,0)
 const {position:p,uv}=g.attributes
 for(let i=0;i<p.count;i++){
  const t=max(0,(p.getY(i)+.01)/height)**1.39,y=5.43*t
  const a=Math.atan2(p.getZ(i),p.getX(i))
  const buttress=(.68+.16*sin(a*5)+.1*cos(a*7))*exp(-y*4.06)
  const band=sin(y*21+sin(2*a+.71*y)*.24)
  const radius=1+buttress+.014*band+.017*sin(a*6+y*3)+.24*exp(-((y-5.22)**2)/.08)-.42*t**35
  p.setXYZ(i,p.getX(i)*radius+.42*(y/5.6)**2,y-.057,p.getZ(i)*radius+.091*sin(y*1.23))
  uv.setY(i,y*.44+.014*sin(3*a+y*.91))
 }
 g.computeVertexNormals()
 // Smooth the cylinder's UV seam without welding the texture coordinates.
 const n=g.attributes.normal
 for(let i=0;i<=sections;i++){
  const k=i*(sides+1),q=vector().fromBufferAttribute(n,k).add(vector().fromBufferAttribute(n,k+sides)).normalize()
  n.setXYZ(k,q.x,q.y,q.z);n.setXYZ(k+sides,q.x,q.y,q.z)
 }
 return g
}

// A young fan palm has corrugated blades and long, curling margin fibres.
// Its pale sheaths and broad fans are recognisable from standing height.
export function fibrePalm(style=0){
 if(style)return tuft(style)
 const {add,strip,tube,finish}=plant(),rand=noise(1367)
 const base=vector(0,-.041,0)
 // Costapalmate fan with a continuous web at the base, pleated
 // blades that separate above the hastula and a few old split tips.
 for(let i=0;i<8;i++){
  const a=i*phi+.34,dx=cos(a),dz=sin(a),h=(i+.28)/8
  const side=vector(dz,0,-dx),out=vector(dx,0,dz)
  const neck=out.clone().multiplyScalar(.026+.106*(1-h))
  neck.y=.092+h*.206
  const tone=i===0?tint(0x98652d):mix(0x275437,0x93aa4d,h)
  tube(base,neck,.014,.006,5,tint(0x583117),tone)
  const rays=i===7?8:14,reach=.278+rand()*.064
  const lift=.12+1.14*h,lean=rand()-.5
  function ray(s,u){
   const angle=s*(2.15-.84*h),length=u*reach*(.83+.18*cos(s*5))
   const droop=u*u*u*(.158-.102*h)
   const p=neck.clone().addScaledVector(out,length*cos(angle)*cos(lift)+.034*u*u)
   p.y+=length*cos(angle)*sin(lift)-droop+.041*u*(lean*s+sin(s*4+a))
   p.addScaledVector(side,length*sin(angle)+.035*u*u*lean)
   return p
  }
  for(let f=0;f<rays;f++){
   const lean=rand()-.5,at=(f+.5)/rays-.5
   const nick=rand()<(i<2?.36:.081),cut=nick?.21+rand()*.11:0
   const shade=.79+.26*rand()
   const c=tone.clone().lerp(tint(0x977540),i<3?.24*rand():.044*rand())
   for(let j=0;j<=7;j++){
    const u=j/7
    for(let k=-1;k<=1;k++){
     const split=j===7?.028:j===6?.35:j===5?.47:.5
     const edge=at+split*k/rays
     const len=u*(1+u*u*u*(lean*.16-cut+.021*k))
     const p=ray(edge,len)
     const mid=(k===0?.008:0)*sin(PI*u)
     p.y+=mid
     p.addScaledVector(out,-mid*1.21)
     const hue=c.clone().lerp(tint(0xaf8845),j===7?(i<3||nick?.65:.12):0)
     const n=add(p,hue,shade*(k===0?1.27:k===1?.93:.67)*(.32+.8*u))
     if(j&&k>-1)strip(n,3)
    }
   }
   if((f+i)%4!==1)continue
   let prev=ray(at,.75)
   const tip=prev.clone(),tintA=tint(0xf5dca0)
   for(let j=1;j<=7;j++){
    const u=j/7
    const p=tip.clone().addScaledVector(out,.047*u).addScaledVector(side,.014*sin(u*7+a))
    p.y+=-.087*u*u+.035*sin(PI*u)
    tube(prev,p,.0012,.00052,3,tintA,tintA);prev=p
   }
  }
 }
 for(let j=0;j<20;j++){
  const a=j*phi
  const p=vector(.073*cos(a),.067*rand(),.073*sin(a))
  tube(base,p,.014,.006,3,tint(0x69391e),tint(0xcd9042))
  tube(p,vector(.095*cos(a+.3),.15+.073*rand(),.096*sin(a+.3)),.007,.001,3,tint(0xb67834),tint(0xf7de95))
 }
 return finish()
}

// Orange drupes fall with a length of stem. Dusk pods are longer and
// ridged with persistent, recurved sepals. Both fit the hand's grip.
// One reusable, metered Blender mesh. Coordinates are in 0.1 mm units,
// colors are quantized linear values. The shared geometry keeps its grip.
const star=await (await fetch(new URL('./grove/star.json',import.meta.url))).json()
function starPod(){
 const [raw,faces]=star,g=new T.BufferGeometry(),pos=[],col=[]
 for(let i=0;i<raw.length;i+=6){
   pos.push(raw[i]*.0001,raw[i+1]*.0001,raw[i+2]*.0001)
   col.push(raw[i+3]/255,raw[i+4]/255,raw[i+5]/255)
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setIndex(faces);g.computeVertexNormals()
 return g
}
export function gathered(pods,style=0){
 if(pods&&style===2)return starPod()
 const {add,strip,tube,finish}=plant(),rand=noise(pods?344:5519)
 const base=vector(0,.026,0),tip=vector(.01,.219,-.008)
 const count=(pods?[5,7,4,6]:[9,5,4,21])[style]
 const tones=(pods?[[0x322340,0x6a344b],[0x364561,0x9775a8],[0x56263a,0x8e4873],[0x423668,0x76569a]]:[[0xc43e06,0xeb9120],[0x781024,0xef6431],[0x628129,0xecc040],[0xa11e09,0xf5a314]])[style]
 tube(base,tip,.019,.009,7,tint(0x5c2e0c),tint(0xb69b40))
 for(let i=0;i<count;i++){
  const a=i*phi,dx=cos(a),dz=sin(a)
  const tilt=(.86+.25*rand())*Math.pow(1-i/count,.77)
  const r=i<count*.71?.112:.052
  const side=vector(dz,0,-dx),out=vector(dx,0,dz),up=vector(sin(tilt)*dx,cos(tilt),sin(tilt)*dz)
  const right=up.clone().cross(side)
  const length=(pods?[.142,.19,.118,.10]:[.084,.089,.113,.043])[style],width=(pods?[.053,.032,.069,.061]:[.063,.084,.085,.041])[style]
  const core=vector(dx*r,.044+width*.51+.127*i/count+(i>count*.7?.024:0),dz*r)
  const hue=mix(...tones,.67*i/count+.33*rand())
  tube(base.clone().lerp(tip,i*.087),core,.009,.006,5,tint(0x63401b),tint(0x74602c))
  // Sepals close around the stem scar. The pods show the darker longitudinal sutures.
  const sides=pods?18:style===3?8:14
  const crown=core.clone().addScaledVector(up,length*.955).addScaledVector(out,pods?-.029:.009)
  const calyx=tint(pods?0x4c2633:0x68401e)
  tube(crown,crown.clone().addScaledVector(up,.012),width*.149,.003,6,calyx,tint(0x331809))
  for(let l=0;l<5;l++){
   const tt=TAU*l/5+.1*rand(),axis=side.clone().multiplyScalar(cos(tt)).addScaledVector(right,sin(tt))
   tube(crown.clone().addScaledVector(up,.004),crown.clone().addScaledVector(axis,width*.398).addScaledVector(up,.002),.004,.0005,4,calyx,tint(0xa18536))
  }
  for(let j=0;j<=7;j++){
   const angle=PI*j/7,u=-cos(angle),v=sin(angle)**(pods?[1.5,.9,.57,.65]:[.85,.72,1.08,.93])[style]
   const level=core.clone().addScaledVector(up,length*u).addScaledVector(out,pods?-.029*u*u:.009*u*u)
   for(let k=0;k<=sides;k++){
    const t=k*TAU/sides,groove=cos((style===2?5:3)*t)
    const w=width*v*(1-(pods?[.34,.63,.03,-.39]:[.17,.055,.48,.03])[style]*u+groove*(pods?[.17,.11,.39,.09]:[.059,.024,.048,.03])[style])
    const pt=level.clone().addScaledVector(side,w*cos(t)).addScaledVector(right,w*sin(t))
    const c=hue.clone().multiplyScalar((.89+.31*u)*(.81+.13*sin(t+angle*.73)+.08*cos(4*t+angle*7)))
    c.multiplyScalar(.77+.21*cos(t*5+u*.88)+.16*rand())
    if(pods&&groove>.8)c.lerp(tint(0x9b6b56),.48)
    if(!pods)c.lerp(tint(i%3===0?0x842304:0xe7be4a),.23+.16*u)
    if(!pods&&j>5)c.lerp(tint(0x541e0b),j===7?.98:.31)
    if(j<2)c.lerp(tint(0x453222),.57)
    const n=add(pt,c)
    if(j&&k)strip(n,sides+1)
   }
  }
  for(let k=-1;k<=1;k+=2){
   const curl=k*.71
   for(let j=0;j<=4;j++){
    const u=j/4,w=.015*sin(u*3.14)**.51
    for(let s=-1;s<=1;s++){
     const pt=core.clone().addScaledVector(up,(-.95+.56*u+.43*u*u)*length).addScaledVector(out,width*u*(1.3+u*.16-abs(k)*.76))
     pt.addScaledVector(side,curl*u*.102+s*w)
     if(!s)pt.y+=.006
     const n=add(pt,mix(0x413520,pods?0x929850:0xd19a48,u),s===0?1:.7)
     if(j&&s!==-1)strip(n,3)
    }
   }
  }
 }
 return finish()
}

// Broad paddle leaves split under wind load, cycads grow opposed leaflets,
// and the sedge and screw-pine blades have distinct ridges, tips and veins.
// Five narrow columns share one material and one shader for every patch.
export function understoryMap(){
 const cv=document.createElement('canvas'),rand=noise(1736)
 cv.width=1280;cv.height=1024
 const p=cv.getContext('2d')
 for(let j=0;j<5;j++){
  p.save();p.beginPath();p.rect(j*256+3,0,250,1024);p.clip();p.translate(128+j*256,0)
  const split=j===0,cycad=j===2
  for(const s of [-1,1]){
   p.save();p.scale(s,1)
   const light=p.createLinearGradient(0,0,129,0)
   light.addColorStop(0,'#e1e3ba')
   light.addColorStop(.087,s>0?'#99ac86':'#b7c99c')
   light.addColorStop(.72,s>0?'#dce4c5':'#e9edd6')
   light.addColorStop(1,'#ffeeae')
   if(cycad){
    for(let i=0;i<37;i++){
     if(rand()<.058)continue
     const y=914-23*i,dy=31+49*rand(),x=86+48*rand()
     p.fillStyle=light;p.beginPath();p.moveTo(0,y-9)
     p.quadraticCurveTo(x*.62,y-.46*dy-6,x,y-dy)
     p.quadraticCurveTo(x*.63,y-.45*dy+13,0,y+11);p.fill()
    }
   }else{
    p.fillStyle=light;p.fillRect(0,0,125,1024)
    if(split){
     for(let i=0;i<147;i++){
      const y=41+rand()*906,h=24+23*rand()
      p.strokeStyle=i%2?'#f9ffdf37':'#3655124d'
      p.lineWidth=1+rand()*3;p.beginPath();p.moveTo(0,y)
      p.quadraticCurveTo(87,y-h*.39,126,y-h);p.stroke()
      if(rand()>.113)continue
      const x=6+rand()*98
      p.fillStyle='#775f299e';p.beginPath();p.moveTo(126,y-h+8);p.lineTo(x,y-x*h/142)
      p.lineTo(126,y-h-23);p.fill()
      p.globalCompositeOperation='destination-out'
      p.fillStyle='#000';p.beginPath();p.moveTo(126,y-h+7);p.lineTo(x+2,y-x*h/142-2)
      p.lineTo(126,y-h-18);p.fill();p.globalCompositeOperation='source-over'
     }
    }else{
     for(let i=0;i<28;i++){
      const x=rand()*125
      p.strokeStyle=i%2?'#f9ffdf38':'#4d3e2d38'
      p.lineWidth=1+rand()*2;p.beginPath();p.moveTo(x,1024);p.lineTo(x*.94,0);p.stroke()
     }
    }
   }
   p.restore()
  }
  p.fillStyle='#ffedb9';p.beginPath();p.moveTo(-9,1024);p.lineTo(0,0);p.lineTo(9,1024);p.fill()
  p.restore()
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
 return map
}

// Same hand target in a clump of split flax, a flowering strap-leaved
// clump, or river reeds. Blades have a central vein and rolled margins.
function tuft(style){
 const {add,strip,tube,finish}=plant(),rand=noise(9371)
 const flax=style===1,lily=style===2
 const total=flax?26:lily?17:33
 const root=vector(0,-.038,0)
 for(let i=0;i<total;i++){
  const t=(i+1)/total,a=flax?PI*i+.18*rand():i*phi
  const side=vector(sin(a),0,-cos(a)),out=vector(cos(a),0,sin(a))
  const base=root.clone().addScaledVector(side,(rand()-.5)*(flax?.22:.09))
  const len=(flax?.71:lily?.68:.84)*(.71+.34*rand())
  const width=(flax?.044:lily?.076:.012)*(.75+.4*rand())
  const lift=.48+1.03*t+(flax?.08:lily?0:.19)
  const tone=mix(flax?0x7d8c3d:lily?0x5c8523:0x9b9125,flax?0xced76a:lily?0x99b445:0xc2ba4b,t)
  const edge=tint(lily?0xecda9a:0xdfb146)
  let q=base.clone()
  for(let j=0;j<=8;j++){
   const u=j/8,angle=lift-(lily?1.61:flax?.38:.73)*u
   if(j)q.addScaledVector(out,len*.125*cos(angle))
   if(j)q.y+=len*.125*sin(angle)
   const w=width*(.23+.82*sin(u*PI*.85))*(1-u**6)
   for(let k=-2;k<=2;k++){
    const p=q.clone().addScaledVector(side,w*.5*k)
    p.y+=w*(.34*abs(k)+.22*k*sin(i+5*u))
    const n=add(p,abs(k)===2?edge:tone,(.39+.72*u)*(k===0?1.26:1))
    if(j&&k>-2)strip(n,5)
   }
  }
  if(flax||lily||i%5)continue
  const end=q.clone().addScaledVector(out,.028)
  end.y+=.112
  tube(q,end,.011,.002,5,tint(0xb67527),tint(0xffda93))
 }
 if(lily){
  const stem=vector(.033,.56,-.04)
  tube(root,stem,.014,.006,5,tint(0x6e862b),tint(0xe4c63a))
  for(let i=0;i<16;i++){
   const a=i*phi,u=i/16,q=vector(.033,.36+.17*u,-.04)
   const p=q.clone().add(vector(.058*cos(a),.045,.058*sin(a)))
   tube(q,p,.006,.02,6,tint(0x998532),tint(0xffd24f))
   tube(p,p.clone().add(vector(.029*cos(a),.032,.029*sin(a))),.02,.002,6,tint(0xffd24f),tint(0xfff8d4))
  }
 }
 return finish()
}

// Anchoring cords emerge from a swollen root boss rather than radiating
// from a single taper. Half sink below the foot of the stump on slopes.
export function coconutRoots(weak){
 const {tube,finish,add,strip}=plant(),rnd=noise(6147)
 for(let i=0;i<(weak?25:38);i++){
  const a=phi*i,r=.34+.29*rnd(),h=.14+.26*rnd(),dir=a+.08+.25*rnd()
  const tone=mix(0x573c29,0x92745b,rnd()),wet=mix(0x342416,0x5e4433,rnd())
  const path=[vector(.155*cos(a),h,.155*sin(a)),vector(.269*cos(a),h*.52,.269*sin(a)),
    vector((r-.086)*cos(dir),.02+.07*rnd(),(r-.086)*sin(dir)),vector(r*cos(dir),-.19,r*sin(dir))]
  let w=.036+.026*rnd()
  for(let j=1;j<4;j++){
   const to=w*(j===3?.28:.78)
   tube(path[j-1],path[j],w,to,4,j===1?tone:wet,wet)
   w=to
  }
 }
 // Curled fallen leaflets trapped at the root crown. Folded laminae
 // catch grazing light while both tips terminate below grade.
 for(let i=0;i<18;i++){
  const a=i*phi,dr=.28+rnd()*.23,L=.15+rnd()*.29,h=.052+rnd()*.046
  const dx=cos(a),dz=sin(a),theta=a+2.7*rnd()-1.35,tx=cos(theta),tz=sin(theta)
  const tint=mix(0x462e19,0xac8646,rnd()),w=.018+.023*rnd()
  for(let j=0;j<=3;j++){
   const u=j/3
   for(let s=-1;s<=1;s+=2){
    const t=w*s*(.21+.77*sin(PI*u))
    const pt=vector(dr*dx+tx*L*u+tz*t,-.056+4.94*h*u*(1-u)+.28*t,dr*dz+tz*L*u-tx*t)
    const n=add(pt,tint,.64+.35*u+.09*s)
    if(s===1&&j)strip(n,2)
   }
  }
 }
 return finish()
}
