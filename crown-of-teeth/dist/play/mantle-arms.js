import * as T from 'three'
import {bindHide} from './integument.js'
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI,max,min,exp}=Math
const cl=x=>min(1,max(0,x)),s=x=>cl(x)**2*(3-2*cl(x))
const shapes={}
await Promise.all(['brachium','talons','sickles','spurs','remex','fan','short'].map(async name=>{
 const r=await fetch(new URL('./remiges/'+name+'.bin',import.meta.url))
 if(!r.ok)throw Error('Missing folded arm '+name)
 const zip=await r.arrayBuffer(),a=new Uint8Array(zip)[0]===31?await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():zip
 const [n,nf]=new Uint32Array(a,0,2)
 shapes[name]={v:new Int16Array(a,8,n*7),tri:new Uint16Array(a,8+n*14,nf*3)}
}))
const atlas=new T.TextureLoader().load(new URL('./remiges/rachis.webp',import.meta.url).href)
atlas.anisotropy=4
const flight=new T.MeshStandardMaterial({map:atlas,alphaTest:.43,vertexColors:true,side:T.DoubleSide,roughness:.79})
flight.alphaToCoverage=true
flight.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  vec4 plume=texture2D(map,vMapUv);
  diffuseColor.a*=plume.a;
  diffuseColor.rgb*=.18+1.24*plume.r;
 `).replace('#include <color_fragment>',`
  #include <color_fragment>
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.54,.32)*plume.r,plume.g*.76);
  diffuseColor.rgb+=vec3(.014,.012,.009)*smoothstep(.59,.87,plume.b);
 `).replace('#include <normal_fragment_maps>',`
  #include <normal_fragment_maps>
  vec2 slope=vec2(dFdx(plume.b),dFdy(plume.b));
  normal=normalize(normal+vec3(.33*slope,0.));
 `)
}
const models={
 // Shoulder, scale, coverts, dark vanes, fan, spread, wrist excursion.
 quill:[.132,1.255,.577,1.07,0x805034,0x3e322f,'remex',.67,.43],
 mane:[.185,1.284,.593,1.19,0x674134,0x352b2c,'remex',.48,.37],
 wing:[.154,1.258,.548,.93,0xb45630,0x44332f,'fan',.88,.51],
 plume:[.104,1.241,.619,1.02,0x8c7961,0x493f3b,'short',.39,.22],
 scythe:[.244,1.584,.511,1.45,0x724b3b,0x432e28,'short',.25,.84],
 twin:[.136,1.239,.591,.997,0x825640,0x4a2d24,null,.37,.31],
 dome:[.18,1.197,.651,.746,0x785339,0x493833,null,.19,.16],
 spurs:[.144,1.208,.615,.69,0x754533,0x51362d,null,.25,.21],
 bull:[.255,1.31,.704,.355,0x703e2b,0x4c312a,null,.07,.07]
}
const cache=new Map()
function part(mark,plumes){
 const key=mark+plumes
 if(cache.has(key))return cache.get(key)
 const [,,,,rust,coal,type]=models[mark]
 const palette=[rust,coal,0x281e19,0x876b4f,0xb3946a].map(x=>new T.Color(x))
 const g=new T.BufferGeometry(),pos=[],col=[],joint=[],weight=[],uv=[],ix=[]
 for(const name of plumes?[type]:['brachium',mark==='scythe'?'sickles':type&&mark!=='plume'||mark==='twin'?'talons':'spurs']){
  const {v,tri}=shapes[name],first=pos.length/3
  for(let i=0;i<tri.length;i++)ix.push(first+tri[i])
  for(let i=0;i<v.length;i+=7){
   const x=v[i]/21000,y=v[i+1]/21000,z=v[i+2]/21000,u=v[i+3]/16384,t=v[i+4]/16384,value=v[i+5]/8192,q=v[i+6]/4096
   pos.push(x,y,z);uv.push(u,t)
   const c=palette[0].clone()
   if(plumes){
    const remex=i/7<22*50,layer=Math.floor(i/(7*50))
    c.lerp(palette[1],cl((remex?.54:.04)+.84*s(t-.033)+.18*cos(layer*3.4))).lerp(palette[2],.54*s((t-.8)*5))
    c.multiplyScalar(1.16+.255*sin(layer*43))
   }else if(name==='brachium')c.lerp(palette[3],s((q-1.42)*.5)*.81).multiplyScalar(.82+.21*sin(y*86+z*28))
   else c.copy(palette[2]).lerp(palette[4],.62*s((-.425-y)*5))
   col.push(value*c.r,value*c.g,value*c.b)
   // Secondary feathers go with the ulna. Long primaries couple to the
   // spring joint directly, bypassing digit curl at the end of the hand.
   const primary=plumes&&q>=3,id=primary?3:Math.floor(q),w=primary?(q-3)/2:q-id
   joint.push(id,primary?5:Math.min(5,id+1),0,0);weight.push(1-w,w,0,0)
  }
 }
 for(const [k,d,size] of [['position',pos,3],['color',col,3],['uv',uv,2],['skinWeight',weight,4]])g.setAttribute(k,new T.Float32BufferAttribute(d,size))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));g.setIndex(ix);g.computeVertexNormals()
 if(!plumes)bindHide(g,2.4)
 cache.set(key,g)
 return g
}
// Shared compact arm meshes. Keep vertex groups disjoint at the
// wrist, along the fingers and at transitions to the sharp claw.
const tiers=new WeakMap()
function farArm(g){
 if(tiers.has(g))return tiers.get(g)
 const {position:p,skinIndex:j,uv}=g.attributes,src=g.index.array
 const ids=[],byCell=new Map(),index=[]
 for(let i=0;i<p.count;i++){
  const joint=j.getX(i),r=joint>=3?122:56
  const key=[joint,Math.round(p.getX(i)*r),Math.round(p.getY(i)*r),Math.round(p.getZ(i)*r),Math.floor(uv.getX(i)*4)].join()
  if(!byCell.has(key))byCell.set(key,i)
  ids.push(byCell.get(key))
 }
 for(let k=0;k<src.length;k+=3){
  const x=ids[src[k]],y=ids[src[k+1]],z=ids[src[k+2]]
  if(x!==y&&y!==z&&x!==z)index.push(x,y,z)
 }
 const far=new T.BufferGeometry()
 for(const name in g.attributes)far.setAttribute(name,g.attributes[name])
 far.setIndex(index)
 tiers.set(g,far)
 return far
}
export function attachArms(rig,coat,original,geometry){
 const {def:{mark},forearms}=rig
 if(!models[mark])return
 const [x,y,z,scale,,,,spread,sweep]=models[mark]
 const raptor=mark==='mane'||mark==='quill',rake=mark==='scythe',bird=mark==='wing',tall=mark==='plume'
 rig.strikeTips=[]
 const bind=forearms.map(([arm,side])=>{
  arm.position.set(side*x,y,z);arm.scale.set(side*scale,scale,scale)
  const nodes=[]
  for(const [name,from,point] of [['Chest',-1,V()],['Shoulder',0,V()],['Elbow',1,V(.098,-.251,-.147)],['Carpus',2,V(.103,-.291,.145)],['Digits',3,V(.087,-.391,.19)],['Remiges',3,V(.099,-.335,.16)]]){
   const bone=new T.Bone()
   bone.name=name+(side===1?'.L':'.R')
   bone.position.copy(point)
   if(from>=0)bone.position.sub(nodes[from].point)
   ;(from<0?arm:nodes[from].bone).add(bone)
   nodes.push({bone,point})
  }
  // Compute inverse bind matrices in shoulder space, independent of the
  // spawn yaw and the parent scale (including reflected contralateral side).
  if(rake)for(const i of [-1,0,1]){
   const span=.36*(1-.13*Math.abs(i)),node=new T.Object3D()
   node.position.set(.022+.007*i,-.449-.94*span,.195+.047*i-.048*span/.135).sub(nodes[4].point)
   nodes[4].bone.add(node);rig.strikeTips.push({node,side})
  }
  const skeleton=new T.Skeleton(nodes.map(n=>n.bone),nodes.map(({point:p})=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z)))
  for(const feather of models[mark][6]?[false,true]:[false]){
   const m=new T.SkinnedMesh(part(mark,feather),feather?flight:coat)
   m.name=feather?'Wing coverts and remiges':'Pectoral and forelimb'
   if(feather)arm.userData.fan=m
   else{
    const full=m.geometry
    arm.userData.resolution=near=>{m.geometry=near?full:farArm(full)}
   }
   m.bind(skeleton,new T.Matrix4());m.frustumCulled=false
   m.castShadow=m.receiveShadow=true;arm.add(m)
  }
  // Average the local patch instead of snapping to one wound vertex.
  const samples=[];let total=0
  for(let i=0;i<original.length;i+=3){
   const d=(original[i]-side*x)**2+(original[i+1]-y)**2+(original[i+2]-z)**2
   if(d<.022&&!geometry.attributes.muscle.array[i/3]){const w=(.022-d)**2;total+=w;samples.push(i,w)}
  }
  for(let i=1;i<samples.length;i+=2)samples[i]/=total
  const [,upper,fore,hand,digit,plume]=nodes.map(o=>o.bone)
  const state=[0,0,0,0,0,0,0,0]
  return (a,dt,t)=>{
   const p=geometry.attributes.position.array
   let dx=0,dy=0,dz=0
   for(let j=0;j<samples.length;j+=2){
    const i=samples[j],w=samples[j+1]
    dx+=(p[i]-original[i])*w;dy+=(p[i+1]-original[i+1])*w;dz+=(p[i+2]-original[i+2])*w
   }
   arm.position.set(side*x+dx,y+dy,z+dz)
   const rest=cl((a.restBlend||0)+(a.hp<=0?1:0)),move=cl(Math.abs(a.speed)/3.2)*(1-rest),cycle=a.phase*2*PI
   const aim=1-cl(a.bite),load=s(aim/.2)-s((aim-.21)/.2),hit=s((aim-.17)/.205)-s((aim-.484)/.391)
   const strike=rake?(side===(a.rakeSide||1)?1:.28):1
   const fan=cl((.26*load+hit)*(raptor?1:.7)+cl(a.shock||0)*.61+cl(a.grapple?.load||0)*.87+Math.abs(a.turn)*.52+move*(bird?.69:tall?.24:.12))
   const swing=side*move*sin(cycle-.45),beat=bird?(move*.35+fan*.32)*sin(cycle*2-.38):0
   const reach=hit*strike*(1-rest)
   const smooth=(i,target,hz)=>state[i]+=(target-state[i])*(1-exp(-hz*dt))
   const lift=smooth(0,(.066+spread*fan+beat)*(1-rest)-.06*rest,22)
   const pitch=smooth(1,(swing*(raptor?.113:.078)+.033*sin(t*2.35+side)-sweep*reach+.085*load)*(1-rest)+.14*rest,31)
   upper.rotation.set(pitch,-.102*fan-(rake?.48*reach:0),rake?lift-.33*reach:lift,'ZXY')
   upper.position.set(.007*fan,.013*load+.011*lift,.033*reach-.014*load)
   fore.rotation.x=smooth(2,-.18+.16*swing+.22*load-(rake?.058:.24)*reach+.21*rest,23)
   fore.rotation.z=smooth(3,fan*.12-.054*swing,18)
   hand.rotation.x=smooth(4,.18-.086*swing-.32*load+.23*reach+.29*rest,19)
   hand.rotation.y=smooth(5,-.057+fan*.19,17)
   digit.rotation.x=smooth(6,.28+.26*rest-.51*load+.25*reach,21)
   plume.rotation.z=smooth(7,-lift*.49-.046*swing,11)
  }
 })
 return (a,dt,t)=>{for(const update of bind)update(a,dt,t)}
}
