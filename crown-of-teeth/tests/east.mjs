import assert from 'node:assert/strict'
import {height,road,district,springWater,floodplain,EDGE_X} from '../dist/play/frontier.js'
import {eastPath,reaches,newMines,eastRange,hollowStream} from '../dist/play/east.js'
import {outlands} from '../dist/play/outlands.js'
const terrain=(x,z)=>height(x,z,0)
const dist=(a,x,z)=>Math.hypot(a.x-x,a.z-z)
function survey(weak){
 const trees=[],solids=[],items=[]
 const skip=()=>{}
 outlands({weak,trees,solids,items,terrain,understory:{},stain:skip,fixed:skip,
  tree(x,z){trees.push({x,z})},pickup(x,z,kind){items.push({x,z,kind})},
  stone(x,z,w,h,d,y,block=true){if(block&&h>.52)solids.push({x,z,r:.77*Math.min(w,d)})}})
 return {trees,solids,items}
}
const world=survey(false)
assert.deepEqual(world,survey(true))
const {trees,solids,items}=world
assert.equal(items.length,new Set(items.map(o=>o.id)).size)
for(const [x,z] of newMines)assert(items.some(o=>o.kind==='vein'&&dist(o,x,z)<.1))
for(const d of reaches){
 assert(district(d.x,d.z)===d)
 assert(d.x>EDGE_X)
 assert(items.some(o=>o.kind==='wood'&&dist(o,d.x,d.z)<17))
 assert(items.some(o=>o.kind==='frond'&&dist(o,d.x,d.z)<17))
 for(let a=0;a<6.28;a+=.1){
  const x=d.x+Math.sin(a)*5.5,z=d.z+Math.cos(a)*5.5
  assert(Math.abs(terrain(x,z)-d.ground)<.07,d.name)
  assert(!solids.some(o=>dist(o,x,z)<o.r))
 }
}
for(const [,x,z] of eastRange){
 assert(terrain(x,z)>.1)
 assert(!solids.some(o=>dist(o,x,z)<o.r+1))
}
let water=0
for(let d=136;d<165;d++){
 const z=hollowStream(d)
 if(springWater(-d,z))water++
 assert(floodplain(-d,z))
}
assert(water>=20)
assert(!floodplain(-253,21))
// Check every quarter metre of the intended walking line, including
// the inlet, shallow ford and ascent through the pass with a pack animal.
let prev=0,last,steep=0,low=Infinity,margin=Infinity
for(let d=103;d<=253;d+=.25){
 const x=-d
 let z=prev,score=Infinity
 for(let u=prev-1;u<=prev+1;u+=.05){
  const k=road(x,u)+Math.abs(u-prev)*.22
  if(k<score){score=k;z=u}
 }
 const y=terrain(x,z)
 low=Math.min(low,y)
 if(last)steep=Math.max(steep,Math.abs(y-last)/Math.hypot(z-prev,.25))
 for(const o of [...trees,...solids])margin=Math.min(margin,dist(o,x,z)-(o.r??.25))
 last=y;prev=z
 if(d%10===0)console.log(d,z.toFixed(2),y.toFixed(2))
}
console.log({water,steep,low,margin,trees:trees.length,items:items.length,rocks:solids.length})
assert(low>-.34&&margin>1.3&&steep<.5)
assert.equal(road(-152,14),eastPath(-152,14))
