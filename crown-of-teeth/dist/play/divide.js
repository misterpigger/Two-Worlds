// The Divide. All positions, including walk paths and flight lines, are in
// the same metre grid as the strand. Chart east is negative x.
import * as T from './vendor/three/build/three.module.js'
import {plateau} from './east.js'
const {abs,min,max,sin,cos,sqrt,floor,imul}=Math
const s=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const step=(a,b,t)=>s((t-a)/(b-a))
const lerp=(a,b,t)=>a+(b-a)*t
export const summit={x:-1696,z:0,y:410,yaw:Math.PI/2}
export function course(x){
 const t=x+1696
 return (24*sin(t*.01664)-7*sin(t*.03328))*step(0,195,t)*step(1330,1100,t)
}
export function trail(x){
 const t=x+1696
 return (231+34*sin(x*.016)+24*cos(x*.031))*s(min(1,sqrt(max(0,t/247))))*step(-272,-600,x)
}
export function zone(x,z,y=divide(x,z)){
 return y>275?'snow':y>182?'alpine':x< -770?'forest':x< -470?'ochre':'coast'
}
export function lake(x,z){
 const u=(x+1110)/95,v=(z+308)/65
 return sqrt(u*u+v*v)+(.047*sin(z*.089+x*.055)+.05*cos(z*.112-x*.032)+.023*sin(z*.23+x*.094))*step(-1200,-1145,x)
}

