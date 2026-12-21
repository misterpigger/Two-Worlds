const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// Diffuse the Blender weights once, along the skin, never across the
// gap between a thigh and the rib cage. Keep ankle attachments exact.
export function fitHaunch(geo){
 const {muscle,position}=geo.attributes,idx=geo.index.array
 const w=muscle.array
 // Keep the cervical sweep independent of the remeshed thigh weights.
 for(let i=0;i<w.length;i++)if(position.getZ(i)>.244&&position.getY(i)>.67)w[i]=0
 const copy=w.slice(),count=new Float32Array(w.length),sum=count.slice()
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
// The foot controls the end of the metatarsus. Ease its displacement into
// the hock before bringing the knee into play. Keep the medial skin apart.
export function haunch(leg,rest,out){
 const {indices,delta,hock,paw,hip}=leg,bias=hip.x<0?-1:1
 for(let i=0;i<indices.length;i++){
  const j=indices[i]
  const height=rest[j+1]
  const shoulder=smooth((1.49-height)/.95)
  // Carry upper-thigh motion through the flank as one sheet.
  const blend=smooth((height-.15)/.34)
  const belt=smooth((.526-rest[j+2])/.39)*smooth((1.05+rest[j+2])/.51)
  const side=smooth(Math.abs(rest[j])/.18)
  const F=1-blend,t=smooth((.91-height)/.67)
  const engage=blend*shoulder*belt*side
  // The medial surface cannot pass through the abdomen. When the stance
  // narrows, absorb lateral displacement below the knee.
  const inward=((1-t)*delta.x+t*hock.x)*bias
  const heel=smooth((height-.15)/.23)
  out[j]+=F*paw.x+engage*(bias*Math.max(-.057,inward)+(rest[j]-hip.x)*.09*leg.contract)
  out[j+1]+=F*(paw.y+heel*Math.min(.012,hock.y-paw.y))+engage*((1-t)*delta.y*.39+t*Math.min(.166,hock.y))
  out[j+2]+=F*(paw.z+heel*(hock.z-paw.z))+engage*((1-t)*delta.z*.324+t*Math.min(.299,Math.max(-.305,hock.z)))
 }
}
