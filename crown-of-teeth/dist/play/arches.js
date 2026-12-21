import * as T from 'three'
import {divide,lake} from './divide.js'

export const gates=[
 {x:-1316,y:292,z:0,name:'The High Window',r:39},
 {x:-941,y:174,z:0,name:'Horn Gate',r:35}
]
export const waterfall={x:-1190,z:-308,y:192,name:'Whitewake Falls'}

const {sin,cos,hypot,min,max,abs,pow,PI,floor}=Math
const signed=x=>Math.sign(x)*pow(abs(x),.76)
const lerp=(a,b,t)=>a+(b-a)*t
const solids=[]
const point=new T.Vector3(),nearest=new T.Vector3(),tri=new T.Triangle()

// Cross sections run along y on the needles, along z on the spans.
// A ray through the section tests the interior. Inspect the nearest
// triangles too, so glancing hits account for the pilot's width.
export function archHit(x,y,z,radius=1){
 if(x> -320||x< -1800)return false
 point.set(x,y,z)
 for(const s of solids){
  if(s.bounds.distanceToPoint(point)>radius)continue
  const {across,start,end,p,first,n,m}=s
  const k=across?2:1,axis=across?z:y,w=across?y:z
  const t=(axis-start)*m/(end-start)
  const row=min(m-1,max(0,floor(t)))
  let inside=false
  if(axis>=start&&axis<=end){
   const f=t-row
   // Each wall panel consists of two triangles sharing its diagonal.
   let b=first+3*row*n,a=b+3*(n-1),c=a+3*n
   let u=lerp(p[a],p[c],f),v=lerp(p[a+3-k],p[c+3-k],f)
   for(let j=0;j<n;j++,b+=3){
    c=b+3*n
    for(let d=0;d<2;d++){
     const U=lerp(p[a],p[c],f),V=lerp(p[a+3-k],p[c+3-k],f)
     if((v>w)!=(V>w)&&x<u+(U-u)*(w-v)/(V-v))inside=!inside
     u=U;v=V;a=b
    }
   }
   if(inside)return true
  }
  if(radius<=0)continue
  const dr=radius*m/(end-start)
  const lo=max(0,floor(t-dr)),hi=min(m-1,floor(t+dr))
  for(let i=lo;i<=hi;i++)for(let j=0;j<n;j++){
   const a=first+(i*n+j)*3,b=first+(i*n+(j+1)%n)*3,c=a+n*3,d=b+n*3
   if(min(p[a],p[b],p[c],p[d])>x+radius||max(p[a],p[b],p[c],p[d])<x-radius)continue
   tri.a.fromArray(p,a);tri.b.fromArray(p,d);tri.c.fromArray(p,c)
   if(tri.closestPointToPoint(point,nearest).distanceToSquared(point)<radius*radius)return true
   tri.c.fromArray(p,b)
   if(tri.closestPointToPoint(point,nearest).distanceToSquared(point)<radius*radius)return true
  }
 }
 return false
}

function scan(name,srgb=false){
 const t=new T.TextureLoader().load(new URL(name,import.meta.url).href)
 if(srgb)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}

