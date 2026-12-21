import * as T from 'three'
import {divide,trail,zone,lake} from './divide.js'
const {cos,sin,abs,min,max,sqrt,floor,imul}=Math
function stream(seed){
 return ()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Four alpha masks. Lower detail trees use whole crowns made with the
// same sprays as the individual, drooping boughs in the close model.
function atlas(){
 const out=document.createElement('canvas'),s=512
 out.width=out.height=s*2
 const g=out.getContext('2d'),roll=stream(97112)
 const tone=v=>'rgb('+v+','+v+','+v+')'
 function line(x,y,u,v,r,c){
  g.beginPath();g.moveTo(x,y);g.lineTo(u,v)
  g.lineWidth=r;g.strokeStyle=tone(c);g.stroke()
 }
 function tuft(x,y,r,f,shade){
  g.fillStyle=tone(shade)
  g.beginPath();g.ellipse(x,y,r,.44*r,f,0,6.284);g.fill()
 }
 // Needle fans on a sinuous rachis.
 for(let j=0;j<93;j++){
  const t=j/93,y=480-448*t,x=255+9*sin(t*9)
  line(x,y+7,x,y-2,2+9*(1-t),130)
  for(const sign of [-1,1]){
   const w=(.27+.73*sin(t*3.1))*(78+roll()*126)
   const dy=(-.08-.32*roll())*w
   line(x,y,x+sign*w,y+dy,1.3+3*roll(),140)
   const value=124+86*roll()
   for(let i=0;i<30;i++){
    const u=i/29,p=x+sign*u*w,q=y+u*dy
    const a=sign*(i%2?.46:-1.17)
    const b=(8+roll()*22)*(1-.3*u)
    line(p,q,p+sign*b*cos(a),q+b*sin(a),1.25+3.1*roll(),min(255,value+37*u+roll()*19))
   }
  }
 }
 // Clustered leaves, lit along their upper edges.
 g.save();g.translate(s,0)
 for(let j=0;j<75;j++){
  const f=j*2.399,r=190*sqrt(roll()),x=256+r*cos(f),y=242+r*sin(f)
  line(256,473,x,y,4,126)
  const tone=100+roll()*88
  for(let i=0;i<44;i++){
   const a=roll()*6.28,d=roll()*50
   tuft(x+d*cos(a),y+d*sin(a),5+roll()*15,roll()*3.14,min(255,tone+roll()*65-17*sin(a)))
  }
 }
 g.restore()
 // Fine silhouettes for distant stands. Leave gaps low on the trunk.
 g.save();g.translate(0,s)
 line(254,502,259,34,11,105)
 for(let i=0;i<46;i++){
  const t=i/46,h=393-366*t
  for(const sign of [-1,1]){
   const r=(.89+roll()*.24)*193*(1-t*.85)
   const y=h+26*roll()
   line(252,y,252+sign*r,y+21,4,90)
   for(let j=0;j<52;j++){
    const u=roll(),x=252+u*r*sign,d=y+u*18
    tuft(x,d+roll()*18-14,6+roll()*19,sign*(.42+.4*roll()),94+roll()*74+u*44+t*43)
   }
  }
 }
 g.translate(s,0)
 line(257,501,244,105,14,140)
 for(let i=0;i<57;i++){
  const a=i*2.399,r=175*sqrt(roll()),x=251+cos(a)*r,y=170+sin(a)*r*.69
  line(252,334,x,y,6,127)
  const value=113+roll()*53+32*(1-y/325)
  for(let j=0;j<105;j++){
   const u=roll()*6.28,d=roll()*49
   tuft(x+cos(u)*d,y+sin(u)*d*.67,3+12*roll(),u,value+42*roll()-24*sin(u))
  }
 }
 g.restore()
 g.fillStyle='#fff';g.fillRect(0,0,16,16)
 const tex=new T.CanvasTexture(out)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=2
 return tex
}

function botanical(){
 const pos=[],rgb=[],uv=[],norm=[],ix=[],grain=[]
 function point(x,y,z,nx,ny,nz,c,u=.008,v=.992,theta=-1){
  grain.push(theta,y)
  pos.push(x,y,z);norm.push(nx,ny,nz);uv.push(u,v)
  if(Array.isArray(c))rgb.push(...c)
  else rgb.push(c,c,c)
  return pos.length/3-1
 }
 function strip(j){ix.push(j-3,j-2,j,j-3,j,j-1)}
 function twig(x0,y0,z0,x1,y1,z1,w,b,n=5){
  for(let i=0;i<=n;i++){
   const t=i*6.283/n,x=cos(t),z=sin(t),l=.54+.31*sin(i*8)**2
   point(x0+x*w,y0,z0+z*w,x,.02,z,[.112*l,.065*l,.04*l],.008,.992,i/n)
   const j=point(x1+x*b,y1,z1+z*b,x,.1,z,[.166*l,.097*l,.055*l],.008,.992,i/n)
   if(i)strip(j)
  }
 }
 // x,y,z = base midpoint. (dx,dy,dz) follows the shoot and the
 // transverse half-width vector twists between successive shoots.
 function spray(tile,x,y,z,dx,dy,dz,wx,wy,wz,light){
  for(let i=0;i<2;i++)for(let d=-1;d<=1;d+=2){
   const u=(tile%2)*.5+(d<0?.016:.484),v=(tile<2?.5:0)+(i?.485:.015)
   const px=x+dx*i+wx*d,py=y+dy*i+wy*d,pz=z+dz*i+wz*d
   const c=light*(i?1.03:.28)
   const n=point(px,py,pz,px,tile>1?10:1.7+py*3,pz,c,u,v)
   if(i&&d===1)strip(n)
  }
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [name,arr,size] of [['position',pos,3],['normal',norm,3],['color',rgb,3],['uv',uv,2],['grain',grain,2]]){
   g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
  }
  g.setIndex(ix)
  return g
 }
 return {twig,spray,finish}
}

