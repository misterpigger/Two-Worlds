import * as T from 'three'
const {abs,sin,cos,PI,max,min,exp}=Math
const v=(x,y,z)=>new T.Vector3(x,y,z)
const pigment=n=>new T.Color(n)
// Each keratin sheath has a recessed root and textured, chipped edges.
// Everything attached to the hide shares a single indexed buffer and bend field.
function ossicles(){
 const xyz=[],hues=[],ix=[],tips=[]
 const soil=pigment(0x30271f)
 function raise(p,d,width,depth,base,tip,shape='spike'){
  const high=shape==='plate',horn=shape==='spike'
  const n=high?24:horn?11:12
  const path=high?[.02,.41,.69,.87,.96,1,.986,.91,.76,.62,.47,.31,.162,.015]:horn?[.08,1,.83,.65,.41,.19,.015]:shape==='boss'?[.04,.92,1,.97,.74,.018]:[.08,.91,1,.69,.32,.01]
  const axis=d.clone().normalize(),right=v(0,0,1).cross(axis).normalize()
  if(!right.lengthSq())right.set(1,0,0)
  const back=right.clone().cross(axis),a=pigment(base),b=pigment(tip)
  for(let i=0;i<path.length;i++){
   const u=i/(path.length-1),center=p.clone().addScaledVector(d,u)
   if(high)center.z-=.116*d.y*u*u
   if(horn)center.y+=d.length()*.065*sin(PI*u)
   for(let j=0;j<n;j++){
    const t=j*2*PI/n,k=xyz.length/3,flute=1+.045*cos(4*t+u)+.028*sin(3*t+5*u)
    const w=path[i]*flute*(1+.055*sin(28*p.z+j*5.3+2*u))
    const pt=center.clone().addScaledVector(right,cos(t)*width*w).addScaledVector(back,sin(t)*depth*w)
    if(high){
     pt.z+=depth*.27*u*u*sin(17*p.z)
     const channel=sin(15*p.z+9*t+.8*sin(10*u))
     pt.x+=width*(.20*channel+.085*sin(t*16+3*u))*sin(PI*u)
     pt.z+=.028*sin(2*t+3.1*u+17*p.z)*u
     pt.y+=.028*sin(PI*u)*cos(3*t+17*p.z)
    }else if(shape==='keel'){
     // Tented keel running along the long axis, set into the flank.
     pt.y-=abs(cos(t))*.046*w
     pt.z-=.043*u*u
    }
    const edge=high?abs(sin(t))**4:0
    const hue=a.clone().lerp(b,min(1,u*u*.69+.22*edge)).lerp(soil,.66*(1-u)**3)
    if(high){
     // Thickened margins and irregular vascular grooves run up each blade.
     hue.lerp(soil,.28*max(0,sin(9*t+15*p.z+.8*sin(10*u)))**3)
     hue.lerp(pigment(0xc39668),.54*(u**6+edge*.51))
    }else if(shape==='keel'){
     hue.lerp(soil,.26*(1-u)**2)
     hue.lerp(pigment(0xb19a74),.23*max(0,cos(2*t))**2*u)
    }
    hue.multiplyScalar((.93+.13*sin(19*p.z+13*p.x))*(.94+.08*cos(4*t+u*.58)+.047*cos(u*21+t*3)-.19*edge))
    xyz.push(pt.x,pt.y,pt.z);hues.push(hue.r,hue.g,hue.b)
    if(i){
     const next=j+1===n?k+1-n:k+1
     ix.push(k-n,k,next-n,next-n,k,next)
    }
   }
  }
 }
 function register(){tips.push(xyz.length/3-1)}
 function club(){
  for(const row of [1,2,3,4])for(let i=0;i<12;i+=2)tips.push(xyz.length/3-12*(6-row)+i)
 }
 function finish(){
  if(!ix.length)return null
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(hues,3))
  g.setIndex(ix);g.computeVertexNormals()
  g.userData.tips=tips
  const o=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.79}))
  o.receiveShadow=o.castShadow=true
  return o
 }
 return {raise,finish,register,club}
}

