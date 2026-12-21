import {outlands} from './outlands.js'
import {rainshed} from './coastgrowth.js'
import {catchment} from './coastsoil.js'
import {blocks} from './grove/coastline.js'
import {reaches} from './reaches.js'
import {district,height,ease,road} from './frontier.js'
import {spring,makeSpring} from './spring.js'
import {brush} from './brush.js'
import {cfg} from './tuning.js'
import {forage,interchangeable} from './forage.js'
import {materials as surfaces,habit,controls} from './strand.js'
import {seaSurface} from './swell.js'
import {palmCrown,palmMap,palmTrunk,understoryMap,coconutRoots} from './botany.js'
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js'
import {headland} from './headland.js'
import {track,ford,tintBasin,quarry} from './interior.js'
import {landmarks} from './expeditions.js'
import {choice,reserve,trips} from './options.js'
import {skyDome,hoofShade} from './daylight.js'
import {grove} from './grove.js'
import * as T from 'three'

const {sin,cos,hypot,exp,abs,max,min,pow}=Math
export const v=(...args)=>new T.Vector3(...args),cl=x=>max(0,min(x,1))
const smooth=x=>cl(x)**2*(3-2*cl(x))
export const bank=z=>6+sin(z*.2)*2+3*cos(.076*z)
export const river=z=>-10+3.2*sin(z*.17)
function original(x,z){
 const inland=bank(z)-x,r=hypot(x+13,(z-1)*.89)
 const sand=.12+.056*inland+.12*sin(z*.36+x*.35)+.07*cos(x*.54-z*.23)
 const woods=1.42+.45*sin(x*.23)*cos(z*.36)+.21*sin(x*.49+z*.23)+.045*max(0,-x-17)
 const flood=smooth((z+20)*.15)*smooth((30-z)*.15)
 const field=sand+(woods-sand)*smooth((inland-7)/17)
 return min(field*(1-flood*exp(-((x-river(z))**2)/8))-.42*flood*exp(-((x-river(z))**2)/6),.10+(42-r)*.22,1.4)-max(0,abs(z)-34)*.14
}
// The first seed's placement tests stay on the original surface to keep
// the thousands of seeded random decisions and all persisted IDs stable.
export function terrain(x,z){
 if(x<=-112)return height(x,z,0)
 const shore=original(x,z),upland=smooth((-x-4)/12),stream=abs(x-river(z))
 const ramp=smooth((z-8)/19)*smooth((-x-4)/9)
 const relief=(1.4+.75*sin(.25*x+.14*z)+.55*sin(.28*z-.23*x)+.25*cos(.54*x-.29*z))
 const hill=(upland*relief+2.75*ramp)*smooth((stream-1.9)/7)*smooth((shore+.1)/1.4)
 const dune=.18*sin(.77*x+.24*z)*sin(.41*z-.22*x)*smooth((shore-.15)/.71)*smooth((abs(z+5)-4)/9)
 let base=shore+hill+dune+(stream<3.6?ford(x,z)*smooth(1-stream/3.6):0)
 // Open upland above the basalt seam. The lusher north slope collects
 // runoff and the windswept lip falls away toward the river.
 const pasture=smooth((1.29-hypot((x+26)/13,(z+23)/7))/.72)
 const ridgeY=2.31+.092*(-z-20)+.31*cos(x*.49+z*.26)+.17*sin(z*.94+x*.22)
 base+=(ridgeY-base)*pasture
 // Scalloped western escarpment above the dry meadow. Its folds are
 // part of the walking surface, so animals and roots use the same height.
 const crest=smooth((-x-26)/13)*smooth((x+51)/10)*smooth((15-abs(z+23))/8)
 base+=crest*(1.63+.84*cos(.54*z+.22*x)+.67*sin(.53*x-.24*z))
 base+=pasture*(.32*sin(x*.59+z*.44)+.26*sin(z*.58-.22*x))
 // The sheltered floor is alluvial sediment. Blend into the existing
 // slopes outside the walls to keep the stream and banks continuous.
 if(z>18&&abs(x+18)<4){
  const inset=smooth((z-18)/4)*smooth((31-z)/3)*smooth((4-abs(x+18))/2.6)
  return base+(2.6+.07*cos(x+z*2)-base)*inset
 }
 return height(x,z,base)
}
export const group=(par,x=0,y=0,z=0)=>{let g=new T.Group;par?.add(g);g.position.set(x,y,z);return g}
export function mesh(par,g,m,x=0,y=0,z=0){
 let b=new T.Mesh(g,m);b.castShadow=b.receiveShadow=true;par?.add(b);b.position.set(x,y,z);return b
}
export const mat=(color,params={})=>new T.MeshStandardMaterial({color,roughness:.91,...params})
export function beam(par,m,a,b,r,t=r,n=8){
 const d=b.clone().sub(a),o=mesh(par,new T.CylinderGeometry(t,r,d.length(),n),m)
 o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());return o
}
export function structure(g,m,type){
 const {wood,rock,rope,leaves}=m
 const log=(a,b,r=.067)=>beam(g,wood,v(...a),v(...b),r)
 if(type==='fire'){
  for(let i=0;i<11;i++){
   let t=i*6.28/11
   mesh(g,new T.IcosahedronGeometry(1,0),rock,.49*cos(t),.08,.49*sin(t)).scale.set(.18,.14,.17);if(i%2===0)log([.39*cos(t),.11,.39*sin(t)],[-.1*cos(t),.35,-.1*sin(t)],.067)
  }
 }else{
 for(const x of [-1.5,1.5]){
  log([x,-.36,.95],[x,1.97,.95]);log([x,-.36,-1],[x,.79,-1])
  log([x,1.4,.95],[x*.69,1.86,.95]);log([x,2.02,1.17],[x,.65,-1.28])
 }
 for(const [y,z] of [[1.95,.95],[.77,-1],[.1,-.99]])log([-1.7,y,z],[1.7,y,z])
 for(let i=-8;i<=8;i++)log([i*.2,2,1.14],[i*.2,.7,-1.22],.034)
 for(let i=0;i<5;i++){
  const roof=mesh(g,new T.BoxGeometry(3.61,.115,.72),leaves,0,.77+.31*i,-1.1+i*.55)
  roof.rotation.x=-.51
 }
 for(let i=-8;i<=8;i++)log([i*.17,.02,-.95],[i*.17,.02,.75],.084)
 for(const x of [-1.5,1.5])for(let j=0;j<4;j++)beam(g,rope,v(x,1.78+.03*j,.95),v(x,1.81+.03*j,.95),.084)
 }
 return g
}
const pending=[]
let filterLevel=4
 export const textured=()=>Promise.all(pending)
 function texture(k,col=true){
 let finish
 pending.push(new Promise(done=>finish=done))
 let t=new T.TextureLoader().load((k.startsWith('grove/')||k.startsWith('strand/'))?'./'+k+'.webp':'./assets/tex/'+k+'.jpg',()=>finish(),undefined,()=>finish())
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=filterLevel
 if(col)t.colorSpace=T.SRGBColorSpace
 return t
}
export function island({scene,world:root,hemi,sun,sky,moonSprite,renderer,camera,addCircle,unStatic}){
 const world=group(root)
 world.name='The First Shore'
 // Profile of the inhabited spit for long views back down the gorge.
 // All trees, pickup meshes, beach shaders and collision objects remain
 // resident, but the high-detail render branch can be cut in one operation.
 const distantBed=new T.PlaneGeometry(290,82,84,24).rotateX(-Math.PI/2)
 const coastRim=distantBed.attributes.position
 for(let i=0;i<coastRim.count;i++){
  const x=coastRim.getX(i)-127,z=coastRim.getZ(i)
  const base=terrain(x,z)
  coastRim.setXYZ(i,x,base+(base>1?1.64+.9*sin(x*z):0),z)
 }
 distantBed.computeVertexNormals()
 const spit=new T.Mesh(distantBed,new T.MeshLambertMaterial({color:0x546238}))
 root.add(spit)
 let seed=1411
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const tint=(...a)=>new T.Color(...a)
 const weak=/swiftshader|llvmpipe/i.test(renderer.getContext().getExtension('WEBGL_debug_renderer_info')?renderer.getContext().getParameter(37446):'')
 filterLevel=weak?1:4
 const wood=mat(0xd5b093,{map:texture('bark_d')}),rock=mat(0x514f47,{map:texture('stone_d'),normalMap:texture('stone_n',false)}),leaves=mat(0xc7b084,{map:texture('thatch_d')}),rope=mat(0xaa8045)
 const materials={wood,rock,leaves,rope},scans=surfaces(weak)

 // Reserve point sources for the fire and held torch.
 for(const light of scene.children.slice())if(light.isPointLight&&!light.intensity)light.removeFromParent()
 sun.castShadow=true;sun.shadow.autoUpdate=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=true
 sun.shadow.mapSize.setScalar(weak?768:1536)
 sun.shadow.needsUpdate=true
 const cover=document.createElement("canvas");cover.width=2048;cover.height=1024
 const ink=cover.getContext("2d")
 ink.fillStyle="white";ink.fillRect(0,0,2048,1024)
 const imprint=document.createElement("canvas");imprint.width=imprint.height=64
 const cx=imprint.getContext('2d'),dark=cx.createRadialGradient(32,32,0,32,32,32)
 dark.addColorStop(0,"#383225");dark.addColorStop(.37,"#55482f93");dark.addColorStop(1,"#79532900")
 cx.fillStyle=dark;cx.fillRect(0,0,64,64)
 function stain(x,z,r){
  ink.drawImage(imprint,(x-r+285)*6.4,(z-r+40)*12.8,r*12.8,r*25.6)
 }
 const occlusionField=new T.CanvasTexture(cover)
 occlusionField.flipY=false
 const glade=(x,z)=>hypot((x+26)/11,(z+23)/5.8)
 const coverLevel=choice('plants')
 const items=[],trees=[],solids=[],scatter=new Map()
 function fixed(g,m,x,y,z,w=1,h=1,d=1,rot=0,cast=true){
   if(!cast&&hypot(x-spring.x-1,z-spring.z)<2.06&&(m.userData.plant||m.userData.fan||m===foliage||h>.37))return
   if(!cast&&(m.userData.plant||m.userData.fan||w<.3)){
    const gap=bedHeight(x,z)-terrain(x,z)
    if(Math.abs(gap)<.32)y+=gap
   }
   if(m.userData.plant||!cast&&m.userData.fan){
    for(const {start:[u,t]} of Object.values(trips))if(hypot(x-u,z-t)<3.45)return
    const lane=abs(x+2.6+1.8*sin(z*.34)),hash=abs(sin(x*981+z*87)*487.6)%1
    const retain=coverLevel==='b'?.27:coverLevel==='c'?.78:.66
    if(!m.userData.prairie&&(track(x,z)<1.68||hypot(x+31,z+12)<2.9||hash>retain||lane<1.18&&hash>.1||reserve(x,z)&&hash>.085))return
    if(hypot(x,z+7)<11||abs(x-river(z))<4.2||coverLevel==='b')h*=.66
   }
   if(m.userData.plant){ink.globalAlpha=m.userData.sedge?.56:.59;stain(x,z,m===understory.grass?.28*w:.67*w)}
   const k=m.uuid+cast+g.uuid+(cast&&m!==foliage&&m!==canopy?"":"/"+Math.floor(x/14)+"/"+Math.floor(z/14))
   if(!scatter.has(k))scatter.set(k,{g,m,cast,ls:[]})
   scatter.get(k).ls.push(new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromAxisAngle(v(0,1,0),rot),v(w,h,d)))
 }
 function stone(x,z,w,h,d,y=terrain(x,z)-.12,block=true){
   if(block&&(reserve(x,z)||glade(x,z)<1.08))return
   // The low river and its northern ravine carry moss, the ridge
   // breaks into ochre ledges. Keep exposed shoreline basalt distinct.
   const region=x< -225?chalkCliff:x< -175?ironCliff:x< -122?wetCliff:abs(x-river(z))<4.7||z>15&&x< -6?wetCliff:
    x< -13&&z< -13?ironCliff:x>22&&z>13?chalkCliff:cliffs
   const n=abs(sin(x*1.37+z*2.23)*137.41)%1
   const geo=h<1.93?crag:n<.27?wall:ledges[Math.floor((n-.27)*4.1)%3]
   const orient=.47*sin(z+x)+n*2.14
   // Key large bodies into steeply sloping ground. Keep the top, physical
   // contact proxy and instance scale consistent with each other.
   if(block&&h>1.3){
    const drop=Math.min(.54,.24*h,.47*Math.max(0,y-min(terrain(x+w,z),terrain(x-w,z),terrain(x,z+d),terrain(x,z-d))))
    y-=drop;h+=drop
   }
   fixed(geo,h>.58?region:rock,x,y,z,w,h,d,orient)
   if(block&&h>.52){let radius=.77*min(w,d);solids.push({x,z,r:radius,top:y+h*1.12,cameraRadius:max(w,d)*.96,rock:{extent:Math.max(w,d)*1.32,g:geo,m:new T.Matrix4().compose(v(x,y,z),new T.Quaternion().setFromAxisAngle(v(0,1,0),orient),v(w,h,d))}});addCircle(x,z,radius,y+h+.2)}
 }
 rock.map.repeat.set(3.4,2.1);rock.normalMap.repeat.copy(rock.map.repeat);rock.normalScale.setScalar(.84)
 // The visible erosional surface is also the collision proxy.
 function form(values){
  const g=new T.BufferGeometry(),p=[],n=[],uv=[]
  for(let i=0;i<values.length;i+=8){
   p.push(values[i],values[i+1],values[i+2])
   n.push(values[i+3],values[i+4],values[i+5])
   uv.push(values[i+6],values[i+7])
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
 }
 const [crag,wall,...ledges]=blocks.map(form)
 const cliffs=rock.clone()
 // Triplanar projections keep cliff strata in metres even on tall slabs.
 cliffs.normalMap=null
 cliffs.map=texture('strand/rock_face_03_Diffuse')
 cliffs.color.setHex(0xb1b5b5)
 const cliffNormal=texture('strand/rock_face_03_nor_gl',false)
 const wetCliff=cliffs.clone(),ironCliff=cliffs.clone(),chalkCliff=cliffs.clone()
 const cliffRegions=[cliffs,ironCliff,wetCliff,chalkCliff]
 // Mineable boulders and their shards use the same world-space relief.
 // Their scanned UVs contain folds that become visible at this scale.
 function ledge(material,zone,vein=false){
 material.userData.baseNormal=cliffNormal
 material.userData.relief={value:cliffNormal}
 material.onBeforeCompile=s=>{
  s.uniforms.stoneStrength={get value(){return cfg.stone*.01}};s.uniforms.reliefMap=material.userData.relief;s.uniforms.stoneRate={value:vein?.621:.213}
  s.vertexShader="varying vec3 rP,rN;\n"+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   mat4 stoneWorld=modelMatrix;
   #ifdef USE_INSTANCING
    stoneWorld=stoneWorld*instanceMatrix;
   #endif
   rP=(stoneWorld*vec4(position,1.)).xyz;
   rN=transpose(inverse(mat3(stoneWorld)))*normal;`)
  s.fragmentShader="uniform float stoneRate,stoneStrength;uniform sampler2D reliefMap;varying vec3 rP,rN;\n"+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 w=pow(abs(normalize(rN)),vec3(4.));w/=w.x+w.y+w.z;
   vec3 k=rP*stoneRate; k.y+=.036*sin(k.x*6.+k.z*1.5)+.023*sin(k.z*11.);
   vec3 stratum=w.x*texture2D(map,k.zy).rgb+w.z*texture2D(map,k.xy).rgb+w.y*texture2D(map,k.xz).rgb;
   vec3 band=texture2D(map,vec2(k.x+k.z+.37*sin(k.y),k.y*2.+sin(k.x+k.z)*.27)).rgb;
   float moisture=1.-smoothstep(2.,6.,abs(rP.x+10.-3.2*sin(rP.z*.17)));
   moisture=max(moisture,smoothstep(8.,19.,rP.z)*(1.-smoothstep(-11.,-2.,rP.x)));
   float fern=smoothstep(.04,.51,normalize(rN).y+.26*sin(k.x*1.76+k.y)+.15*sin(k.z*6.));
   vec3 moss=texture2D(map,vec2(k.z+k.x,k.y)*.37).rgb;
   float shadow=smoothstep(-.31,.27,normalize(rN).y+.1);
   float runoff=smoothstep(.22,.6,band.r+moss.r*.85+fern*.32);
   vec3 grit=texture2D(map,vec2(k.x+k.z*.68,k.y)*3.1).rgb;
   float bed=k.y*2.7+.51*k.x+.48*k.z+3.1*band.r+1.23*moss.g+1.42*grit.b+.45*sin(k.z*4.)+.24*sin(k.x*5.);
   float seam=smoothstep(.04,.18,abs(fract(bed)-.5)+.39*grit.r);
   vec3 stone=(stratum*1.03+.056)*(.68+1.22*band)*(.94+1.12*grit)*(.85+.15*seam);
   // Iron leaching follows bedding planes. Thin lichens gather on the
   // moist upper planes rather than a uniform green tint over all rock.
   float slopeY=normalize(rN).y;
   float outcrop=smoothstep(.047,.134,abs(fract(bed+.31*grit.b)-.5));
   stone*=mix(.78,1.,outcrop);
   float greenPatch=smoothstep(.26,.64,slopeY+.53*moss.g-.26*grit.b-.16*sin(1.7*rP.x));
   float talus=.73+1.17*smoothstep(.04,.44,grit.r+stratum.r*.48);
   stone*=talus;
   stone=mix(stone,vec3(.083,.098,.039)*(.59+grit.g*2.7),greenPatch*(.28+.47*moisture));
   float weather=smoothstep(.22,.48,grit.r+band.r*.67+.22*seam);
   stone=mix(stone,stone*vec3(1.12,1.03,.96),weather);
   float saturation=1.-smoothstep(.064,.35,rP.y+.093*band.g+.033*sin(k.x*14.+k.z*22.));
   stone*=mix(vec3(1.),vec3(.39,.48,.54),saturation);
   stone*=.85+.15*smoothstep(.35,2.4,rP.y);
   float oxides=smoothstep(.1,.38,stone.r-stone.b+.14*slopeY);
   stone=mix(stone,vec3(dot(stone,vec3(.29,.57,.14)))*vec3(.86,.95,1.05),.37*oxides+.16);
   stone*=.86+min(.51,grit.r*1.1);
   diffuseColor.rgb*=stone*mix(vec3(.58,.65,.71),vec3(.94,1.,1.05),shadow)
      *mix(vec3(1.),vec3(.39,.63,.31),max(fern,.78*runoff)*(.1+.71*moisture));
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,.24,saturation);
   `).replace('#include <normal_fragment_maps>',`
    // Blend height derivatives rather than unrelated normals across the
    // three projections. Retain the macro normal on smooth distant faces.
    vec2 sideX=texture2D(reliefMap,k.zy).xy*2.-1.;
    vec2 capY=texture2D(reliefMap,k.xz).xy*2.-1.;
    vec2 sideZ=texture2D(reliefMap,k.xy).xy*2.-1.;
    vec3 dp=vec3(0.,sideX.yx)*w.x+vec3(capY.x,0.,capY.y)*w.y+vec3(sideZ,0.)*w.z;
    vec3 fac=normalize(rN);
    float amount=1.-smoothstep(9.,42.,length(vViewPosition));
    normal=normalize(normal+mat3(viewMatrix)*(dp-fac*dot(fac,dp))*amount*.94*stoneStrength);
   `)
 }
 scans.rock(material,vein?2:0,zone)
 }
 for(const [zone,m] of cliffRegions.entries())ledge(m,zone)
 scans.rock(rock,1)
 const land=new T.PlaneGeometry(329,132,weak?410:770,weak?147:276);land.rotateX(-Math.PI/2);land.translate(-107.5,0,0)
 const lp=land.attributes.position,colors=[],ashTint=tint(0x484441),trackTint=tint(0xb28058)
 for(let i=0;i<lp.count;i++){
  const x=lp.getX(i),z=lp.getZ(i),y=terrain(x,z),k=sin(z*.78)*cos(x*.96)+sin(z*2+x*3)*.21
  lp.setY(i,y)
  let c=tint(0xb4966d).lerp(tint(0xfce3bf),.51+k*.31).lerp(tint(0x787942),smooth((y-.49)*2.4+k*.34)).lerp(tint(0x474524),smooth((y-.93)*1.7+k*.36))
  if(y>.06)tintBasin(x,z,c,ashTint,trackTint)
  c.lerp(tint(0x88964d),.76*smooth(1.7-glade(x,z)))
  if(x< -112&&y>.05){
   // Weathered margins follow the relief rather than the administrative
   // limits used for making goods in the regional workshops.
   const d=-x+.96*k+1.36*sin(.24*z)
   const top=tint(0x517042).lerp(tint(0xb17447),ease((d-166)/18)).lerp(tint(0x9e9058),ease((d-216)/18))
   c.lerp(top,.76*ease((-x-112)/11)).lerp(trackTint,.74*ease(1.52-road(x,z)+.21*k))
  }else if(x<-47&&y>.05)c.lerp(tint((district(x,z)||district(-55,z)).ink),.79*ease((-x-47)/9)*ease((x+112)/8)).lerp(trackTint,.5*ease(1.3-road(x,z)))
  c.multiplyScalar(.56+.44*smooth((y-.03)*5));colors.push(...c.toArray())
  land.attributes.uv.setXY(i,x/3.8,z/3.8)
 }
 land.setAttribute('color',new T.Float32BufferAttribute(colors,3));land.computeVertexNormals()
 const load=(file,srgb=true)=>texture('grove/'+file,srgb)
 const humus=texture("ground2_d"),turf=texture("meadow_d")
 const time={value:0},day={value:1}
 const soil=mat(0xfff9f0,{vertexColors:true,map:load('coast_sand_02'),normalMap:load('coast_sand_02_n',false),normalScale:new T.Vector2(.74,.74)})
 scans.sand(soil)
 // Profile components are loose grain size, rippling, wet line and wrack.
 const strand=controls('sand',[[1.,1.,1.,1.],[.63,.37,.74,1.35],[1.24,2.1,.69,.58],[.72,.59,1.45,1.62]].map(v=>new T.Vector4(...v)))
 const groundScan=catchment(load)
 soil.onBeforeCompile=s=>{
  s.uniforms.strandProfile=strand;s.uniforms.coastClock=time
  // The key light already projects a depth map. Sample the segment
  // from the shaded ground to the eye in the same shadow coordinates.
  s.vertexShader='varying vec4 lightEye;\n'+s.vertexShader.replace('#include <shadowmap_vertex>',`
   #include <shadowmap_vertex>
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    lightEye=directionalShadowMatrix[0]*vec4(cameraPosition,1.);
   #endif
  `)
  s.fragmentShader='varying vec4 lightEye;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    float mistRange=length(vViewPosition);
    float forwardScatter=max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction));
    float haze=0.;
    if(mistRange>1.2 && mistRange<26. && forwardScatter>.08){
     float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
     for(int i=0;i<6;i++){
      vec3 p=mix(lightEye.xyz,vDirectionalShadowCoord[0].xyz,(float(i)+jitter)/6.);
      if(min(min(p.x,p.y),min(1.-p.x,1.-p.y))>.001)
       haze+=texture2DCompare(directionalShadowMap[0],p.xy,p.z-.0004);
     }
     outgoingLight+=directionalLights[0].color*haze*.00018*min(mistRange,13.)*forwardScatter*forwardScatter*(1.-smoothstep(16.,26.,mistRange));
    }
   #endif
   #include <opaque_fragment>`)
  s.uniforms.humus={value:humus};s.uniforms.turf={value:turf};s.uniforms.cover={value:occlusionField}
  s.vertexShader='varying float beachY;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n beachY=position.y;')
  s.fragmentShader='varying float beachY;uniform float coastClock;uniform vec4 strandProfile;uniform sampler2D humus,cover,turf;\n'+s.fragmentShader.replace('#include <map_fragment>',`
   vec3 localAO=texture2D(cover,(vMapUv*3.8+vec2(285.,40.))/vec2(320.,80.)).rgb;
   float inland=max(1.-smoothstep(.13,.51,vColor.r),.92*(1.-localAO.r));
   float trail=texture2D(humus,vMapUv*.37).g;
   inland=smoothstep(.08,.88,inland+.41*trail);
   float wash=texture2D(humus,vMapUv*.39).r;
   float tideBand=texture2D(map,vMapUv*.54+wash*.033).g;
   vec3 loam=texture2D(humus,vMapUv*1.54).rgb;
   vec3 sandTex=texture2D(map,vMapUv*1.33*strandProfile.x).rgb;
   sandTex=mix(sandTex,texture2D(map,vec2(vMapUv.y,-vMapUv.x)*1.91).rgb,.12+.17*trail);
   vec2 shoreP=vMapUv*3.8;
   float breaker=shoreP.x*1.66+coastClock*1.81+.77*sin(.42*shoreP.y)+.32*cos(.94*shoreP.y);
   float washHeight=.046*sin(breaker-.66)*smoothstep(-2.,4.,shoreP.x);
   float wet=1.-smoothstep(.028,.247*strandProfile.z,beachY+.074*loam.r-washHeight);
   float film=1.-smoothstep(.036,.127,beachY+.037*loam.r-washHeight);
   // Parallax occlusion on the dry, granular layer nearest the eye.
   // Bake the vertical profile from the fine sand and grit texture.
   vec2 detailUV=vMapUv*5.31*strandProfile.x;
   vec2 dx=dFdx(detailUV),dy=dFdy(detailUV);
   float nearGrain=(1.-smoothstep(2.2,6.,length(vViewPosition)))*(1.-wet);
   if(nearGrain>.01){
    vec3 eye=normalize(vViewPosition*mat3(viewMatrix));
    vec2 shift=eye.xz*(.018*nearGrain/max(.4,abs(eye.y)));
    float depth=0.;
    for(int layer=0;layer<6;layer++){
     float layerHeight=textureGrad(map,detailUV,dx,dy).r;
     if(depth>1.-min(1.,layerHeight*2.7))break;
     detailUV-=shift/6.;depth+=.16667;
    }
   }
   float fine=textureGrad(map,detailUV,dx,dy).r;
   float grain=.75+1.21*fine;
   // Small scour channels and dark grains left as the wash recedes.
   float bend=.41*sin(shoreP.y*1.37+3.*wash)+.76*tideBand;
   float dunes=sin(shoreP.x*32.+5.7*bend+2.6*loam.b+2.3*sin(shoreP.y*3.1)+fine);
   float tidal=smoothstep(.022,.071,beachY)*(1.-smoothstep(.19,.41,beachY));
   grain*=1.+.117*dunes*tidal*(1.-smoothstep(8.,24.,length(vViewPosition)));
   vec2 coast=vMapUv*vec2(57.,12.);
   float ripples=sin(coast.x+3.*sin(coast.y*.56)+2.*fine);
   vec3 grains=mix(vec3(.16,.153,.147),sandTex,.91)*2.57*grain;
   grains*=mix(vec3(1.02,1.055,1.17),vec3(.74,.82,.95),wet);
   grains*=mix(vec3(1.),vec3(.45,.44,.49),tidal*smoothstep(.21,.32,trail+loam.g*.24));
   grains*=.64+min(.78,tideBand*2.4);
   grains=mix(grains,loam*3.9,smoothstep(.19,.41,wash)*.37);
   // Bands of fine and coarse sand left by the tide. Veins of dark
   // shell fragments catch along the lee side of shallow ripples.
   float shell=smoothstep(.19,.39,loam.r+wash*.38);
   float wrinkle=sin(coast.x*.31+1.53*sin(coast.y*.44)+wash*14.);
   grains*=.93+(.09*ripples*(.38+wet)+.08*wrinkle)*strandProfile.y;
   grains=mix(grains,grains*vec3(.61,.55,.49),shell*smoothstep(-.4,.74,wrinkle));
   grains*=mix(vec3(1.),vec3(.64,.74,.85),smoothstep(.41,.89,beachY)*.45);
   // The sheltered side of each dune retains litter and damp silt.
   // Heavy minerals settle on the high water mark in nested, broken
   // arcs. Fine salt dries first on the sunward edge of each ridge.
   float height=beachY+.074*(wash-.47)+.043*(loam.r-.21);
   float ridge=height*72.+.48*wrinkle+1.4*wash;
   float wrack=1.-smoothstep(.007,.048*strandProfile.w,abs(height-.196-.022*wrinkle));
   float sparkle=smoothstep(.28,.68,sandTex.r+.37*loam.g);
   grains*=1.+(.094*sin(ridge)*(1.-smoothstep(.62,2.1,fwidth(ridge)))-.21*wrack*(1.-sparkle))*(1.-smoothstep(.19,.46,height));
   grains=mix(grains,grains*vec3(.47,.44,.49),wrack*smoothstep(.19,.53,loam.r+.21*wrinkle));
   grains*=mix(vec3(.71,.81,.92),vec3(.94,.95,.98),smoothstep(.04,.31,height));
   float strand=smoothstep(.19,.62,beachY+.34*wash-.21*shell);
   grains=mix(grains,grains*(.61+loam)*vec3(.94,.9,.76),strand*.68);
   float runoff=smoothstep(.17,.57,trail+loam.g*.45);
   vec3 earth=mix(vec3(.085,.061,.043)+loam*vec3(1.39,1.17,.83),vec3(.11,.164,.063)+loam*vec3(1.16,1.69,.75),runoff);
   // An irregular wrack line and low humus collect together on the
   // lee side of the dune. Keep only the lowest swash band saturated.
   vec3 peat=texture2D(humus,vec2(-vMapUv.y,vMapUv.x)*.84+trail*.15).rgb;
   float jumble=smoothstep(.085,.385,wash*.51+peat.g*.83+.42*loam.r);
   float shoulder=beachY+.22*wash-.17*shell+.17*(jumble-.5)+.086*wrinkle;
   float bank=smoothstep(.29,.92,shoulder);
   float litter=smoothstep(.29,.65,shoulder)*smoothstep(.06,.68,.46*inland+.81*jumble+.19*trail-.15*fine);
   inland=mix(inland,max(inland,litter),.81);
   float turfEdge=clamp(smoothstep(.45,1.18,shoulder)*.39+.65*inland,0.,1.);
   vec3 mossy=texture2D(turf,vMapUv*.91+vec2(.11*jumble,.13*wash)).rgb;
   vec3 mulch=earth*(.55+.41*jumble)+peat*vec3(.19,.28,.21);
   earth=mix(mulch,mossy*vec3(1.13,1.38,.83)+mulch*.33,smoothstep(.46,1.33,turfEdge+.46*trail-.29*wash)*.83);
   grains=mix(grains,earth*1.17,bank*(.56+.36*sin(vMapUv.y*1.4)));
   diffuseColor.rgb*=mix(vec3(.21),vec3(1.),localAO)*mix(grains,earth,inland)*mix(vec3(1.),vec3(.53,.58,.64),wet);
   diffuseColor.rgb*=.78+.68*texture2D(map,.25*vMapUv).r;
   // Granular layers follow mineral grain and root zone humidity.
   float patchy=clamp(smoothstep(.39,.84,beachY)*inland,0.,1.);
   diffuseColor.rgb*=mix(vec3(.94,1.015,1.15),vec3(.69,1.22,1.02),patchy);
   diffuseColor.rgb*=.68+min(.77,sandTex.g*2.+loam.g*.45);
   diffuseColor.rgb+=mossy*localAO*.19*patchy;
   // Larger grains stay readable under the woodland canopy, with flecks
   // of leaf litter between them. Fall back to the macro layer in the fog.
   float fleck=smoothstep(.22,.37,peat.r*.92+loam.r*.59);
   float exposed=patchy*(1.-smoothstep(8.,25.,length(vViewPosition)));
   diffuseColor.rgb*=mix(vec3(1.),vec3(.69)+vec3(1.48,.93,.68)*fleck+1.24*loam,exposed);
   // Overlapping refracted bands modulate the lit seabed only.
   if(beachY<.056&&length(vViewPosition)<16.){
    vec2 p=shoreP*vec2(8.9,6.1)+vec2(.73,-.51)*coastClock;
    float edge=abs(sin(p.x+sin(1.34*p.y))+cos(p.y+sin(.83*p.x+.47*coastClock)));
    float lightPool=1.-smoothstep(.05,.35,edge);
    float mask=(1.-smoothstep(-.14,.056,beachY))*(1.-smoothstep(7.,16.,length(vViewPosition)));
    diffuseColor.rgb*=1.+mask*(.46*lightPool-.046);
   }
   vec2 meadow=(vMapUv*3.8+vec2(31.,23.))/vec2(18.,11.);
   float clearing=1.-smoothstep(.54,1.19,length(meadow)+loam.r*.23-.13*jumble+.044*wrinkle);
   float downs=smoothstep(-130.,-108.,shoreP.x)*smoothstep(49.,62.,-shoreP.x)*(1.-smoothstep(6.,13.,abs(shoreP.y)+jumble*2.5))*smoothstep(.2,1.15,beachY);
   // Exposed strata in the split, pale windswept turf past the ridge.
   if(shoreP.x< -126.){
    float ledge=smoothstep(170.,182.,-shoreP.x+3.*wrinkle)*(1.-smoothstep(219.,230.,-shoreP.x+2.*wrinkle));
    float layer=smoothstep(.18,.92,fract(beachY*.74+.15*loam.b+.03*shoreP.y));
    diffuseColor.rgb*=mix(vec3(1.),vec3(1.7,.91,.72)*(.81+.45*layer+.21*wrinkle),ledge);
    clearing=max(clearing,smoothstep(219.,235.,-shoreP.x)*smoothstep(7.,11.,beachY)*smoothstep(.19,.75,jumble)*.78);
   }
   clearing=max(clearing,downs*(.58+.29*jumble));
   if(clearing>.001){
    vec3 grass=texture2D(turf,vMapUv*1.72).rgb;
    float dry=smoothstep(.04,.31,trail+loam.r*.18);
    vec3 hay=(grass*1.37+.036)*mix(vec3(.74,1.1,.64),vec3(1.23,1.09,.72),dry);
    diffuseColor.rgb=mix(diffuseColor.rgb,hay*(.52+.48*localAO.r),clearing);
   }`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor,.84+.12*jumble,inland);roughnessFactor=mix(roughnessFactor,.51,wet);roughnessFactor=mix(roughnessFactor,.184,film*(.91+.09*wrinkle));`)
  groundScan(s)
 }
 // One shared vertex grid preserves normals at the boundaries. Compact
 // visible cells into a single draw only when the set of tiles changes.
 mesh(world,land,soil).castShadow=false
 const groundPatches=[],cols=land.parameters.widthSegments,rows=land.parameters.heightSegments
 // Sample the *rendered* ground at the contact point of small objects.
 // The lower resolution mesh can differ by centimetres from the height
 // function, enough to leave gravel suspended over concave terrain.
 function bedHeight(x,z){
  const u=(x+272)*cols/329,v=(z+66)*rows/132
  const i=Math.floor(u),j=Math.floor(v)
  if(i<0||j<0||i>=cols||j>=rows)return terrain(x,z)
  const k=i+j*(cols+1),f=u-i,g=v-j
  const a=lp.getY(k),b=lp.getY(k+1),c=lp.getY(k+cols+1),d=lp.getY(k+cols+2)
  return f+g<1?a+(b-a)*f+(c-a)*g:d+(b-d)*(1-g)+(c-d)*(1-f)
 }
 const tile=Math.ceil(cols/20),vertex=v()
 for(let row=0;row<rows;row+=tile)for(let col=0;col<cols;col+=tile){
  const indices=[],box=new T.Box3()
  for(let z=row;z<Math.min(row+tile,rows);z++)for(let x=col;x<Math.min(col+tile,cols);x++){
   const k=(z*cols+x)*6
   for(let j=k;j<k+6;j++){
    const i=land.index.array[j]
    indices.push(i);box.expandByPoint(vertex.fromBufferAttribute(lp,i))
   }
  }
  groundPatches.push({indices:new land.index.array.constructor(indices),box})
 }
 land.index.setUsage(T.DynamicDrawUsage)
 function visibleGround(){
  let changed=false
  for(const g of groundPatches){
   const keep=frustum.intersectsBox(g.box)&&g.box.distanceToPoint(camera.position)<(weak?89:143)
   if(keep!==g.keep){changed=true;g.keep=keep}
  }
  if(!changed)return
  let offset=0
  for(const g of groundPatches)if(g.keep){
   land.index.array.set(g.indices,offset);offset+=g.indices.length
  }
  land.setDrawRange(0,offset)
  land.index.clearUpdateRanges();land.index.addUpdateRange(0,offset)
  land.index.needsUpdate=true
 }
 const seaGeo=new T.PlaneGeometry(460,460,weak?116:216,weak?76:152);seaGeo.rotateX(-Math.PI/2)
 // Concentrate the water mesh at the playable strand. Sparse outer rings
 // still reach the horizon without tessellating hundreds of empty metres.
 const seaGrid=seaGeo.attributes.position
 const offshore=(x,m)=>m*(x/230)+(230-m)*(x/230)**9
 for(let i=0;i<seaGrid.count;i++)seaGrid.setXYZ(i,6+offshore(seaGrid.getX(i),28)+min(0,seaGrid.getX(i)+50)*1.32*smooth((-seaGrid.getX(i)-50)/100),0,offshore(seaGrid.getZ(i),48))
 // The upper ridge is one continuous surface beyond the playable beach.
 const highland=new T.PlaneGeometry(182,45,weak?66:128,weak?16:32)
 highland.rotateX(-Math.PI/2)
 const ridge=highland.attributes.position,coverTone=[]
 for(let i=0;i<ridge.count;i++){
  const x=ridge.getX(i)-19,z=ridge.getZ(i)+64
  const f=(a,w)=>exp(-((x-a)**2+(z-64)**2)/(w*w))
  const height=2.3+f(-30,21)*21+f(-41,9)*12+f(33,8)*11+f(-5,14)*10
  const detail=sin(x*.34+z*.14)+.63*cos(z*.61+x*.42)+.42*sin(x*2.2+z*1.1)
  ridge.setXYZ(i,x,height*(1+.137*detail)*smooth((z-42)/14)-3,z)
  coverTone.push(...tint(0x153127).lerp(tint(0x3a5043),cl(.48+.31*detail)).toArray())
 }
 highland.setAttribute('color',new T.Float32BufferAttribute(coverTone,3))
 highland.computeVertexNormals()
 const upland=mesh(world,highland,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
 upland.castShadow=upland.receiveShadow=false
 // Sample the actual beach and riverbed. Moving foam follows the uneven
 // edge while translucent shallows expose the bottom close to shore.
 const size=512,span=size*2,tide=new Uint8Array(span*size)
 for(let j=0;j<size;j++)for(let i=0;i<span;i++)
  tide[j*span+i]=Math.round(255*cl(.5+bedHeight((i+.5)*320/span-285,(j+.5)*80/size-40)*.5))
 const bed=new T.DataTexture(tide,span,size,T.RedFormat)
 bed.minFilter=bed.magFilter=T.LinearFilter;bed.needsUpdate=true
 const ocean=mesh(world,seaGeo,seaSurface(time,day,bed,sky.material))
 ocean.castShadow=false;ocean.receiveShadow=true
 // Crown geometry uses its own seed. Preserve all old world positions.
 for(let i=0;i<21*29;i++)r()
 const foliage=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 // Folded juvenile broad leaves. Change curvature and colour along each
 // blade, with the petiole buried below the sampled height.
 function undergrowth(){
  const a=[],c=[],idx=[]
  for(let i=0;i<10;i++){
   const t=2.4*i,x=cos(t),z=sin(t),h=.5+.5*cos(i*33),reach=.63-h*.31
   const tone=tint(0x193923).lerp(tint(0x7d9e39),h*.58)
   for(let j=0;j<=6;j++){
    const u=j/6,r=reach*u,base=(.81+.51*h)*u-.64*u*u-.052
    const w=.102*sin(3.14159*u)**.89*(.84+.25*sin(16*i))
    for(let k=-1;k<2;k++){
     const n=a.length/3
     const twist=k*w*sin(4*u+i)*.39
     a.push(r*x+z*k*w,base+twist-.29*abs(k)*w,r*z-x*k*w)
     const b=(.17+.76*u)*(!k?1.29:.78)
     c.push(tone.r*b,tone.g*b,tone.b*b)
     if(k>-1&&j)idx.push(n-4,n-3,n,n-4,n,n-1)
    }
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx)
  g.computeVertexNormals();return g
 }
 const ridingDepth={value:0}
 // Keep grass blades from hiding the short plants you can gather.
 // Filtering at emission preserves the random sequence of the grove.
 const forageCells=new Map()
 const cell=(x,z)=>Math.floor(x)*128+Math.floor(z)
 function coverPlant(g,m,x,y,z,...rest){
  const plants=forageCells.get(cell(x,z))
  if(plants&&m.userData.plant&&plants.some(a=>(a.x-x)**2+(a.z-z)**2<.24))return
  fixed(g,m,x,y,z,...rest)
 }
 const understory=grove({fixed:coverPlant,terrain,river,time,weak,load,ridingDepth})
 scans.bark(understory.bark)
 const fans=[0,1,2,3].map(i=>interchangeable('palm',style=>palmCrown(weak,i,style)))
 // Exposed palms shed older leaves. In humid hollows a few broad fan
 // crowns interrupt the fine leaflets. Manual comparisons still win.
 const stormFan=interchangeable('palm',style=>palmCrown(weak,1,style||3))
 const valleyFan=interchangeable('palm',style=>palmCrown(weak,2,style||1))
 const palms=fans[0],fern=undergrowth()
 for(let i=0;i<12*13;i++)r()
 const canopy=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:palmMap(weak),alphaTest:.32})
 foliage.onBeforeCompile=sh=>{
  sh.uniforms.sunlight=day;sh.uniforms.clock=time
  sh.vertexShader='uniform float clock; varying vec3 localLeaf;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   localLeaf=position;
   vec3 origin=modelMatrix[3].xyz;
   #ifdef USE_INSTANCING
    origin+=instanceMatrix[3].xyz;
   #endif
   float wave=sin(1.3*clock+origin.x+position.z*.53+.74*origin.z);
   wave+=.37*sin(2.42*clock+position.x*2.7+.61*modelMatrix[3].z);
   float span=dot(position.xz,position.xz);
   transformed.x+=.012*wave*span;
   transformed.z+=.006*sin(clock*1.45+origin.x*.58+position.z)*span;
   transformed.y+=dot(position.xz,position.xz)*.012*wave;
  `)
  sh.fragmentShader='uniform float sunlight; varying vec3 localLeaf;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float u=length(localLeaf.xz), striation=sin(82.*u+17.*localLeaf.y);
   diffuseColor.rgb*=.93+.047*striation+.048*sin(u*201.);
   diffuseColor.rgb*=mix(vec3(.74,.85,.82),vec3(1.05,.99,.84),smoothstep(.2,2.7,u));
  `).replace('#include <opaque_fragment>',`
    float blade=smoothstep(.34,2.1,u);
    outgoingLight*=vec3(.92,.97,.94)*mix(.58,1.06,blade);
    outgoingLight+=sunlight*diffuseColor.rgb*.13;
    #if NUM_DIR_LIGHTS > 0
     float back=max(0.,-dot(directionalLights[0].direction,normal));
     outgoingLight+=diffuseColor.rgb*directionalLights[0].color*vec3(.225,.247,.097)*back*blade;
    #endif
    #include <opaque_fragment>`)
 }

 // Clear only the obstructing portion of a frond. Removing an entire
 // crown exposed sawn-off looking trunks at the edge of the frame.
 const leafLighting=foliage.onBeforeCompile
 canopy.onBeforeCompile=sh=>{
  leafLighting(sh)
  sh.uniforms.ridingDepth=ridingDepth
  sh.fragmentShader='uniform float ridingDepth;\n'+sh.fragmentShader.replace('#include <alphatest_fragment>',`
   #include <alphatest_fragment>
   if(ridingDepth>0. && vViewPosition.z<ridingDepth-1.42){
    float radius=length(vViewPosition.xy)/max(.001,vViewPosition.z);
    // Only cut a sightline through overlapping fronds. The solid palm
    // heart covers the wood even directly beneath a flying mount.
    float amount=max(1.-smoothstep(.31,.77,length(localLeaf)),smoothstep(.116,.33,radius));
    float fade=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    if(amount<fade)discard;
   }
  `)
 }
 // A root-initiation zone of coarse adventitious roots. It remains at
 // ground level when a trunk is severed, just like the remaining stump.
 const trunk=palmTrunk(weak),rootPlate=coconutRoots(weak)
 const rootFibreMat=new T.MeshStandardMaterial({roughness:.92,vertexColors:true,side:T.DoubleSide})
 const fringe=[],rim=[]
 function tree(x,z,k,angle,live=true){
  // The head and jaw reach well past the mount's travel limit. Keep
  // those palms interactive and append them after all existing save IDs.
  if(!live&&(abs(z)>=36||x<=-50)&&abs(z)<41.6&&x> -55){
   rim.push([x,z,k,angle]);return
  }
  if(!live&&abs(z)<36&&x> -50){
   // Append newly reachable palms after the original save IDs.
   fringe.push([x,z,k,angle]);return
  }
  if(reserve(x,z)||Object.values(trips).some(t=>hypot(x-t.start[0],z-t.start[1])<1.6))return
  // Keep the seeding coordinates so clearing two palms from the ore
  // approach does not renumber any of the trees in a saved world.
  const sourceZ=z
  if(glade(x,z)<1.03||x> -55&&x< -27&&abs(z+23)<6.4)z=-23+(z< -23?-1:1)*(6.1+1.6*abs(cos(3.21*x+z)))
  if(x> -55&&x< -23&&abs(z+23)<10)z+=Math.sign(z+23)*2.1*(1+sin(x*1.7+z))
  if(x< -25&&x> -32&&abs(z+12.6)<.9)z+=x< -28?-2.28:1.75
  // Keep the narrow entrance between the basalt pillars traversable.
  // sourceZ above preserves the placement stream and existing stump IDs.
  if(hypot(x+29.9,z+9.3)<.45)z=-16.2
  // Wind-pruned trees on the exposed upper slope leave the skyline
  // open. Conserve tree identity and adjust trunk resistance to match.
  k*=1-.42*smooth((-x-24)/7)*smooth((13-abs(z+23))/6)
  let y=terrain(x,z)
  if(!live){fixed(trunk,understory.bark,x,y,z,k,k,k,angle);fixed(palms,canopy,x+.42*k*cos(angle),y+5.49*k,z-.42*k*sin(angle),k,k,k,angle);return}
  const root=group(world,x,y,z),top=group(root);top.rotation.y=angle;top.scale.setScalar(k)
  mesh(top,trunk,understory.bark)
  if(x> -40)fixed(rootPlate,rootFibreMat,x,terrain(x,z)-.024,z,k,k,k,angle,false)
  const shape=abs(sin(x*5.2+z*2.7)*31.8)%1
  const crown=shape<.18?stormFan:shape<.36&&(x< -3||z>10)?valleyFan:fans[Math.floor(abs(sin(x*3+z)*17))%4]
  const fronds=mesh(top,crown,canopy,.42,5.49,0)
  fronds.scale.set(1+.26*sin(x*3),.87+.28*cos(z*4),1+.21*cos(x+z))
  fronds.rotation.set(.21*cos(z),x*.7,.19*sin(z))
  const id=trees.length,body=addCircle(x,z,.2*k,12)
  ink.globalAlpha=.87;stain(x,z,1.15*k)
  const t={id,root,x,z,sourceZ,k,body,hp:3,kind:'palm',r:.19*k};items.push(t);trees.push(t)
 }
 tree(-1.25,-5.55,1.04,3);tree(-3.7,-8.8,.98,1);tree(4.2,17,.88,.3)
 for(let i=0;i<590;i++){
  let x=r()*66-54,z=r()*84-42,y=terrain(x,z)
  if((x>0&&z>-14&&z<15)||original(x,z)<.69||hypot(x,z+8)<6||hypot(x+18,z-25)<7||abs(x-river(z))<3.4||abs(x+3*sin(z*.2))<1.7)continue
  if(trees.some(t=>hypot(t.x-x,t.sourceZ-z)<3.1))continue
  tree(x,z,.75+r()*.95,r()*6.28,hypot(x+13,z)<37)
 }
 for(const args of [...fringe,...rim]){
  if(!trees.some(o=>hypot(o.x-args[0],o.sourceZ-args[1])<3.1))tree(...args)
 }
 for(let i=0;i<2500;i++){
  let x=r()*62-49,z=r()*78-39,y=terrain(x,z)
  if(original(x,z)<.44||hypot(x,z+8)<2.5)continue
  let k=.32+r()**2*1.43
  const roll=r();if(roll<.09)fixed(fern,foliage,x,y-.04,z,k,k,k,roll*70,false)
 }
 // Sea stacks, ridge and basalt overhang at the head of the river.
 for(let i=0;i<77;i++){
   const t=i*.117,x=-15+cos(t)*53,z=sin(t)*52
   if(x>13&&abs(z)<36)continue
   let w=5+r()*7,height=(7+r()*11)*(.91+.45*cos(t*11)),d=6+r()*6
   if(x< -43&&abs(z+23)<12)height*=.26
   if(i===7){
    const mount=group(world,x,-2.36,z)
    mount.rotation.y=.53
    const base=mesh(mount,crag,cliffs)
    base.scale.set(w*1.14,2.54,d*.7)
    const peak=mesh(mount,wall,cliffs);peak.scale.set(w*.91,7,d*.7)
    // Only the distant, unreachable stack has a through arch. Keep the
    // old rock as a fallback if an older cache lacks its asset.
    pending.push(fetch(new URL('./grove/stack.bin',import.meta.url)).then(r=>{
     if(!r.ok)throw Error('Missing sea arch')
     return r.arrayBuffer()
    }).then(data=>{
     const n=new DataView(data).getUint32(0,true)
     const g=new T.BufferGeometry()
     g.setAttribute('position',new T.BufferAttribute(new Float32Array(data,4,n*3),3))
     g.setAttribute('uv',new T.BufferAttribute(new Float32Array(n*2),2))
     g.setIndex(new T.BufferAttribute(new Uint16Array(data,4+n*12),1))
     g.computeVertexNormals()
     peak.geometry=g;peak.scale.set(8.7,9.3,5.25)
    }).catch(()=>{}))
   }else stone(x<-42?x-236:x,z,w,height*(.37+.64*smooth((-x-1)/32)),d,-3,false)
 }
 for(let i=0;i<9;i++){
  const x=76+sin(i*1.51)*7,z=24+cos(i*.43)*13
  const w=4+r()*4,h=3+r()*15,d=4+r()*6
  stone(x,z,w,h*.86,d,-3,false)
  if(h>11)stone(x-2.7,z+d*.68,w*.69,h*.69,d*.78,-3,false)
 }
 for(let i=0;i<78;i++){
   let x=r()*56-44,z=r()*65-31
   if((x>0&&z>-14&&z<15)||hypot(x,z+8)<8||abs(x-river(z))<3||hypot(x+18,z-25)<7||abs(x)<4)continue
   let k=.5+2.2*r();stone(x,z,k,k*(.5+r())*(x< -32&&abs(z+23)<7?.42:1),k*.95)
 }
 for(let j=0;j<5;j++){
  for(let b of [-1,1])stone(-18+4*b,22+j*2,2.25,6+r()*4,2.15)
  stone(-18,22+j*2,4.7,2.7+r(),2.6,terrain(-18,22+j*2)+5.76,false)
 }
 stone(-18,31,4.4,8,2);stone(-18,27,1.4,1.25,1.3)
 items.push({kind:'vein',x:-18,z:26.3})
 const seam=mat(0x283036,{metalness:.24,roughness:.25,map:rock.map,normalMap:rock.normalMap})
 for(let i=0;i<19;i++)fixed(crag,seam,-18+sin(i*4)*1.3,terrain(-18,26.1)+.49+r()*.62,26.1+.22*cos(i),.23,.09+r()*.3,.19,i)
 const pebble=new T.IcosahedronGeometry(1,0)
 for(let i=0;i<2000;i++){
  let x=r()*23-10,z=r()*62-31,y=terrain(x,z),k=.021+r()**3*.082
  if(y>0)fixed(pebble,rock,x,y,z,k,.45*k,k*.73,r()*6,false)
 }
 // Pebble bars fan out along the tide line. Their fine edges sit below
 // walking height, leaving the full-size boulders as the collision shapes.
 for(let i=0;i<81;i++){
  const z=sin(i*2.399)*30,x=bank(z)-1.9+cos(i*8)*1.6
  if(hypot(x,z+8)<3.15)continue
  for(let j=0;j<8;j++){
   const t=i+j*2.4,d=.238*Math.sqrt(j),u=x+d*cos(t),w=z+1.45*d*sin(t),h=terrain(u,w)
   if(h<-.08||h>.56)continue
   const size=(.083+.066*cos(i*23))*(1-j*.111)
   fixed(pebble,rock,u,h-.011,w,size*1.73,size*.69,size,t,false)
  }
 }
 // Tidal wrack runs parallel to the foam. Accumulate dark fragments
 // in the scallops, and pale, broken shell on the higher dry berm.
 const chips=new T.IcosahedronGeometry(1,0)
 const chalk=mat(0xe4cda2,{roughness:.7}),kelp=mat(0x5c4832)
 for(let i=0;i<195;i++){
  const z=30*sin(i*2.399),seed=sin(i*18.714)
  const strand=.136+.048*cos(z*.91)+.025*seed
  let x=bank(z)
  for(let u=0;u<8;u++)x+=cl((terrain(x,z)-strand)*6+.5)*1.6-.8
  if(x<.5||terrain(x,z)>.29)continue
  for(let j=0;j<9;j++){
   const a=i*11.231+j*5.61,r=.017+.022*(.5+.5*sin(a*7))
   const X=x+cos(a*3.11)*.19,Z=z+sin(a*1.89)*.79,Y=terrain(X,Z)
   if(Y<.04||Y>.32)continue
   const pale=j%4===0
   fixed(chips,pale?chalk:kelp,X,Y+.004,Z,r*(pale?1:.64),r*.42,r*(pale?.79:2.41),a*.24,false)
  }
 }
 const looseItems=[]
 const fibreMat=foliage.clone();fibreMat.onBeforeCompile=foliage.onBeforeCompile
 const {fibre,berries,seeds,woodMat,rockMat,branch,flotsam,stone:handStone}=forage(wood,understory.stoneMat,understory.stone)
 woodMat.normalMap=texture('bark_n',false)
 woodMat.normalScale.set(.66,.66)
 woodMat.roughness=.81
 materials.beach={shape:handStone,surface:rockMat}
 const rind=mat(0xffffff,{vertexColors:true,roughness:.48,side:T.DoubleSide})
 function pickup(x,z,kind){
  const y=bedHeight(x,z),o=group(x< -272?root:world,x,y,z)
  if(kind==='frond'||kind==='fruit'||kind==='seed'){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const id=cell(x+i,z+j)
    if(!forageCells.has(id))forageCells.set(id,[])
    forageCells.get(id).push({x,z})
   }
  }
  if(kind==='frond'){
   mesh(o,fibre,fibreMat).rotation.y=x*3+z
  }else if(kind==='fruit'||kind==='seed'){
   ink.globalAlpha=.8;stain(x,z,.76)
   mesh(o,kind==='fruit'?berries:seeds,rind).rotation.y=x*3+z
  }else if(kind==='stone'){mesh(o,handStone,rockMat).rotation.y=z*1.83}
  else{
   const washed=x>1.3&&y<.71||abs(x-river(z))<3.65
   mesh(o,washed?flotsam:branch,woodMat)
   const a=.86*sin(z*x)
   const grade=bedHeight(x+.43*cos(a),z-.43*sin(a))-bedHeight(x-.43*cos(a),z+.43*sin(a))
   o.rotation.set(0,a,Math.atan2(grade,.86),'YXZ')
  }
  looseItems.push(o);items.push({id:items.length,kind,x,z,root:o})
 }
 for(const [x,z,k] of [[.4,-6.4,'stone'],[-1.6,-9,'fruit'],[1.7,-5.4,'wood'],[-1,-2.9,'wood'],[2,-2,'stone'],[.28,1,'fruit']])pickup(x,z,k)
 for(let i=0;i<126;i++){
  let x=r()*45-37,z=r()*62-30
  if(original(x,z)>.15&&hypot(x,z+8)>5&&hypot(x+18,z-25)>4)pickup(x,z,['fruit','wood','stone'][i%3])
 }
 // Append so previously saved beach pickups retain their IDs.
 for(const [x,z] of [[-1.6,-6.45],[2.65,-7.2],[-2.8,-3],[3.6,-4.2],[1.2,-11],[1.8,5],[2.9,11],[-4.8,8.4]])pickup(x,z,'frond')
 for(let j=0;j<21;j++){
  const z=j*1.72-13
  pickup(river(z)+2.4+.84*Math.cos(j*2.35),z,'seed')
 }
 quarry({items,terrain,materials,fixed,crag,stain,seam})
 landmarks({world,items,solids,addCircle,materials,fixed,crag,wall,cliffs,stain})
 // Scanned ground plants have their own deterministic placement.
 understory.populate(trees,solids)
 // Separate seed stream keeps the persistent tree and pickup indices stable.
 let state=233
 const leafRand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 // Tapered, folded blades and a raised central rib. Vertices get progressively
 // more wind deflection at the tip. Coastal sedges use a narrower profile.
 function rosette(type,total,size,width,fall,a,b){
  const verts=[],index=[],hues=[],uv=[]
  for(let j=0;j<total;j++){
   let dir=j*2.399+leafRand()*.41,u=cos(dir),w=sin(dir),h=leafRand(),len=size*(.64+.44*leafRand()),bend=.44+.64*h
   const color=tint(a).lerp(tint(b),.13+h*.68+leafRand()*.19)
   for(let n=0;n<=8;n++){
    let f=n/8,stretch=len*f*(1.08-.51*h),height=len*(bend*f-fall*f*f*(1-.49*h))
    let profile=max(0,sin(f*Math.PI))**.78,fold=.43,twist=.26*cos(f*3+j)
    if(type===0){
     // Tall paddle leaves on a narrow petiole, with a folded trailing lip.
     profile=f<.22?.082:max(0,sin((f-.19)/.81*Math.PI))**.42
     height+=len*(.43*f-.32*f**5);stretch*=.57+.36*f
     twist+=.46*sin(j*3+f*3.4);fold=.21
    }else if(type===1){
     stretch*=.32+.25*f;profile=(1-f)**.49;fold=-.4
    }else if(type===2){
     profile=sin(f*Math.PI)**.47;height+=len*(.4*f-.32*f**3)
    }else if(type===3){
     profile=(1-f)**.63;fold=-.57;twist=.53*sin(6*f+j)
     height+=len*.18*sin(f*Math.PI)
    }else{
     // Bracts grow in two ranks on a common upright stem.
     const outward=max(0,(f-.62)/.38)
     stretch=len*.29*outward**1.53;height=(.54+j*.043)*f
     profile=.061+sin(Math.PI*outward)**.73;fold=-.41
     u=j%2?1:-1;w=.16*sin(j*1.6)
     if(!outward)color.setHex(0x66852e)
     else color.copy(tint(0xbf1f08).lerp(tint(0xffbf32),outward**3))
    }
    for(let k=-1;k<=1;k++){
     const i=verts.length/3,breadth=(.013+profile)*k*width*(1+sin(j*53+n*25)*.12)
     verts.push(u*stretch-w*breadth,height-abs(breadth)*fold+twist*breadth,w*stretch+u*breadth)
     const shade=(.39+.74*f)*(k===0?1.19:.92+leafRand()*.14)
     hues.push(color.r*shade,color.g*shade,color.b*shade);uv.push((type+.5+.48*k)/5,f)
     if(k>-1&&n>0)index.push(i-4,i-3,i,i-4,i,i-1)
    }
   }
  }
  let g=new T.BufferGeometry
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(hues,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();return g
 }
 const banana=rosette(0,11,2.05,.267,.56,0x103124,0x5e823c)
 const reeds=rosette(1,9,1.03,.027,.35,0x646729,0xadb952)
 const cycads=rosette(2,21,1.4,.146,.57,0x113620,0x708d4a)
 const spiky=rosette(3,11,.72,.044,.43,0x56754c,0xa8b85a)
 const bloom=rosette(4,10,.64,.056,.51,0xa41d0e,0xffb82a)
 const bushes=new T.MeshStandardMaterial({map:understoryMap(),alphaTest:.32,vertexColors:true,side:T.DoubleSide,roughness:.75})
 const wind={value:0}
 bushes.onBeforeCompile=sh=>{
  sh.uniforms.wind=wind;sh.uniforms.elapsed=time
  sh.vertexShader='uniform float elapsed,wind; varying vec2 leafUv;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   leafUv=uv;
   float phase=instanceMatrix[3].x*.5+instanceMatrix[3].z*.28;
   float flutter=sin(1.73*elapsed+phase)+.32*sin(4.1*elapsed+phase*2.4);
   transformed.x+=uv.y*uv.y*flutter*wind;
   transformed.y+=.018*uv.y*sin(phase+elapsed*2.7);
  `)
  sh.fragmentShader='varying vec2 leafUv;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float d=length(vViewPosition);
    if(d<1.38&&smoothstep(.68,1.38,d)<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
    float rib=abs(fract(leafUv.x*5.)-.5);
    diffuseColor.rgb*=.9+.087*sin(leafUv.y*147.+rib*12.)+.32*(1.-smoothstep(0.,.04,rib));`)
 }
 bushes.userData.fan=true
 habit('plants',[[fern,foliage],[banana,bushes],[reeds,bushes],[cycads,bushes],[spiky,bushes]])
 // The cuttable fibre has its own palette, clear of the understory.

 for(let i=0;i<1140;i++){
  const x=leafRand()*57-45,z=leafRand()*68-33,y=terrain(x,z),stream=abs(x-river(z)),s=.56+leafRand()*.82
  if(y<.058||hypot(x,z+8)<5||hypot(x+18,z-24)<5||abs(x)<1.82)continue
  if(stream<2.9||y<.48){
   const damp=stream<2.9
   const fringe=damp?(i%4?reeds:cycads):spiky
   fixed(fringe,bushes,x,y-.03,z,s*(damp?1.13:.83),s*(damp?1.19:.76),s,i,false)
   continue
  }
  if(glade(x,z)<.97)continue
  if(i%5!==0){
   const b=.51*s
   fixed(understory.brake,understory.fern,x,y-.027,z,b,b*.89,b,i,false)
   continue
  }
  const slope=abs(terrain(x+.73,z)-terrain(x-.73,z))
  const humid=stream<5.4||z>12&&x< -6
  const dry=z< -13&&x< -13
  const g=dry?spiky:humid?(i%3?banana:reeds):slope>.41?cycads:i%2?banana:cycads
  if(x> -6&&z<13&&z>-12&&i%3!==1)continue
  const k=x>-7?s*.65:s
  fixed(g,bushes,x,y-.055,z,k,k,k,i,false)
  if(i%3===1)fixed(bloom,bushes,x+.23,terrain(x+.23,z)-.024,z,k,k,k,3*i,false)
 }
 for(let i=0;i<630;i++){
  const z=leafRand()*40-15,x=river(z)+(i%2?-1:1)*(1.2+leafRand()*1.17),y=terrain(x,z),k=leafRand()*.82+.31
  if(y>-.09&&y<.6&&i%3!==0)fixed(reeds,bushes,x,y-.026,z,k,k,k,i,false)
  else fixed(pebble,rock,x,y,z,.21*k,.113*k,.187*k,i,false)
 }
 // Mature canopy breaks up the ridge and silhouettes its two saddles.
 const cliffGreen=mat(0x899777,{map:texture('meadow_d')})
 for(let i=0;i<115;i++){
  let z=31+leafRand()*9,x=leafRand()*39-36,h=terrain(x,z)
  if(h<0)continue
  const w=1.65+leafRand()*2.4
  fixed(crag,cliffGreen,x,h+.4,z,w,w*.94,w,i,false)
  for(let j=0;j<3;j++)fixed(banana,bushes,x+cos(j*2.1)*w*.69,h+w*.95,z+sin(j*2.1)*w*.69,1.55,1.48,1.42,i+j,false)
 }
 // Scanned crowns fill the air between trunks at the wooded end of the inlet.
 // These root at the base of the cliff rather than floating on its silhouette.
 const backdrop=[0,1].map(i=>new T.MeshLambertMaterial({map:load("tree"+i),emissiveMap:load("tree"+i),emissive:0x50724c,alphaTest:.31,side:T.DoubleSide,color:new T.Color(2.4,2.85,1.94)}))
 const crownCard=new T.PlaneGeometry(1,1);crownCard.translate(0,.5,0)
 for(let i=0;i<37;i++){
  const z=34.6+3.8*sin(i*8),x=6-i*1.22,height=8+2.7*cos(i*27)+1.4*sin(11*i)
  const m=backdrop[i%2];m.userData.ridge=true
  fixed(crownCard,m,x,terrain(x,z)-.91,z,height*1.32,height,1,.46*sin(i),true)
 }
 // The west escarpment now opens onto the living causeway.
 // Water-worn ridges flanking the head of the stream.
 for(let i=0;i<42;i++){
  let x=-18+sin(i*1.73)*8,z=32+(i%8)*.92
  const h=3+abs(x+18)*.34+sin(i*1.57)*1.15
  fixed(crag,cliffs,x,3,z,2.45+leafRand(),h,3.28,i*.16)
  for(let j=0;j<3;j++)fixed(cycads,bushes,x+j*.6,h+2.58,z-.71,1.88,1.78,2,i,false)
 }


 // Tangled crown sprays in overlapping tiers. All branches and leaves share
 // a cutout atlas and one draw per stand. Keep the harvestable palms clear.
 function spray(){
  const cv=document.createElement('canvas');cv.width=cv.height=512
  const p=cv.getContext('2d')
  function branch(x,y,angle,len,level){
   const dx=sin(angle),dy=-cos(angle)
   const tipX=x+dx*len,tipY=y+dy*len
   p.strokeStyle='#4b4534';p.lineWidth=level*level*.6+.75
   p.beginPath();p.moveTo(x,y);p.lineTo(tipX,tipY);p.stroke()
   for(let j=0;j<6;j++){
    const u=.18+j*.16
    let a=angle+(j%2?1:-1)*(.35+leafRand()*.77)
    const X=x+dx*len*u,Y=y+dy*len*u
    if(level>1)branch(X,Y,a,len*(.46+.24*leafRand()),level-1)
    else{
     p.save();p.translate(X,Y);p.rotate(a)
     const w=3+leafRand()*5,h=18+leafRand()*21
     p.fillStyle='hsl('+(82+leafRand()*34)+',34%,'+(23+leafRand()*29)+'%)'
     p.beginPath();p.moveTo(0,0);p.bezierCurveTo(-w,-h*.13,-w,-h*.63,1,-h)
     p.bezierCurveTo(w,-h*.52,w,-h*.21,0,0);p.fill()
     p.fillStyle='#1b382969';p.lineTo(1,-h);p.quadraticCurveTo(w,-h*.24,0,0);p.fill()
     p.restore()
    }
   }
  }
  for(let j=-2;j<=2;j++)branch(256,510,j*.284,175+leafRand()*52,3)
  const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
  const material=new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0x888d77,side:T.DoubleSide,alphaTest:.39,vertexColors:true})
  const pts=[],uv=[],col=[],idx=[]
  for(let j=0;j<14;j++){
   const a=j*2.399,dx=cos(a),dz=sin(a),bias=(j%4)*.26
   const h=.52+bias+leafRand()*.37,w=.74+leafRand()*.48,d=1.86-bias*1.26
   const l=pts.length/3,shade=.62+.52*bias
   for(let k=0;k<4;k++){
    const sign=k%2?1:-1,b=k>1
    pts.push((b?d:.04)*dx+w*sign*dz,b?h:-.56,(b?d:.04)*dz-w*sign*dx)
    uv.push(k%2,+b)
    const s=b?shade*1.24:.36
    col.push(s*.68,s*.95,s*.83)
   }
   idx.push(l,l+1,l+2,l+2,l+1,l+3)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pts,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setAttribute('color',new T.Float32BufferAttribute(col,3));geo.setIndex(idx);geo.computeVertexNormals()
  const stems=new T.CylinderGeometry(.12,.42,1,10,9)
  const trunkP=stems.attributes.position
  for(let i=0;i<trunkP.count;i++){
   const h=trunkP.getY(i)+.5
   trunkP.setX(i,trunkP.getX(i)+.18*sin(5*h)*h)
   trunkP.setZ(i,trunkP.getZ(i)+.21*h*h)
  }
  stems.computeVertexNormals()
  stems.translate(0,.5,0)
  const bark=wood.clone();bark.color.setHex(0x75604a)
  for(let i=0;i<120;i++){
   // Distant tree line and rock ledges only. No invisible blocking geometry.
   const a=i*2.4,r=40+leafRand()*5
   const x=-12+cos(a)*r,z=sin(a)*r
   if(x>5||Math.abs(z)<5&&x>-18)continue
   const y=terrain(x,z)-1,h=7+leafRand()*10,s=1.55+leafRand()*1.28
   if(x< -32&&abs(z)<36)continue
   fixed(stems,bark,x,y,z,s,h+1,s,a)
   for(let j=0;j<3;j++){
    const angle=a+j*2.095
    fixed(geo,material,x+cos(angle)*s*.74,y+h-j*s*.52,z+sin(angle)*s*.74,s,s*.86,s,angle)
   }
  }
  // Lower, spreading crowns behind the waterline. Old channel edges form
  // a windbreak on the two banks. Keep the path to the mine open.
  for(let i=0;i<47;i++){
   const a=i*2.399,x=i<24?-6-abs(sin(a))*22:-1+cos(a)*9,z=i<24?10+19*abs(cos(1.28*a)):31+3*sin(a)
   if(hypot(x+18,z-25)<5.4||abs(x-river(z))<2.8||terrain(x,z)<.28)continue
   const h=3.4+3.1*(1+sin(a*4.2)),k=.83+.42*(1+cos(a*1.31))
   // Anchor to existing rocks and trunks inside the playable zone.
   const nearest=[...trees,...solids].reduce((o,v)=>!o||hypot(v.x-x,v.z-z)<hypot(o.x-x,o.z-z)?v:o,null)
   if(!nearest||nearest.r<.52||hypot(x-nearest.x,z-nearest.z)>3.8)continue
   const X=nearest.x,Z=nearest.z,Y=terrain(X,Z)-.41
   fixed(stems,bark,X,Y,Z,k*.61,h+.37,k*.61,a)
   for(let j=0;j<5;j++){
    const u=j*2.4+a,r=j?k*.91:0
    fixed(geo,material,X+r*cos(u),Y+h-.27*j*k,Z+r*sin(u),k*1.22,k*(1.16-.07*j),k*1.22,u)
   }
  }
  // The sheltered side of an existing trunk collects leaf litter,
  // seedlings and lower fronds. Do not populate the open beach or the
  // approach to a pickup. Use independent noise to preserve spawn order.
  for(const o of trees){
   const {x,z}=o
   if(x>4||terrain(x,z)<.06||reserve(x,z))continue
   const seed=13*x+z*2
   const damp=abs(x-river(z))<5||x<-8
   const n=damp?9:5
   for(let j=0;j<n;j++){
    const a=seed+j*2.4,r=.31+.119*j
    const u=x+r*cos(a),w=z+r*sin(a),h=terrain(u,w)
    if(h<.056||items.some(it=>it!==o&&hypot(it.x-u,it.z-w)<.76))continue
    const k=(.38+.23*sin(a*11))*(damp?1.26:.81)
    if(j%3===0)fixed(understory.brake,understory.fern,u,h-.018,w,k,k*.91,k,a,false)
    else if(j%3===1)fixed(spiky,bushes,u,h-.024,w,k*.86,k*.83,k,a,false)
    else fixed(pebble,rock,u,h-.024,w,.26*k,.122*k,.34*k,a,false)
   }
   if(damp&&x<-7&&sin(seed)>.04){
    const k=.92+.22*cos(seed)
    // Ground foliage must stay rooted after a neighbouring palm falls.
    coverPlant(understory.brake,understory.fern,x-.34,terrain(x-.34,z)-.031,z,k*1.6,k*1.44,k*1.6,seed,false)
   }
  }
  for(const o of solids){
   if(o.r<.78||hypot(o.x+18,o.z-25)<5.4||hypot(o.x+32,o.z+12)<5.3)continue
   const x=o.x,z=o.z,y=terrain(x,z),s=.73+o.r*.53
   fixed(geo,material,x,y+o.r*.5,z,s,s*1.31,s,x)
   for(let j=0;j<5;j++){
    const k=j*2.399+x,bx=x+cos(k)*o.r,bz=z+sin(k)*o.r
    fixed(pebble,rock,bx,terrain(bx,bz)-.08,bz,s*.36,s*.26,s*.41,k)
   }
  }
 }
 spray()
 // Wrack and low clumps track the upper tide line. Leave tools and
 // forage visible and the spawning stream independent of the dressing.
 for(let i=0;i<172;i++){
  const z=-30+i*.36,x=bank(z)-4.5-2*sin(z*.58)-1.5*cos(z*2.7)
  const h=terrain(x,z)
  if(h<.11||h>1.17||track(x,z)<1.9)continue
  for(let j=0;j<3;j++){
   const u=x+cos(67*i+12*j)*.68,w=z+sin(i+23*j)*.41,y=terrain(u,w)
   if(y<.09)continue
   const r=.014+.033*sin(i+j)**2
   if(j===0&&i%3===0)fixed(understory.brake,understory.fern,u,y-.03,w,.51,.38,.53,i,false)
   else fixed(pebble,rock,u,y-.004,w,r*1.76,r*.57,r,j+i,false)
  }
 }
 // Draw mineral windrows and discarded shells in a narrow elevation
 // range on the actual mesh surface. These chips are part of the beach.
 const shellGeo=new T.SphereGeometry(1,8,4,0,Math.PI*2,0,Math.PI*.56)
 const shellP=shellGeo.attributes.position
 for(let i=0;i<shellP.count;i++){
  const x=shellP.getX(i),z=shellP.getZ(i)
  shellP.setY(i,shellP.getY(i)*.27+.05*sin(17*x+z*2))
  shellP.setX(i,x*(1+.34*z))
 }
 shellGeo.computeVertexNormals()
 const nacre=mat(0xb7a788,{roughness:.43,side:T.DoubleSide})
 for(let i=0;i<245;i++){
  const z=34*sin(i*1.71),x=bank(z)+1.3*cos(i*63.1)+.34*sin(z*2.1)
  const h=bedHeight(x,z)
  if(h<.017||h>.269)continue
  for(let j=0;j<3;j++){
   const a=i*3.12+j*4.3,w=.009+.027*sin(13*a)**2
   const u=x+.19*sin(a),q=z+.32*cos(a)
   fixed(shellGeo,nacre,u,terrain(u,q)-.003,q,w,.83*w,w*1.44,a,false)
   ink.globalAlpha=.78;stain(u,q,.105)
  }
 }
 const cv=document.createElement('canvas');cv.width=cv.height=96;const ctx=cv.getContext('2d')
 const grad=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [k,a] of [[0,.79],[.27,.47],[.57,.2],[1,0]])grad.addColorStop(k,'rgba(14,11,4,'+a+')')
 ctx.fillStyle=grad;ctx.fillRect(0,0,96,96)
 const shadowMap=new T.CanvasTexture(cv)
 const shade=new T.MeshBasicMaterial({color:0x000000,fog:false,toneMapped:false,map:shadowMap,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2})
 const pad=new T.PlaneGeometry(1,1,weak?2:4,weak?2:4);pad.rotateX(-Math.PI/2)
 let ambient=[];function ao(x,z,w){
   const g=pad.clone(),p=g.attributes.position
   for(let i=0;i<p.count;i++){
    const xx=x+w*p.getX(i),zz=z+w*p.getZ(i)
    p.setXYZ(i,xx,terrain(xx,zz)+.021,zz)
   }
   ambient.push(g)
 }
 reaches({terrain,pickup,tree,trees,items,stone,fixed,crag,seam,ironCliff,stain,bushes,bloom,cycads,spiky,reeds,banana,understory})
 const seep=makeSpring({world,terrain,mesh,fixed,wall,crag,wetCliff,addCircle,solids,pickup,items,fern,foliage,stain})
 ink.globalAlpha=.72
 rainshed({trees,solids,items,terrain,bedHeight,fixed,stain,understory,rock,crag,weak,bushes,banana,cycads,spiky,track,reserve,river,time,wind})
 outlands({terrain,pickup,tree,trees,items,stone,fixed,crag,seam,ironCliff,wetCliff,chalkCliff,stain,bushes,bloom,cycads,spiky,reeds,banana,understory,solids,weak})
 // Trunk contact is in the terrain texture. Avoid a floating dark
 // plane crossing the hillside or lingering above a felled palm.
 for(const o of solids)ao(o.x,o.z,min(4.5,1.13+o.r*2.44))
 for(const o of items)if(o.kind==='seed'||o.kind==='fruit')ao(o.x,o.z,1.47)
 const occlusion=mesh(world,new T.PlaneGeometry(1.24,.95).rotateX(-Math.PI/2),shade);occlusion.castShadow=false
 const merge=new T.BufferGeometry(),ap=[],au=[]
 for(let q of ambient){const b=q.toNonIndexed().attributes;ap.push(...b.position.array);au.push(...b.uv.array);q.dispose()}
 merge.setAttribute('position',new T.Float32BufferAttribute(ap,3));merge.setAttribute('uv',new T.Float32BufferAttribute(au,2))
 mesh(world,merge,shade).castShadow=false
 const tracks=brush(),flexible=items.filter(o=>['frond','fruit','seed'].includes(o.kind)&&!o.stump)
 const patches=[],farBatches=[]
 for(const {g,m,cast,ls} of scatter.values()){
  const n=weak&&!cast&&m.userData.fan?Math.max(1,Math.ceil(ls.length*.42)):ls.length
  if(m.userData.plant||m===bushes||m===foliage)tracks.bind(m)
  const o=new T.InstancedMesh(g,m,n)
  for(let i=0;i<n;i++)o.setMatrixAt(i,ls[i])
  o.castShadow=cast&&!m.userData.ridge;o.receiveShadow=true;world.add(o)
  if(cast&&n>8&&!m.userData.ridge){
   o.computeBoundingSphere()
   g.computeBoundingSphere()
   const bounds=ls.map(t=>g.boundingSphere.clone().applyMatrix4(t))
   farBatches.push({o,bounds,ls})
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  if(!cast){
   o.computeBoundingSphere();patches.push(o)
   // Retain all transforms for construction, compact only the GPU copy.
   if(n>8){
    g.computeBoundingSphere()
    const prefix=o.instanceMatrix.array.slice(),bounds=new Float32Array(n*4)
    o.instanceMatrix.setUsage(T.DynamicDrawUsage)
    for(let i=0;i<n;i++){
     const sphere=g.boundingSphere.clone().applyMatrix4(ls[i])
     sphere.center.toArray(bounds,i*4)
     bounds[i*4+3]=sphere.radius*1.2+.2
    }
    o.userData.batch={prefix,bounds}
   }
  }
 }
 const frustum=new T.Frustum(),vp=new T.Matrix4(),bound=new T.Sphere()
 function visiblePatches(){
  camera.updateMatrixWorld()
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  visibleGround()
  // Compact the static cast batches too. Preserve off-screen casters
  // inside the moving shadow map. Far silhouettes need no shadow pass.
  for(const {o,bounds,ls} of farBatches){
   let count=0,changed=false
   const buf=o.instanceMatrix.array
   for(let i=0;i<bounds.length;i++){
    const b=bounds[i]
    if((b.center.distanceToSquared(camera.position)>(b.radius+(weak?82:125))**2||!frustum.intersectsSphere(b))&&b.center.distanceToSquared(sun.target.position)>(b.radius+(weak?12:21))**2)continue
    const j=count++*16,m=ls[i].elements
    if(buf[j+12]===Math.fround(m[12])&&buf[j+14]===Math.fround(m[14])&&buf[j+13]===Math.fround(m[13])&&buf[j]===Math.fround(m[0]))continue
    o.setMatrixAt(count-1,ls[i]);changed=true
   }
   o.count=count;o.visible=count>0
   if(changed)o.instanceMatrix.needsUpdate=true
  }
  for(const o of patches){
   const maxRange=o.material.userData.plant?(o.material.userData.prairie?(weak?17:29):(weak?10.7:23)):weak?16:28
   const b=o.boundingSphere
   o.visible=b.center.distanceToSquared(camera.position)<(b.radius+maxRange)**2&&frustum.intersectsSphere(b)
   const batch=o.userData.batch
   if(!o.visible||!batch)continue
   const {prefix,bounds}=batch,target=o.instanceMatrix.array
   let count=0,dirty=false
   for(let i=0;i<bounds.length;i+=4){
    bound.center.fromArray(bounds,i);bound.radius=bounds[i+3]
    if(bound.center.distanceToSquared(camera.position)>(bound.radius+maxRange)**2||!frustum.intersectsSphere(bound))continue
    const k=i*4,j=count++*16
    if(prefix[k+12]===target[j+12]&&prefix[k+14]===target[j+14]&&prefix[k+13]===target[j+13]&&prefix[k]===target[j])continue
    for(let w=0;w<16;w++)target[j+w]=prefix[k+w]
    dirty=true
   }
   o.count=count;o.visible=count>0
   if(dirty)o.instanceMatrix.needsUpdate=true
  }
 }
 renderer.setPixelRatio(weak?.72:Math.min(1.24,devicePixelRatio));renderer.toneMappingExposure=.99;scene.fog.density=.017
 camera.far=2900;sky.scale.setScalar(6.7);camera.fov=58;camera.updateProjectionMatrix();moonSprite.visible=false
 headland(world,backdrop[0].map,weak,upland,cliffs.map,day,time)
 const skyWeather=skyDome(sky,time,day)
 sky.renderOrder=90;sky.material.depthTest=true;sky.material.depthWrite=false
 if(weak){scene.environment=null;renderer.shadowMap.type=T.PCFShadowMap}
 else {
  // Replace the arena reflection gradient with the same sky in linear HDR.
  new RGBELoader().load(new URL('./assets/hdri/sky_1k.hdr',import.meta.url).href,hdr=>{
   hdr.mapping=T.EquirectangularReflectionMapping
   scene.environment=hdr
  })
 }
 const cutouts=new Set()
 world.traverse(o=>{if(o.material?.emissiveMap||o.isInstancedMesh&&o.material?.emissive?.getHex()===0x1e3327)cutouts.add(o.material)})
 const pads=hoofShade(world,shade)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08
 const U=sky.material.uniforms;sun.shadow.normalBias=.012;sun.shadow.bias=-.000075;sun.shadow.camera.left=sun.shadow.camera.bottom=-17;sun.shadow.camera.top=sun.shadow.camera.right=17;sun.shadow.camera.updateProjectionMatrix()
 // On software GL keep the last shadow projection between refreshes.
 // Force a new pass immediately on a camera jump or a time skip.
 let shadowFrame=0,lastHour=-1
 // Three r160 reads envMapIntensity on each material. The scene-level
 // control is only available in later releases. Include newly drawn tools
 // and newly visible LODs on their first frame, preserving metal presets.
 const responses=new WeakMap()
 let irradiance=0
 function balance(m){
  if(!m?.isMeshStandardMaterial)return
  let base=responses.get(m)
  if(base===undefined){base=m.envMapIntensity;responses.set(m,base)}
  m.envMapIntensity=base*irradiance
 }
 function expose(o){
  if(Array.isArray(o.material))o.material.forEach(balance)
  else balance(o.material)
 }
 const lastSun=v()
 function lighting(t,hour,rain,pos,herd,bounce=0){
  world.visible=camera.position.x> -465
  spit.visible=!world.visible
  seep.update(t,pos)
  // Quantize changes to avoid reallocating the shadow target every pixel.
  const pixels=Math.min(renderer.capabilities.maxTextureSize,128*Math.round((weak?6:12)*cfg.shadow/100))
  if(pixels!==sun.shadow.mapSize.x){
   sun.shadow.mapSize.setScalar(pixels)
   sun.shadow.map?.dispose();sun.shadow.map=null
   renderer.shadowMap.needsUpdate=true
  }
  if(weak){
   renderer.shadowMap.autoUpdate=false
   if(++shadowFrame%5===0||lastSun.distanceToSquared(pos)>.7||Math.abs(lastHour-hour)>.06){
    renderer.shadowMap.needsUpdate=true
    lastSun.copy(pos);lastHour=hour
   }
  }
  for(const o of looseItems){const near=o.position.distanceToSquared(camera.position)<256;for(const c of o.children)c.visible=near}
  visiblePatches()
  // Cull distant interactive trees at the group root. Keep nearby
  // off-camera palms for the moving shadow map.
  for(const o of trees)if(o.kind==='palm'){
   const crown=o.root.children[0].children[1]
   if(crown){
    const gust=t*1.25+o.x*.34+o.z*.66
    crown.rotation.z=.19*sin(o.z)+wind.value*(.57*sin(gust)+.3*sin(2.4*gust))+(o.bx||0)*.62
    crown.rotation.x=.21*cos(o.z)+wind.value*.52*cos(gust*.84)+(o.bz||0)*.62
   }
   const r=4.8*o.k
   bound.center.copy(o.root.position);bound.center.y+=r*.81;bound.radius=r
   o.root.visible=bound.center.distanceToSquared(pos)<(r+18)**2||frustum.intersectsSphere(bound)&&bound.center.distanceToSquared(camera.position)<(weak?83:117)**2
  }
  occlusion.position.set(pos.x,terrain(pos.x,pos.z)+.029,pos.z)
  occlusion.visible=pos.y-occlusion.position.y<.14
  occlusion.rotation.set((terrain(pos.x,pos.z-.2)-terrain(pos.x,pos.z+.2))*2.5,0,(terrain(pos.x+.2,pos.z)-terrain(pos.x-.2,pos.z))*2.5)

  const bankCover=skyWeather(t,hour,rain,pos)
  const angle=(hour-6)*Math.PI/12,s=sin(angle),rise=cos(angle)
  const twilight=smooth(cl((s+.176)/.41)),direct=smooth(cl((s+.035)/.31))
  const phase=hour*Math.PI/96,disc=.5-.5*cos(phase)
  const moonlight=(.046+.954*disc**5)*(1-twilight)*(rain?.19:1)
  const warm=1-smooth(cl(abs(s)*2.8))
  wind.value=(rain?.17:.06)*cfg.wind*.01;time.value=t
  day.value=(.021+.185*moonlight+.979*twilight)*(1-.28*bankCover-(rain?.10:0))
  tracks.update(t,pos,herd)
  for(const plant of flexible)tracks.bend(plant)
  understory.update(pos,herd,day.value);if(herd)pads(herd,pos)
  for(const mat of cutouts)mat.emissiveIntensity=.65*day.value
  U.top.value.setHex(0x114181).multiplyScalar(day.value);U.mid.value.setHex(0x357fc3).multiplyScalar(day.value)
  U.hor.value.setHex(0xadd1e3).lerp(tint(0xff935e),warm).multiplyScalar(day.value)
  U.glowCol.value.setHex(0xffc479).multiplyScalar(direct);U.stars.value=1-twilight
  U.phase.value=phase
  const dir=U.glowDir.value.set(rise,s,.34).normalize()
  const night=U.nightDir.value.set(-rise,Math.max(.091,-s),-.34).normalize()
  sun.target.position.copy(pos);sun.target.position.y=pos.x< -112?Math.max(0,terrain(pos.x,pos.z)-1):0
  sun.position.copy(sun.target.position).addScaledVector(s>-.035?dir:night,73)
  sun.color.setHex(s>-.035?0xfff4e3:0x9abff4).lerp(tint(0xffa45e),warm*direct)
  const cloud=U.weather.value
  sun.intensity=cfg.sun*.01*4.08*direct*(rain?.63:1)*cloud.y+cfg.moon*.0091*moonlight*(.56+.44*cloud.y)
  U.hor.value.lerp(tint(0xb9c7d1).multiplyScalar(day.value),cloud.z)
  U.mid.value.lerp(tint(0x839bb0).multiplyScalar(day.value),cloud.z)
  ocean.material.userData.wake(t,pos,herd)
  const surface=ocean.material.uniforms
  surface.key.value.copy(s>-.035?dir:night)
  surface.radiance.value.set(sun.color.r,sun.color.g,sun.color.b).multiplyScalar(sun.intensity)
  shade.opacity=(.72+.28*day.value)*cfg.contact*.01
  let cover=0
  for(const tree of trees)if(tree.kind==='palm'){
   const d=(pos.x-tree.x)**2+(pos.z-tree.z)**2
   if(d<18)cover+=cl(1-d/(11*tree.k*tree.k))
  }
  const access=.53+.47*Math.exp(-cover*.85)
  hemi.intensity=cfg.fill*.01*(.066+.0044*cfg.moon*moonlight+2.21*twilight*(1-.18*bankCover-(rain?.16:0))*cloud.w)*access
  hemi.color.setHex(0xa8c6f4).lerp(tint(0xc0dbfc),twilight)
  hemi.groundColor.setHex(0x405372).lerp(tint(0xbaa084),twilight).lerp(tint(0x708453),1-access)
  // Local first-bounce approximation, kept below the direct firelight.
  if(bounce>0){
   const f=cfg.bounce*.01*bounce*.195
   hemi.groundColor.multiplyScalar(hemi.intensity).add(tint(0xffb36e).multiplyScalar(f*1.65))
   hemi.color.multiplyScalar(hemi.intensity).add(tint(0xffb36e).multiplyScalar(f*.25))
   hemi.intensity+=f
   hemi.color.multiplyScalar(1/hemi.intensity);hemi.groundColor.multiplyScalar(1/hemi.intensity)
  }
  irradiance=cfg.indirect*.01*(.0007+.022*moonlight+.158*twilight)*access
  if(scene.environment)scene.traverseVisible(expose)
  sky.position.copy(camera.position)
  scene.fog.color.setHex(0x7197c7).lerp(tint(rain?0x9cbbbe:0x99b9ca),twilight).lerp(tint(0xfaa773),warm*twilight).multiplyScalar(day.value)
  scene.fog.color.lerp(U.hor.value,cloud.z*.63)
  scene.fog.density=(.016+.008*(1-twilight)+cloud.z*.012+.006*bankCover+(rain?.008:0))*cfg.fog*.01
  // Extend the air column gradually as the traveller clears the bluff.
  const openness=smooth((-pos.x-185)/164)
  const haze=(.00146+.00045*bankCover+.00078*cloud.z+(rain?.0014:0))*cfg.fog*.01
  scene.fog.density+=(haze-scene.fog.density)*openness
 }
 function clearFloor(test){
  const mx=new T.Matrix4()
  for(const o of patches){
   if(!o.material.userData.plant&&o.material!==bushes&&o.material!==foliage&&o.material!==canopy)continue
   const batch=o.userData.batch
   if(batch){
    const {prefix,bounds}=batch
    for(let k=0;k<prefix.length;k+=16){
     if(test(prefix[k+12],prefix[k+14])){
      prefix[k+13]-=12;bounds[k/4+1]-=12
     }
    }
    continue
   }
   let dirty=false
   for(let i=0;i<o.count;i++){
    o.getMatrixAt(i,mx)
    if(!test(mx.elements[12],mx.elements[14]))continue
    mx.elements[13]-=12;o.setMatrixAt(i,mx);dirty=true
   }
   if(dirty)o.instanceMatrix.needsUpdate=true
  }
 }
 // Surfaces exposed at low tide. Keep the route from the camp to the
 // stream open and skip deposits where an existing save has a building.
 function outcrops(S){
  seep.banks(S)
  const basalt=understory.stoneMat.clone()
  basalt.color.setHex(0x929eab)
  basalt.normalMap=null
  ledge(basalt,0,true)
  for(const [i,[x,z,r]] of [[4.83,-5.14,1.22],[5.8,1.08,1.37],[4.72,2.36,.89],[11.9,16.7,1.61],[3,-19.8,1.26]].entries()){
   if(S.built.some(([,u,w])=>hypot(u-x,w-z)<r+2.7)||hypot(x-S.x,z-S.z)<r+.59)continue
   const y=terrain(x,z)
   const root=group(world,x,y,z)
   const top=mesh(root,understory.stone,basalt,0,-.13*r,0)
   top.scale.set(11.25*r,r*(i%2?7.1:8.7),6.21*r);top.rotation.y=i*2.4
   const node={kind:'basalt',root,x,z,r:r*.91,id:'basalt'+i}
   solids.push(node);items.push(node);addCircle(x,z,node.r,y+1.23*r)
   const stones=new T.InstancedMesh(understory.stone,basalt,12)
   stones.receiveShadow=stones.castShadow=true;root.add(stones)
   const shard=new T.Object3D()
   for(let j=0;j<12;j++){
    const a=j*2.399+i,d=r*(1+.28*cos(j*4)),dx=d*cos(a),dz=d*sin(a),w=(j<8?.23:.1)+.46*(.5+.5*sin(17*a))
    shard.position.set(dx,terrain(x+dx,z+dz)-y-.035,dz)
    shard.scale.set(w*11,w*6.31,w*6);shard.rotation.set(.55*sin(a),a*.37,.28*cos(3*a));shard.updateMatrix();stones.setMatrixAt(j,shard.matrix)
   }
  }
 }
 return {pickup,ridingDepth,shade,outcrops,clearFloor,weak,world:root,items,trees,solids,materials,unStatic,addCircle,lighting}
}