// A small seamless lattice of directions. Rotating between octaves keeps
// the two fracture families visible on both sides of the gorge.
const lattice=new Float32Array(65536)
for(let i=0,seed=7919;i<65536;i++){
 seed=imul(seed,1664525)+1013904223|0
 lattice[i]=seed/2147483648
}
function noise(x,z){
 const i=floor(x),j=floor(z),u=s(x-i),v=s(z-j),k=(i+263*j)&65535
 return lerp(lerp(lattice[k],lattice[(k+1)&65535],u),
             lerp(lattice[(k+263)&65535],lattice[(k+264)&65535],u),v)
}
function relief(x,z){
 const t=x+1696,q=abs(z)
 const a=noise(.007*x-.003*z,.003*x+.007*z)
 const b=noise(.012*x+.009*z,.009*x-.012*z)
 const c=noise(.033*x-.017*z,.017*x+.033*z)
 const d=noise(.084*x+.041*z,.041*x-.084*z)
 const e=noise(x*.218-z*.097,z*.218+x*.097)
 const rubble=4.2*c+1.6*d+.58*e,fold=(.8-abs(b))*20+rubble
 const wind=course(x),off=abs(z-wind),gate=max(step(132,12,abs(t-380)),step(140,12,abs(t-755)))
 const apron=step(1240,990,t),west=step(1260,400,t)
 const floorY=max(12,320-.26*t)+apron*(7*a+4*b+.63*rubble+3*cos(.027*t))+.3*rubble
 const gap=lerp(64+18*a+10*b,45,gate)+5*c+1.9*d+.66*e
 const gullies=noise(x*.024-z*.008,z*.014+x*.007)
 const teeth=(12*(.46-abs(gullies))+4.6*d+1.9*e)*step(23,54,off)
 const toe=max(0,off-gap+teeth*(1-.83*gate))
 const rib=step(0,lerp(43+13*b,43,gate),toe)
 const bench=step(0,110,toe)
 const loft=.46+.54*max(gate,west)
 // The hard seams project into the valley, eroding into fluted faces.
 const flute=abs(noise(.058*x-.011*z,.02*z+.012*x))
 const facets=step(6,24,toe)*step(99,43,toe)*(1-.67*gate)
 const rockfall=facets*((.43-flute)*27+4.4*d+1.48*e+3.1*c)
 const tower=step(.51,.89,gullies)*step(1,21,toe)*step(112,29,toe)*42
 const rise=loft*(rib*(87+31*a+fold)+bench*(47+44*b+fold)+rockfall+tower)
 // Split the bottom step into a shoulder of loose boulders and the
 // harder continuous band of bedrock directly above it.
 const buttress=step(-16,15,toe)*step(58,22,toe)*step(21,46,abs(z))
 const outcrop=max(0,1.21-abs(2*gullies)-.58*abs(c))*(29+9*d+4*e)

 const rust=step(760,960,t)*step(1330,1130,t)
 // Offset the vertical beds from each other as sediment changes
 // thickness. The shallower apron lets an approach run out to sea.
 const terrace=rust*step(4,26,toe)*(.18*rubble+3.1*sin((rise+floorY+x*.05)*.69))
 let h=floorY+(rise+terrace+buttress*outcrop*(1-gate))*step(1320,1090,t)+step(20,66,off)*(.1*off+fold*.36)
 // The high cirques have rough back walls and an open col into a
 // parallel hanging valley. A dry side canyon cuts through the south.
 const rim=step(1360,890,t)
 const tall=.33+.67*step(1210,130,t)
 const basin=step(145,260,off)
 const crest=step(245,490,off+100*a)
 const side=abs(q-311-43*sin(x*.016)-16*b)
 const spurs=step(18,103,side)*step(128,260,off)
 const ridge=1-abs(noise(.009*x-.0034*z+.22*b,.004*x+.005*z+.26*c))
 const rock=147*ridge*ridge+48*a+24*b+2.6*fold+13*(1-abs(d))
 const back=floorY+12+(.55+.45*rim)*(8*a+fold+spurs*(31+tall*rock*.66)
     +crest*(73+tall*(rock*.91+57*a)))
 h=lerp(h,back,basin)
 // A crenellated massif around the lip. The step down starts four
 // metres beyond the level take-off, with room to build airspeed.
 const cliff=1-step(4,34,t+5*c*step(3,18,q)+4*d*step(4,19,t))
 const cap=410+(.4*fold+step(6,140,q)*(59+rock*.61)+step(0,170,-t)*(89+rock))*
   step(6,34,q+abs(t))+step(5,150,-t)*14
 h=lerp(h,cap,cliff*step(229,105,q))
 // The landing meadow spreads into a spit at the tidal saddle.
 const end=step(1160,1360,t)
 h=lerp(h,10.7+4.4*a+2.9*b+.31*rubble,end*step(134,58,q))
 // Two weathered spurs on opposite sides of the run-out leave an
 // unobstructed landing strip. An estuary separates the outer bluffs.
 if(t>960&&q>31){
  const reach=step(960,1160,t)*step(1410,1280,t)
  const scarp=abs(q-111-21*a-14*b-5*c-23*sin(x*.034+.2))
  const mesa=step(52,12,scarp)*step(38,81,q)*step(-.49,.72,a+.7*b+.46*gullies)
  h+=reach*mesa*(44+19*c+6*d+3.5*e)
 }
 // The climbing path traverses the sunny shoulder of the divide.
 // Cut the saddle broadly first, then grade just the last few metres.
 const path=abs(z-trail(x))
 const grade=lerp(410-max(0,t)*.284+step(0,68,t)*(6*sin(.011*t)+1.4*sin(.041*t)),11.45,step(1130,1340,t))
 const pathWeight=step(0,6,t)*step(1425,1370,t)
 const notch=pathWeight*step(110,9,path)*step(8,50,q)
 const flank=grade+min(max(h-grade,-path*.83),path*.96)+.4*rubble
 h=lerp(h,flank,notch)
 h=lerp(h,grade+.07*rubble,step(11,3.8,path)*pathWeight)
 if(t>860){
  const water=step(1160,1424,t)
  const span=33+(1424-t)*2.57+51*a+27*b+8*c+max(0,1150-t)*5
  h=min(h,lerp(260,13,water)+max(0,1160-t)*4+step(90,330,q)*51,(span-q)*.38)
 }
 // A moraine-dammed tarn. The western lip carries a broken headwall
 // above the falls; the other banks are low enough to walk down to.
 if(abs(x+1110)<184&&abs(z+308)<129){
  const r=lake(x,z)
  const bluff=step(-1202,-1220,x+1.8*c+.82*d)
  const bed=192+min(0,(r-1)*21)+max(0,r-1)*(16+9*a+2*rubble)+bluff*(93+fold)+step(1.11,1.53,r)*(9*c+5*d+1.8*e)
  h=lerp(h,bed,step(1.76,1.14,r))
 }
 return h
}
export function divide(x,z){
 if(x>=-272)return plateau(-x,z)
 const q=abs(z),coast=-x-272
 if(coast<28&&q>143)return -4.1
 let h=relief(x,z)
 if(coast<28)h=lerp(plateau(272,z),h,s(coast/28))
 return max(-4.1,h)
}
export const wildShade={value:null}

