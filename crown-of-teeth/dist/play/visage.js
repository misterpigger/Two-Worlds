import * as T from 'three'
import {mesh,v,cl} from './island.js'
const {cos,sin,PI,abs,max,min,exp}=Math
const paint=c=>new T.Color(c)
const ga=(x,q)=>exp(-((x/q)**2))
const ease=x=>cl(x)**2*(3-2*cl(x))
// Orbit size, naris location / radii, orbital pigment and gape profile.
const form={
 quill:[.032,.391,-.046,.026,.008,0xb97838,0x966742,0x413029,[[-.13,-.086,.126],[.01,-.091,.134],[.105,-.113,.09],[.18,-.117,.076],[.255,-.114,.067],[.30,-.105,.061],[.346,-.104,.061],[.392,-.115,.063],[.431,-.123,.059],[.46,-.128,.041]]],
 mane:[.032,.38,-.022,.031,.011,0xb06c37,0x835338,0x33231e,[[-.13,-.081,.142],[.024,-.095,.148],[.121,-.116,.104],[.178,-.127,.084],[.251,-.139,.081],[.30,-.134,.08],[.342,-.125,.079],[.395,-.131,.082],[.43,-.137,.073],[.468,-.145,.052]]],
 plume:[.044,.29,-.063,.028,.007,0x905837,0xbd9866,0x4a3728],
 wing:[.046,.21,-.017,.026,.012,0xc3894e,0xc66032,0x422523],
 scythe:[.034,.32,-.043,.031,.009,0x9e734a,0x9d7151,0x493326],
}
const res=await fetch(new URL('./visage/skulls.bin',import.meta.url))
if(!res.ok)throw Error('Missing cranial library')
const zipped=await res.arrayBuffer(),bytes=new Uint8Array(zipped)
const data=bytes[0]===31?await new Response(new Blob([zipped]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():zipped
const records=new Map()
let at=0
for(const mark of Object.keys(form))for(const part of ['skull','jaw']){
 const [count,size]=new Uint32Array(data,at,2)
 records.set(mark+part,{count,packed:new Int16Array(data,at+8,count*8),indices:new Uint16Array(data,at+8+count*16,size)})
 at+=8+count*16+size*2
}
const relief=new T.TextureLoader().load(new URL('./visage/surface.webp',import.meta.url).href)
relief.wrapS=relief.wrapT=T.RepeatWrapping
relief.anisotropy=2
const epithelium=new T.MeshStandardMaterial({vertexColors:true,bumpMap:relief,bumpScale:.0033,roughness:.72,side:T.DoubleSide})
epithelium.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec3 cells=texture2D(bumpMap,vBumpMapUv).rgb;
  vec3 grain=texture2D(bumpMap,1.94*vBumpMapUv.yx+vec2(.182,.471)).rgb;
  float reliefColor=.72*cells.g+.28*grain.g;
  diffuseColor.rgb*=max(.26,.052+.74*reliefColor+.91*cells.r+.28*grain.r);
  diffuseColor.rgb+=vec3(.085,.062,.025)*smoothstep(.63,.76,cells.b)*cells.r;
 `).replace('#include <roughnessmap_fragment>',`
  #include <roughnessmap_fragment>
  roughnessFactor=clamp(.875-.345*reliefColor-.135*grain.r,.34,.84);
 `)
}
export function facialPart({mark},part){
 const rec=records.get(mark+part)
 if(!rec)return null
 const {count,packed,indices}=rec,g=new T.BufferGeometry()
 let offset=0
 for(const [key,n,scale] of [['position',3,1/32767],['uv',2,5.75/16384],['color',3,1/24576]]){
  const values=new Float32Array(count*n)
  for(let i=0;i<count;i++)for(let j=0;j<n;j++)values[n*i+j]=packed[i*8+offset+j]*scale
  g.setAttribute(key,new T.BufferAttribute(values,n));offset+=n
 }
 g.setIndex(new T.BufferAttribute(indices,1))
 g.computeVertexNormals()
 return g
}
// At load time, fit the margins of the nostril and both lids to the exact
// triangulated surface. Radial changes in skull width remain continuous.
function field(g){
 const index=g.index.array,p=g.attributes.position.array
 const bins=new Map(),cell=x=>Math.floor(60*x)
 for(let i=0;i<index.length;i+=3){
  const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
  if(max(p[a],p[b],p[c])<0)continue
  const y=p[a+1],z=p[a+2],Y=p[b+1],Z=p[b+2],l=p[c+1],r=p[c+2]
  for(let m=cell(min(y,Y,l));m<=cell(max(y,Y,l));m++)for(let n=cell(min(z,Z,r));n<=cell(max(z,Z,r));n++){
   const k=m*128+n
   if(!bins.has(k))bins.set(k,[])
   bins.get(k).push(i)
  }
 }
 return (y,z,col)=>{
  let w=0
  for(const i of bins.get(cell(y)*128+cell(z))||[]){
   const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
   const y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2]
   const det=y1*z2-z1*y2
   if(abs(det)<1e-10)continue
   const u=((y-p[a+1])*z2-(z-p[a+2])*y2)/det
   const v=((z-p[a+2])*y1-(y-p[a+1])*z1)/det
   if(u>=0&&v>=0&&u+v<=1){
    const R=p[a]*(1-u-v)+p[b]*u+p[c]*v
    if(R>w){
     w=R
     if(col){
      const pigment=g.attributes.color.array
      const val=k=>pigment[a+k]*(1-u-v)+pigment[b+k]*u+pigment[c+k]*v
      col.setRGB(val(0),val(1),val(2))
     }
    }
   }
  }
  return w
 }
}
function patch(){
 const pos=[],rgb=[],uv=[],ix=[],shut=[]
 function grid(n,k,f){
  for(let i=0;i<=n;i++)for(let j=0;j<=k;j++){
   const h=pos.length/3,[x,y,z,c,P]=f(i/n,2*PI*j/k)
   pos.push(x,y,z);rgb.push(c.r,c.g,c.b);uv.push((z+.23*abs(x))*5.75,(y+.15*abs(x))*5.75)
   if(P){
    if(!shut.length&&h>0)shut.push(...pos.slice(0,-3))
    shut.push(...P)
   }
   if(i&&j)ix.push(h-k-2,h-1,h,h-k-2,h,h-k-1)
  }
 }
 function emit(parent,mat){
  const g=new T.BufferGeometry()
  for(const [key,arr,n] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,n))
  g.setIndex(ix);g.computeVertexNormals()
  if(shut.length)g.morphAttributes.position=[new T.Float32BufferAttribute(shut,3)]
  return mesh(parent,g,mat)
 }
 return {grid,emit}
}
const vitreous=new T.MeshStandardMaterial({vertexColors:true,roughness:.24,side:T.DoubleSide})
const wet=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,side:T.DoubleSide})
const geometry=new Map()
export function sockets(muzzle,{mark}){
 const params=form[mark]
 if(!params)return null
 const [r,nz,ny,na,nb,pupil,scale,socket,rows]=params
 const jaw=muzzle.parent.children[0]
 jaw.children[0].material=muzzle.children[0].material=epithelium
 const [gold,brown,black,ring,ink,pale]=[pupil,scale,0x070608,socket,0x150f0a,0xb39067].map(paint)
 const hunter=!!rows
 let parts=geometry.get(mark)
 if(!parts){
  const width=field(muzzle.children[0].geometry)
  const globes=patch(),lids=patch(),wax=patch()
  const orbit=width(0,0),eyeX=orbit+r*.515
  const aperture=mark==='plume'?.85:mark==='wing'?.89:.75
  const inset=hunter?.28:.123
  const surface=(y,z)=>eyeX-inset*z-.32*(y*y+z*z)/r
  for(const side of [-1,1]){
   globes.grid(16,36,(v,t)=>{
    const y=v*r*sin(t),z=v*r*cos(t)
    const pigment=.68+.16*sin(23*t+4*v)+.19*cos(11*t+sin(28*t)+v*7)+.09*sin(46*t+6*v)
    const band=v<(hunter?.48:.6)?black.clone():gold.clone().multiplyScalar(pigment*(.93-.54*sin(t))).lerp(ring,ease((v-.7)*5))
    const sky=ga(v*sin(t)-.44,.18)*ga(v*cos(t)+.18,.43)*.35
    const light=ga(v*cos(t)-.184,.115)*ga(v*sin(t)-.372,.121)
    const c=band.lerp(paint(0xa6c8d3),sky).lerp(paint(0xfaf5e2),light)
    return [side*surface(y,z),y,z,c]
   })
   lids.grid(11,48,(v,t)=>{
    const edgeTone=ring.clone(),cp=cos(t),sp=sin(t),u=1+.79*v
    const z=r*u*cp,y=r*(sp*u*(aperture+.162*v)-.102*cp+.043),base=width(y,z,edgeTone)
    const alpha=ease((v-.04)/.73)
    const rim=r*(.06+.081*sin(v*13)*ga(v-.27,.24)+.105*sp+.04*cos(17*t)*ga(v-.48,.26))
    const nominal=(surface(y,z)+.119*r)*(1-alpha)+base*alpha+rim*alpha*(1-ease((v-.37)*1.74))-.105*r*ease((v-.70)*3.4)
    const x=max(nominal,base+r*(.081*(1-v)+.039*(1-ease((v-.51)*2.1))-.091*ease((v-.74)*4.3)))
    const c=ink.clone().lerp(brown,ease(v*3.71)).lerp(ring,ease((v-.22)*1.66))
    c.lerp(pale,.26*max(0,sp)*ga(v-.24,.114)).multiplyScalar(.92+.17*sin(15*t+3*v)+.16*cos(31*t+7*v)-.31*ga(v-.425,.067))
    c.lerp(edgeTone,ease((v-.44)*2.73))
    const line=r*(-.102*cp+.043-.068*sp*sp)
    const edge=(1-v)**1.89
    const shutY=y+(line-y)*edge
    const shutX=x+(surface(shutY,z)-surface(y,z))*edge
    return [side*x,y,z,c,[side*shutX,shutY,z]]
   })
   wax.grid(8,28,(u,t)=>{
    const dz=cos(t)*na*u*1.52,dy=sin(t)*nb*u*1.37-.24*dz
    const z=nz+dz,y=ny+dy
    const w=width(y,z)
    const x=w+.001+.0052*ga(u-.736,.135)-.0026*ease((u-.8)*5)
    const c=black.clone().lerp(brown,.87*ease((u-.38)*3.15)).lerp(ring,ease((u-.735)*3.4))
    c.multiplyScalar(.71+.34*sin(t)+.34*ga(u-.74,.11))
    return [side*x,y,z,c]
   })
  }
  parts=[globes.emit(muzzle,vitreous),lids.emit(muzzle,epithelium),wax.emit(muzzle,epithelium)]
  if(rows)parts.push(...dentition(muzzle,jaw,rows,mark))
  if(mark==='wing')parts.push(premaxilla(muzzle))
  geometry.set(mark,parts.map(m=>[m.geometry,m.material,m.parent===jaw]))
 }else parts=parts.map(([g,m,lower])=>mesh(lower?jaw:muzzle,g,m))
 const [eye,lid]=parts
 eye.userData.shut=f=>{
  lid.morphTargetInfluences[0]=cl(f)
  if(rows)parts[3].morphTargetInfluences[0]=cl(jaw.rotation.x/.62)
  else{
   // Swing a short avian bill around the quadrate behind the orbit.
   const theta=jaw.rotation.x,d=mark==='plume'?.08:mark==='wing'?.084:.11
   jaw.position.y=-d*jaw.scale.y*(1-cos(theta))-.094*jaw.scale.z*sin(theta)
   jaw.position.z=-.094*jaw.scale.z*(1-cos(theta))+d*jaw.scale.y*sin(theta)
  }
 }
 return eye
}
function dentition(muzzle,jaw,rows,mark){
 const gum=paint(0x522725),dentine=paint(0xdac398),teeth=[]
 const crest=mark==='mane'
 for(const lower of [false,true]){
  const m=patch(),l=lower?1:-1
  const shape=z=>{
   let j=0;while(j<rows.length-2&&rows[j+1][0]<z)j++
   const a=rows[j],b=rows[j+1],f=cl((z-a[0])/(b[0]-a[0]))
   return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]
  }
  for(const s of [-1,1]){
   m.grid(29,8,(u,t)=>{
    const z=-.08+.526*u,[y,w]=shape(z)
    const x=w*(lower?.50:.791)+.009*cos(t)
    return [s*x,y+.011*sin(t)-l*.007,z,gum.clone().multiplyScalar(.76+.33*cos(74*u+2*t))]
   })
   const n=lower?13:14
   for(let j=0;j<n;j++){
    const u=(j+(lower?.5:0))/(n-1+(lower?1:0))
    const z=.032+.404*u,[y,w]=shape(z)
    const h=(crest?.039:.03)*(.74+.34*sin(PI*u)+.13*cos(3.71*j))*(lower?.78:1)
    m.grid(6,7,(v,t)=>{
     const q=(1-v)**.76,r=(crest?.012:.0094)*(q+.043)*(lower?.76:1)
     const x=w*(lower?.49:.792)+r*.67*cos(t)
     const c=paint(0x9b7752).lerp(dentine,ease(v*2.35)).lerp(gum,1-ease(v*4))
     c.multiplyScalar(.865+.112*cos(4*t)+.06*sin(j*4.63))
     return [s*x,y+l*((lower?-.006:-.009)+(h+(lower?.014:.009))*v),z+r*sin(t)+.003*v-.015*v*v,c]
    })
   }
  }
  if(lower)m.grid(20,14,(u,t)=>{
   const z=-.125+.513*u,[y,w]=shape(z)
   const d=w*.47*(1-u**6)
   return [d*cos(t),y+.002+.026*sin(t)-.003*ga(cos(t),.27),z,gum.clone().lerp(paint(0xb7675c),u*.74+.1*sin(u*61+t))]
  })
  if(!lower){
   // A narrow rictal fold joins the back of the jaws at full gape.
   for(const side of [-1,1])m.grid(13,16,(u,t)=>{
    const z=-.106+.153*u,[y,w]=shape(z)
    const v=(1-cos(t))*.5
    const x=side*w*(.56+.16*v-.12*sin(PI*v)+.032*sin(t))
    const yy=y+.015-.032*v
    const q=.62*v
    const snout=muzzle.scale.z/muzzle.scale.y
    const zy=(yy+.14)*cos(q)-(z+.104)*snout*sin(q)-.14
    const zz=(z+.104)*cos(q)+(yy+.14)/snout*sin(q)-.104
    const c=gum.clone().lerp(paint(0xa26257),.65*u+.18*sin(5*t+u*37))
    return [x,yy,z,c,[x,zy,zz]]
   })
  }
  teeth.push(m.emit(lower?jaw:muzzle,wet))
 }
 return teeth
}

// Small anterior teeth only, on the upper beak of Caudipteryx.
function premaxilla(muzzle){
 const enamel=patch()
 for(const s of [-1,1])for(let i=0;i<4;i++){
  const z=.255+.024*i,y=-.082-.008*i*.48,w=.044-i*.0046
  enamel.grid(5,7,(v,t)=>{
   const q=.008*(1.02-v)**.77
   return [s*(w+q*.72*cos(t)),y-.021*v,z+q*sin(t)-.005*v*v,paint(0xceae86).multiplyScalar(.51+.25*v+.123*cos(t+.43))]
  })
 }
 return enamel.emit(muzzle,wet)
}
