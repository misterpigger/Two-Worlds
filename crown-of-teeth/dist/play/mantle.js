import * as T from 'three'

// field.py appends the legacy tail and body strips after the skin.
// Removing the suffix preserves vertex IDs for muscle and wound bindings.
const pairs={quill:28,mane:26,wing:22,plume:16,scythe:12}
export function trimMantle({mark},g){
 if(!pairs[mark])return g
 const n=g.attributes.position.count-496*12-pairs[mark]*60
 if(n!==8181)return g
 const i=g.index.array,last=i.findIndex(v=>v>=n)
 if(last<0||last%3!==0||i.subarray(last).some(v=>v<n))return g
 g.setIndex(new T.BufferAttribute(i.slice(0,last),1))
 for(const [name,a] of Object.entries(g.attributes))g.setAttribute(name,new T.BufferAttribute(a.array.slice(0,n*a.itemSize),a.itemSize,a.normalized))
 g.userData.plumage=true
 return g
}

const V=(...a)=>new T.Vector3(...a),clip=x=>Math.max(0,Math.min(x,1))
const {sin,cos,abs}=Math
function plumage(){
 const map=new T.TextureLoader().load(new URL('./mantle/vanes.webp',import.meta.url).href)
 map.anisotropy=4
 const m=new T.MeshStandardMaterial({map,vertexColors:true,side:T.DoubleSide,roughness:.72,alphaTest:.32})
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec4 vane=texture2D(map,vMapUv);
    diffuseColor.a*=vane.a;
  `).replace('#include <color_fragment>',`
    #include <color_fragment>
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.012,.012,.016),vane.b);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.77,.643,.427),vane.g*vane.g*.51);
    diffuseColor.rgb*=max(.25,1.0+2.35*(vane.r-.714));
  `)
 }
 return m
}
const breeds={
 // Back, hackles, buff, flight feathers, lengths of mantle and nape feathers
 quill:[0x50342b,0x985e33,0xc5a574,0x764b34,.16,.149],
 mane:[0x382d2e,0x76504a,0xb9987e,0x69423a,.199,.23],
 wing:[0x632f29,0xbc5131,0xe6b670,0xb14e30,.145,.153],
 plume:[0x554338,0x897157,0xd1bb93,0x6a584c,.175,.094],
 scythe:[0x493128,0x775142,0xb88e65,0x693f30,.223,.171]
}
export function featherCoat({def,body,face,skin,geo,original}){
 if(!geo.userData.plumage)return
 const m=def.mark,fan=m==='wing',raptor=m==='quill'||m==='mane',shag=m==='scythe'||m==='plume'
 const F=breeds[m],colors=F.slice(0,4).map(h=>new T.Color(h))
 const xy=[],uv=[],rgb=[],nn=[],idx=[],rows=[]
 const p=geo.attributes.position.array
 let seed=501
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function vane(i,j,axis,normal,span,rise,bend,color,cell,segments=2,roll=0){
  const first=xy.length/3,origin=V().fromArray(original,i)
  const side=axis.clone().cross(normal).normalize().applyAxisAngle(axis.clone().normalize(),roll)
  const n=side.clone().cross(axis).normalize()
  // Sink each shaft just inside the hide. Cross-camber keeps feather rows
  // legible from above and in profile under the same changing light.
  for(let k=0;k<=segments;k++){
   const t=k/segments
   for(let l=-1;l<=1;l++){
    const a=xy.length/3
    const h=rise*t+bend*t*(1-t)-span*(.14*l*l+.105*(1-t))
    const pt=axis.clone().multiplyScalar(t).addScaledVector(n,h).addScaledVector(side,span*l)
    xy.push(pt.x,pt.y,pt.z)
    const norm=n.clone().addScaledVector(side,l*.32).addScaledVector(axis,-(rise+bend*(1-2*t))/axis.lengthSq()).normalize()
    nn.push(norm.x,norm.y,norm.z)
    const v=(.39+.53*Math.sqrt(t))*(1-.08*l*l)
    rgb.push(color.r*v,color.g*v,color.b*v)
    uv.push((cell%4+.5+l*.494)/4,(1-Math.floor(cell/4)+.007+.986*t)/2)
    if(k&&l>-1)idx.push(a-4,a-3,a,a-4,a,a-1)
   }
  }
  rows.push({first:3*first,end:xy.length,i,j,rest:V().fromArray(original,j).sub(origin).normalize()})
 }
 // Search a short slab of the rest mesh for each feather's second pin.
 const bins=new Map(),bin=z=>Math.floor(10*z)
 for(let i=0;i<original.length;i+=3){
  const k=bin(original[i+2])
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push(i)
 }
 function nearest(x,y,z){
  let best=Infinity,index=0
  for(let b=bin(z)-1;b<=bin(z)+1;b++)for(const i of bins.get(b)??[]){
   const d=(original[i]-x)**2+(original[i+1]-y)**2+(original[i+2]-z)**2
   if(d<best){best=d;index=i}
  }
  return index
 }
 let tip=0
 for(let i=3;i<p.length;i+=3)if(original[i+2]<original[tip+2])tip=i
 const ty=original[tip+1],tz=original[tip+2]
 // Paired rectrices grade into the upper tail coverts. The broad raised
 // fan originates on the last short caudals. Raptor vanes hug a longer tail.
 for(const s of [-1,1]){
  const count=fan?13:raptor?22:14
  for(let k=0;k<count;k++){
   const u=k/(count-1),z=tz+.025+u*(fan?.159:raptor?1.32:.76)
   const pos=nearest(.035*s,ty+(fan?.006:u*(raptor?.25:.181)),z)
   const pin=nearest(0,original[pos+1],z+.15)
   const l=(fan?.92:raptor?.611:.364)*(1-(fan?.26:.48)*u)*(.98+.045*rnd())
   const theta=(fan?1.005:raptor?.51:.4)*(u+.035)
   const axis=V(s*l*sin(theta),l*(fan?.786-.56*u:raptor?.05-.25*u:-.234),-l*cos(theta))
   const col=colors[3].clone().multiplyScalar(.69+rnd()*.54)
   vane(pos,pin,axis,V(0,1,0),fan?.105:raptor?.088:.064,0,fan?.17:.053,col,fan?7:raptor&&(k<3||k===9||k===10)?6:2,6,s*(fan?.36:.74))
   if(fan)rows.at(-1).opening=s*theta
  }
 }
 const candidates=[]
 for(let i=0;i<original.length;i+=3){
  const x=original[i],y=original[i+1],z=original[i+2]
  const n=V().fromArray(geo.attributes.normal.array,i)
  const neck=clip((y-(m==='scythe'?1.68:1.35))/.29)*clip((z-.37)/.29)
  const tail=clip((-z-.39)*2.1)
  if(y<.94-.23*tail||z>face.position.z-.105||n.lengthSq()<.5)continue
  if(n.y<-.29-.49*neck-.37*tail||geo.attributes.muscle.array[i/3]>.218)continue
  if(n.z>.4&&!neck||n.z>.75||z>face.position.z-.23&&n.z>.12)continue
  if(z<tz+.052)continue
  const rank=rnd()/(.53+.46*neck+.43*Math.max(0,n.y)-.23*tail)
  candidates.push({i,x,y,z,n,neck,tail,rank})
 }
 candidates.sort((a,b)=>a.rank-b.rank)
 for(const {i,x,y,z,n,neck,tail} of candidates.slice(0,1094)){
  const s=Math.sign(x)
  const dorsal=clip(.13+n.y*.92-neck*n.z*.78)
  const ruff=neck*dorsal
  const soften=1-.52*clip((z-face.position.z+.275)/.155)-.25*neck*clip(n.z+.8)
  const len=soften*(F[4]*(1-neck)+neck*F[5])*(.85+.36*rnd())*(.98+.09*dorsal)*(1+.23*ruff)
  const down=rnd()<(shag?.91:neck>.46?.85:.68)
  const slope=.17+.28*(1-dorsal)+neck*(.86+.15*dorsal)
  const axis=V(s*(.055+.239*(1-tail))*(.28+dorsal)+(rnd()-.5)*.17,-slope,-1+neck*.592)
  if(z<-.34)axis.y=.26*n.z-.048
  axis.addScaledVector(n,-axis.dot(n)).setLength(len)
  if(axis.z>0&&neck<.26||axis.y>len*.25&&neck>.49)continue
  const j=nearest(x+.7*axis.x,y+.7*axis.y,z+.7*axis.z)
  const stripe=.5+.5*cos(z*16.1-y*4.4+sin(z*8.46)*1.3+2.3*abs(x))
  const color=colors[0].clone().lerp(colors[1],clip(.18+.69*stripe-.14*dorsal+.09*neck))
  const buff=clip((stripe-.88)*6)*clip((.92-dorsal)*2.4)
  color.lerp(colors[2],.41*buff).lerp(new T.Color().fromArray(geo.attributes.color.array,i),.47)
  color.multiplyScalar(.74+.42*rnd())
  const cell=down?Math.floor(rnd()*2):(neck>.4||tail>.4?2:4)+Math.floor(rnd()*2)
  const spread=len*(down?.163:.174)*(.93+.27*rnd())
  const rise=len*(.027+.112*rnd()+.075*dorsal+.061*ruff)*(1-.33*tail)
  vane(i,j,axis,n,spread,rise,len*(.197+.122*rnd()),color,cell,2,(rnd()-.5)*.49)
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,size] of [['position',xy,3],['normal',nn,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 g.setIndex(idx)
 const o=new T.Mesh(g,skin.userData.mantle??=plumage())
 o.castShadow=o.receiveShadow=true;o.name='Contour feathers and rectrices';body.add(o)
 const positions=g.attributes.position,normals=g.attributes.normal
 positions.setUsage(T.DynamicDrawUsage);normals.setUsage(T.DynamicDrawUsage)
 const local=new Float32Array(xy),bind=new Float32Array(nn)
 const origin=V(),dir=V(),pt=V(),turn=new T.Quaternion()
 const fold=new T.Quaternion(),hinge=new T.Quaternion(),up=V(0,1,0),lateral=V(1,0,0)
 // At distance, interpolate across tiny vanes with the four corners.
 // Keep the entire rectrix strip, silhouette, UVs and articulated root.
 const fine=g.index,coarse=[]
 for(const row of rows){
  const first=row.first/3,last=row.end/3-3
  if(last-first===6){
   row.flat=true
   coarse.push(first,first+2,last+2,first,last+2,last)
  }else{
   for(let j=first+4;j<=last+2;j++)if((j-first)%3)coarse.push(j-4,j-3,j,j-4,j,j-1)
  }
 }
 const loft=new T.Uint16BufferAttribute(coarse,1)
 let close=0,compact=false
 function follow(a,dt=0){
  if(!o.visible)return
  // Let the spread relax at rest, tighten during a sprint and lift as
  // the animal pecks. The two pins still carry each shaft through turns.
  if(fan&&a){
   const run=clip((abs(a.speed)-1.5)*.49),strike=sin(Math.PI*clip(a.bite))
   const target=a.hp<=0?1:.14+.39*run-.23*strike
   close+=(target-close)*(1-Math.exp(-dt*8))
   hinge.setFromAxisAngle(lateral,-.28*close)
  }
  for(const {i,j,first,end,rest,opening,flat} of rows){
   origin.fromArray(p,i)
   dir.fromArray(p,j).sub(origin).normalize()
   turn.setFromUnitVectors(rest,dir)
   if(opening)turn.multiply(hinge).multiply(fold.setFromAxisAngle(up,opening*.51*close))
   // The middle control points are invisible at the reduced index.
   for(let k=first;k<end;k+=compact&&flat?6:3){
    if(compact&&flat&&k===first+12)continue
    pt.fromArray(local,k).applyQuaternion(turn).add(origin).toArray(positions.array,k)
    pt.fromArray(bind,k).applyQuaternion(turn).toArray(normals.array,k)
   }
  }
  positions.needsUpdate=normals.needsUpdate=true
 }
 follow.visible=(value,full)=>{
  o.visible=value
  if(!value||compact===!full)return
  compact=!full;g.setIndex(compact?loft:fine)
  if(full)follow()
 }
 follow()
 return follow
}