function granite(){
 const m=new T.MeshLambertMaterial({vertexColors:true})
 const stone=scan('./strand/rock_face_03_Diffuse.webp',true)
 const relief=scan('./strand/rock_face_03_nor_gl.webp')
 m.onBeforeCompile=sh=>{
  sh.uniforms.stone={value:stone};sh.uniforms.relief={value:relief}
  sh.vertexShader='varying vec3 cragPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cragPos=position;')
  sh.fragmentShader='varying vec3 cragPos;uniform sampler2D stone,relief;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',`
   vec3 smoothN=inverseTransformDirection(normal,viewMatrix);
   vec3 face=normalize(cross(dFdx(cragPos),dFdy(cragPos)));
   vec3 N=normalize(mix(smoothN,face,.43));
   vec3 a=N*N;a*=a;a/=a.x+a.y+a.z;
   vec3 p=cragPos*.09;
   p.y+=-.094*p.x+.13*p.z;
   vec3 rock=texture2D(stone,p.zy).rgb*a.x+texture2D(stone,p.xz).rgb*a.y+texture2D(stone,p.xy).rgb*a.z;
   vec2 cut=vec2(p.x+p.z*.69,p.y-.35*p.x);
   float veins=texture2D(stone,cut*.32).r;
   float chip=texture2D(stone,cut*4.21).r;
   vec2 gx=texture2D(relief,p.zy).rg-.5, gy=texture2D(relief,p.xz).rg-.5, gz=texture2D(relief,p.xy).rg-.5;
   vec3 grain=vec3(0.,gx.yx)*a.x+vec3(gy.x,0.,gy.y)*a.y+vec3(gz,0.)*a.z;
   float layer=p.y*11.11+1.7*sin(p.z+.5*p.x)+1.2*veins;
   float seam=smoothstep(.03,.31,abs(sin(layer*.41)+.33*sin(layer*1.17))+.33*chip+.29*veins);
   float oxide=smoothstep(.1,.65,veins+.17*cos(.22*layer)+.12*sin(.11*layer));
   float slate=smoothstep(124.,264.,cragPos.y+46.*veins-15.);
   vec3 host=mix(vec3(.78,.97,1.39),vec3(1.02,.92,.89),oxide)*rock;
   host=mix(host,vec3(.69,.85,1.04)*rock.g,.67*slate);
   host*=(.42+chip*.91+veins*.97)*(.71+.29*seam);
   float red=smoothstep(-1060.,-757.,cragPos.x)*(1.-slate*.69);
   host*=mix(vec3(1.),vec3(1.72,.87,.58)*(.81+.52*oxide),red);
   float slope=smoothN.y+.98*rock.r-.77*veins+.39*chip+.09*sin(.24*layer);
   float snow=smoothstep(263.,314.,cragPos.y+55.*veins-16.);
   vec3 turf=mix(vec3(.082,.121,.043),vec3(.76,.87,.96),snow)*(.63+chip+.57*rock.r);
   host=mix(host,turf,smoothstep(.51,.89,slope+.23*snow));
   diffuseColor.rgb*=host;
   normal=normalize(mat3(viewMatrix)*(N+grain*1.72));
  `)
 }
 return m
}