function tree(broad,detail){
 const {twig,spray,finish}=botanical(),roll=stream(broad?135:57)
 if(!detail){
  // Three planes and a sloped top keep the crowns full on a steep dive.
  for(let i=0;i<3;i++){
   const a=i*2.094
   spray(broad?3:2,0,-.045,0,0,1.065,0,1.098*cos(a),0,1.098*sin(a),1.32)
  }
  spray(1,0,broad?.61:.51,-.82,0,.18,1.64,.85,0,0,1.4)
  // Drooping skirts break up the continuous edge of the distant firs.
  if(!broad)for(let k=0;k<4;k++){
   const a=k*2.399,r=1.09-.12*k
   spray(0,0,.45+.09*k,0,r*cos(a),-.14,r*sin(a),-.53*sin(a),.12,.53*cos(a),.97)
  }
  return finish()
 }
 const near=detail===2
 twig(0,-.145,0,0,broad?.85:.99,0,near?.089:.073,.012,near?10:4)
 if(near){
  for(let j=0;j<7;j++){
   const a=2.399*j
   twig(.143*cos(a),-.051,.143*sin(a),0,.117,0,.057,.063,5)
  }
 }
 if(!broad){
  const n=near?78:35
  for(let i=0;i<n;i++){
   const t=i/n,h=.272+.702*t,a=i*2.399+roll()*.28
   const f=cos(a),g=sin(a)
   const r=(1-.92*t)*(.72+roll()*.43),w=(near?.49:.71)*r+.056
   const droop=(.058-.148*t+.053*roll())*r
   const x=r*f,z=r*g,l=.86+.44*t+.23*roll()
   if(near&&i<42)twig(0,h,0,x*.83,h-droop*.82,z*.83,.015,.006,3)
   spray(0,0,h,0,x,-droop,z,-g*w,.045*w*sin(a*8),f*w,l)
   if(near||i%2===0)spray(0,0,h-.013,0,x,-droop+.026,z,-g*w*.23,.151*w,f*w*.23,l)
   if(near)spray(0,x*.32,h-droop*.33,z*.32,x*.73,-droop*.72-.013,z*.73,-g*w*.59,.086*w,f*w*.59,l)
  }
  spray(0,0,.878,0,0,.126,0,.16,0,0,1.28)
  spray(0,0,.871,0,0,.136,0,0,0,.16,1.43)
 }else{
  const n=near?35:13
  for(let j=0;j<n;j++){
   const t=j/n,a=j*2.399,f=cos(a),g=sin(a)
   const r=(.79-.32*t)*(.76+.32*roll()),h=.496+.38*t
   const x=r*f,z=r*g,w=.34+.18*roll(),l=.76+.62*t+.2*roll()
   if(near||j%2===0)twig(0,h-.247,0,x,h,z,.044,.014,near?5:3)
   spray(1,x-.31*f,h-.113,z-.31*g,.68*f,.2,.68*g,-g*w,.07*sin(8*a),f*w,l)
   spray(1,x,h-.14,z,0,.284,0,-g*w,.04*sin(8*a),f*w,l)
   if(near)spray(1,x,h-.16,z,0,.29,0,f*w,.072,g*w,l)
  }
  spray(1,0,.659,0,0,.355,0,.52,0,0,1.25)
  spray(1,0,.659,0,0,.34,0,0,0,.52,1.29)
 }
 return finish()
}

