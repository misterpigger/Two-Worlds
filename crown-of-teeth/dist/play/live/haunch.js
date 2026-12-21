// Diffuse the Blender weights once, along the skin, never across the
// gap between a thigh and the rib cage. Keep ankle attachments exact.
export function fitHaunch(geo){
 const {muscle,position}=geo.attributes,idx=geo.index.array
 const w=muscle.array,copy=w.slice(),count=new Float32Array(w.length),sum=count.slice()
 for(let n=0;n<16;n++){
  count.fill(0);sum.fill(0)
  for(let i=0;i<idx.length;i++){
   const j=idx[i],k=idx[i%3===2?i-2:i+1]
   if(!copy[j]&&!copy[k])continue
   sum[j]+=w[k];sum[k]+=w[j];count[j]++;count[k]++
  }
  for(let i=0;i<w.length;i++){
   if(!count[i]||!copy[i])continue
   const mix=Math.min(.76,Math.max(0,position.getY(i)-.34)*1.6)
   w[i]+=(sum[i]/count[i]-w[i])*mix
  }
 }
}
// Rotate each section about its own interpolated centre. Using just the
// fore-aft radius flattens the leading edge of the thigh in flexion.
export function haunch(leg,rest,out,ar,sh,ankle){
 const {indices,weights,delta,hock,paw,hip,bind,ankleBind,footBind}=leg
 const ca=Math.cos(ar),sa=Math.sin(ar),cs=Math.cos(sh),ss=Math.sin(sh),ck=Math.cos(ankle),sk=Math.sin(ankle)
 for(let i=0;i<indices.length;i++){
  const j=indices[i],w=weights[3*i],h=weights[3*i+1],f=weights[3*i+2],u=1-w-h-f
  const y=rest[j+1]-(u*hip.y+w*bind.y+h*ankleBind.y+f*footBind.y)
  const z=rest[j+2]-(u*hip.z+w*bind.z+h*ankleBind.z+f*footBind.z)
  const top=(u+.5*w)*Math.min(1,(w+h+f)*1.95),mid=(w+h)*.5,low=h*.5+f
  let c=1+(ca-1)*top+(cs-1)*mid+(ck-1)*low,s=sa*top+ss*mid+sk*low
  const scale=1/Math.sqrt(c*c+s*s)
  c=c*scale-1;s*=scale
  const load=(.039*leg.contract+.025*Math.abs(sa))*w
  out[j]+=w*delta.x+h*hock.x+f*paw.x+(rest[j]-hip.x)*load
  out[j+1]+=w*delta.y+h*hock.y+f*paw.y+c*y+s*z
  out[j+2]+=w*delta.z+h*hock.z+f*paw.z+c*z-s*y
 }
}
// Short local constraint pass limits shear where the moving thigh blends
// into the pelvis. Cached rest lengths include the original skin folds.
export function fascia(geo){
 const ids=[],lengths=[],p=geo.attributes.position.array
 const w=geo.attributes.muscle.array,ix=geo.index.array
 for(let i=0;i<ix.length;i++){
  const a=ix[i],b=ix[i%3===2?i-2:i+1]
  if(a>b||(!w[a]&&!w[b])||p[3*a+1]<.5)continue
  const j=3*a,k=3*b
  const L=Math.hypot(p[j]-p[k],p[j+1]-p[k+1],p[j+2]-p[k+2])
  if(L<.00001)continue
  ids.push(j,k);lengths.push(L)
 }
 const edges=new Uint32Array(ids),rest=new Float32Array(lengths)
 return ()=>{
  for(let n=0;n<4;n++)for(let i=0;i<rest.length;i++){
   const j=edges[2*i],k=edges[2*i+1],l=rest[i]
   const x=p[k]-p[j],y=p[k+1]-p[j+1],z=p[k+2]-p[j+2]
   const r=x*x+y*y+z*z
   if(r<1e-14||r<1.17*l*l&&r>.83*l*l)continue
   const f=.42*(1-l*(r>l*l?1.08:.91)/Math.sqrt(r))
   p[j]+=x*f;p[j+1]+=y*f;p[j+2]+=z*f
   p[k]-=x*f;p[k+1]-=y*f;p[k+2]-=z*f
  }
 }
}
