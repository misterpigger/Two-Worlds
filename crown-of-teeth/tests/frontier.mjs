import assert from 'node:assert/strict'
import {districts,district,newHerd,workshop,processBatch,springWater,mines,height} from '../dist/frontier.js'
import {residents,territories,stock} from '../dist/range.js'
assert.deepEqual(residents.slice(0,9),[0,17,1,4,5,6,2,25,8])
assert.equal(territories.length,residents.length)
for(const [i,d] of districts.entries()){
 const {x,z}=d
 assert.equal(district(x,z),d)
 for(const [idx,u,v] of newHerd.slice(i*2,i*2+2)){
  assert.equal(district(u,v),d)
  assert([d.prey,d.danger].includes(stock[idx].ref))
 }
 for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)assert(Math.abs(height(x+a,z+b,0)-d.ground)<.1)
 const chest=['chest',x,z,0,null,{...d.needs}]
 const S={built:[chest,['fire',x+2,z],['palmroof',x,z-10]]}
 assert(!workshop(S,chest).ready)
 assert(!processBatch(S,chest))
 S.built[2][2]=z-3
 assert(!processBatch(S,structuredClone(chest)))
 assert(processBatch(S,chest))
 assert(!processBatch(S,chest))
 for(const [key,n] of Object.entries(d.makes))assert.equal(chest[5][key],n)
 assert.equal(S.batches[d.id],1)
}
for(const [x,z] of mines)assert.equal(district(x,z).id,'ridge')
assert(springWater(-84,20+4*Math.sin(-84*.21)+1.4*Math.cos(-84*.35)))
assert(!springWater(-96,2))
assert.equal(height(-44,15,2),2)
console.log('Verified resident IDs, lodge sites, mines, water and non-duplicating regional recipes.')

const {loadBatch}=await import('../dist/frontier.js')
const storage=['chest',-96,2,0,null,{hide:1}]
const camp={built:[storage,['fire',-96,10],['shelter',-96,11]],bag:{hide:3,wood:1}}
assert(!loadBatch(camp,storage))
camp.built[2][2]=9
assert(!loadBatch(camp,structuredClone(storage)))
camp.bag.wood=0
assert(!loadBatch(camp,storage))
assert.equal(storage[5].hide,1)
camp.bag.wood=1
assert(loadBatch(camp,storage))
assert.deepEqual(camp.bag,{hide:2,wood:0})
assert.deepEqual(storage[5],{hide:2,wood:1})
assert(!loadBatch(camp,storage))
assert(processBatch(camp,storage))
assert.equal(storage[5].leather,3)