function material(map,time,bark){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,alphaTest:.32})
 m.onBeforeCompile=s=>{
  s.uniforms.swayTime=time
  s.uniforms.trunkBark={value:bark??null}
  s.vertexShader='attribute vec2 grain; varying vec2 treeUV; uniform float swayTime;\n'+s.vertexShader
   .replace('#include <color_vertex>','#include <color_vertex>\ntreeUV=grain*vec2(1.,.485*instanceMatrix[1].y); if(grain.x>=0.) vColor.xyz=color.xyz;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    float phase=swayTime+instanceMatrix[3].x*.24+instanceMatrix[3].z*.18;
    transformed.x+=.027*position.y*position.y*(sin(phase)+.42*sin(phase*1.71+position.z*2.));
   `)
  // A bough has one outward-facing normal field on both sides.
  s.fragmentShader='varying vec2 treeUV; uniform sampler2D trunkBark;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',
    T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
   .replace('#include <map_fragment>',`#include <map_fragment>
    diffuseColor.rgb*=1./max(.47,diffuseColor.a);
    if(treeUV.x>=0.)diffuseColor.rgb*=.49+5.1*texture2D(trunkBark,treeUV).r;
   `)
 }
 return m
}

function batch(world,g,m,limit,cast){
 const o=new T.InstancedMesh(g,m,limit)
 o.instanceMatrix.setUsage(T.DynamicDrawUsage)
 o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
 o.castShadow=cast;o.receiveShadow=cast;o.frustumCulled=false;o.visible=false
 world.add(o)
 let count=0,dirty=false
 const buf=o.instanceMatrix.array
 function add(t){
  if(count===limit)return
  const i=count++,k=i*16,v=t.mat
  if(buf[k+12]===v[12]&&buf[k+14]===v[14])return
  buf.set(v,k);o.setColorAt(i,t.color);dirty=true
 }
 function flush(){
  o.visible=count>0;o.count=count
  if(dirty&&count){
   o.instanceMatrix.clearUpdateRanges();o.instanceMatrix.addUpdateRange(0,count*16)
   o.instanceColor.clearUpdateRanges();o.instanceColor.addUpdateRange(0,count*3)
   o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true
  }
  dirty=false;count=0
 }
 return {o,add,flush}
}

export function foliage({world,weak,materials},grid,span,packs){
 const time={value:0},mat=material(atlas(),time,materials?.wood.map)
 const grass=meadow(world,weak,time,packs)
 const trees=[]
 for(const broad of [false,true]){
  for(const [detail,limit] of [12000,1100,320].entries())trees.push(batch(world,tree(broad,detail),mat,limit,detail===2))
 }
 const tiles=[]
 for(const list of grid.values()){
  let lo=Infinity,hi=-Infinity
  for(const t of list){
   lo=min(lo,t.y);hi=max(hi,t.y+t.h)
  }
  const x=(floor(list[0].x/span)+.5)*span,z=(floor(list[0].z/span)+.5)*span
  const bound=new T.Sphere(new T.Vector3(x,(lo+hi)*.5,z),sqrt((hi-lo)**2*.25+span**2*.5)+6)
  tiles.push({list,bound})
 }
 const frustum=new T.Frustum(),vp=new T.Matrix4(),sphere=new T.Sphere()
 const near=weak?23:39,mid=weak?101:172,far=weak?482:810
 let active=false
 return function render(camera){
  const p=camera.position
  if(p.x>-151){
   if(active){for(const t of trees)t.flush();grass(null)}
   active=false;return
  }
  active=true
  time.value=performance.now()*.00136
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  for(const {bound,list} of tiles){
   const d=bound.center.distanceToSquared(p)
   if(d>(bound.radius+far)**2||d>(bound.radius+21)**2&&!frustum.intersectsSphere(bound))continue
   for(const t of list){
    sphere.center.set(t.x,t.y+t.h*.5,t.z);sphere.radius=t.h*.64
    const d=sphere.center.distanceToSquared(p)
    if(d>far**2||d>(sphere.radius+21)**2&&!frustum.intersectsSphere(sphere))continue
    trees[(t.broad?3:0)+(d<near**2?2:d<mid**2?1:0)].add(t)
   }
  }
  for(const t of trees)t.flush()
  grass(p,frustum)
 }
}

// A small, bounded cache for the ground layer. Each patch has a local
// seed so turning around or arriving by air produces the same thickets.
function blades(n,flowers){
 const p=[],c=[],i=[],roll=stream(73)
 function add(x,y,z,lum){
  p.push(x,y,z)
  if(Array.isArray(lum))c.push(...lum)
  else c.push(lum,lum,lum*.86)
  return p.length/3-1
 }
 for(let j=0;j<n;j++){
  const a=j*2.399+.3*roll(),u=cos(a),v=sin(a)
  const r=.413*roll(),x=r*u,z=r*v,y=.29+.5*roll()-.51*r
  const w=.016+.028*roll(),k=r+.055+.26*roll()
  const t=add(x+w*v,-.125,z-w*u,.17)
  add(x-w*v,-.125,z+w*u,.24)
  if(n>12){
   add(x+w*.6*v+k*.28*u,y*.63,z-w*.6*u+k*.28*v,.73)
   add(x-w*.6*v+k*.28*u,y*.63,z+w*.6*u+k*.28*v,.89)
   add(x+k*u,y,z+k*v,1.36)
   i.push(t,t+1,t+2,t+1,t+2,t+3,t+2,t+3,t+4)
  }else{
   add(x+k*u,y,z+k*v,1.32)
   i.push(t,t+1,t+2)
  }
 }
 if(flowers){
  for(let j=0;j<4;j++){
   const h=.5+roll()*.31,x=.47*roll()-.24,z=.47*roll()-.24
   const k=add(x-.015,0,z,.3)
   add(x+.015,0,z,.4);add(x+.05,h,z,.98)
   i.push(k,k+1,k+2)
   for(let l=0;l<12;l++){
    const a=2.399*l,u=cos(a),v=sin(a),y=h+.015*l-.122
    const w=.056-l*.0026
    const t=add(x+.05,y,z,[2,1.8,7.3])
    add(x+.05+w*u,y+.048,z+w*v,[5.8,3.8,16])
    add(x+.05+w*(u-v),y+.025,z+w*(v+u),[4,3.1,10.5])
    i.push(t,t+1,t+2)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(c,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(p.map((v,k)=>k%3===1?.83:v),3))
 g.setIndex(i)
 return g
}

function meadow(world,weak,time,packs){
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
  s.uniforms.swayTime=time
  s.vertexShader='uniform float swayTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   float t=1.6*swayTime+.53*base.x+.68*base.z;
   transformed.x+=.145*position.y*position.y*(.61+sin(t)+.34*sin(t*2.41));
   transformed.y*=1.-smoothstep(${weak?'12.,18.':'21.,32.'},distance(cameraPosition,base));
  `)
  s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>',
    T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
 }
 const batches=[
  batch(world,blades(11,false),mat,2300,false),
  batch(world,blades(23,false),mat,550,false),
  batch(world,blades(15,true),mat,125,false)
 ]
 for(const b of batches)b.o.receiveShadow=true
 const cache=new Map(),radius=weak?18:32
 const mx=new T.Matrix4(),sphere=new T.Sphere(new T.Vector3(),1.72)
 let serial=0
 function tuftPatch(a,b){
  const list=[],roll=stream(imul(a+524,8191)^imul(b+214,129031))
  const x0=a*12,z0=b*12
  const clear=packs.filter(q=>abs(q.x-x0-6)<9&&abs(q.z-z0-6)<9)
  for(let j=0;j<(weak?9:15);j++){
   const u=x0+2+8*roll(),v=z0+2+8*roll()
   if(u>-282||u< -1835||abs(v)>688)continue
   const h=divide(u,v)
   if(h<.13||h>305||h>265&&roll()<(h-265)/40)continue
   if(abs(u+1110)<115&&abs(v+308)<87&&lake(u,v)<1.02)continue
   const habitat=zone(u,v,h)
   const dry=habitat==='ochre',low=habitat==='coast'
   const flowers=!low&&!dry&&roll()<.14
   const color=new T.Color(flowers?0x647550:dry?roll()<.57?0xbc9140:0x9e8d4a:
    h>225?roll()<.42?0x8e7947:0x84914a:roll()<.48?0x5b7430:0x859540)
   const f=.76+.54*roll()+.28*sin(.32*u-.39*v)
   for(let k=0;k<8;k++){
    const a=k*2.399,d=roll()*2.13,x=u+cos(a)*d,z=v+sin(a)*d
    if(abs(z-trail(x))<1.46||clear.some(q=>(q.x-x)**2+(q.z-z)**2<1))continue
    const y=divide(x,z)
    if(y<.09||abs(y-h)>.74*d+.08||abs(x+1110)<115&&abs(z+308)<87&&lake(x,z)<1.02)continue
    const r=f*(.43+.75*roll()),angle=roll()*6.28,c=r*cos(angle),s=r*sin(angle)
    mx.set(c,0,s,x, 0,r*(dry?.84:.99),0,y-.045, -s,0,c,z, 0,0,0,1)
    list.push({x,y,z,mat:new Float32Array(mx.elements),color:color.clone().multiplyScalar(.66+.45*roll()),flower:flowers&&k%2===0})
   }
  }
  return {list}
 }
 return function update(p,frustum){
  if(!p||p.x> -252||p.y>345||abs(p.y-divide(p.x,p.z))>radius+14){
   for(const b of batches)b.flush()
   return
  }
  serial++
  for(let a=floor((p.x-radius)/12);a<=floor((p.x+radius)/12);a++){
   for(let b=floor((p.z-radius)/12);b<=floor((p.z+radius)/12);b++){
    const id=a*512+b
    let patch=cache.get(id)
    if(!patch){
     patch=tuftPatch(a,b)
     cache.set(id,patch)
    }
    patch.last=serial
    for(const t of patch.list){
     sphere.center.set(t.x,t.y,t.z)
     const d=sphere.center.distanceToSquared(p)
     if(d>radius*radius||!frustum.intersectsSphere(sphere))continue
     batches[d<(weak?49:169)?t.flower?2:1:0].add(t)
    }
   }
  }
  if(cache.size>86)for(const [id,p] of cache)if(p.last!==serial)cache.delete(id)
  for(const b of batches)b.flush()
 }
}
