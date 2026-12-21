import {award,seals,learned} from './lore.js'
// Fixed world coordinates in metres. Only the host needs to resolve recipes
// and wildlife slots when the local world is replaced with a shared one.
export const EDGE_X=-115
export const districts=[
 {id:'fen',name:'Reedwater',x:-69,z:20,ground:1.04,ink:0x586938,prey:'Edmontosaurus',danger:'Baryonyx',tip:'Gather 2 dusk pods and 1 fruit by the channels.',product:'dream gum',needs:{seed:2,fruit:1},makes:{resin:2}},
 {id:'plain',name:'Ochre Downs',x:-96,z:2,ground:3.3,ink:0xba8841,prey:'Diplodocus',danger:'Dilophosaurus',tip:'Hunt the grassland. Store 2 hides and 1 wood.',product:'leather',needs:{hide:2,wood:1},makes:{leather:3}},
 {id:'ridge',name:'Cinder Shelf',x:-76,z:-21,ground:5.7,ink:0x855140,prey:'Pachycephalosaurus',danger:'Carnotaurus',tip:'Store 1 flint, 1 wood and 1 palm fibre.',product:'arrows',needs:{flint:1,wood:1,frond:1},makes:{arrow:6}}
]
export const newHerd=[[10,-81,23],[7,-59,17],[3,-99,7],[11,-88,-3],[9,-64,-25],[16,-94,-21]]
const {sin,cos,hypot,abs,min,max}=Math
export const ease=k=>k<=0?0:k>=1?1:k*k*(3-2*k)
export const district=(x,z)=>x> -54?null:districts[z>10+2*sin(x*.13)?0:z< -10+2*cos(x*.14)?2:1]
export const channel=(x,z)=>Math.abs(z-20-4*sin(.21*x)-1.4*cos(.35*x))
export const springWater=(x,z)=>x< -56&&x> -104&&channel(x,z)<2.05&&height(x,z,0)<.31
export const distance=(x,z,a)=>hypot(a.x-x,a.z-z)
export const road=(x,z)=>min(
 abs(z-1.6*sin(.16*x)-.48*sin(x*.61))+max(0,-101-x),
 abs(x+73+3.72*sin(.18*z)+.65*cos(.56*z))+max(0,abs(z)-22),
 abs(z-.74*(x+98)-1.4*cos(.31*x))+max(0,-99-x,x+72),
 abs(z+.85*(x+97)+1.55*sin(.35*x))+max(0,-97-x,x+70))
export const mines=[[-63,-17],[-81,-28],[-95,-16]]
export function height(x,z,old){
 if(x>=-46)return old
 const rise=ease((-z-4+2*sin(x*.25))/15),wet=ease((z-4)/11)
 const hill=sin(x*.27+z*.13)*cos(z*.32)+.33*sin(z*.49-x*.21)
 const creek=ease(channel(x,z)/3.45)*ease((x+110)/6)
 let h=2.85+.9*hill+rise*(3.46+hill+1.75*sin(x*.24))
 h+=(.96+.48*hill-h)*wet
 h+=(-.31-h)*wet*(1-creek)
 h+=ease((abs(z)-26)/8)*(2.6+1.5*hill)
 for(const site of districts)h+=(site.ground+.04*hill-h)*ease((10-distance(x,z,site))/4)
 h=min(h,(x+111+1.4*cos(z*.31))*.34,(37-abs(z))*.79)
 return old+(h-old)*ease((-46-x)/10)
}
export function workshop(S,record){
 if(record?.[0]!=='chest')return
 const [,x,z]=record,d=district(x,z)
 if(!d)return
 const near=k=>S.built.some(([kind,u,w])=>k.includes(kind)&&hypot(x-u,z-w)<=8)
 const fire=near(['fire']),roof=near(['shelter','palmroof'])
 const ready=fire&&roof
 const bag=record[5]||{}
 const enough=Object.entries(d.needs).every(([k,n])=>bag[k]>=n)
 const short=Object.entries(d.needs).map(([k,n])=>[k,Math.max(0,n-(bag[k]||0))]).filter(([,n])=>n)
 const real=S.built.includes(record)
 const canLoad=real&&ready&&!enough&&short.every(([k,n])=>S.bag?.[k]>=n)
 return {d,fire,roof,ready,enough,short,canLoad,enabled:ready&&enough&&real}
}
// A recipe is transferred as one transaction. No partial payments and
// no dependence on the separate one/stack inventory toggle.
export function loadBatch(S,record){
 const job=workshop(S,record)
 if(!job?.canLoad)return false
 const storage=record[5]??={}
 for(const [k,n] of job.short){
  S.bag[k]-=n
  storage[k]=(storage[k]||0)+n
 }
 return true
}
export const batchYield=(S,n)=>n*(S.lore?.bonus?2:1)+(learned(S,'quarter')?1:0)+(seals(S)>=3?1:0)
export function processBatch(S,record){
 const work=workshop(S,record)
 if(!work?.enabled)return false
 const bag=record[5]
 for(const [k,n] of Object.entries(work.d.needs))bag[k]-=n
 for(const [k,n] of Object.entries(work.d.makes))bag[k]=(bag[k]||0)+batchYield(S,n)
 if(S.lore?.bonus>0)S.lore.bonus--
 award(S,'batch',work.d.id)
 S.batches??={};S.batches[work.d.id]=(S.batches[work.d.id]||0)+1
 return true
}
