import {response} from './choices.js'
import {tissuePatch} from './fascia.js'
import * as T from 'three'
import {v} from './island.js'

// Store the struck face in material coordinates. The purchase moves with
// a flexing muscle and rotating limb even while the defender is backing out.
export function purchase(hit){
 const {object,face}=hit,p=object.geometry.attributes.position
 const a=v(),b=v(),c=v(),w=v()
 function read(){
  a.fromBufferAttribute(p,face.a);b.fromBufferAttribute(p,face.b);c.fromBufferAttribute(p,face.c)
 }
 read()
 T.Triangle.getBarycoord(object.worldToLocal(hit.point.clone()),a,b,c,w)
 return ()=>{
  read()
  return object.localToWorld(a.multiplyScalar(w.x).addScaledVector(b,w.y).addScaledVector(c,w.z))
 }
}
// Remove only a connected patch of triangles. Follow the moving boundary
// with an inset bed and retain the actual removed surface between the teeth.
export function excise(b,h,a,radius){
 const o=h.object
 if(h.wound?.cut)return
 if(o!==b.shell||b.parts||b.cuts?.length>=6)return
 const g=o.geometry,idx=g.index.array,p=g.attributes.position,col=g.attributes.color
 const q=o.worldToLocal(h.point.clone()),r=radius/b.scale
 const x=v(),y=v(),z=v(),n=v()
 function tri(i){
  x.fromBufferAttribute(p,idx[i]);y.fromBufferAttribute(p,idx[i+1]);z.fromBufferAttribute(p,idx[i+2])
 }
 const candidates=[],verts=new Set([h.face.a,h.face.b,h.face.c]),take=new Set()
 const orig=[...verts].map(i=>v().fromBufferAttribute(p,i))
 T.Triangle.getNormal(...orig,n)
 if(n.lengthSq()<.5)return
 const tmp=v()
 for(let i=0;i<idx.length;i+=3){
  tri(i)
  if(x.distanceToSquared(q)>r*r*2.9)continue
  if(T.Triangle.getNormal(x,y,z,tmp).dot(n)<-.19)continue
  const gap=x.add(y).add(z).multiplyScalar(1/3).sub(q)
  if(gap.lengthSq()+.26*gap.dot(n)**2+.4*gap.z**2<r*r*(1+.104*Math.sin(47*gap.z+8*gap.x)+.086*Math.cos(88*gap.y)))candidates.push(i)
 }
 let changed=true
 while(changed){
  changed=false
  for(const i of candidates){
   if(take.has(i)||Number(verts.has(idx[i]))+Number(verts.has(idx[i+1]))+Number(verts.has(idx[i+2]))<2)continue
   take.add(i);changed=true
   for(let j=0;j<3;j++)verts.add(idx[i+j])
  }
 }
 if(take.size<3)return
 const edges=new Map(),rest=[],patch=[],tints=[],removed=[]
 function vertex(pt,c){patch.push(pt.x,pt.y,pt.z);tints.push(...c)}
 const core=q.clone().addScaledVector(n,-r*.54)
 for(let i=0;i<idx.length;i+=3){
  if(!take.has(i)){rest.push(idx[i],idx[i+1],idx[i+2]);continue}
  for(let j=0;j<3;j++){
   const k=idx[i+j],l=idx[i+(j+1)%3]
   removed.push(k)
   vertex(tmp.fromBufferAttribute(p,k),[col.getX(k),col.getY(k),col.getZ(k)])
   const key=Math.min(k,l)*65536+Math.max(k,l)
   if(!edges.delete(key))edges.set(key,[k,l])
  }
 }
 const rim=[...edges.values()]
 if(rim.length<3)return
 // Keep the topology of the removed hide as a deforming support for
 // underlying tissue. Subdivide only that patch and weld shared midpoints.
 const skin=b.uninjured||col.array
 const injury=h.wound
 // The damage record survives recovery and reload. Classify in tissue
 // coordinates, so moving the animal cannot move an old cut.
 const woundLook=()=>response('wound',(injury?.count||0)>2||injury?.depth>.49*injury?.thickness?3:
   injury?.zone==='leg'||injury?.zone==='neck'?1:injury&&injury.depth<.17*injury.thickness?2:0)
 const rimKeys=new Set(rim.flat())
 const I=[],slot=new Map(),vertices=[],base=[],edge=new Set()
 const red=[.165,.007,.006],deep=[.027,.001,.002]
 for(const [k,l] of rim){
  vertex(tmp.fromBufferAttribute(p,k),red);vertex(tmp.fromBufferAttribute(p,l),red);vertex(core,deep)
  edge.add(Math.min(k,l)*65536+Math.max(k,l))
 }
 const add=k=>{
  if(slot.has(k))return slot.get(k)
  const id=vertices.length
  vertices.push([k,k,rimKeys.has(k)])
  slot.set(k,id);return id
 }
 function split(k,l){
  const pair=Math.min(k,l)*65536+Math.max(k,l)
  if(slot.has(-1-pair))return slot.get(-1-pair)
  const id=vertices.length
  vertices.push([k,l,edge.has(pair)]);slot.set(-1-pair,id)
  return id
 }
 for(let i=0;i<removed.length;i+=3){
  const k=removed[i],l=removed[i+1],m=removed[i+2]
  const x=add(k),y=add(l),z=add(m),xy=split(k,l),yz=split(l,m),zx=split(m,k)
  I.push(x,xy,zx,xy,y,yz,zx,yz,z,xy,yz,zx)
 }
 const points=new Float32Array(vertices.length*3),pigment=new Float32Array(points.length)
 const bed=new T.BufferGeometry(),surface=new T.BufferGeometry()
 bed.setIndex(I);bed.setAttribute('position',new T.BufferAttribute(points,3))
 bed.setAttribute('color',new T.BufferAttribute(pigment,3))
 surface.setAttribute('position',new T.Float32BufferAttribute(patch,3))
 surface.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 surface.translate(-q.x,-q.y,-q.z);surface.computeVertexNormals()
 const wet=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,emissive:0x0d0101})
 // Reuse the surrounding hide projection, including its material-space
 // coordinates, so the healed skin matches across the cut boundary.
 const restPose=g.attributes.resting
 if(restPose){
  const coords=new Float32Array(points.length)
  for(const [j,[k,l]] of vertices.entries())for(let b=0;b<3;b++)
   coords[j*3+b]=.5*(restPose.array[k*3+b]+restPose.array[l*3+b])
  bed.setAttribute('resting',new T.BufferAttribute(coords,3))
 }
 const wound=new T.Mesh(bed,restPose?o.material:wet),piece=new T.Mesh(surface,wet)
 wound.frustumCulled=false;o.add(wound);g.setIndex(rest)
 if(injury){
  injury.openRadius=radius
  injury.cut=fit
  wound.userData.wound=injury
 }
 fit.mesh=wound
 fit.close=()=>{
  if(!b.parts)g.setIndex(Array.from(g.index.array).concat(removed))
  wound.removeFromParent();bed.dispose();wet.dispose()
  b.cuts=b.cuts.filter(c=>c!==fit)
  if(!b.cuts.length)b.cuts=null
 }
 if(a){
  a.face.add(piece);piece.scale.setScalar(b.scale/a.scale)
  piece.quaternion.copy(a.face.getWorldQuaternion(new T.Quaternion()).invert()).multiply(o.getWorldQuaternion(new T.Quaternion()))
 }else surface.dispose()
 const dir=v(),u=v(),e=v(),f=v()
 const up=v(0,1,injury?.bone==='rib'?-.29:.04)
 up.addScaledVector(n,-up.dot(n)).normalize()
 const across=v().crossVectors(n,up).normalize()
 // Anchor grooves, fibres and the curve of a rib in the original strike
 // frame. Exposure changes only on a new blow or a recovery tick.
 const noise=vertices.map(([i,j])=>{
  u.fromBufferAttribute(p,i).lerp(e.fromBufferAttribute(p,j),.5).sub(q).multiplyScalar(1/r)
  const x=u.dot(across),y=u.dot(up)
  const wave=Math.sin(9*y+4*x)+.6*Math.sin(16*x-13*y)
  const fibre=Math.sin(103*y+35*x+wave)
  const rib=Math.abs(x-.16*y*y-.032*Math.sin(4*y))
  const cleft=Math.abs(y-.32*x+.029*wave)
  const skew=x+.17*y+.047*wave
  const tracks=Math.min(Math.abs(skew-.36),Math.abs(skew+.02),Math.abs(skew+.39))
  const edge=Math.hypot(x,y)+.12*wave+.046*Math.cos(y*41+x*29)
  return {d:Math.hypot(x*1.22,y*.94)+.048*wave,rib,y,fibre,
   split:Math.hypot(x*.84,cleft*2.83)+.025*wave,
   tracks:Math.hypot(y,tracks*5.3),edge}
 })
 const recess=new Float32Array(vertices.length)
 const sat=x=>Math.min(1,Math.max(0,x))
 let previous=-1,previousFraction=-1,previousStyle=-1
 function fit(){
  const fraction=injury?.remaining??1,depth=injury?.depth??.28
  const style=woundLook()
  if(depth!==previous||fraction!==previousFraction||style!==previousStyle){
   previousStyle=style
   previous=depth;previousFraction=fraction
   const exposure=injury?.bone?sat((depth/injury.thickness-.242)*23):0
   fit.exposed=exposure>0
   for(let j=0;j<vertices.length;j++){
    const [k,l,border]=vertices[j],{d:base,rib,y,fibre,split,tracks,edge}=noise[j]
    const d=style===0?base:style===1?split:style===2?tracks:edge
    const opening=.82*Math.sqrt(fraction)
    const cut=sat((opening-d)*7+.42)
    const inflamed=border?0:sat((opening+.19-d)*5)*sat(fraction*3)
    const bone=exposure*sat((.156-rib)*15)*sat((.57-Math.abs(y))*6)*cut
    const muscle=1-cut*.77+.047*fibre
    // Keep an irregular dark edge over the deeper bed. Lighter bands
    // are exposed connective fibres, following the original skin frame.
    const film=style===1?sat((fibre-.36)*1.46)*cut:style===3?sat((fibre+.04)*1.4)*sat((d-.44)*3):0
    const tone=[.209*muscle+.011*fibre+.22*film,.006+.003*fibre+.09*film,.009+.003*fibre+.055*film]
    if(style===2){tone[0]*=.69;tone[1]*=.56}
    const boneTone=[.66,.47,.29]
    for(let b=0;b<3;b++){
     const palette=border?col.array:skin
     const untouched=(palette[3*k+b]+palette[3*l+b])*.5
     pigment[3*j+b]=untouched*(1-inflamed)+inflamed*(tone[b]*(1-bone)+boneTone[b]*bone)
    }
    const lip=sat(1-Math.abs(d-opening)*9)*fraction
    recess[j]=border?0:Math.min(r*.48,depth*.62)*(cut*(1-.44*bone+.054*fibre)-lip*(style===3?.24:.074))
   }
   bed.attributes.color.needsUpdate=true
  }
  dir.setScalar(0)
  for(const [k,l] of rim){
   e.fromBufferAttribute(p,k).sub(q);f.fromBufferAttribute(p,l).sub(q)
   dir.add(e.cross(f))
  }
  dir.normalize();if(dir.dot(n)<0)dir.negate()
  for(let i=0;i<vertices.length;i++){
   const [k,l]=vertices[i]
   u.fromBufferAttribute(p,k).lerp(e.fromBufferAttribute(p,l),.5)
   u.addScaledVector(dir,-recess[i]).toArray(points,3*i)
  }
  bed.attributes.position.needsUpdate=true;bed.computeVertexNormals()
  const normals=g.attributes.normal
  for(let i=0;i<vertices.length;i++){
   const [k,l,border]=vertices[i]
   if(border)u.fromBufferAttribute(normals,k).lerp(e.fromBufferAttribute(normals,l),.5).normalize().toArray(bed.attributes.normal.array,3*i)
  }
 }
 fit.refresh=()=>previousStyle!==woundLook()&&fit()
 fit();(b.cuts??=[]).push(fit)
 return piece
}