// Retain the broad relief on the GPU. RG holds fixed-point elevation,
// B is the amount of sky visible from the valley floor. This supplements
// the moving, much smaller shadow map around the player.
// Reuse samples between adjacent and overlapping levels. The coarsest
// spacing is shared with the horizon pass as well.
const cache=new Float32Array(1066*1162).fill(NaN)
function terrainY(x,z){
 if(x%2===0&&z%2===0){
  const k=(z+1160)*533+(x+2392)*.5
  const y=cache[k]
  if(y===y)return y
  return cache[k]=sampleY(x,z)
 }
 return sampleY(x,z)
}
function sampleY(x,z){
 const edge=min(x+2305,1012-abs(z))
 return edge<=0?-8:edge>=210?divide(x,z):lerp(-8,divide(x,z),s(edge/210))
}
function skyline(){
 const n=257,data=new Uint8Array(n*n*4),heights=new Float32Array(n*n)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)
  heights[j*n+i]=terrainY(-2320+i*8,j*8-1024)
 function occlusion(i,j,h,w){
  const u=j*n,v=heights[u+max(i-w,0)]+heights[u+min(i+w,256)]
   +heights[max(j-w,0)*n+i]+heights[min(j+w,256)*n+i]
  return min(1,max(-.23,(v-4*h)/(w*31)))
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const k=j*n+i,h=heights[k],y=floor(48*(h+12))
  data[4*k]=y>>8;data[4*k+1]=y&255
  data[4*k+2]=min(255,244-58*occlusion(i,j,h,2)-61*occlusion(i,j,h,9)-31*occlusion(i,j,h,23))
  data[4*k+3]=255
 }
 const dem=new T.DataTexture(data,n,n)
 dem.minFilter=dem.magFilter=T.LinearFilter;dem.needsUpdate=true
 return dem
}