// Sample dorsal sections of the actual sculpt. Shoulder widths, plate
// roots and the two lobes of the tail club follow each animal's contour.
export function ridgeHide(def,geo){
 const {mark,family}=def,{raise,finish,register,club}=ossicles(),p=geo.attributes.position
 // Relaxed flank vertices no longer share an exact z. Use a short
 // continuous support window to ignore low seam samples at the limbs.
 let tail=Infinity
 for(let i=0;i<p.count;i++)tail=min(tail,p.getZ(i))
 function section(z){
  let y=-Infinity,mid=0,w=0
  for(let i=0;i<p.count;i++){
   const dz=abs(p.getZ(i)-z)
   if(dz>.22||abs(geo.attributes.muscle?.getX(i)||0)>.015)continue
   const x=abs(p.getX(i)), h=p.getY(i), cost=5.1*dz*dz
   y=max(y,h-cost)
   if(x-cost>w&&h>.55){w=x-cost;mid=h}
  }
  return {w,mid:max(y-.66,min(mid,y-.02)),y}
 }
 if(family==='plated'){
  const stego=mark==='plate',kent=mark==='tines',n=stego?17:kent?14:16
  const low=stego?-1.82:-1.84
  // Alternating asymmetrical blades, versus paired caudal spines and
  // shorter plates continuing forward onto the neck.
  for(let i=0;i<n;i++){
   const z=low+(1.32-low)*i/(n-1),r=section(z),s=i%2?1:-1
   const size=.22+.78*exp(-(((z+.42)/(stego?.96:1.04))**2))
   if(stego||z>(kent?.1:-.42)){
    const h=(stego?.77:kent?.37:.52)*size*(1+.094*sin(i*2.35))
    raise(v(s*min(.092,r.w*.32),r.y-.108,z),v(s*h*.21,h+.1,-.078*size),.061*size,.245*size,stego?0x6e3e32:0x564f39,stego?0xae714a:0xb69b77,'plate')
   }else for(const sg of [-1,1]){
    raise(v(sg*r.w*.38,r.y-.117,z),v(sg*.37*size,.45*size+.1,-.32*size),.083*size,.108*size,0x49392a,0xc0ad8e)
   }
  }
  for(const s of [-1,1]){
   for(const j of [0,1]){
    const z=tail+.12+.29*j,r=section(z)
    raise(v(0,r.mid,z),v(s*(.55-.064*j),.18+.08*j,-.193),.067,.086,0x544434,0xd1bc96);register()
   }
   if(kent){
    const r=section(.62)
    raise(v(s*r.w*.83,r.mid+.1,.62),v(s*.56,.22,-.21),.09,.134,0x453e30,0xc2aa85)
   }
  }
 }else{
  const bare=mark==='thorn',broad=mark==='club'
  const dark=broad?0x40372b:bare?0x434737:0x594637
  const light=bare?0x928669:0x937951
  // Keels at the shoulder and discrete bands over the mobile ribs.
  for(let i=0;i<16;i++){
   const z=-1.61+i*.184,r=section(z)
   const size=min(1,r.w*1.78+.12)
   for(let j=-3;j<=3;j++){
    const f=j*.298,y=r.mid+(r.y-r.mid)*Math.sqrt(1-f*f)
    const h=(.16+.053*exp(-((i-12)**2)*.49))*size*(1+.096*cos(i*4+j*1.6))
    raise(v(f*r.w*.96,y-.094*size,z+.032*(j%2)),v(f*h*.55,h,-.037),min(.136*size,.19*r.w),.125*size,dark,light,'keel')
    if(abs(j)===3&&(bare||i>6)){
     const s=j/3,k=bare&&i>=11&&i<=13?[.34,.66,.48][i-11]:.168*size
     raise(v(s*r.w*.82,r.mid+.09*size,z),v(s*(k+.12),k*.54,-k*.71),.093*size,.126*size,dark,light)
    }
   }
  }
  if(!bare)for(const sg of [-1,1]){
   const y=section(tail+.14).mid
   raise(v(sg*.091,y-.159,tail+.16),v(sg*.048,.321,.01),broad?.205:.151,broad?.296:.262,dark,light,'boss');club()
  }
 }
 return finish()
}
export function decorate({def,muzzle}){
 const {mark,family}=def
 if(family!=='horned'&&family!=='armoured')return
 const {raise,finish}=ossicles()
 if(mark==='shield'){
  // Pachyrhinosaurus carried a rugose nasal boss rather than a horn.
  raise(v(0,-.116,.187),v(0,.274,.021),.148,.125,0x453a2e,0x98724e,'boss')
  for(const s of [-1,1]){
   raise(v(.104*s,.055,-.01),v(.032*s,.127,-.011),.071,.078,0x584332,0x9d845e,'boss')
   raise(v(.255*s,.446,-.247),v(-.119*s,.195,-.046),.042,.059,0x4e3d2c,0xcfb992)
  }
 }
 for(const s of [-1,1]){
  if(family==='armoured'){
   const w=mark==='club'?.129:mark==='thorn'?.056:.113
   raise(v(.184*s,.028,-.138),v(w*s,.092,-.128),.065,.071,0x46392e,0x967c5a)
   raise(v(.177*s,-.113,-.097),v(w*s,-.051,-.086),.047,.062,0x433529,0x97795a)
  }else{
   // Lateral jugal flange just beneath the external orbit.
   raise(v(.166*s,-.151,-.049),v(.119*s,-.077,-.063),.049,.058,0x4d3525,0xa27b53)
   if(mark==='star')raise(v(.109*s,.067,-.031),v(.018*s,.095,.044),.061,.064,0x613f29,0x966347,'boss')
  }
 }
 muzzle.add(finish())
}