// A local patch of moving skin is captured between the jaws. Its rest
// position comes from the walking rig on every step. Only affected vertices
// are integrated. The edge remains attached to the surrounding hide.
export function clampHide(b,hit,a){
 if(hit.object!==b.shell)return
 const g=b.shell.geometry,p=g.attributes.position,col=g.attributes.color
 const q=b.shell.worldToLocal(hit.point.clone()),u=v(),nodes=[]
 const size=Math.min(.59,.245*a.scale)/b.scale
 const style=response('wound',2)
 const side=Math.sign(q.x)||1
 for(let i=0;i<p.count;i++){
  u.fromBufferAttribute(p,i).sub(q)
  const d=Math.hypot(u.z*1.14,u.x,u.y*(u.y<0?.77:1))
  if(d>size||side*(q.x+u.x)<-.055)continue
  const w=(1-d/size)**2
  nodes.push({i,w,rest:u.clone(),offset:v(),vel:v()})
  // Tooth bruises and gravity-fed trails, in material coordinates.
  const path=u.z+.019*Math.sin(u.y*31)+.052*u.y
  const streak=Math.max(0,...[-.103,-.042,.016,.082].map((z,j)=>{
   const width=.014+.01*Math.sin(u.y*12+j)**2
   return Math.exp(-(((path-z/b.scale)/width)**2))*Math.max(0,1+u.y*(1.1+.36*j))
  }))
  // Shape the first tooth marks as well as the deeper excised bed.
  // Leave the tooth row distinct on the tracks option.
  const slit=Math.abs(u.y-.29*u.z+.013*Math.sin(47*u.z))
  const edge=d+.049*Math.sin(42*u.y+24*u.z)+.018*Math.cos(88*u.z)
  const spot=style===1?Math.max(0,1-slit/(size*.137))*.87:
    style===2?0:Math.max(0,1-(style===3?edge:d)/(size*.53))
  const tint=Math.min(.96,(spot+(style===1?.37:.93)*streak)*Math.min(1,6*w+.27))
  if(tint>.04)col.setXYZ(i,col.getX(i)*(1-tint)+.21*tint,col.getY(i)*(1-tint)+.004*tint,col.getZ(i)*(1-tint)+.007*tint)
 }
 col.needsUpdate=true
 const integrate=tissuePatch(g,nodes,hit,size),pull=v(),up=v(),pin=v()
 let fade=1
 b.pinch={drive:v(),pressure:0,active:true,step(dt){
  const inv=b.shell.getWorldQuaternion(new T.Quaternion()).invert()
  pull.copy(this.drive).applyQuaternion(inv).clampLength(0,.28).multiplyScalar(1/b.scale)
  up.set(0,1,0).applyQuaternion(a.face.getWorldQuaternion(new T.Quaternion())).applyQuaternion(inv)
  if(!this.active)fade=Math.max(0,fade-dt*4.8)
  this.strain=integrate(dt,pull,up,this.pressure,fade)
  for(const {i,offset} of nodes){
   pin.fromBufferAttribute(p,i)
   p.setXYZ(i,pin.x+offset.x,pin.y+offset.y,pin.z+offset.z)
  }
  if(!fade)b.pinch=null
 }}
}
// Local loss of support is distinct from losing a limb. A torn flank
// limits spinal flexion and the nearest leg shortens its loaded stance.
export function trauma(b,hit,tear){
 if(hit.object!==b.shell)return
 const at=b.body.worldToLocal(hit.point.clone())
 let nearest,d=Infinity
 for(const l of b.legs){
  const delta=l.hip.distanceTo(at)
  if(delta<d){nearest=l;d=delta}
 }
 const intensity=Math.min(1,Math.sqrt(2.1/b.mass))*(tear?1:.56)
 if(nearest&&d<1.17){
  const old=nearest.hurt||0
  nearest.hurt=Math.min(Math.max(.95,old),old+Math.max(.15,1-d*.68)*.78*intensity)
  if(hit.wound){
   const strain=hit.wound.strain??={},id=b.legs.indexOf(nearest)
   strain[id]=(strain[id]||0)+nearest.hurt-old
  }
  b.load=Math.min(b.load,1-.74*nearest.hurt)
 }
 b.shock=Math.max(b.shock||0,intensity)
 const burden=(tear?.46:.18)*intensity
 b.load=Math.min(b.load,1-burden)
 if(hit.wound)hit.wound.burden=Math.max(hit.wound.burden||0,burden)
 b.injuredSide=Math.sign(at.x)||1
}
