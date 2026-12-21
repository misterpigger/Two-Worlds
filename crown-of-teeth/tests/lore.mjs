import assert from 'node:assert/strict'
import {award,dress,startLore,learn,learned,lock,progress,skills,drawPower,setForce} from '../dist/lore.js'
import {processBatch} from '../dist/frontier.js'
const fresh=()=>({age:9,built:[],bag:{hide:0}})
const S=fresh()
startLore(S,true)
assert.equal(progress(S).level,1)
assert(lock(S,'bow'))
for(const k of ['spear','pick','chest','axe','cup','torch','fire','shelter','bandage'])assert(!lock(S,k))
assert(!learn(S,'archery'))
for(const k of ['wood','stone','frond'])award(S,'gather',k)
assert.equal(progress(S).points,1)
assert(learn(S,'archery'))
assert(!lock(S,'bow'))
assert(!learn(S,'archery')&&!learn(S,'timber'))
assert(!learn(S,'knapping'))
for(let i=0;i<100;i++)award(S,'gather','wood')
assert.equal(S.lore.xp,88)
assert.equal(award(S,'gather','wood'),0)
S.age+=24
assert.equal(award(S,'gather','wood'),2)
assert.equal(dress(S,'Gallimimus'),1)
assert.equal(dress(S,'Caudipteryx'),0)
assert.equal(S.bag.hide,1)
assert(learn(S,'knapping'))
assert(!learn(S,'brace'))
const old={...fresh(),bridle:true,bow:true,built:[['doorway']],pouches:[{contents:{vest:1}}]}
startLore(old,true,true)
for(const k of ['bow','arrow','saddle','bridle','foundation','vest'])assert(!lock(old,k))
const clone=structuredClone(old)
startLore(old,true,true);assert.deepEqual(old,clone)
const trial=fresh();startLore(trial,false)
assert(!lock(trial,'bow'))
const T=fresh();startLore(T,true)
for(let i=0;i<40;i++)award(T,'region',i)
assert.equal(progress(T).level,13)
for(const s of skills){
 if(s.proof&&!T.lore.proof[s.proof]){
  assert(!learn(T,s.id))
  award(T,s.proof,'example')
 }
 assert(learn(T,s.id))
}
assert.equal(progress(T).points,0)
assert(learned(T,'caravan'))
const exposed={zone:'flank'},plate={zone:'armour'},big={scale:2}
assert.equal(drawPower(T,big,exposed,1,false),1.35)
assert.equal(drawPower(T,big,plate,1,false),1)
assert.equal(drawPower(T,big,exposed,.5,false),1)
assert.equal(drawPower(T,big,exposed,1,true),1.3)
assert.equal(drawPower(T,{scale:.8},exposed,1,true),1)
assert.equal(setForce(T,true,6),1)
T.edge=true
assert.equal(setForce(T,true,6),1.45)
assert.equal(setForce(T,false,6),1)
const chest=['chest',-69,20,0,null,{fruit:1,seed:2}]
T.built=[chest,['fire',-68,20],['shelter',-72,19]]
assert(processBatch(T,chest));assert.equal(chest[5].resin,3)
assert(!processBatch(T,chest))
console.log('Skills, saves, hunt marks, daily limits, full draw, bracing and workshop yields passed')

// Cap progress uses new actions only and survives serialisation.
const {expedition}=await import('../dist/lore.js')
assert.equal(expedition(S),undefined)
assert.equal(expedition(T).step,0)
award(T,'craft','dart')
assert.equal(expedition(T).step,0)
award(T,'gather','seed')
const saved=JSON.parse(JSON.stringify(T))
assert.equal(expedition(saved).step,1)
for(const [e,v] of [['craft','resin'],['craft','dart'],['mine',1],['craft','points']])award(saved,e,v)
dress(saved,'Triceratops')
assert.equal(expedition(saved).done,1)
dress(saved,'Baryonyx')
assert.equal(expedition(saved).done,2)
for(const zone of ['fen','plain','ridge'])award(saved,'batch',zone)
assert.equal(expedition(saved).done,3)
for(const [e,v] of [['gather','seed'],['craft','resin'],['craft','dart']])award(saved,e,v)
const box=saved.built[0]
assert(!processBatch(saved,box))
assert.equal(saved.lore.bonus,1)
Object.assign(box[5],{fruit:1,seed:2})
assert(processBatch(saved,box))
assert.equal(box[5].resin,9)
assert.equal(saved.lore.bonus,0)
assert.equal(saved.lore.xp,938)
const A=fresh();startLore(A,true)
for(let i=0;i<12;i++)award(A,'fell','palm')
assert.equal(A.lore.xp,36)
dress(A,'Tyrannosaurus')
assert.equal(A.lore.xp,84)

// Old saves and non-linear routes share a single circuit. No repeat credit.
const {hearths}=await import('../dist/lore.js')
for (const order of [['ridge','plain','fen'],['plain','fen','ridge'],['fen','ridge','plain']]){
 const world=structuredClone(T)
 world.lore.finished=2
 world.lore.leg=0
 award(world,'batch','non-region')
 for(const id of order){
  const count=hearths(world).length
  award(world,'batch',id)
  if(count<2){
   award(world,'batch',id)
   assert.equal(hearths(world).length,count+1)
  }
 }
 assert.equal(world.lore.finished,3)
 assert.deepEqual(hearths(world),[])
}
assert.deepEqual(hearths({lore:{finished:2,leg:2}}),['fen','plain'])
