import {camps} from './whitewake.js'
import * as T from 'three'
import {divide,trail,course,zone,lake,wildShade} from './divide.js'
import {foliage} from './wilds-foliage.js'

const {sin,cos,min,max,abs,sqrt,floor,imul}=Math
const clamp=t=>max(0,min(1,t))
function stream(seed){
 return ()=>((seed=imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// Append these slots to the existing territories. Their order is part of the save.
export const wildHerd=[
 [28,-428,107],[13,-689,246],[21,-1052,270],[15,-1004,-303],
 [24,-1100,22],[22,-1570,185]
]

// Only trees in the local cells can collide. No per-tree bodies, all details
// and distances are independent of device quality and draw state.
const grid=new Map()
const cell=(i,j)=>i*128+j
const span=32
export function canopyHit(x,y,z,r=.55,trunkOnly=false){
 if(x>-276||y>357)return false
 const margin=6+r
 for(let i=floor((x-margin)/span);i<=floor((x+margin)/span);i++){
  for(let j=floor((z-margin)/span);j<=floor((z+margin)/span);j++){
   const list=grid.get(cell(i,j))
   if(!list)continue
   for(const t of list){
    const h=y-t.y
    if(h>t.h+r||h< -r-1)continue
    const u=h/t.h
    const shape=t.broad?sqrt(max(0,1-((u-.69)/.315)**2)):u<.21?0:min(1,(1.02-u)*1.46)
    if((t.x-x)**2+(t.z-z)**2<(r+(trunkOnly?t.r:max(t.r,t.w*shape*.81)))**2)return true
   }
  }
 }
 return false
}
function trunks(x,z,r,pos){
 if(x>-276)return false
 const margin=r+.65
 let hit=false
 for(let i=floor((x-margin)/span);i<=floor((x+margin)/span);i++){
  for(let j=floor((z-margin)/span);j<=floor((z+margin)/span);j++){
   const list=grid.get(cell(i,j))
   if(!list)continue
   for(const t of list){
    const dx=x-t.x,dz=z-t.z,d=dx*dx+dz*dz
    if(d>=(r+t.r)**2)continue
    if(!pos)return true
    if(!d)x+=r+t.r
    else{
     const k=(r+t.r)/sqrt(d)-1
     x+=k*dx;z+=k*dz
    }
    hit=true
   }
  }
 }
 if(hit){pos.x=x;pos.z=z}
 return hit
}
export const trunkNear=(x,z,r=1)=>trunks(x,z,r,null)
export const pushTrunks=(pos,r=.4)=>trunks(pos.x,pos.z,r,pos)

const water=(x,z,y)=>y<.33||x< -996&&x> -1230&&z< -212&&z> -408&&(lake(x,z)<1.02||y<193)
const opening=(x,z)=>abs(z-trail(x))<3.6||abs(z-course(x))<13+5*sin(x*.034)**2||abs(z)<13+4*cos(x*.065)**2||
 (abs(x+1316)<20&&abs(z)<97)||(abs(x+941)<21&&abs(z)<82)||
 wildHerd.some(([,u,v])=>abs(u-x)<8&&abs(v-z)<8)

function supplies({pickup,items}){
 const packs=[]
 const anchors=[-337,-475,-615,-772,-940,-1100,-1270,-1403,-1525,-1660]
 const caches=anchors.map((x,i)=>[x,trail(x),i%2?-1:1])
 caches.push([-1130,-234,1],[-1010,-285,1],[-937,8,-1],[-641,0,1])
 for(const [i,[cx,cz,side]] of caches.entries()){
  // Small foraging patches at the trail edge, with paired fruit and
  // fuel for stops on the snow line. IDs use the site and slot.
  const roll=stream(543291+171*i)
  const kinds=i===10||i===11?['seed','seed','frond','fruit','wood']:
   i===8||i===9?['wood','stone','wood','fruit','fruit']:['fruit','wood','stone','frond',i%3?'wood':'seed']
  for(const [j,kind] of kinds.entries()){
   for(let n=0;n<12;n++){
    const x=cx+(j-2)*1.61+(roll()-.5)*(1+n)
    const z=(i<anchors.length?trail(x):cz)+side*(1.15+roll()*(1.28+n*.27))
    const y=divide(x,z)
    if(water(x,z,y)||abs(y-divide(x+.43,z))>.27||abs(y-divide(x,z+.43))>.27||
     packs.some(q=>(q.x-x)**2+(q.z-z)**2<1.17))continue
    pickup(x,z,kind)
    const o=items[items.length-1]
    o.id='divide-'+i+'-'+j
    o.root.position.y=y+.024
    packs.push(o)
    break
   }
  }
 }
 return packs
}
function campSupplies({pickup,items},packs){
 // Enough loose stormfall for a chest, fire and thatch shelter. Leave the
 // central clearing open for building. Keep old slot and tree IDs stable.
 for(const site of camps){
  const rng=stream(site===camps[0]?3188:3614)
  const kinds={wood:14,stone:6,frond:7,seed:site===camps[1]?4:0,fruit:4}
  for(const [kind,count] of Object.entries(kinds))for(let i=0;i<count;i++){
   for(let j=0;j<90;j++){
    const a=6.283*rng(),r=7+13*rng(),x=site.x+r*cos(a),z=site.z+r*sin(a)
    const y=divide(x,z)
    if(trunkNear(x,z,1.6)||water(x,z,y)||abs(y-divide(x+.55,z))>.23||abs(y-divide(x,z+.55))>.23||packs.some(p=>(p.x-x)**2+(p.z-z)**2<1.6))continue
    pickup(x,z,kind)
    const o=items.at(-1)
    o.id='camp-'+site.id+'-'+kind+'-'+i
    o.root.position.y=y+.018
    packs.push(o);break
   }
  }
 }
 return packs
}

function forest(packs){
 grid.clear()
 const roll=stream(0x474456)
 const color=new T.Color(),matrix=new T.Matrix4()
 for(let gx=-1838;gx< -281;gx+=5.2){
  for(let gz=-689;gz<690;gz+=5.2){
   const x=gx+4.49*roll(),z=gz+4.49*roll()
   // Wide swathes break into small stands and individual stragglers.
   const grove=.51+.26*sin(x*.057+sin(z*.036)*2)+.21*cos(z*.066+x*.021)+.137*sin(z*.173-x*.11)
   if(roll()>grove*(abs(z)<386?1.13:.77)||opening(x,z))continue
   const y=divide(x,z)
   if(y>335||water(x,z,y)||packs.some(p=>abs(x-p.x)<3&&abs(z-p.z)<3))continue
   const id=zone(x,z,y)
   const chance=id==='snow'?.51*clamp((335-y)/44):id==='alpine'?.82:id==='forest'?1:id==='ochre'?.58:.79
   if(roll()>chance)continue
   const dx=divide(x+.88,z)-y,dz=divide(x,z+.88)-y
   if(dx*dx+dz*dz>.82)continue
   const broad=y<194&&roll()<(id==='forest'?.17:id==='ochre'?.82:.61)
   const h=(broad?7+roll()*9:10+roll()*16)*(1-.59*clamp((y-217)/115))*(.84+.21*grove)
   const w=min(5.5,h*(broad?.25+.11*roll():.129+.068*roll()))
   const palette=broad?
    (id==='ochre'?[0xd08532,0xc05827,0xd1a439,0xe89c41,0xab7133,0x899735]:[0x678639,0x86a247,0x48804e,0x90a648]):
    id==='snow'?[0x859e9d,0x5e8082,0xa0b5b9,0x6d8d85]:
    id==='alpine'?[0x537764,0x607d59,0x406457,0x8c934b,0xb79141]:[0x3c6850,0x516e3e,0x32594d,0x436d53,0x667c3e]
   color.setHex(palette[floor(roll()*palette.length)]).multiplyScalar(.77+roll()*.5)
   plant(x,y,z,h,w,broad)
  }
 }
 // The sheltered apron below each high crossing has islands of younger
 // trees. The open lower glide and the approaches to the arch mouths
 // remain clear. Avoid a straight-edged cut through the forest.
 for(const [cx,cz,rx,rz] of [[-1494,-8,57,15],[-1418,12,34,11],
    [-1238,8,36,17],[-1163,-11,48,13],[-1076,14,39,12],[-1033,-14,31,9]]){
  for(let n=0;n<rx*rz*.245;n++){
   const a=roll()*6.283,d=sqrt(roll()),x=cx+rx*d*cos(a),z=cz+rz*d*sin(a)
   if(trunkNear(x,z,2.38)||wildHerd.some(([,u,v])=>abs(u-x)<8&&abs(v-z)<8))continue
   const y=divide(x,z)
   const h=(.55+.45*(1-d))*(6+roll()*9)
   color.setHex(y>279?0x79968c:y>205&&n%4===0?0xc19440:n%3?0x56753d:0x436d55)
   color.multiplyScalar(.63+.65*roll())
   plant(x,y,z,h,h*(.18+.08*roll()),false)
  }
 }
 function plant(x,y,z,h,w,broad){
  const a=roll()*6.283,c=cos(a)*w,s=sin(a)*w
  matrix.set(c,0,s,x, 0,h,0,y, -s,0,c,z, 0,0,0,1)
  const idCell=cell(floor(x/span),floor(z/span))
  let list=grid.get(idCell)
  if(!list)grid.set(idCell,list=[])
  list.push({x,y,z,h,w,broad,r:.073*w,mat:new Float32Array(matrix.elements),color:color.clone()})
 }
}


// Bake soft contact shadows into the terrain in world coordinates.
// The low-frequency falloff also grounds trees outside the moving shadow map.
function shade(){
 const n=1024,scale=n/1600,values=new Uint8Array(n*n).fill(255)
 for(const list of grid.values())for(const t of list){
  const u=(t.x+1900)*scale-.5,v=(t.z+800)*scale-.5,r=(t.w*1.74+1.49)*scale
  for(let i=floor(v-r);i<=v+r;i++){
   for(let j=floor(u-r);j<=u+r;j++){
    const d=max(0,1-((u-j)**2+(v-i)**2)/(r*r))
    const k=j+i*n
    values[k]=max(16,values[k]*(1-.94*d*d))
   }
  }
 }
 const tex=new T.DataTexture(values,n,n,T.RedFormat)
 tex.generateMipmaps=true
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
 tex.needsUpdate=true
 wildShade.value=tex
}

export function wilds(coast){
 const packs=supplies(coast)
 forest(packs)
 campSupplies(coast,packs)
 shade()
 const render=foliage(coast,grid,span,packs)
 return function update(camera){
  render(camera)
 }
}