function stonework(world,material,name,build){
 const xyz=[],tone=[],near=[],far=[],shapes=[]
 // Keep flutes and fissures aligned between adjacent beds. Store just
 // one vertex array, sharing the stock between both index resolutions.
 function shape(across,start,end,n,m,section,seed){
  const first=xyz.length/3, bounds=new T.Box3()
  for(let i=0;i<=m;i++){
   const t=i/m,u=lerp(start,end,t)
   const [x,w,rx,rw,dark]=section(t,u)
   const rim=(t===1||across&&t===0) ? .00001 : 1
   const warp=.031*sin(seed+t*13)+.021*cos(t*5+seed)
   const bed=.034*sin(1.43*u+seed)+.052*sin(.47*u-.4*seed)
   for(let j=0;j<n;j++){
    const a=2*PI*j/n,b=a+warp+.1*sin(a*3+seed)
    const crease=abs(sin(4*b+seed+.47*cos(9*b+t*3)))
    const q=.865+.116*sin(b*3-seed)+.077*cos(b*5+seed)+.13*crease+.049*sin(b*14+seed+t*5)+bed+.028*cos(17*a-i*9.5+seed)
    const du=x+rx*signed(cos(a))*q*rim,dw=w+rw*signed(sin(a))*q*rim
    point.set(du,across?dw:u,across?u:dw)
    xyz.push(point.x,point.y,point.z);bounds.expandByPoint(point)
    const shade=dark*(.69+.38*crease+.31*(q-.79))
    tone.push(shade,shade,shade)
   }
  }
  for(const [d,idx] of [[1,near],[2,far]]){
   for(let i=0;i<m;i+=d)for(let j=0;j<n;j+=d){
    const a=first+i*n+j,b=first+i*n+(j+d)%n,c=a+n*d,e=b+n*d
    if(across)idx.push(a,b,e,a,e,c)
    else idx.push(a,e,b,a,c,e)
   }
  }
  shapes.push({across,start,end,n,m,first:first*3,bounds})
 }
 function tower(x,z,top,rx,rz,rakeX=0,rakeZ=0,base=divide(x,z)-max(rx,rz)*1.6){
  const seed=(x+z)*.384, large=rx+rz>38
  shape(false,base,top,large?32:16,large?28:12,t=>{
   const crown=1-pow(t,4+2.7*sin(seed))
   const scale=(1.32-.43*t+.11*sin(13*t+seed)+.061*cos(31*t+seed))*pow(crown,.37)
   const spur=t*t*t*(.21+.53*sin(seed))
   const u=x+t*rakeX+rx*(.13*sin(9*t+seed)-spur)
   const w=z+t*rakeZ+rz*(.12*cos(7*t+seed)+spur*.91)
   return [u,w,scale*rx,scale*rz,.39+.73*t]
  },seed)
 }
 function vault(g,other){
  const {x,y,r}=g
  const scale=other ? .87 : 1
  const h=other?-1:1
  shape(true,-97*scale,97*scale,32,72,(t,z)=>{
   const a=z/(68*scale)
   const peak=other?46*Math.exp(-((a+.54)**2)/.019)+17*Math.exp(-((a+.29)**2)/.005)+4*cos(9*a):0
   const top=y+r+27+6*sin(3*a*h+.6)+18*a*a+2*sin(13*a)+peak+(other?13-14*a:0)
   const bottom=y+r+13-16*a*a-47*a**4+5*sin(3*a*h+.41)+1.4*cos(11*a)+(other?9*cos(5*a)-12*a:0)
   const width=15+11*a*a+3.1*cos(7*a+.4)
   return [x+z*h*.14+3*sin(a*5),.5*(top+bottom),width,.5*(top-bottom),.89]
  },other?41:7)
  // Outlying slabs fork and partly separate at the crowns.
  for(const side of [-1,1]){
   const X=x+13*h*side,Z=side*81*scale
   const tall=h===side
   const H=y+(tall?145:92)+(other?(tall?36:-21):0)
   tower(X,Z,H,29,25,9*h,side*6,y-100)
   tower(X-16,Z+side*7,H-17,19,21,-4,side*9,y-83)
   tower(X+15,Z+side*14,H+13,17,17,8,side*6,y-84)
   tower(X-27,Z+side*33,H+(tall?-29:39),21,19,7,side*7,y-107)
   tower(X+32,Z+side*39,H-4,17,16,5,side*5,y-107)
   for(let j=0;j<7;j++){
    const offset=-23+8*j
    tower(X+offset,Z-side*(11+4*cos(j*3.1)),H-34+29*sin(5*j+side),8,9,3,side*8,y-103)
   }
  }
 }
 build(tower,vault)
 const full=new T.BufferGeometry()
 full.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 full.setAttribute('color',new T.Float32BufferAttribute(tone,3))
 full.setIndex(near);full.computeVertexNormals();full.computeBoundingSphere()
 const low=new T.BufferGeometry()
 for(const [k,v] of Object.entries(full.attributes))low.setAttribute(k,v)
 low.setIndex(far);low.boundingSphere=full.boundingSphere
 for(const s of shapes){s.p=full.attributes.position.array;solids.push(s)}
 const mesh=new T.Mesh(low,material)
 mesh.name=name;mesh.receiveShadow=true
 world.add(mesh)
 const {center,radius}=full.boundingSphere
 return p=>{
  const d=center.distanceTo(p)-radius
  mesh.visible=d<1150
  mesh.geometry=d<276?full:low
  mesh.castShadow=d<110
 }
}

