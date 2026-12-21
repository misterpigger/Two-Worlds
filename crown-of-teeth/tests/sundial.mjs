import assert from 'node:assert/strict'
import {alignClock,HOUR,CURE,ROAST} from '../dist/sundial.js'
const fire=['fire',0,0,0,0,null,0,18.3,18.7],state={age:18,built:[fire]}
alignClock(state);alignClock(state)
assert(Math.abs((fire[7]-18)*HOUR-6.9)<1e-6)
assert(Math.abs((fire[8]-18)*HOUR-16.1)<1e-6)
assert.equal(24*HOUR,1440)
assert.equal(CURE*HOUR,20)
assert.equal(ROAST*HOUR,10)
