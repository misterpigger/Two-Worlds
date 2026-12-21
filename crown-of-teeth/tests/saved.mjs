import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.ProgressEvent=class {}
globalThis.fetch=async url=>new Response(fs.readFileSync(new URL(url.url||url)))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {loadBasalt}=await import('../dist/basalt.js')
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const {restoreWounds,snapshot}=await import('../dist/wounds.js')
const factory=await loadBasalt(),kit=factory()
const a=animal(new T.Group(),new T.MeshBasicMaterial(),hide(),stock[25],1,-4,0,2,terrain,kit)
a.tag=15
const data={species:'Tyrannosaurus',age:15,tag:15,hp:195,load:1,legs:[0,0],bleed:0,wounds:[{indices:[31,32,33],weights:[.25,.25,.5],flow:0,remaining:1,last:15,span:36,peak:.02,depth:.02,thickness:1,radius:.1,zone:'flank',age:15}]}
restoreWounds(a,data,15)
const test=snapshot(a)
assert.equal(test.pelvis,2)
assert.notDeepEqual(test.wounds[0].indices,data.wounds[0].indices)
const w=test.wounds[0];assert.ok(w.weights.every(Number.isFinite)&&Math.abs(w.weights.reduce((a,b)=>a+b)-1)<1e-5)
restoreWounds(a,test,15);assert.deepEqual(a.wounds[0].indices,w.indices)
console.log('Reprojected and restored',w.indices,w.weights)
