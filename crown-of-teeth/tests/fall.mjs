// Run with node --experimental-loader ./tests/three.mjs tests/fall.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const skin=hide()
const actors=stock.map((def,id)=>animal(new T.Group(),new T.MeshBasicMaterial(),skin,def,.2,-12,0,id,terrain))
const point=new T.Vector3()
for(const a of actors){
 const g=a.shell.geometry, p=g.attributes.position
 a.animate(.05,.1)
 const core=[]
 for(let i=0;i<p.count;i++){
  if(Math.abs(p.getZ(i))<(a.big?1:.52)&&Math.abs(g.attributes.muscle.getX(i))<.035)core.push(i)
 }
 function depth(){
  a.root.updateMatrixWorld(true)
  let min=100,sub=0
  for(const i of core){
   point.fromBufferAttribute(p,i).applyMatrix4(a.shell.matrixWorld)
   let clearance=(point.y-terrain(point.x,point.z))/a.scale
   if(clearance<-.04)sub++
   min=Math.min(min,clearance)
  }
  return [+min.toFixed(2),+(sub/core.length).toFixed(3)]
 }
 a.hp=0
 let worst=0
 for(let i=0;i<42;i++){
  a.animate(1/16,.1+i/16)
  if(i%4===0)worst=Math.max(worst,depth()[1])
 }
 const [contact,buried]=depth()
 assert.ok(Number.isFinite(contact)&&contact>-.08&&contact<.29&&buried<.01&&worst<.02,a.def.ref)
 console.log(a.def.ref,contact,buried,worst)
}
