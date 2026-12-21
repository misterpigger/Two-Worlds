import {breakwater,fitEyes} from './coast-groom.js'
import {variant,onVariant} from './choices.js'
import * as T from 'three'
const {sin,cos,abs,exp,PI}=Math
const clamp=x=>Math.min(1,Math.max(0,x))
const sq=x=>x*x
// Fit the wrap once in the Bloodmoor rig's bind space, sharing the original
// skeleton and character scale. Keep the linen underneath when the legs part.
export function dress(p){
 const body=p.model.getObjectByName('MH_Body_A'),pants=p.model.getObjectByName('MH_Cloth')
 if(!body||!pants)return
 const g=pants.geometry=pants.geometry.clone(),q=g.attributes.position
 const loader=new T.TextureLoader()
 function fabric(file,srgb=false){
  const tex=loader.load('./assets/tex/'+file+'.jpg')
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4
  if(srgb)tex.colorSpace=T.SRGBColorSpace
  return tex
 }
 const linen=fabric('cloth_d',true),normal=fabric('cloth_n')
 const cloth=new T.MeshStandardMaterial({color:0xe9d2b5,vertexColors:true,map:linen,normalMap:normal,normalScale:new T.Vector2(.69,.69),roughness:.91,side:T.DoubleSide})
 const uv=[],dye=[]
 for(let i=0;i<q.count;i++){
  const x=q.getX(i),y=q.getY(i),z=q.getZ(i),w=abs(x)
  const tilt=y+.023*sin(x*18+z*11)+.03*z,fold=sin(tilt*103+2.1*cos(27*x-5*z))+cos(45*tilt-8*x)
  const seam=exp(-sq((z-.012+.013*sin(y*23))/.005)),hem=clamp((.692-y)*15)
  const pinch=1-.46*seam-.45*exp(-sq((tilt-.65)/.015))
  const at=exp(-sq((y-.75)/.17)),give=.006+at*(.006+.0025*fold)+.004*seam
  const sx=x<0?-1:1
  q.setXYZ(i,x+sx*give*clamp((w-.103)*14),y+hem*(.008*sin(14*x)+.003*cos(61*x+45*z)),z+give*Math.tanh((z-.023)*38))
  const tone=(.34+.037*fold+.034*sin(124*x+z*41)-.08*hem)*pinch
  dye.push(tone,tone*.69,tone*.47)
  uv.push(1.92*(x+z*.65),y*2.7)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(dye,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.computeVertexNormals();pants.material=cloth
 const points=[],colors=[],coords=[],tri=[],ids=[],weights=[]
 const bones=body.skeleton.bones
 const find=name=>bones.findIndex(b=>b.name.endsWith(name))
 const hip=find('Hips'),spine=find('Spine'),legs=[find('RightUpLeg'),find('LeftUpLeg')]
 function point(x,y,z,col,u,v){
  points.push(x,y,z);colors.push(...col);coords.push(u,v)
  const f=clamp((.957-y)*4.6)*.87,b=clamp((y-.99)*5)
  const split=clamp(x*7+.5)
  ids.push(hip,spine,...legs);weights.push(1-f-b,b,f*(1-split),f*split)
 }
 function grid(n,m,place){
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
   const k=points.length/3
   place(i/n,j/m,i,j)
   if(i&&j)tri.push(k-m-2,k-1,k,k-m-2,k,k-m-1)
  }
 }
 // Woven sash with a doubled, knotted cord. Narrow indigo selvage.
 grid(90,16,(u,v,i,j)=>{
  const a=u*2*PI,y=1.079-.061*v+.008*sin(a+.83)+.007*sin(3*a+v)
  const r=.004*sin(v*16+1.16*sin(a*3))+.004*cos(a*16+v*7)
  const val=.76+.22*sin(19*v+sin(a*3))+.08*sin(31*a)
  const c=j===13||j===3?[.82,.65,.35]:[.16*val,.118*val,.074*val]
  point((.164+r+.013*v)*sin(a),y,.029+(.13+r+.011*v)*cos(a),c,u*5,v*.29)
 })
 for(const s of [1]){
  grid(124,6,(u,v,i,j)=>{
   const a=u*2*PI,b=v*2*PI,r=.0073*cos(b)+.006*sin(a*5+s)
   const c=.48+.137*sin(i*2.7+b*2)
   point((.181+r)*sin(a),1.041+s*.008+.008*sin(a+1)+.006*sin(3*a+s)+.0073*sin(b),.028+(.146+r)*cos(a),[c,c*.63,c*.31],u*4,v*.28)
  })
  grid(25,5,(u,v)=>{
   const a=s*.09*u+1.88+.09*sin(3*u),r=.007*cos(v*2*PI)
   point((.184+.021*u+r)*sin(a),1.049-.103*u+r,.029+(.2+r)*cos(a)+.01*sin(v*2*PI),[.54,.32,.15],u,v)
  })
 }
 // Resolve a pair of fibre cords from independent, counter-wound strands.
 for(let pair=0;pair<2;pair++)for(let strand=0;strand<2;strand++){
  grid(320,5,(u,v)=>{
   const a=2*PI*u,b=2*PI*v,t=2*PI*u*44+PI*strand
   const dy=.0025*sin(t)+.003*sin(b)+.01*sin(a-.68)+.004*cos(3*a+1.1)
   const r=.0025*cos(t)+.003*cos(b)
   const c=.22+.09*cos(t)+.045*sin(3*a)
   point((.183+r)*sin(a),1.019+pair*.014+dy,.029+(.149+r)*cos(a),[c*1.6,c*.96,c*.42],u*3,v*.3)
  })
 }
 const wrap=new T.BufferGeometry()
 for(const [id,val,n] of [['position',points,3],['color',colors,3],['uv',coords,2],['skinWeight',weights,4]])wrap.setAttribute(id,new T.Float32BufferAttribute(val,n))
 wrap.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));wrap.setIndex(tri);wrap.computeVertexNormals()
 const shell=new T.SkinnedMesh(wrap,cloth)
 shell.name='Bound linen waistband';shell.bind(body.skeleton,body.bindMatrix);shell.frustumCulled=false
 shell.castShadow=shell.receiveShadow=true;body.parent.add(shell)

 // Piece-dyed fabric. Preserve the baked fold shading, hem shadow
 // and bone weights while changing the woven bands in rest space.
 const stash=wrap.attributes.color.array.slice(),undyed=g.attributes.color.array.slice()
 function tint(k){
  const [base,trim,band,edge]=[
   [[2.62,3.54,4.36],[.74,.65,.51],[.48,.29,.16],[.88,.67,.39]],
   [[1.68,2.77,3.63],[.077,.16,.17],[.03,.095,.115],[.69,.55,.31]],
   [[2.23,.99,.43],[.66,.25,.085],[.42,.09,.024],[.94,.5,.13]],
   [[.37,1.15,2.34],[.09,.12,.17],[.089,.07,.07],[.67,.44,.25]]
  ][k]
  const c=g.attributes.color,b=wrap.attributes.color
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
   const wave=.012*sin(30*x+z*13)+.005*cos(21*z+5*x)
   const hem=y+wave-.653
   const warp=Math.abs(((x+2)*7.4)%1-.5)
   const stripe=hem+.082*warp
   let use=base
   if(k===1){
    if(hem<.037||hem>.074&&hem<.091)use=trim
    if(hem>.036&&hem<.07)use=[3.78,2.96,1.26]
   }
   if(k===2){
    if(hem<.05||hem>.125&&hem<.144)use=trim
    if(.056<hem&&hem<.073)use=[3.5,3.92,2.68]
   }
   if(k===3){
    if(stripe<.064||stripe>.14&&stripe<.168)use=trim
    if(stripe>.071&&stripe<.112)use=[3.88,4.55,5.56]
    if(stripe>.114&&stripe<.131)use=[2.5,.84,.42]
   }
   c.setXYZ(i,undyed[3*i]*use[0],undyed[3*i+1]*use[1],undyed[3*i+2]*use[2])
  }
  for(let i=0;i<91*17;i++){
   const j=i%17,warp=Math.abs(Math.floor(i/17)%6-3)
   const rib=j===2||j===14||k===1&&j===6||k===2&&j>6&&j<10||k===3&&Math.abs(j-5-warp*2)<=1
   const use=rib?edge:band,val=.53+.42*stash[3*i]+.13*sin(j*2.7+.23*i)
   b.setXYZ(i,use[0]*val,use[1]*val,use[2]*val)
  }
  c.needsUpdate=b.needsUpdate=true
 }
 // Control specular width at the root and lift a handful of loose locks.
 function groom(o){
  if(!o.isSkinnedMesh||o.userData.coastGroomed)return
  if(o.name==='MH_Eyes_A'){
   o.userData.coastGroomed=true;fitEyes(o);return
  }
  if(o.name==='MH_Part_hair'||o.name==='MH_Part_hair_soft'){
   o.userData.coastGroomed=true;breakwater(o);return
  }
  if(o.name.endsWith('_soft')){
   const hard=body.parent.children.find(part=>part.name===o.name.slice(0,-5))
   if(hard?.userData.coastGroomed)o.geometry=hard.geometry
   return
  }
  // Keep the proxies fully seated on the sculpted orbital arch and chin.
  if(o.name.startsWith('MH_Part_brow')){
   o.userData.coastGroomed=true
   o.geometry=o.geometry.clone()
   const q=o.geometry.attributes.position
   for(let i=0;i<q.count;i++){
    const a=abs(q.getX(i)),y=q.getY(i)
    const brow=.004*exp(-sq((a-.027)/.027)-sq((y-1.673)/.014))
    const arch=.0032*exp(-sq((a-.036)/.017))-.0019*clamp((a-.044)*110)
    q.setY(i,y+arch+(q.getX(i)>0?.0006:-.0006))
    q.setZ(i,q.getZ(i)+.0018+brow)
   }
   return
  }
  if(!o.name.startsWith('MH_Part_beard')||o.name.includes('cap'))return
  o.userData.coastGroomed=true
  if(o.material.isMeshPhysicalMaterial){
   o.material.sheenRoughness=.67;o.material.sheen=.06
   o.material.specularIntensity=.12;o.material.color.multiplyScalar(.81)
  }
  const geo=o.geometry=o.geometry.clone()
  const q=geo.attributes.position
  for(let i=0;i<q.count;i++){
   const x=q.getX(i),y=q.getY(i),z=q.getZ(i)
   const flow=sin(257*x+164*z+58*y)+.52*cos(374*x-244*z+42*y)
   const drape=clamp((1.598-y)*18)
   const cut=exp(-sq((y-1.602)/.018)-sq(x/.033))
   q.setXYZ(i,x+.0017*flow*drape,y-drape*(.009+.002*flow),z+.003*drape*flow+.0018*exp(-sq((y-1.594)/.023))-.0026*cut)
  }
 }
 for(const o of body.parent.children)groom(o)
 body.parent.shoreGroom=groom
 tint(variant('wrap'));onVariant('wrap',tint)
}
