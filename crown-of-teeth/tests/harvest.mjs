import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {palmTrunk}=await import('../dist/botany.js')
const {openCut}=await import('../dist/kerf.js')
const {fracture}=await import('../dist/fractures.js')
for(const weak of [true,false]){
 const original=palmTrunk(weak),p=original.attributes.position,rest=p.array.slice()
 const log=new T.Mesh(original)
 for(let i=0;i<32;i++){
  const style=i%4,angle=i*1.93,level=.14+i*.046
  openCut(log,{original,x:Math.sin(angle),z:Math.cos(angle),level,depth:.83,back:i>7?.6:0,style})
  const g=log.geometry
  assert.ok(g.groups[1].count>0)
  assert.equal(g.groups[1].start+g.groups[1].count,g.index.count)
  for(const a of Object.values(g.attributes)){
   assert.equal(a.count,g.attributes.position.count)
   assert.ok(a.array.every(Number.isFinite))
  }
  assert.ok(g.index.array.every(index=>index<g.attributes.position.count))
  assert.deepEqual(rest,p.array)
 }
}
const root=new T.Group()
root.add(new T.Mesh(new T.SphereGeometry(1,24,16)))
root.position.set(1,2,3)
const o={root}
const lengths=new Set()
for(let mode=0;mode<4;mode++){
 fracture(o,{marks:[[[1,2,4],[0,0,1],mode,.82,.863]]})
 assert.ok(o.fracture?.userData.decorative)
 const p=o.fracture.geometry.attributes.position
 assert.ok(p.count>50)
 assert.ok(p.array.every(Number.isFinite))
 lengths.add(p.count)
 assert.equal(root.children.length,2)
}
assert.ok(lengths.size>=3)
fracture(o,{})
assert.equal(root.children.length,1)
console.log('64 deformations, four projected fracture patterns, bounded mark replacement passed')