function strata(weak){
 const material=new T.MeshLambertMaterial()
 const load=(path)=>{
  const t=new T.TextureLoader().load(new URL('./'+path+'.webp',import.meta.url).href)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=weak?1:2
  return {value:t}
 }
 const surface={relief: {value:skyline()},granite:load('strand/rock_face_03_Diffuse'),
  crags:load('strand/rock_face_03_nor_gl'),tundra:load('grove/moor'),
  gravel:load('grove/talus'),grain:load('grove/wash_n'),wildShade}
 material.userData.hills=surface.tundra
 if(!wildShade.value){
  const t=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
  t.needsUpdate=true;wildShade.value=t
 }
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,surface)
  const vary='varying vec3 divideP,divideN; varying vec3 skyAccess;\n'
  shader.vertexShader=vary+`
   attribute vec3 stratum;
   uniform sampler2D relief;
   #if NUM_DIR_LIGHTS > 0
    struct DirectionalLight { vec3 direction; vec3 color; };
    uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
   #endif
   vec3 readRange(vec2 p){
    return texture2D(relief,(p+vec2(2324.,1028.))/2056.).rgb;
   }
   float groundAt(vec2 p){
    return dot(readRange(p).rg,vec2(256.,1.))*(255./48.)-12.;
   }
  `+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float d=max(abs(cameraPosition.x-position.x),abs(cameraPosition.z-position.z));
   float morph=smoothstep(2.4,2.77,d*stratum.y);
   transformed.y=mix(transformed.y,stratum.x,morph);
   divideP=transformed;
   divideN=normal;
   skyAccess=vec3(1.,readRange(divideP.xz).b,divideP.z-stratum.z);
   #if NUM_DIR_LIGHTS > 0
    vec3 sun=inverseTransformDirection(directionalLights[0].direction,viewMatrix);
    float shade=0.;
    float stride=17.;
    for(int k=0;k<7;k++){
     vec3 along=divideP+stride*sun;
     float block=groundAt(along.xz)-along.y;
     shade=max(shade,smoothstep(1.7,5.4+.081*stride,block));
     stride*=1.71;
    }
    skyAccess.x-=shade*.86;
   #endif
  `)
  shader.fragmentShader=vary+`
   uniform sampler2D granite,crags,tundra,gravel,grain,wildShade;
  `+shader.fragmentShader
   .replace('#include <map_fragment>',`
   vec3 p=divideP;
   vec3 N=normalize(divideN);
   vec2 grit=p.xz*.19;
   vec2 basinUV=vec2(dot(p,vec3(.69,.26,-.73)),dot(p,vec3(.73,.65,.69)));
   float moss=texture2D(tundra,.0061*basinUV).g;
   float bed=texture2D(gravel,.0383*basinUV).r;
   float dune=texture2D(tundra,.34*grit).g;
   float shale=texture2D(gravel,grit*1.41).g;
   float fleck=(moss-.27)*1.8+(bed-.33)*1.1+(dune-.27)*.62+(shale-.28)*.36;
   vec3 weights=N*N;
   weights*=weights;
   weights/=dot(weights,vec3(1.));
   float flow=texture2D(gravel,basinUV*.011).g;
   float farWarp=mix(.025,1.,smoothstep(8.,53.,length(vViewPosition)));
   float bedLine=p.y-.094*p.x+.13*p.z+(bed*.84+flow*5.)*farWarp;
   vec2 clX=vec2(p.z+5.*moss*farWarp,bedLine);
   vec2 clZ=vec2(p.x+5.*moss*farWarp,bedLine);
   float mass=texture2D(granite,.028*clX).g*weights.x
     +texture2D(granite,.028*clZ).g*weights.z+weights.y*bed;
   float fracture=texture2D(granite,.156*clX).g*weights.x
     +texture2D(granite,.156*clZ).g*weights.z+weights.y*shale;
   float wash=smoothstep(.16,.65,fracture*.41+mass*.45+.36*flow);
   float bands=bedLine*.271+flow*2.+1.2*sin(p.x*.035+.029*p.z);
   float strata=sin(bands)+.5*sin(bedLine*1.1)+.72*sin(p.z*.042+p.y*.112);
   float sediment=smoothstep(-.4,.74,strata*.59+fleck+mass-.45);
   float height=p.y+fleck*50.+23.*bed-8.;
   float dry=(1.-smoothstep(127.,220.,height))
     *smoothstep(-835.,-694.,p.x+95.*fleck)*smoothstep(385.,524.,-p.x+36.*fleck);
   float alpine=smoothstep(134.,248.,height);
   float snow=smoothstep(248.,308.,height-18.*N.z);
   float grade=N.y+fleck*.24;
   float hard=1.-smoothstep(.59,.87,grade);
   float mantled=snow*smoothstep(.47,.78,grade+.18*smoothstep(315.,498.,height));
   float rusty=sin(bedLine*.72+.84*moss)+.6*sin(bedLine*2.35);
   float seam=smoothstep(.73,1.36,rusty+.57*fleck);
   vec3 stone=mix(vec3(.182,.131,.105),vec3(.119,.122,.128),alpine);
   stone=mix(stone,mix(vec3(.28,.093,.041),vec3(.49,.263,.124),seam),dry);
   stone=mix(stone,vec3(.218,.155,.112),.35*sediment*(1.-dry));
   stone*=.23+.82*wash*wash+.63*(mass+fracture)+.25*seam+.22*sediment;
   vec3 field=mix(vec3(.034,.076,.032),vec3(.184,.236,.065),smoothstep(.13,.41,moss+.61*fleck));
   field=mix(field,vec3(.218,.218,.088),alpine*.47);
   field=mix(field,vec3(.338,.183,.076)*(.57+1.53*bed),dry);
   field=mix(field,vec3(.168,.126,.075),.61*smoothstep(.28,.44,shale+.47*fleck));
   float trail=(1.-smoothstep(.97,2.1,abs(skyAccess.z)+fleck))*smoothstep(-1697.,-1683.,p.x);
   field=mix(field,vec3(.224,.164,.1),trail);
   field*=.17+dune*1.85+1.12*shale;
   float pathGrit=texture2D(gravel,p.xz*.84).r;
   field*=1.+(pathGrit-.33)*(1.-farWarp)*(.58+1.23*trail);
   vec3 chalk=mix(vec3(.48,.608,.697),vec3(.864,.918,.94),smoothstep(.12,.54,bed+.28*fleck));
   chalk*=.88+.34*shale-.23*trail;
   vec3 base=mix(mix(field,stone,hard),chalk,mantled);
   base=mix(vec3(.328,.241,.124)*(.66+shale),base,smoothstep(.07,2.8,p.y+fleck));
   float trees=texture2D(wildShade,(p.xz+vec2(1900.,800.))/1600.).r;
   diffuseColor.rgb=base*skyAccess.y*mix(.31,1.,trees)*mix(.58,1.,smoothstep(.08,.51,p.y));
   `)
   .replace('#include <normal_fragment_maps>',`
   vec2 cap=(texture2D(grain,grit*1.71).xy-.5)*2.;
   vec2 relX=(texture2D(crags,clX*.156).xy-.5)*2.;
   vec2 relZ=(texture2D(crags,clZ*.156).xy-.5)*2.;
   vec3 dp=vec3(0.,relX.yx)*weights.x+vec3(cap.x,0.,cap.y)*weights.y+vec3(relZ,0.)*weights.z;
   normal=normalize(normal+mat3(viewMatrix)*(dp-N*dot(N,dp))*(.49+.91*hard-.34*mantled));
   `)
   .replace('#include <lights_fragment_end>',`
   #include <lights_fragment_end>
   reflectedLight.directDiffuse*=skyAccess.x;
   reflectedLight.indirectDiffuse*=mix(vec3(.58,.73,.96),vec3(1.),skyAccess.x);
   `)
 }
 return material
}

// A square quadtree. Vertices at a transition converge onto the exact
// triangles of their parent. A tile can then be removed without opening
// a crack at the boundary, even looking straight along a cliff edge.
const cells=24,row=cells+1,wide=cells+3
const indices=new Uint16Array(6*cells*cells)
for(let j=0,k=0;j<cells;j++)for(let i=0;i<cells;i++){
 const a=j*row+i,b=a+1,c=a+row,d=c+1
 indices[k++]=a;indices[k++]=c;indices[k++]=b
 indices[k++]=b;indices[k++]=c;indices[k++]=d
}
const samples=new Float32Array(wide*wide)
function patch(x,z,w){
 const pitch=w/cells,n=3*row*row
 const xyz=new Float32Array(n),normal=new Float32Array(n),parent=new Float32Array(n)
 for(let j=0,k=0;j<wide;j++)for(let i=0;i<wide;i++)samples[k++]=terrainY(x+(i-1)*pitch,z+(j-1)*pitch)
 const path=Array.from({length:row},(_,i)=>trail(x+i*pitch))
 for(let j=0,k=0;j<row;j++)for(let i=0;i<row;i++){
  const m=(j+1)*wide+i+1,h=samples[m]
  const u=x+i*pitch,v=z+j*pitch
  const dx=samples[m-1]-samples[m+1],dz=samples[m-wide]-samples[m+wide]
  const unit=1/sqrt(dx*dx+dz*dz+4*pitch*pitch)
  const d=(i&1)-wide*(j&1)
  xyz[k]=u;xyz[k+1]=h;xyz[k+2]=v
  normal[k]=dx*unit;normal[k+1]=2*pitch*unit;normal[k+2]=dz*unit
  parent[k]=.5*(samples[m-d]+samples[m+d])
  parent[k+1]=w===192?0:1/w
  parent[k+2]=path[i]
  k+=3
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.BufferAttribute(normal,3))
 g.setAttribute('stratum',new T.BufferAttribute(parent,3))
 g.setIndex(new T.BufferAttribute(indices,1))
 g.computeBoundingSphere()
 return g
}
export function ranges(world,weak=false){
 const group=new T.Group()
 group.name='The Divide'
 world.add(group)
 const material=strata(weak),tiles=new Map()
 offshore(group,material.userData.hills)
 let lastX=Infinity,lastZ=Infinity,lastReach=-1,serial=0
 function node(x,z,w){
  const half=w*.5,dist=max(abs(lastX-x-half),abs(lastZ-z-half))-half
  if(w>12&&dist<w*1.4){
   node(x,z,half);node(x+half,z,half);node(x,z+half,half);node(x+half,z+half,half)
   return
  }
  const id=(x*4096+z)*200+w
  let m=tiles.get(id)
  if(!m){
   m=new T.Mesh(patch(x,z,w),material)
   m.receiveShadow=true
   group.add(m);tiles.set(id,m)
  }
  m.userData.epoch=serial;m.visible=true
 }
 return function update(camera){
  const {x,z}=camera.position
  const reach=min(2060,2.4/(world.parent?.fog?.density||.001))
  // The original shore has dense coastal fog and its own ocean.
  group.visible=x< -123
  if(!group.visible||(max(abs(lastX-x),abs(lastZ-z))<.32&&abs(lastReach-reach)<24))return
  lastX=x;lastZ=z;lastReach=reach;serial++
  for(let i=1;i<=11;i++)for(let j=-6;j<6;j++){
   const u=-272-192*i,v=192*j
   if(max(abs(x-u-96),abs(z-v-96))<reach+96)node(u,v,192)
  }
  for(const [id,m] of tiles)if(m.userData.epoch!==serial){
   m.visible=false
   if(m.userData.epoch<serial-21){
    m.geometry.dispose();group.remove(m);tiles.delete(id)
   }
  }
 }
}

// Beyond the old strait, wind-sculpted islands break the horizon into
// several silhouettes. These lie entirely outside the walkable map.
function offshore(group,hills){
 const sea=new T.MeshLambertMaterial({color:0x226477})
 sea.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 surface=cameraPosition-inverseTransformDirection(normalize(vViewPosition),viewMatrix)*length(vViewPosition);
    float chop=sin(surface.x*.28+1.3*sin(surface.z*.091))*.11+sin(surface.z*.95+surface.x*.47)*.067;
    diffuseColor.rgb*=1.+chop*(1.-smoothstep(132.,500.,length(vViewPosition)));
   `)
   .replace('#include <fog_fragment>',`
    #include <fog_fragment>
    #ifdef USE_FOG
     float distanceToSea=length(vViewPosition);
     float fresnel=1.-clamp((cameraPosition.y+1.)/distanceToSea,0.,1.);
     float air=smoothstep(220.,1200.,distanceToSea);
     gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,air+(1.-air)*fresnel*fresnel*.38);
    #endif
   `)
 }
 const water=new T.Mesh(new T.PlaneGeometry(6400,6200).rotateX(-Math.PI/2),sea)
 water.position.set(-900,-1.05,0)
 group.add(water)
 const rock=new T.MeshLambertMaterial({vertexColors:true})
 rock.onBeforeCompile=shader=>{
  shader.uniforms.hills=hills
  shader.fragmentShader='uniform sampler2D hills;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   vec3 surf=cameraPosition-vec3(dot(vViewPosition,viewMatrix[0].xyz),dot(vViewPosition,viewMatrix[1].xyz),dot(vViewPosition,viewMatrix[2].xyz));
   vec2 ridgeUV=surf.xz+surf.y*vec2(.31,.43);
   float crag=texture2D(hills,ridgeUV*.007).g;
   float hush=texture2D(hills,ridgeUV*.052).g;
   diffuseColor.rgb*=.14+1.24*crag+1.94*hush;
  `).replace('#include <fog_fragment>',`
   #include <fog_fragment>
   #ifdef USE_FOG
    float altitude=surf.y;
    float mist=(.53-.48*smoothstep(.0,59.,altitude))*smoothstep(135.,705.,length(vViewPosition));
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,mist);
   #endif
  `)
 }
 const forest=new T.Color(0x254437),shrub=new T.Color(0x476037),ridge=new T.Color(0x645f52),sand=new T.Color(0x9b865f),tone=new T.Color()
 for(const [x,z,width,depth,peak] of [
  [-138,-228,107,71,66],[-39,214,129,84,86],[-179,343,94,105,73],
  [92,-319,194,163,105],[251,100,106,166,64],[154,-91,71,99,51],
  [358,-162,176,203,127],[514,318,264,279,194],[96,605,275,232,169],
  [304,-637,336,291,226],[580,-18,208,297,183],[827,344,314,343,231],
  [863,-486,339,428,266],[-113,-607,140,186,136],[-127,714,133,224,121]
 ]){
  const g=new T.PlaneGeometry(width*2,depth*2,27,25).rotateX(-Math.PI/2)
  const p=g.attributes.position,col=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){
   const u=p.getX(i),v=p.getZ(i),a=x+u,b=z+v
   const r=sqrt((u/width)**2+(v/depth)**2)
   const f=noise(a*.019,b*.014),fault=abs(noise(a*.009+b*.005,b*.012-a*.002))
   const rubble=noise(b*.068,a*.064)
   const h=max(-3,peak*(step(1,.11,r)*(.41+.71*fault+.38*f+.135*rubble)-.088))
   p.setXYZ(i,a,h,b)
   tone.copy(forest).lerp(shrub,.43+.4*f).lerp(ridge,step(.2,.81,h/peak))
   tone.lerp(sand,step(5,1,h)).multiplyScalar(.92+.4*rubble).toArray(col,3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals()
  group.add(new T.Mesh(g,rock))
 }
}