// Periodic noise tiles supply falling threads of spray, eddies and
// the two independent normals on the tarn. No reflection render pass.
function eddies(){
 const n=128,bytes=new Uint8Array(4*n*n)
 let seed=9421
 for(let j=0;j<bytes.length;j++)bytes[j]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24
 const tex=new T.DataTexture(bytes,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true
 tex.needsUpdate=true
 return tex
}

function cataract(world){
 const water=new T.Group();water.name=waterfall.name;world.add(water)
 const clock={value:0},turbulence={value:eddies()}
 function material(id,fragment,vertex=''){
  const m=new T.MeshLambertMaterial({transparent:true,side:T.DoubleSide,depthWrite:false})
  m.forceSinglePass=true
  m.customProgramCacheKey=()=>id
  m.onBeforeCompile=sh=>{
   Object.assign(sh.uniforms,{clock,turbulence})
   const header='uniform float clock; varying vec2 uv0; varying vec3 waterP;\n'
   sh.vertexShader=header+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    uv0=uv; waterP=position;
    ${vertex}`)
   sh.fragmentShader=header+'uniform sampler2D turbulence;\n'+sh.fragmentShader.replace('#include <normal_fragment_maps>',fragment)
  }
  return m
 }

 const pool=new T.PlaneGeometry(230,166,96,64).rotateX(-PI/2).translate(-1110,192,-308)
 const {position,uv}=pool.attributes
 for(let j=0;j<position.count;j++){
  const x=position.getX(j),z=position.getZ(j)
  uv.setXY(j,lake(x,z),192-divide(x,z))
 }
 const blue=material('tarn',`
  if(uv0.x>1.16)discard;
  vec2 p=waterP.xz;
  vec2 wind=vec2(.004,.003)*clock;
  vec2 f=texture2D(turbulence,p*.009+wind).rg-.5;
  vec2 g=texture2D(turbulence,p*.047-wind*2.7+.079*f).ba-.5;
  vec2 bank=texture2D(turbulence,p*.0022).ba-.5;
  vec2 delta=p+vec2(1190.,308.);
  float r=length(delta*vec2(1.,.72));
  float rings=sin(r*2.-clock*4.+f.x*1.6);
  float foam=1.-smoothstep(3.,21.,r+bank.x*7.+g.y*6.);
  vec2 ripple=.085*f+.12*g+.075*bank+delta/(1.+r)*rings*(.02+.18*foam);
  vec3 N=normalize(vec3(ripple.x,1.,ripple.y));
  vec3 E=normalize(cameraPosition-waterP);
  vec3 R=reflect(-E,N);
  float edge=smoothstep(.03,4.7,uv0.y);
  float sheen=pow(1.-clamp(dot(N,E),.0,1.),3.)*.67+.22;
  float wall=R.y+.072*sin(R.x*16.)+.05*cos(R.z*7.)+.09*R.x;
  vec3 alpine=mix(vec3(.023,.054,.084),vec3(.37,.54,.79),smoothstep(.43,.58,wall));
  float flight=(p.x+1193.)/max(-R.x,.09);
  vec2 hit=vec2(192.,p.y)+R.yz*flight;
  float mirrored=smoothstep(.18,.37,-R.x)*(1.-smoothstep(4.,15.,abs(hit.y+308.)));
  alpine+=vec3(.31,.38,.43)*mirrored*(1.-smoothstep(294.,305.,hit.x));
  vec3 water=mix(vec3(.039,.34,.29),vec3(.011,.096,.151),edge);
  water=mix(water,alpine,sheen);
  float froth=foam*smoothstep(-.4,.51,g.x+bank.y+.3*rings+.24);
  float line=1.-smoothstep(.0,.42,abs(uv0.y+.11*sin(clock*1.9+bank.x*8.)+.16*g.x-.24));
  diffuseColor.rgb=mix(water,vec3(.85,.96,1.),clamp(froth+.46*line+.13*rings*foam,0.,1.));
  diffuseColor.a=clamp(.24+.73*smoothstep(.0,2.52,uv0.y)+.41*line+sheen*.36,.0,.98);
  normal=mat3(viewMatrix)*N;
 `)
 const distant=new T.BufferGeometry(),coarse=[]
 for(const [k,v] of Object.entries(pool.attributes))distant.setAttribute(k,v)
 for(let row=0;row<64;row+=2)for(let col=0;col<96;col+=2){
  const i=row*97+col
  coarse.push(i,i+194,i+2,i+2,i+194,i+196)
 }
 distant.setIndex(coarse)
 const tarn=new T.Mesh(pool,blue)
 tarn.receiveShadow=true;tarn.renderOrder=1;water.add(tarn)

 // Span the headwall with several separate free-falling curtains. Each
 // mesh row has equal flight time, so moving threads accelerate naturally.
 const curtain=material('curtain',`
  float t=uv0.y;
  float u=uv0.x;
  vec2 uv=vec2(waterP.z*.017,(t-clock*.211)*.29);
  vec4 a=texture2D(turbulence,uv*vec2(.32,.44));
  vec4 b=texture2D(turbulence,uv+vec2(.014*a.b,.027*a.r));
  vec4 c=texture2D(turbulence,uv*vec2(4.6,2.45)+.023*b.ag);
  float edge=smoothstep(0.,.21,min(u,1.-u)+.14*(a.r-.52)+.08*(b.r-.51));
  float streak=.35*a.g+.42*b.r+.23*c.b;
  float vapor=smoothstep(.12,.79,streak+.12*t);
  diffuseColor.rgb=mix(vec3(.047,.31,.38),vec3(1.42,1.66,1.79),vapor);
  diffuseColor.a=edge*clamp(.31+.87*streak-.22*t,.0,.96);
  normal=mat3(viewMatrix)*normalize(vec3(.48+.62*(b.y-.5),.69,.32*(c.g-.5)));
 `,`
  float flutter=uv.y*8.-clock*1.69;
  transformed.x+=.39*sin(position.z*1.24+flutter)+uv.y*.43*sin(position.z*3.5+flutter*2.);
  transformed.z+=uv.y*.55*sin(flutter+position.z*.89);
 `)
 const sheet=new T.BufferGeometry(),pos=[],tex=[],idx=[]
 for(const [z0,width,reach,shift] of [[-307,19,30,0],[-318,8,24,.8],[-298,6,26,.1],[-309,8,34,1.1],[-302,5,31,.7],[-315,3,33,.3]]){
  const first=pos.length/3,cols=12
  for(let i=0;i<=26;i++)for(let j=0;j<=cols;j++){
   const t=i/25,u=j/cols
   const z=z0+width*(u-.5)*(1+.39*t*t),x=-1222.4+t*(reach+1.5*sin(2.4*z)+.92*cos(z*.8))
   const y=303.5+shift-111.5*t*t
   pos.push(x,y,z);tex.push(u,t)
   if(i*j){
    const a=first+i*(cols+1)+j
    idx.push(a-cols-2,a-1,a,a,a-cols-1,a-cols-2)
   }
  }
 }
 sheet.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 sheet.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
 sheet.setIndex(idx);sheet.computeVertexNormals()
 const fall=new T.Mesh(sheet,curtain);fall.renderOrder=2;water.add(fall)

 // Crosswind carries a bank of cool, rolling spray beyond the plunge.
 const mist=material('plume',`
  vec2 q=uv0-.5;
  vec2 drift=vec2(clock*.013,-clock*.008);
  float cloud=texture2D(turbulence,uv0*.056+drift+waterP.x*.17).r;
  float detail=texture2D(turbulence,uv0*.16+drift*.68+waterP.z*.048).b;
  float edge=length(q)+.12*(cloud-.5)+.063*(detail-.5);
  diffuseColor.rgb=vec3(1.25,1.46,1.63);
  diffuseColor.a=(1.-smoothstep(.08,.47,edge))*(.12+.31*cloud);
  normal=mat3(viewMatrix)*vec3(.34,.91,.23);
 `,`
   float phase=clock*.56+position.x*11.;
   float radius=8.+7.*(1.+cos(phase));
   transformed+=vec3(cos(phase)*4.,sin(phase)*3.,cos(.7*phase)*3.);
   transformed+=vec3(vec4((uv-.5)*radius,0.,0.)*viewMatrix);
 `)
 const plume=new T.BufferGeometry(),v=[],st=[],order=[]
 for(let i=0;i<38;i++){
  const f=i/38,x=-1194+f*16+3*cos(i*27),z=-308+sin(i*7.8)*(12+6*f),y=194+f*f*10+3*sin(i*13.9)
  for(let j=0;j<4;j++){v.push(x,y,z);st.push(j&1,j>>1)}
  const a=i*4;order.push(a,a+1,a+2,a+1,a+3,a+2)
 }
 plume.setAttribute('position',new T.Float32BufferAttribute(v,3))
 plume.setAttribute('uv',new T.Float32BufferAttribute(st,2));plume.setIndex(order)
 plume.computeVertexNormals();plume.computeBoundingSphere();plume.boundingSphere.radius+=22
 const spray=new T.Mesh(plume,mist);spray.renderOrder=3;water.add(spray)
 return (p,dt)=>{
  clock.value+=dt
  const d=hypot(p.x+1110,p.z+308)
  tarn.geometry=d<289?pool:distant
  water.visible=d<985;spray.visible=d<547
 }
}

export function arches(parent){
 solids.length=0
 const world=new T.Group()
 world.name='Stone arches and cirque'
 parent.add(world)
 const rock=granite(),update=[]
 for(const [i,g] of gates.entries())update.push(stonework(world,rock,g.name,(_,vault)=>vault(g,!!i)))
 update.push(stonework(world,rock,'Whitewake headwall',tower=>{
  // A spring issues beneath the taller fluted cap. Leave the opposite
  // bank and the gap beside the falls open for walkers.
  tower(-1242,-308,344,18,22,-1,-1,185)
  for(const s of [-1,1]){
   tower(-1218,-308+24*s,318+13*s,12,9,1,3*s,176)
   tower(-1227,-308+39*s,324-26*s,16,13,-1,4*s,175)
   tower(-1206,-308+33*s,277+7*s,10,9,-2,3*s,170)
   for(let j=0;j<6;j++){
    const dx=6*sin(j*9),dz=(22+4*j)*s
    tower(-1202+dx,-308+dz,208+17*cos(j*4)+19*j,6,5,-4,s*3,167)
   }
  }
 }))
 // Outcrops mark the bends of the gorge. Each cluster shares one draw.
 for(const [x,z,height,sign] of [[-1524,-79,453,-1],[-1438,61,429,1],[-1183,-55,374,-1],[-1087,55,335,1],[-840,-56,221,-1],[-714,68,204,1],[-634,-99,165,-1]]){
  update.push(stonework(world,rock,'Gorge pinnacles',tower=>{
   for(let j=-3;j<=3;j++){
    const rx=13+4*cos(j*1.36),rz=14+4*cos(j*3),dx=15*j,dz=(abs(j)*2+6*sin(8*j))*sign
    tower(x+dx,z+dz,height-8*j*j-21*sin(3.4*j+x),rx,rz,6,sign*5,height-219)
    if(j%2===0)tower(x+dx-10,z+dz-11*sign,height-92-11*j*j,11,9,3,7*sign,height-221)
   }
  }))
 }
 update.push(cataract(world))
 return function updateArches(camera,dt=0){
  const p=camera.position||camera
  world.visible=p.x< -123
  if(!world.visible)return
  for(const fn of update)fn(p,dt)
 }
}
