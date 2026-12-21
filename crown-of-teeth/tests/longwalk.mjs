// From show, run node --experimental-loader ./tests/three.mjs tests/longwalk.mjs
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {train} from '../dist/play/companions.js'
import {seals,award,progress} from '../dist/play/lore.js'
import {longWalk,stepWalk} from '../dist/play/longwalk.js'
import {breeze,scent,direction} from '../dist/play/fieldwind.js'
import {sedative} from '../dist/play/gum.js'
import {reaches} from '../dist/play/frontier.js'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {westward}=await import('../dist/play/signal.js')
const {rapport}=await import('../dist/play/rapport.js')
const {runHint}=await import('../dist/play/chart.js')
const {terrain}=await import('../dist/play/island.js')
const V=(...xyz)=>new T.Vector3(...xyz)
const S={age:8,trust:{},ecology:15,friend:0,run:6,bag:{leather:1,resin:1,flint:1,fruit:1},built:[],lore:{xp:938,known:[],proof:{},finished:2}}
const p={pos:V(),hp:100,bones:{RightHand:new T.Group()}}
const a={tag:1,id:0,root:new T.Group(),def:{ref:'Stegosaurus',family:'plated'},hp:100,scale:1,reach:1,yaw:Math.PI,guard:true,sleep:0,time:0}
const herd=[a],world=new T.Group()
let msg='',bonded,saves=0
const notice=s=>{msg=s},save=()=>saves++
const wind=breeze(p.pos,S.age)
assert.equal(direction(Math.PI/2),'W')
assert(scent(wind,p.pos,V(9,0,0),9,false)>.7)
assert(scent(wind,p.pos,V(-9,0,0),9,false)<-.7)
assert(scent(wind,p.pos,V(9,0,0),9,true)<.34)
assert.equal(scent(wind,p.pos,V(0,0,10),10,false),0)
for(const hz of [24,60,144]){
 const gum=sedative(S,notice)
 const shot=zone=>gum.dart(a,{zone},1)
 function advance(seconds){
  for(let i=0;i<seconds*hz;i++){
   gum.tick(1/hz)
   a.drowsy=a.sleep?1:Math.max(0,a.drowsy-.016/hz)
  }
 }
 gum.dart(a,{zone:'flank',face:{normal:V(0,0,1)},object:a.root,dir:V(1,0,0)},1)
 advance(2)
 assert(!a.sleep&&a.drowsy<.31)
 a.drowsy=0
 shot('armour');advance(2)
 assert(!a.sleep&&a.drowsy<.18)
 a.drowsy=0
 shot('flank');advance(.25)
 assert(!a.sleep&&a.drowsy>0)
 advance(2)
 assert(!a.sleep)
 shot('flank');advance(2)
 assert.equal(a.sleep,55)
 a.sleep=a.drowsy=0
}
console.log('Wind, rain and dart delivery at 24/60/144Hz passed')

// The animal should take a portion only after its mouth meets the offering.
// Releasing after a meal should preserve trust. Walking away earns the bond.
const social=rapport({world,p,S,notice,forward:()=>V(0,0,1),ikArm(){},save,accept:x=>bonded=x,herd,input:{keys:{}}})
a.face=new T.Group();a.mouth=V(0,1,.073)
a.root.position.set(0,0,1.073)
p.bones.RightHand.position.set(0,1,0)
function offer(){
 social.begin(a);social.move(-140)
 for(let i=0;i<98;i++){
  social.pose(1/60);social.respond(a,1/60,i/60)
 }
}
offer()
assert.equal(S.bag.fruit,0)
assert.equal(S.trust[1].paid,1)
assert.match(msg,/Return/)
S.age+=.25
S.bag.fruit=1
offer()
assert.equal(S.trust[1].paid,2)
assert.equal(bonded,undefined)
a.root.position.z-=3.5
social.respond(a,.02,6)
assert.equal(bonded,undefined)
p.pos.z-=3.5
social.respond(a,.02,7)
assert.equal(bonded,a)
assert.equal(S.trust[1],undefined)
console.log('Partial feeding, memory and walking lead passed')

assert.equal(progress(S).level,13)
const task=()=>longWalk(S,p,herd).title
assert.match(task(),/hearths/)
for(const district of ['ridge','fen','plain'])award(S,'batch',district)
assert.equal(seals(S),3)
assert.match(task(),/Load/)
const cargo=train(S)
for(const k of ['leather','resin','flint'])cargo.move(a,k,true)
assert.match(task(),/Cycad/)
const visit=i=>{
 const {x,z}=reaches[i]
 a.root.position.set(x,terrain(x,z),z);p.pos.copy(a.root.position);a.root.position.z-=3
}
const state={}
function cross(){
 for(let i=0;i<28;i++)stepWalk(S,p,a,null,1/60,state)
}
visit(1);cross()
assert(!S.lore.trail)
visit(0);a.hp=0;cross()
assert(!S.lore.trail)
a.hp=1;cross()
assert.equal(S.lore.trail.leg,1)
visit(1);cargo.move(a,'flint',false)
cross()
assert.equal(S.lore.trail.leg,1)
cargo.move(a,'flint',true)
cross()
assert.equal(S.lore.trail.leg,2)
visit(2);assert.match(task(),/Build a fire/)
const {x,z}=reaches[2]
S.built.push(['fire',x,z]);S.torch=true;S.lit=true
p.pos.z+=1
const hand=V(x,terrain(x,z)+2,z)
const ignite=westward(S,p,world,save,notice,()=>{})
for(let i=0;i<24;i++)ignite(1/60,0,a,hand)
assert(!S.lore.trail.lit)
assert.equal(cargo.kit(a).capacity,54)
for(let i=0;i<24;i++){
 hand.y-=.036;ignite(1/60,0,a,hand)
}
assert(S.lore.trail.lit)
assert.equal(cargo.kit(a).capacity,64.8)
assert.equal(cargo.kit(a).load,0)
assert.equal(world.children.at(-1).geometry.instanceCount,36)
assert.match(runHint(S,p,herd),/20%/)
assert.equal(S.run,-1)
assert.equal(S.finished,64)
assert.equal(seals(S),3)
const restored=JSON.parse(JSON.stringify(S))
assert.equal(train(restored).kit(a).capacity,64.8)
console.log('Three Hearths to Long Walk, missing cargo, relay order, torch contact, plume, reload and capacity passed')

// Validate movement direction, wet-track weathering and damage channel
// without requiring a DOM canvas implementation in Node.
const {spoor}=await import('../dist/play/spoor.js')
globalThis.document={createElement(){
 const brush=new Proxy({},{get:()=>()=>{}})
 return {getContext:()=>brush}
}}
const trailScene=new T.Group(),trail=spoor(trailScene)
delete globalThis.document
trail.tick([a],1/60,false,p.pos,wind)
a.bloodLoss=.5
const foot=p.pos.clone()
foot.z+=1
a.print(a,{plant:foot,heading:Math.PI/2})
assert.match(trail.read(p.pos,0),/Stegosaurus blood W · Wind/)
assert.equal(trail.records.length,1)
assert.equal(trailScene.children[0].geometry.attributes.uv.getY(0),0)
trail.tick([a],8,true,p.pos,wind)
assert.match(trail.read(p.pos,0),/^Wind/)
console.log('Blood tracks on the new heights and rain aging passed')
