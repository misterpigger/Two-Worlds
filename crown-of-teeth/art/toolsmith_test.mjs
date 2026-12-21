// node --experimental-loader ./tests/three.mjs art/toolsmith_test.mjs
import * as T from 'three'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(await readFile(url))
const {fittedPart}=await import('../dist/knap.js')
const {choose}=await import('../dist/choices.js')
const scene=new T.Group()
for(const [id,x,y,z,tolerance] of [
 ['arrow',0,.89,0,.0003],
 ['axe',.134,.871,0,.002],
 ['pick',.201,.776,0,.00025],
 ['spear',0,1.84,0,.00025],
 ['limb',0,.71,-.184,.005],
 ['grip',0,0,0,.021]
]){
 const key=id==='limb'||id==='grip'?'bow':id
 const held=fittedPart(scene,id),stored=held.clone()
 // This catches changes to shader chunks on a Three upgrade. A channel
 // mix-up turns roughness data into a blue normal and flattens the lobe.
 const shader={fragmentShader:T.ShaderLib.standard.fragmentShader}
 held.material.onBeforeCompile(shader)
 assert.equal(shader.fragmentShader.match(/texture2D\(\s*normalMap\s*,/g)?.length,1)
 assert.match(shader.fragmentShader,/mapN = vec3\( toolFinish.rg, 1.0 \)/)
 assert.match(shader.fragmentShader,/roughnessFactor\*=toolFinish.b/)
 const touch=new T.Vector3(x,y,z),p=new T.Vector3(),tri=new T.Triangle()
 const sizes=new Set()
 for(let style=0;style<4;style++){
  choose(key,style)
  const geo=held.geometry
  assert.equal(geo,stored.geometry)
  const normal=geo.attributes.normal,pos=geo.attributes.position
  assert.equal(normal.count,pos.count)
  assert.equal(geo.index.count%3,0)
  sizes.add(Buffer.from(pos.array.buffer).toString('base64'))
  for(let i=0;i<normal.count;i++)assert(p.fromBufferAttribute(normal,i).length()>.97)
  // Atlas margins keep the first mip levels from sampling other
  // materials. A triangle must never span two surface types.
  const uv=geo.attributes.uv
  assert.equal(uv.count,pos.count)
  const panel=new Uint8Array(uv.count)
  for(let i=0;i<uv.count;i++){
   const u=uv.getX(i)*3,v=uv.getY(i)*2
   assert(Math.abs(u-Math.round(u))>.01&&Math.abs(v-Math.round(v))>.01)
   panel[i]=Math.floor(u)+Math.floor(v)*3
  }
  let distance=Infinity
  const indices=geo.index.array
  for(let i=0;i<indices.length;i+=3){
   assert.equal(panel[indices[i]],panel[indices[i+1]])
   assert.equal(panel[indices[i]],panel[indices[i+2]])
   tri.setFromAttributeAndIndices(pos,indices[i],indices[i+1],indices[i+2])
   tri.closestPointToPoint(touch,p)
   distance=Math.min(distance,p.distanceTo(touch))
  }
  assert.ok(distance<tolerance,id+' '+style+' misses collision point by '+distance+' m')
  geo.computeBoundingSphere()
  assert.ok(Number.isFinite(geo.boundingSphere.radius))
 }
 assert.equal(sizes.size,4,id+' geometry must differ')
 console.log(id,'passed across all four choices')
}
