import assert from 'node:assert/strict'
import {approach} from '../dist/companions.js'

for(const hz of [30,60,120]){
 for(const [name,traits,minimum] of [
  ['runner',{scale:.8,runner:true},4.6],
  ['large',{scale:1.75},5.99],
  ['rex',{scale:2,weapon:'crush',pred:true},7.9],
  ['sauropod',{scale:3,big:true},9.8]
 ]){
  const a={...traits}
  let distance=24
  for(let i=0;i<20*hz;i++)distance-=approach(a,distance,true)/hz
  assert.ok(distance>=minimum-1e-6&&distance<minimum+.015,name)
  // Player steps toward the animal, then moves sideways or backs away a little.
  assert.equal(approach(a,distance-.4,true),0)
  assert.equal(approach(a,distance+1.5,true),0)
  assert.ok(approach(a,distance+2,true)>0)
  assert.equal(approach(a,distance+4,false),0)
  console.log(name,hz,distance.toFixed(2))
 }
}

const visitor={scale:1,following:true}
assert(approach(visitor,6,true)>0)
assert.equal(approach(visitor,6,true,2.5),0)
