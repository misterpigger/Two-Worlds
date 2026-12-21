// Run with node --experimental-loader ./tests/three.mjs tests/flex.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {animal,hide}=await import('../dist/fauna.js'),{terrain}=await import('../dist/island.js'),{stock}=await import('../dist/range.js')
const skin=hide()
const {clearTrunks,headClearance}=await import('../dist/trunk-contact.js')
const {capacity,massKg}=await import('../dist/purchase.js')
const actors=stock.map((def,id)=>animal(new T.Group(),new T.MeshBasicMaterial(),skin,def,.2,-12,0,id,terrain))
for(const b of actors){
 assert.ok(massKg(b)>0)
 b.grazing=true
 b.animate(.1,.1)
 if(b.pred)assert.equal(b.browse,0)
 else assert.ok(b.browse>0)
}
const rex=actors[25]
assert.ok(capacity(rex,actors[2],4,'flank').lift)
assert.ok(!capacity(rex,actors[1],2,'flank').lift)
assert.ok(!capacity(rex,actors[0],1,'flank').lift)
assert.ok(!capacity(rex,actors[2],4,'armour').lift)
assert.ok(capacity(rex,actors[2],2,'flank').limit>capacity(rex,actors[2],4,'flank').limit)
const p=new T.Vector3()
let closest=10,count=0,push=0
for(const sign of [-1,1]){
 const root=new T.Group(),top=new T.Group()
 root.add(top)
 const tree={x:.2+sign*1.35,z:-7.68,root,k:1.04,kind:'palm'}
 top.rotation.y=sign*1.11;top.scale.setScalar(tree.k)
 root.position.set(tree.x,terrain(tree.x,tree.z),tree.z)
 rex.root.position.set(.2,terrain(.2,-12),-12)
 rex.control={x:0,down:.55,gape:.95}
 for(let i=0;i<94;i++){
  rex.control.x=sign*Math.sin(i*.048)
  rex.control.down=.58+.46*Math.cos(i*.112)
  rex.control.gape=.48+.45*Math.sin(i*.17)
  rex.animate(1/60,i/60)
  clearTrunks(rex,[tree],()=>{push++;return false},1/60,0)
  assert.ok(headClearance(rex,tree)<.002)
  for(const node of [rex.muzzle,rex.jaw]){
   const g=node.children[0].geometry
   const m=top.matrixWorld.clone().invert().multiply(node.matrixWorld)
   for(let j=0;j<g.attributes.position.count;j++){
    p.fromBufferAttribute(g.attributes.position,j).applyMatrix4(m)
    if(p.y<0||p.y>5.6)continue
    const u=p.y/5.6
    const d=Math.hypot(p.x-.42*u*u,p.z-.091*Math.sin(1.23*p.y))-(.215-.083*u)*1.04
    closest=Math.min(closest,d);count++
   }
  }
 }
}
assert.ok(push>0&&closest>=0,'Skull penetrates a tree '+closest)
console.log('Side sweep against bowed trunks',count,'vertex checks, closest separation',closest)
