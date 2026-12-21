// Run with node --experimental-loader ./tests/three.mjs tests/wounds.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const skin=hide()
const {centre,trace,injury,fallen}=await import('../dist/anatomy.js')
const {mouthContact}=await import('../dist/jaws.js')
const {tailStep,tailHits}=await import('../dist/impact.js')
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),ground=()=>0
function spawn(i,x=0,z=0,yaw=0){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[i],x,z,yaw,2,ground)
 for(let i=0;i<30;i++)a.animate(1/60,i/60)
 a.root.updateMatrixWorld(true)
 return a
}
const {recover,snapshot,restoreWounds}=await import('../dist/wounds.js')
function bite(a,side=1,force=14){
 const h=centre(a)
 const contact=trace(a,h.clone().add(v(4*side,0,0)),h)
 assert(contact)
 const result=injury(a,contact,'crush',force,[])
 a.animate(1/60,1)
 return result
}
const focus=spawn(1),whole=focus.shell.geometry.index.count
assert.equal(bite(focus).stage,'muscle')
assert.equal(bite(focus).stage,'exposed bone')
assert.equal(focus.wounds.length,1)
assert.ok(focus.shell.geometry.index.count<whole)
assert(focus.cuts[0].exposed)
const data=JSON.parse(JSON.stringify(snapshot(focus)))
assert.equal(bite(focus).zone,'heart')
assert.equal(focus.hp,0)
const spread=spawn(1)
for(const side of [1,-1,1,-1])bite(spread,side)
assert.equal(spread.wounds.length,2)
assert.ok(spread.hp>0)
const healthy=spawn(1),scarred=spawn(1)
restoreWounds(scarred,data,0)
assert.equal(scarred.hp,data.hp)
assert.equal(scarred.cuts.length,1)
recover(scarred,24)
scarred.animate(1/60,1)
assert.ok(scarred.hp>data.hp&&scarred.hp<scarred.maxHealth)
assert.equal(scarred.cuts[0].exposed,false)
recover(scarred,144)
assert.equal(scarred.wounds.length,0)
assert.equal(scarred.shell.geometry.index.count,whole)
assert.equal(scarred.hp,scarred.maxHealth)
assert.equal(scarred.load,1)
assert.deepEqual(scarred.shell.geometry.attributes.color.array,healthy.shell.geometry.attributes.color.array)
assert.equal(bite(scarred,1,6).stage,'hide')
const other=spawn(25)
restoreWounds(other,data,0)
assert.equal(other.hp,other.maxHealth)
const giant=spawn(25)
bite(giant)
assert.ok(giant.wounds[0].depth<data.wounds[0].depth/2)
const mixed=spawn(1)
mixed.hp-=7
mixed.legs[0].hurt=.7
mixed.load=1-.74*.7
bite(mixed,1,6)
recover(mixed,140)
assert.equal(mixed.legs[0].hurt,.7)
assert.equal(mixed.hp,mixed.maxHealth-7)
assert.equal(mixed.load,1-.74*.7)
console.log('Hide, muscle, exposed rib, repeat penetration, separate flanks, death, save, rest and full closure passed.')
