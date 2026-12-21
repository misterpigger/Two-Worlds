import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {mountedWork}=await import('../dist/play/mounted.js'),{train}=await import('../dist/play/companions.js'),{stock,residents,niche}=await import('../dist/play/range.js')
const S={age:4,picked:{},kills:[],bag:{fruit:0,frond:0,seed:0,meat:0,hide:0}},pack=train(S)
let msg,n=0
const items=[],herd=[],strike=mountedWork({S,items,herd,materials:{},notice:m=>msg=m,audio(){},chips(){},chipFlint(){n++},ram(){},save(){},blockers:[],built:[],yard:{}})
const work=(id,extra,speed=0)=>{const a={def:stock[id],tag:id,scale:stock[id].size,yaw:0,root:new T.Group(),speed,reach:1.55,pred:stock[id].family==='hunter'}
strike(a,extra)
console.log(msg)
return pack.kit(a).capacity}
assert.equal(residents.length,new Set(residents).size)
for (const n of residents)assert(niche[stock[n].mark],stock[n].ref)
items.push({x:0,z:2,kind:'seed'},{x:-1,z:2.1,kind:'frond',id:'A',root:new T.Group()},{x:1,z:3,kind:'frond',id:'B',root:new T.Group()})
work(17,true);assert.match(msg,/Dusk pods/)
work(27,true);assert.equal(S.bag.frond,10);assert.equal(S.bag.seed,0)
items.length=0;items.push({x:0,z:1.44,kind:'vein'})
work(9,false,1);assert.equal(n,0);work(9,false,4.2);assert.equal(n,2)
items.length=0;items.push({x:0,z:1.35,kind:'carcass',animal:{scale:1,root:new T.Group()}})
work(11,false);assert.equal(S.bag.meat,4);assert.equal(S.bag.hide,2)
items.length=0;assert.equal(work(10,true),94)
console.log('Passed')
