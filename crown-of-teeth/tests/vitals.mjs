import assert from 'node:assert/strict'
import {monitor} from '../dist/vitals.js'
const tick=monitor(),heard=[]
function sample(t,hp=100,w=90,f=90,s=100){
 return tick(t,hp,w,f,s,key=>heard.push(key))
}
assert.deepEqual(sample(0).levels,[0,0,0,0])
assert.deepEqual(sample(.1,47,24,16,30).levels,[1,1,1,1])
assert.deepEqual(heard,['pain','heart'])
assert.deepEqual(sample(1.7,47,26,21,35).levels,[1,1,1,1])
assert.ok(heard.includes('throat')&&heard.includes('breath'))
const danger=sample(2,12,1,1,0)
assert.deepEqual(danger.levels,[2,2,2,2])
assert.ok(danger.red>.54&&danger.red<=1)
assert.ok(sample(3,27,10,7,15).levels.every(x=>x===2))
const count=heard.length
assert.equal(sample(4).red,0)
assert.deepEqual(sample(80).levels,[0,0,0,0])
assert.equal(heard.length,count)
console.log('Vitals onset, hysteresis, audio and recovery passed')
