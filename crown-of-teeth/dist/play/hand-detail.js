import * as T from 'three'
// Split long edges only. Both adjacent triangles share a midpoint, including
// mixed-size transition faces. Preserve morph targets and strongest four weights.
export function refine(g){
 const {position:p,normal:n,skinIndex:j,skinWeight:w}=g.attributes
 const N=p.count,edges=new Map(),pairs=[],tri=[]
 function split(a,b){
  const hand=Math.min(Math.abs(p.getX(a)),Math.abs(p.getX(b)))>.49
  const head=Math.min(p.getY(a),p.getY(b))>1.54
  const shoulder=Math.min(p.getY(a),p.getY(b))>1.265
  if(!hand&&!head&&!shoulder)return -1
  const key=Math.min(a,b)*N+Math.max(a,b)
  if(edges.has(key))return edges.get(key)
  const d=(p.getX(a)-p.getX(b))**2+(p.getY(a)-p.getY(b))**2+(p.getZ(a)-p.getZ(b))**2
  if(d<(hand?.005:head?.008:.037)**2)return -1
  const i=N+pairs.length;pairs.push([a,b]);edges.set(key,i);return i
 }
 const idx=g.index.array
 for(let i=0;i<idx.length;i+=3){
  let a=idx[i],b=idx[i+1],c=idx[i+2]
  let x=split(a,b),y=split(b,c),z=split(c,a)
  if(x+y+z===-3){tri.push(a,b,c);continue}
  while(x<0||y<0&&z>=0){[a,b,c]=[b,c,a];[x,y,z]=[y,z,x]}
  if(y<0)tri.push(a,x,c,x,b,c)
  else if(z<0)tri.push(a,x,c,x,y,c,x,b,y)
  else tri.push(a,x,z,x,b,y,z,y,c,x,y,z)
 }
 function extend(attr){
  const k=attr.itemSize,buf=new attr.array.constructor((N+pairs.length)*k)
  buf.set(attr.array)
  pairs.forEach(([a,b],i)=>{
   for(let h=0;h<k;h++)buf[(N+i)*k+h]=(buf[a*k+h]+buf[b*k+h])*.5
  })
  return new T.BufferAttribute(buf,k,attr.normalized)
 }
 for(const [key,a] of Object.entries(g.attributes))g.setAttribute(key,extend(a))
 for(const key of Object.keys(g.morphAttributes))g.morphAttributes[key]=g.morphAttributes[key].map(extend)
 const A=new T.Vector3(),B=A.clone(),U=A.clone(),V=A.clone()
 const f=g.attributes
 pairs.forEach(([a,b],i)=>{
  const t=N+i,weights=new Map()
  for(const id of [a,b])for(let s=0;s<4;s++){
   const k=j.getComponent(id,s)
   weights.set(k,(weights.get(k)||0)+w.getComponent(id,s))
  }
  const bones=[...weights].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const sum=bones.reduce((s,[,weight])=>s+weight,0)||1
  for(let k=0;k<4;k++){
   f.skinIndex.setComponent(t,k,bones[k]?.[0]||0)
   f.skinWeight.setComponent(t,k,(bones[k]?.[1]||0)/sum)
  }
  A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b)
  U.fromBufferAttribute(n,a);V.fromBufferAttribute(n,b)
  const e=B.sub(A)
  A.addScaledVector(e,.5).addScaledVector(U,-.113*e.dot(U)).addScaledVector(V,.113*e.dot(V))
  f.position.setXYZ(t,A.x,A.y,A.z)
  U.add(V).normalize();f.normal.setXYZ(t,U.x,U.y,U.z)
 })
 g.setIndex(tri)
}
