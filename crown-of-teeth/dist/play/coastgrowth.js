import * as T from 'three'
import {districts,road,mines} from './frontier.js'
const {cos,sin,pow,hypot,abs,min,max}=Math
// Peltate leaves. The stalk ends under the blade. Arch, axial twist,
// asymmetric basal lobes and droop are built into the mesh.
function elephantEar(weak,wind,time) {
 const positions=[],indices=[],uv=[],colors=[],tint=new T.Color()
 let seed=488
 function roll(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 function add(x,y,z,u,v,val){
  positions.push(x,y,z);uv.push(u,v);colors.push(val*tint.r,val*tint.g,val*tint.b)
  return positions.length/3-1
 }
 for(let i=0;i<7;i++){
  const a=i*2.4+.25*roll(),dx=cos(a),dz=sin(a),h=.41+.088*i+.17*roll(),r=.38-.036*i+.13*roll()
  const x=r*dx,z=r*dz,size=.43+.19*roll(),sx=.72+.27*roll(),rollAxis=.68*(roll()-.5)
  const pitch=-.8+.15*i+.4*roll()
  tint.setHex(0x758749)
  for(let j=0;j<=3;j++){
   const t=j/3
   for(let k=0;k<4;k++){
    const f=k*1.571,b=(.014-.007*t)
    const n=add(x*t*t+b*cos(f),h*t-.016*(1-t),z*t*t+b*sin(f),-1,t,.18+.78*t)
    if(j){
     const n1=(k===3?n-3:n+1)
     indices.push(n,n1,n1-4,n,n1-4,n-4)
    }
   }
  }
  tint.setHex([0x6a893c,0x35633e,0x728a3f,0x426634,0x638d37,0x447f40,0x99ac49][i])
  const cols=weak?4:6,rows=weak?7:11
  for(let j=0;j<=rows;j++){
   const t=j/rows
   for(let k=0;k<=cols;k++){
    const u=2*k/cols-1,f=abs(u),q=t-.21
    const lobe=.18*sin(f*2.6)*(1-t)**5
    const mid=q+.17*(1-t)**6-lobe
    const w=size*(.032+pow(sin(Math.PI*t),.58)*(.59-.24*t))*sx
    const d=size*mid*cos(pitch),v=w*u
    const n=add(x+dx*d-dz*v,h+size*(mid*sin(pitch)+.17*sin(3.82*q)-.25*t**5-.14*f**2+.031*sin(19*t+i)*f)+rollAxis*v,z+dz*d+dx*v,.5+.5*u,t,.58+.35*(1-f)+.14*sin(j*2.8+a)+.21*t)
    if(j&&k)indices.push(n,n-1,n-1-cols-1,n,n-1-cols-1,n-cols-1)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [name,pts,width] of [['position',positions,3],['uv',uv,2],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(pts,width))
 g.setIndex(indices);g.computeVertexNormals()
 const m=new T.MeshStandardMaterial({roughness:.65,side:T.DoubleSide,vertexColors:true})
 m.userData.plant=true
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{coastWind:wind,coastTime:time})
  s.vertexShader='uniform float coastWind,coastTime;varying vec2 lamina;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   lamina=uv;
   vec2 patchP=instanceMatrix[3].xz;
   float f=coastTime*1.9+.43*patchP.x+.35*patchP.y;
   transformed.x+=.7*position.y*position.y*coastWind*sin(f);
   if(uv.x>=0.) transformed.y+=uv.y*.27*coastWind*sin(f*1.8+position.x*5.);
  `)
  s.fragmentShader='varying vec2 lamina;\n'+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    if(lamina.x>=0.){
     float d=abs(lamina.x-.5),t=lamina.y;
     float area=1.-smoothstep(3.,10.,length(vViewPosition));
     float branching=t*12.-d*(3.+1.2*sin(3.14*t))+d*d*.74;
     float veins=1.-smoothstep(.005,.084,abs(fract(branching)-.5));
     float fiber=1.-smoothstep(.003,.013,d);
     diffuseColor.rgb*=1.+area*(.49*fiber+.39*veins+.081*cos(branching*6.28)-.054*sin(t*92.+d*12.));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.117,.04),.5*smoothstep(.467,.5,d+.02*sin(31.*t)));
    }
    if(length(vViewPosition)<.73 && fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>smoothstep(.29,.73,length(vViewPosition)))discard;
   `)
   .replace('#include <opaque_fragment>',`
    #if NUM_DIR_LIGHTS > 0
     outgoingLight+=directionalLights[0].color*diffuseColor.rgb*.14*max(0.,dot(-normal,directionalLights[0].direction));
    #endif
    #include <opaque_fragment>`)
 }
 return {g,m}
}
export function rainshed({trees,solids,items,terrain,bedHeight,fixed,stain,understory,rock,crag,weak,bushes,banana,cycads,spiky,track,reserve,river,time,wind}) {
 // Separate deterministic cosmetic stream leaves world generation untouched.
 let seed=924626
 const roll=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
 const ear=elephantEar(weak,wind,time)
 const forage=items.filter(o=>!o.stump&&o.kind!=='palm')
 const clear=(x,z)=>reserve(x,z)||track(x,z)<1.9||x< -50&&(road(x,z)<1.7||districts.some(s=>hypot(s.x-x,s.z-z)<4.4)||mines.some(([u,v])=>hypot(x-u,z-v)<2.1))
 const safe=(x,z,d)=>!forage.some(o=>abs(o.x-x)<d&&abs(o.z-z)<d)
 // Low scoria and toe fragments accumulate on the lee side of a rock.
 for(const b of solids){
  if(!b.rock||b.r<.52||b.x< -111||abs(b.z)>34)continue
  const side=roll()*6.28
  for(let j=0;j<(weak?9:14);j++){
   const a=side+2.1*roll(),d=b.r*(1.22+.39*roll())+.48*roll()
   const x=b.x+d*cos(a),z=b.z+d*sin(a),h=terrain(x,z)
   if(h<.12||clear(x,z)||!safe(x,z,.58))continue
   const size=(j<3?.28+.41*roll():.058+.23*roll())*min(b.r,1.3)
   const y=size*(.45+.34*roll())
   const base=size<.3?h:bedHeight(x,z)
   fixed(crag,rock,x,base-.46*y,z,size,y,.8*size,a,false)
   stain(x,z,size*1.5)
  }
 }
 // Sheltered pockets collect broadleaf plants. Leave bare lanes, crafting
 // sites, mineral seams and individual gatherable plants fully accessible.
 function pocket(x,z,r,dry=false){
  if(x>2.6||abs(z)>33||clear(x,z))return
  const h=terrain(x,z)
  if(h<.16)return
  const wet=!dry&&(x< -54?z>7:h<2.8||z>10)
  const damp=wet&&(h<1.53||abs(x-river(z))<6||z>11)
  const heft=(.66+.39*roll())*(damp?1.61:1.04)
  if(safe(x,z,.85)&&hypot(x,z+7)>3.4){
   const f=roll()
   if(damp&&f<.51)fixed(ear.g,ear.m,x,h-.039,z,heft,heft,heft,roll()*6,false)
   else if(wet)fixed(f<.78?banana:cycads,bushes,x,h-.041,z,heft,heft,heft,roll()*6,false)
   else fixed(spiky,bushes,x,h-.037,z,heft,heft,heft,roll()*6,false)
  }
  for(let k=0;k<(weak?6:8);k++){
   const a=2.4*k,rise=roll()*r,u=x+rise*sin(a),v=z+rise*cos(a),base=terrain(u,v)
   if(base<.14||!safe(u,v,.47)||clear(u,v))continue
   const scale=(.57+roll()*.72)*(1.3-.67*rise/r)
   if(wet&&k<4)fixed(understory.brake,understory.fern,u,base-.036,v,scale,scale,scale,a,false)
   else fixed(understory.grassShape,understory.grass,u,base-.047,v,scale*1.33,scale*.86,scale*1.33,a,false)
  }
 }
 // Alternating thickets along the freshwater line and back of the dune.
 // Root every group at its own elevation. Leave the fords and path open.
 for(let i=0;i<127;i++){
  const z=-18+i*.342,side=i%3===0?1:-1
  const x=river(z)+side*(2.5+roll()*2.9)
  if(abs(z-11.7)<2.9||abs(z+11.7)<2.9||sin(z*.49)<-.72)continue
  pocket(x,z,1.43)
 }
 for(const t of trees){
  if(t.kind!=='palm'||t.x< -109||t.x>2)continue
  for(let i=0;i<(t.x> -15?3:2);i++){
   const a=roll()*6.28,r=.57+1.5*roll()
   pocket(t.x+r*cos(a),t.z+r*sin(a),1.54)
  }
 }
 for(let i=0;i<425;i++){
  const x=1-110*roll(),z=64*roll()-32
  if(sin(x*.83+.46*z)+cos(z*.71+.31*x)<-.54)continue
  pocket(x,z,2.1,z< -13&&x< -53)
 }
}
