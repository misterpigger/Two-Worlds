import {variant} from './choices.js'
import {hewingFrame} from './grip-frame.js'
import {Box3,Matrix4,Triangle,Vector3} from 'three'
import {terrain} from './island.js'

const v=()=>new Vector3()
const cache=new WeakMap()
// Cache the *visible* outcrop with all its lobes, not the walking cylinder.
function shell(o){
 const stem=o.kind==='palm'?o.root.children[0].children[0]:o.root
 const version=stem?.geometry?.attributes.position.version
 const prior=cache.get(o)
 // A crosscut adds faces and frees the log, shifting it out of its bed.
 if(o.kind==='log')stem.updateWorldMatrix(true,false)
 if(prior&&prior.version===version&&prior.source===stem?.geometry&&
    (o.kind!=='log'||prior.pose.equals(stem.matrixWorld)&&prior.ends===stem.children.length))return prior
 const faces=[]
 function add(g,m){
  const pos=g.attributes.position
  const at=i=>v().fromBufferAttribute(pos,g.index?g.index.getX(i):i).applyMatrix4(m)
  for(let i=0;i<(g.index||pos).count;i+=3){
   const t=new Triangle(at(i),at(i+1),at(i+2))
   t.box=new Box3().setFromPoints([t.a,t.b,t.c]).expandByScalar(.105)
   t.n=t.getNormal(v());faces.push(t)
  }
 }
 if(o.rock)add(o.rock.g,o.rock.m)
 else{
  stem.updateWorldMatrix(true,true)
  stem.traverse(n=>{
   if(!n.isMesh||!n.visible||n.userData.decorative)return
   if(!n.isInstancedMesh)return add(n.geometry,n.matrixWorld)
   const m=new Matrix4()
   for(let i=0;i<n.count;i++){n.getMatrixAt(i,m);add(n.geometry,m.premultiply(n.matrixWorld))}
  })
 }
 // Compact bounds around adjacent triangles let a swept edge skip
 // entire rock lobes and distant rows of bark at each physics step.
 const chunks=[]
 for(let i=0;i<faces.length;i+=18){
  const box=new Box3(),part=faces.slice(i,i+18)
  for(const t of part)box.union(t.box)
  chunks.push({box,part})
 }
 const out={source:stem?.geometry,version,chunks}
 if(o.kind==='log'){out.pose=stem.matrixWorld.clone();out.ends=stem.children.length}
 cache.set(o,out);return out
}
export function workContact(blockers,items){
 const cur=v(),near=v(),normal=v(),at=v(),kick=v(),origin=v(),step=v(),velocity=v(),axis=v()
 const bit=hewingFrame()
 let samples,last,local=[],surfaces=[],id,wide
 function probes(sw,kind){
  const L=sw.len
  const rows=[]
  for(let i=0;i<=Math.ceil(L/.084);i++)rows.push([L*i/Math.ceil(L/.084),0,.031])
  if(kind==='pick')rows.push([L*.783,.192,.013,1],[L*.808,.162,.022,1],[L*.838,.12,.028,1],[L*.857,.078,.031],[L*.863,-.055,.038])
  if(kind==='axe'){
   for(let j=-2;j<=2;j++)rows.push([L*(.871+j*.019),.122-.002*j*j,.013,1])
   if(wide)rows.push([L*.821,.108,.012,1],[L*.921,.108,.012,1],[L*.865,-.063,.014])
   rows.push([L*.871,.085,.033],[L*.87,.048,.045],[L*.87,-.042,.039])
  }
  return rows.map(([y,x,r,bit])=>({y,x,r,bit,prev:v(),end:v()}))
 }
 function scan(sw,kind){
  const chert=kind==='axe'&&variant(kind)===3
  if(sw!==last||id!==kind||chert!==wide){
   bit.clear();last=sw;id=kind;wide=chert;samples=probes(sw,kind)
   sw.contactReady=false
  }
  surfaces.length=0
  for(const o of blockers){
   if(!o.rock&&o.kind!=='basalt'&&o.kind!=='palm')continue
   const span=o.kind==='palm'?.68:o.kind==='basalt'?o.r*1.94:o.rock.extent
   if(Math.abs(o.x-sw.H.x)>span+sw.len+.43||Math.abs(o.z-sw.H.z)>span+sw.len+.43)continue
   surfaces.push(o)
  }
  for(const o of items)if(o.kind==='log'&&!o.gone&&Math.hypot(o.x-sw.H.x,o.z-sw.H.z)<sw.len+1.84)surfaces.push(o)
  local.length=0
  for(const o of surfaces){
   const chunks=shell(o).chunks
   for(const chunk of chunks)if(chunk.box.distanceToPoint(sw.H)<sw.len+.43)local.push({o,...chunk})
  }
 }
 function fit(sw,h){
  if(!samples||sw!==last||!sw.mesh.visible||sw.free)return
  const {H,T,edge}=sw
  if(id==='axe')bit.fit(sw,h)
  const fresh=!sw.contactReady
  sw.contactReady=true
  let peak=0
  for(let pass=0;pass<5;pass++){
   axis.subVectors(T,H).normalize()
   let gap=.0003,station,solid
   for(const s of samples){
    s.end.copy(H).addScaledVector(axis,s.y).addScaledVector(edge,s.x)
    if(fresh||s.prev.distanceToSquared(s.end)>.55)s.prev.copy(s.end)
    const n=pass?1:Math.min(8,Math.max(1,Math.ceil(s.end.distanceTo(s.prev)/.043)))
    for(let i=1;i<=n;i++){
     cur.lerpVectors(s.prev,s.end,i/n)
     const depth=terrain(cur.x,cur.z)+s.r-cur.y
     if(depth>gap){gap=depth;station=s;solid=null;at.copy(cur);normal.set(0,1,0)}
     for(let j=0;j<local.length;j++){
      const group=local[j]
      if(!group.box.containsPoint(cur))continue
      const {o,part}=group
      for(const t of part){
       if(!t.box.containsPoint(cur))continue
       t.closestPointToPoint(cur,near)
       const d=near.distanceTo(cur)
       if(d>s.r||d<1e-8)continue
       step.subVectors(cur,near).divideScalar(d)
       if(step.dot(t.n)<-.02)step.copy(t.n)
       const penetration=s.r+step.dot(near)-step.dot(s.end)
       if(penetration<=gap)continue
       gap=penetration;station=s;solid=o;at.copy(near);normal.copy(step)
      }
     }
    }
   }
   if(!station)break
   const closing=-velocity.subVectors(station.end,station.prev).dot(normal)/h
   if(solid&&closing>peak&&station.y>sw.len*.58){
    peak=closing
    if(!sw.workHit||sw.workHit.speed<peak)sw.workHit={o:solid,point:at.clone(),normal:normal.clone(),speed:Math.min(13,peak),bit:!!station.bit}
   }
   // A transverse blow rotates around the hand. A straight-in blow
   // retracts the grip. Correct history too so projection adds no energy.
   const cosine=axis.dot(normal),t=station.y/sw.len
   const arm=t*t*(1-cosine*cosine)
   const df=Math.min(.14,gap+.001)/(.32+arm)
   kick.copy(normal).multiplyScalar(.32*df)
   H.add(kick);sw.Hp.add(kick);T.add(kick);sw.Tp.add(kick)
   origin.copy(T)
   T.addScaledVector(normal,t*df).addScaledVector(axis,-cosine*t*df)
   T.sub(H).setLength(sw.len).add(H)
   sw.Tp.add(T).sub(origin)
   if(closing>0){
    const bounce=Math.min(.078,closing*h*1.06)
    sw.Tp.addScaledVector(normal,-bounce*t);sw.Hp.addScaledVector(normal,-bounce*(1-t))
   }
   sw.axis.subVectors(T,H).normalize()
   edge.addScaledVector(sw.axis,-edge.dot(sw.axis)).normalize()
  }
  for(const s of samples)s.prev.copy(H).addScaledVector(sw.axis,s.y).addScaledVector(edge,s.x)
 }
 return {scan,fit,stroke:bit.stroke}
}
