import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {footSound,footForce} from '../dist/play/tread.js'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/play/fauna.js'),{stock}=await import('../dist/play/range.js')
const skin=hide()
for(const i of [2,17,8,27,29,0,25]){
 const a=animal(new T.Group(),new T.MeshBasicMaterial(),skin,stock[i],0,0,0,i+1,()=>0)
 const counts=[]
 for(const d of [1,15,50,1]){
  a.detail(d);a.animate(1/60,0)
  let n=0
  a.root.traverseVisible(o=>{if(o.isMesh)n+=Math.min(o.geometry.index?.count??o.geometry.attributes.position.count,o.geometry.drawRange.count)/3})
  counts.push(Math.floor(n))
 }
 console.log(a.def.ref,counts)
 if([2,17,8,27,29].includes(i)){assert(counts[0]>counts[2]);assert.equal(counts[0],counts[3])}
 if(i===25||i===0||i===27){
  for(let f=0;f<80;f++)a.animate(1/60,f/60)
  const before=a.footfall?.serial||0
  for(let f=80;f<230;f++){a.speed=2;a.root.position.z+=2/60;a.animate(1/60,f/60)}
  const steps=a.footfall?.serial||0;console.log('idle',before,'moving',steps)
  assert(!before&&steps>=2&&steps<20)
 }
}
for(let s=0;s<3;s++)for(let n=0;n<3;n++){
 const a=footSound(44100,s,n)
 assert(a.every(t=>Number.isFinite(t)&&Math.abs(t)<=1)&&a.some(t=>Math.abs(t)>.05))
}
const step={x:0,y:0,z:0,load:.65,speed:2},at=x=>footForce({mass:16},step,{x,y:0,z:0})
assert(at(0).gain>at(9).gain&&at(9).kick>0&&!at(48).gain&&!at(24).kick)
