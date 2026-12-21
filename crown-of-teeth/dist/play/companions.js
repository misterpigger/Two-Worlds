const mass={wood:1.8,stone:1.3,hide:.51,flint:.34,meat:.62,frond:.21,leather:.35,roast:.42,fruit:.12,dart:.043,arrow:.043,resin:.11,seed:.04}
const supplies=Object.keys(mass)
export const weight=bag=>supplies.reduce((n,k)=>n+(bag[k]||0)*mass[k],0)
export function train(S){
 S.trained??={}
 function kit(a){
  const bird=!a,id=bird?'flight':a.tag+'-'+a.def.ref
  const pack=S.trained[id]??={stance:'Guard',bag:{}}
  const base=bird?9:a.def?.mark==='bill'?94:a.def?.mark==='whip'?108:a.big?160:a.pred&&a.scale>1.45?70:a.guard?54:a.runner?14:32
  const capacity=S.lore?.trail?.lit?Math.round(base*12)/10:base
  return {pack,capacity,load:weight(pack.bag)}
 }
 function move(a,k,put,all){
  if(!Object.hasOwn(mass,k))return
  const {pack,capacity,load}=kit(a),[from,to]=put?[S.bag,pack.bag]:[pack.bag,S.bag]
  const n=Math.min(from[k]||0,all?Infinity:1,put?Math.floor((capacity-load+.000001)/mass[k]):Infinity)
  if(n<=0)return
  if(k==='arrow')for(const special of ['glass','plume']){
   const src=put?S:pack,dst=put?pack:S
   const take=Math.min(src[special]||0,n)
   src[special]=(src[special]||0)-take;dst[special]=(dst[special]||0)+take
  }
  from[k]-=n;to[k]=(to[k]||0)+n
 }
 return {kit,move}
}
export function approach(a,d,follow,clearance=0){
 // Leave the entire snout and a walking lane clear. A second threshold
 // prevents start-stop shuffling as the survivor turns on the spot.
 const space=clearance+(a.big?9.8:a.weapon==='crush'?7.9:Math.max(4.6,2.2+2.17*a.scale))
 a.following=follow&&d>space+(a.following?0:1.85)
 if(!a.following)return 0
 return Math.min(a.big?1.88:a.pred?3.62:3.34,(d-space)*(a.big?.81:1.48))
}
