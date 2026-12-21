// Fixed coordinates and explicit recipe receipts keep this route independent
// of the equipped map, camera, loaded terrain tiles and the current companion.
export const circuit=8
export const camps=[
 {id:'reedbow',name:'Kite Meadow',x:-460,z:-10,needs:{wood:1,stone:1,frond:1},makes:{arrow:6},product:'arrows'},
 {id:'whitewake',name:'Whitewake Bank',x:-1004,z:-297,needs:{arrow:3,seed:2},makes:{dart:3},product:'sleep arrows'}
]
export const campZone=(x,z)=>camps.find(d=>Math.hypot(x-d.x,z-d.z)<=32)||null
export const waterCapacity=S=>S.skin?(S.whitewake?.home?5:3):1
export function receipt(S,id){
 if(!S.lore)return
 if(id===camps[0].id)S.whitewake??={fletched:true}
 if(id===camps[1].id&&S.whitewake?.fletched)S.whitewake.coated=true
}
export function homecoming(S,seconds){
 if(!S.lore?.trail?.lit||!S.whitewake?.coated||S.whitewake.home)return false
 S.whitewake.home={age:S.age,seconds}
 S.finished=(S.finished||0)|(1<<circuit)
 return true
}
export function campTask(S,workshop){
 const route=S.whitewake
 if(route?.home)return {title:'Whitewake circuit complete · Waterskins hold five drinks',done:true}
 if(!S.lore?.trail?.lit)return {title:'Light Crown Bluff on the Long Walk first · M  Sheet II'}
 if(route?.coated)return null
 const d=camps[route?.fletched?1:0]
 const stock=S.built.filter(b=>b[0]==='chest'&&campZone(b[1],b[2])===d)
 const best=stock.map(b=>[b,workshop(S,b)]).sort((a,b)=>score(b[1])-score(a[1]))[0]
 function score(job){return +job.fire + +job.roof + 2*job.enabled + +job.canLoad}
 if(!best)return {x:d.x,z:d.z,title:d.name+' · '+(d===camps[1]?'Bring 3 arrows · ':'')+'Build a chest within 32 m'}
 const [[,x,z],job]=best
 const names={stone:'stone',wood:'wood',frond:'fibre',arrow:'arrows',seed:'dusk pods'}
 const hint=!job.ready?'Add '+[!job.fire&&'fire',!job.roof&&'shelter'].filter(Boolean).join(' and ')+' within 8 m':
  job.enabled||job.canLoad?'Open chest to make '+d.product:'Stock '+job.short.map(([k,n])=>n+' '+names[k]).join(' + ')
 return {x,z,title:d.name+' · '+hint}
}
