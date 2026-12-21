import {districts,distance,road,reaches} from './frontier.js'
import {watch,habit} from './strand.js'
import {sedge,grassAtlas} from './sedge.js'
import * as T from 'three'
const models=await (await fetch(new URL('./grove/models.json',import.meta.url))).json()
const {sin,cos,hypot,abs,PI}=Math
function model(key){
 const [raw,ix]=models[key],p=[],uv=[],g=new T.BufferGeometry()
 for(let i=0;i<raw.length;i+=5){p.push(raw[i],raw[i+1],raw[i+2]);uv.push(raw[i+3],raw[i+4])}
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix)
 g.computeVertexNormals()
 return g
}
export function grove({fixed,terrain,river,time,weak,load,ridingDepth}){
 const walker={value:new T.Vector3()}
 const shade={value:1}
 const stone=model('stone'),bark=new T.MeshStandardMaterial({map:load('palm_tree_bark'),normalMap:load('palm_tree_bark_n',false),color:0xa79c87,normalScale:new T.Vector2(1.23,1.23)})
 // Leaf scars follow the trunk UVs through flex and felling. Broad,
 // shallow scars interrupt the fibrous grain at irregular intervals.
 bark.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float arc=6.2831853*vMapUv.x;
    vec3 fibrous=texture2D(map,vec2(vMapUv.x*3.,vMapUv.y*1.71)).rgb;
    float lichen=smoothstep(.21,.49,.42*fibrous.g+.63*diffuseColor.g+.17*sin(arc*2.+vMapUv.y*8.)+.03*cos(arc*7.));
    diffuseColor.rgb*=mix(vec3(.61,.67,.59)+1.18*fibrous,vec3(.77,.98,.69),lichen);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.15,.076)*(.7+fibrous.r),lichen*.6);
    float h=vMapUv.y;
    float scars=h*12.3+.24*sin(9.*h)+.059*cos(arc*2.+6.*h)+.12*sin(arc+2.*h);
    float amount=1.-smoothstep(.064,.41,fwidth(scars));
    float notch=1.-smoothstep(.025,.089,abs(fract(scars)-.49));
    float rim=1.-smoothstep(.014,.081,abs(fract(scars)-.39));
    float age=.5+.5*sin(floor(scars)*19.31+sin(arc*4.));
    diffuseColor.rgb*=1.+amount*((.097+.12*age)*rim-.18*notch);
    diffuseColor.rgb*=mix(vec3(.58,.65,.49),vec3(1.),smoothstep(.01,.26,h+.043*sin(arc*4.)+.06*sin(arc*3.+4.*h)-.21*diffuseColor.r));
   `).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor-.19*amount*rim-.28*(1.-smoothstep(.02,.18,h)),.37,1.);
   `)
 }
 const stoneMat=new T.MeshStandardMaterial({map:load('rock_07'),normalMap:load('rock_07_n',false),roughness:.86})
 function vegetation(key,tint){
  const m=new T.MeshLambertMaterial({map:key.isTexture?key:load(key),alphaTest:key.isTexture?.32:.36,side:T.DoubleSide,color:tint})
  m.userData.plant=true
  m.onBeforeCompile=s=>{
   Object.assign(s.uniforms,{walker,time,shade,ridingDepth,bedRadius:{value:m.userData.prairie?(weak?17:29):(weak?10.7:23)}})
   s.vertexShader='uniform vec3 walker; uniform float time,bedRadius; varying float greenness;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   vec3 sprig=(instanceMatrix*vec4(position,1.)).xyz;
   vec3 offset=sprig-walker;
   float y=max(sprig.y-base.y,0.);
   float push=1.-smoothstep(.14,.82,length(offset.xz)+.35*abs(offset.y));
   vec3 gust=vec3(.09*sin(base.x+time*1.6+base.z*.9)+.053*sin(3.6*time+sprig.z*2.8),0.,.045*cos(time+base.x));
   gust+=push*vec3(offset.x*1.95,-.65,offset.z*1.95);
   transformed+=transpose(mat3(instanceMatrix))*gust*y/max(.0001,dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz));
   // Sink each clump into the understory before discarding its batch.
   float boundary=smoothstep(.82,1.,distance(base,cameraPosition)/bedRadius);
   transformed*=1.-boundary;
   float clump=sin(.94*base.x+sin(.73*base.z))+cos(1.69*base.z-.51*base.x);
   greenness=(.18+.86*smoothstep(-.018,.32,y))*(.88+.12*sin(base.z*21.+base.x*37.)+.11*clump);`)
   s.fragmentShader='uniform float shade,ridingDepth; varying float greenness;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    if(gl_FragCoord.w>.68){
      float fade=smoothstep(.68,1.4,gl_FragCoord.w);
      if(fade>fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))))discard;
    }
    if(ridingDepth>0. && 1./gl_FragCoord.w<ridingDepth){
      float a=1.-smoothstep(.15,.43,gl_FragCoord.w);
      if(a<fract(dot(gl_FragCoord.xy,vec2(.73,.41))))discard;
    }
    vec3 indirect=vec3(.008,.015,.006)*shade;
    #if NUM_DIR_LIGHTS > 0
     // Backscattered light is bounded by the directional light, pigment
     // and the thickness gradient from each plant's roots to its tips.
     vec3 path=directionalLights[0].direction;
     float back=max(0.,dot(-normal,path))*(.21+.53*pow(max(0.,dot(-normalize(vViewPosition),path)),3.));
     outgoingLight+=directionalLights[0].color*diffuseColor.rgb*vec3(.22,.26,.09)*back*shade;
    #endif
    outgoingLight=indirect*greenness+greenness*(outgoingLight*.87+.21*shade*diffuseColor.rgb);
    outgoingLight*=mix(vec3(.72,.86,.84),vec3(1.13,1.02,.92),smoothstep(.57,1.28,greenness));
    #include <opaque_fragment>`)
  }
  return m
 }
 const fern=vegetation('fern_02',0xb8c49c),grass=vegetation('grass_medium_01',0xc0c7ae),leaves=vegetation('shrub_03',0xc7eaab)
 const shapes=['fern','brake','tuft','straw','bush'].map(model)
 habit('plants',[[shapes[0],fern],[shapes[1],fern],[shapes[4],leaves]])
 habit('grass',[[shapes[2],grass],[shapes[3],grass]])
 let seed=31586
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function populate(trees,solids){
  // Whole trees are confined to the inaccessible ridges behind the 3D canopy.
  const grove=[0,1].map(i=>new T.MeshLambertMaterial({map:load('tree'+i),side:T.DoubleSide,alphaTest:.31,emissiveMap:load('tree'+i),emissive:0x667663,color:new T.Color(2.25,2.8,2.03)}))
  for(const g of grove)g.userData.ridge=true
  const plane=new T.PlaneGeometry(1,1);plane.translate(0,.5,0)
  for(let i=0;i<135;i++){
   // Even a 15m crown must stay outside the playable boundary.
   // The old crossed cards reached inside the mining gully.
   // Consume the disused western ridge seed without placing tree cards
   // across the new causeway.
   if(i<78){rand();rand();rand();rand();continue}
   rand()
   const x=rand()*57-45,Z=(i%2?1:-1)*(46+rand()*11)
   const k=6+rand()*9,h=terrain(x,Z),y=h-1.42+rand()*1.35
   if(h<.24||x>-8)continue
   for(let j=0;j<2;j++)fixed(plane,grove[j],x,y,Z,k*1.33,k,1,i+j*1.57,true)
  }
  // Plant groups rather than a uniform carpet. Save IDs use their own RNG.
  const add=(id,x,z,k)=>{
   let y=terrain(x,z)
   if(y<.01||hypot(x,z+8)<1.28||hypot(x+18,z-25)<4.6)return
   fixed(shapes[id],id<2?fern:id===4?leaves:grass,x,y-.022,z,k,k,k,rand()*6.283,false)
  }
  // Interlocked tufts on the transition from salt sand to pasture.
  // Leave the active strand, river and footpaths open.
  for(let i=0;i<(weak?1510:2920);i++){
   const x=-15+21*rand(),z=-26+42*rand()
   const y=terrain(x,z)
   const bank=sin(x*1.31+sin(z))+.41*sin(4*z+2*x)+.62*cos(z*.8-x)
   if(y<.3||x>4||Math.abs(x-river(z))<1.6||bank<-.57)continue
   const k=(.38+.39*rand())*Math.min(1,(y-.22)*4)
   add(i%4?2:3,x,z,k)
   add(3,x+.24,z+.15,k*.81)
  }
  seed=31586
  for(let i=0;i<(weak?800:1200);i++){
   const x=rand()*41-36,z=rand()*65-32,y=terrain(x,z)
   if(y<.27||x>1.1&&y<.48)continue
   const wet=abs(x-river(z))<3.3
   const edge=Math.min(1,(y-.31)*2.4)
   const fringe=(wet?1.2:.64+edge*.46)*(.69+.58*rand())
   const shrub=i%5===0,rich=y>.54&&sin(.75*x+.2*z)+cos(.8*z)>.3
   if(rich||wet)add(shrub?4:0,x,z,(shrub?2.14:1.44)*fringe)
   for(let j=0;j<(rich?7:3);j++){
    const a=j*2.4+i,r=.27+rand()*.74
    add(2+(j%2),x+r*sin(a),z+r*cos(a),fringe*(1.44+rand()*1.46))
   }
  }
  for(let i=0;i<115;i++){
   let x=rand()*9-8,z=rand()*21-13
   if(hypot(x,z+7)<2.8||abs(x)<.75||terrain(x,z)<.46)continue
   if(i%4===0)add(1,x,z,1.35)
   for(let k=0;k<4;k++)add(k===0?3:2,x+.75*rand(),z+.55*rand(),1.14+rand()*1.12)
  }
  for(const o of [...trees,...solids]){
   if(o.r<.12||o.x>12||abs(o.z)>34||o.x< -38)continue
   for(let j=0;j<3;j++){
    const a=j*2.093+o.x+rand()*.8,r=o.r+.2+rand()*.77
    const x=o.x+r*cos(a),z=o.z+r*sin(a)
    if(terrain(x,z)<.12||hypot(x,z+7)<2.83)continue
    add(j===0?1:0,x,z,.69+rand()*(x>-7?.89:1.7))
   }
  }
  for(let i=0;i<90;i++){
   const z=rand()*65-32,x=river(z)+(i%2?1:-1)*(2.25+rand()*.6)
   add(i%3===0?4:1,x,z,1.15+rand()*1.24)
  }
  const {geo,map}=sedge(rand),ribbon=vegetation(map,0xb3d59f)
  ribbon.userData.sedge=true
  // Wind-combed seed heads, with shorter turf along the animal runs.
  const pasture=vegetation(map,0xb1b598)
  pasture.userData.prairie=true
  pasture.userData.sedge=true
  habit('grass',[[geo,ribbon]])
  const combs=[map]
  watch('grass',i=>{
   combs[i]??=grassAtlas(i)
   ribbon.map=pasture.map=combs[i]
   pasture.color.setHex([0xb1b598,0xffdba6,0xc1d4d7,0xb6d287][i])
  })
  const saved=seed
  for(let i=0;i<(weak?2020:3970);i++){
   const x=-39+rand()*26,z=-30+rand()*14
   const edge=hypot((x+26)/13,(z+23)/7)
   if(edge>1.1)continue
   const run=abs(z+22-.8*sin(x*.52))
   const k=(.78+.73*rand())*(.73+.39*sin(x*1.76+z)*cos(.44*z)+.27*Math.min(1,run))*(1-.41*edge)
   const y=terrain(x,z)
   fixed(geo,pasture,x,y-.029,z,.88+k*.37,k+.25,1.14,rand()*6.28,false)
   if(i%11===0&&run>1.4)add(0,x,z,1.85*k)
  }
  // A low, grey-green strip of bent grass follows the dry western
  // ridgeline. Keep the centre of the trail clear for the bow.
  for(let i=0;i<(weak?420:990);i++){
   const x=-42+27*rand(),z=-34+rand()*22
   const gap=abs(z+22-.8*sin(x*.52))
   if(gap<2.1||cos(z*2.2)+sin(x*.63)<-.48)continue
   const k=.49+.94*rand()
   fixed(geo,pasture,x,terrain(x,z)-.06,z,k,k*1.47,k,rand()*6.28,false)
   if(i%9===1)add(4,x,z,k*1.38)
  }
  // Clumped dry grass, bare trails and trampled camp clearings.
  for(let i=0;i<(weak?6500:12500);i++){
   const x=-48-rand()*61,z=rand()*60-30
   const gap=road(x,z),y=terrain(x,z)
   if(y<.08||gap<.47||z<-10&&i%5||z>10&&i%3)continue
   const field=.91+.36*sin(x*1.12+z*.51)+.31*cos(z*.64)+.19*sin(z*3+x*2)
   let k=(.54+rand()*.78)*field*Math.min(1,gap*.75)
   if(districts.some(d=>distance(x,z,d)<5))k*=.46
   if(z<-10)k*=.54
   if(k>.14)fixed(geo,z>10?ribbon:pasture,x,y-.038,z,1.28,k,1.33,rand()*6.28,false)
  }
  for(let i=0;i<(weak?3450:5300);i++){
   const x=-55-rand()*53,z=rand()*21-10.5,y=terrain(x,z)
   const gap=road(x,z)
   if(gap<.46||y<.15)continue
   const k=(.89+rand()*.63)*(.85+.28*sin(x*.6-z*.5))*Math.min(1,gap*.84)
   fixed(geo,pasture,x,y-.06,z,1.42,k,1.41,rand()*6.28,false)
  }
  // A continuous margin of rushes gives way to dry steppe on the
  // exposed crown. Bend the grass around the two forked animal runs.
  seed=740215
  for(let i=0;i<(weak?9800:17000);i++){
   const x=-107-rand()*165,z=rand()*60-30,gap=road(x,z)
   const crown=x< -225,grove=x> -175
   const phase=sin(z*.69+x*.22)+cos(x*1.1-z*.61)+.52*sin(x*2.15+1.53*z)
   if(gap<.46||phase<(grove?-.79:crown?-1.35:.54))continue
   const y=terrain(x,z)
   if(y<.09)continue
   const clear=reaches.some(d=>distance(x,z,d)<6.4)
   const k=(clear?.57:1)*(.73+rand()*.84)*(1+.23*phase)*Math.min(1,gap*.92)
   if(k<.34)continue
   fixed(geo,grove?ribbon:pasture,x,y-.029,z,1.42,k*(crown?1.37:1),1.41,rand()*6.28,false)
   if(!clear&&grove&&i%8===0)add(i%24?0:4,x,z,1.11+k)
  }
  seed=saved
  for(let i=0;i<(weak?510:810);i++){
   const x=rand()*36-33,z=rand()*63-31
   if(x>-.92+.73*sin(z*.61)||terrain(x,z)<.39)continue
   const k=(x< -4?1.24:1)*(.7+.72*rand())
   if(i%4===0)add(0,x,z,k*1.8)
   for(let j=0;j<10;j++){
    const d=Math.sqrt(j)*.52,a=j*2.4+i
    const u=x+d*cos(a),v=z+d*sin(a),y=terrain(u,v)
    if(y<.21||hypot(u+18,v-25)<4.6||hypot(u,v+7)<2.9||u>-.56&&Math.abs(v)<5)continue
    const h=k*(1.23-.32*d)*(.73+.59*rand())
    fixed(geo,ribbon,u,y-.089,v,h,h,h,a,false)
   }
  }
  // Dune grass roots on the landward side of trunks, leaving beach
  // sightlines open. The fan bases follow local grade individually.
  for(const tree of trees){
   const {x,z}=tree
   if(x< -13||x>4||terrain(x,z)<.18)continue
   for(let j=0;j<20;j++){
    const a=2.4*j+x,d=.29+.21*Math.sqrt(j)
    const u=x-.32+d*cos(a),w=z+d*sin(a),h=terrain(u,w)
    if(h<.19||h>1.48||hypot(u,w+8)<2.4)continue
    const width=.59+.29*sin(77*j+x)**2
    fixed(geo,ribbon,u,h-.044,w,width,.92+.49*cos(j*94+z),width,a,false)
   }
  }
  // The salt fringe supports isolated mats of fern, while the river
  // understory forms tall fans. Leave the two walking lines open.
  for(let i=0;i<148;i++){
   const z=rand()*58-27,x=-3.6-rand()*28
   if(terrain(x,z)<.28||hypot(x+18,z-25)<5||abs(x+3.1)<1&&z<7)continue
   const size=1.6+rand()*1.76
   for(let j=0;j<4;j++){
    const a=2.4*j+i,d=j*.31
    add(j===0?4:1,x+d*sin(a),z+d*cos(a),size*(j===0?1.58:1-.115*j))
   }
  }
  // Break the uniform fern line with groups of differently aged palms.
  for(let j=0;j<28;j++){
   const z=j*1.87-23,x=-3.4+2.55*sin(j*6.91)
   if(hypot(x,z+6)<4||abs(z)<3||terrain(x,z)<.24)continue
   add(4,x,z,3.8+1.35*sin(5*j))
   for(let k=0;k<6;k++){
    const a=j+k*2.39
    add(k%2,x+.93*sin(a),z+.78*cos(a),1.39+.72*cos(j*3+k))
   }
  }
  for(const tree of trees){
   const {x,z}=tree
   if(x>1||x< -38||abs(z)>32||hypot(x,z+7)<4)continue
   for(let j=0;j<4;j++){
    const a=j*2.39+z,d=.51+j*.235
    add(j===0?4:0,x+d*sin(a),z+d*cos(a),(j===0?3.9:2.55)*(.75+.5*rand()))
   }
  }
 }
 function update(pos,herd,day){
  walker.value.copy(pos);shade.value=day
 }
 return {grassShape:shapes[2],grass,fern,brake:shapes[1],stone,stoneMat,bark,update,populate}
}
