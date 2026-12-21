import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response(fs.readFileSync(url))
T.TextureLoader.prototype.load=()=>new T.Texture()
const {palmTrunk}=await import('../dist/botany.js')
const {timber}=await import('../dist/timber.js')
const {picks}=await import('../dist/choices.js')
const noop=()=>{}
function fixture(){
 const root=new T.Group(),top=new T.Group(),wood=new T.MeshStandardMaterial()
 root.add(top);top.add(new T.Mesh(palmTrunk(false),wood),new T.Group())
 const o={id:1,hp:3,k:1,x:0,z:0,dir:0,kind:'palm',root},items=[],S={stumps:{}}
 const t=timber({world:new T.Group(),items,materials:{wood},p:{},trees:[o],S,save:noop,notice:noop,audio:noop,chips:noop,logSite:()=>o.kind='falling'})
 return {o,S,t,items}
}
for(let i=0;i<4;i++){
 picks.chop=i
 const costs=[]
 for(const off of [false,true]){
  const {o,t,S,items}=fixture()
  let n=0
  while(o.hp>0&&n<24){
   const prev=o.hp
   t.hitTree(o,new T.Vector3(.2,off&&n?1.22+n*.11:.8,0),0,4,{bit:true,speed:4},true,.85)
   assert.ok(o.hp<prev)
   if(off&&n===1)assert.ok(S.notches[1].marks.length)
   n++
  }
  assert.equal(o.kind,'falling')
  t.down(o)
  const log=items.find(a=>a.kind==='log'),joint=log.joins[0]
  let cuts=0
  while(log.joins.length&&cuts<10){
   const old=joint.damage
   assert.ok(t.crosscut(null,4,null,{o:log,bit:true,point:off?log.root.position:joint.pt}))
   assert.ok(joint.damage>old);cuts++
  }
  assert.ok(S.stumps[1].joints[0])
  costs.push([n,cuts])
 }
 console.log('style',i,'focused / scattered',costs)
 for(let j=0;j<2;j++)assert.ok(costs[0][j]<costs[1][j])
}
// Exercise actual game input with Bloodmoor's hand box and directional reversals.
const js=fs.readFileSync(new URL('../dist/survive.js',import.meta.url),'utf8')
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')
const steer=html.slice(html.indexOf('function aimMove(dx,dy)'),html.indexOf("addEventListener('wheel',e=>",html.indexOf('function aimMove(dx,dy)')))
const guide=js.slice(js.indexOf(' function guide(dx,dy)'),js.indexOf(' function drive(dt)'))
const p={yaw:0,pitch:0,ctrl:{x:0,y:0},sword:{},alive:true}
const cuts=[]
const mouse=new Function('p','cuts',`
const player=p,state='playing',WH={},input={lmb:true},heldLid=()=>null,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),{min,max,abs}=Math
let S={tool:'axe'},pitch=0,solidTool={stroke(){}},wind=0,sideSign=0,lastCutSide=0,stroke=0,travel=0,sideTravel=0,armed=true
const cl=n=>clamp(n,0,1),strike=()=>{if(armed){cuts.push(sideSign);armed=false;lastCutSide=sideSign}}
${steer}
${guide}
return guide`)(p,cuts)
mouse(100,0);assert.ok(p.yaw<0);mouse(330,0);assert.equal(p.ctrl.x,.5)
const prev=p.yaw;mouse(120,0);assert.ok(p.yaw<prev-.25)
mouse(-640,0);assert.ok(p.yaw>prev);assert.deepEqual(cuts,[1,-1])
mouse(0,-510);assert.ok(p.pitch>0);mouse(0,800);assert.ok(p.pitch<0)
console.log('Held horizontal, vertical and committed return steering passed')
// Feed a return through the actual recovery gate. The second sweep ends
// just before recovery and must register once, without an auto-repeat.
const controls=js.slice(js.indexOf(' let travel=0,stroke='),js.indexOf(' const fragments=[],chipG='))
const held=new Function('p',`
const player=p,state='playing',WH={},input={lmb:true},heldLid=()=>null,clamp=(n,a,b)=>Math.max(a,Math.min(n,b)),{min,max,abs}=Math
let S={tool:'axe'},pitch=0,solidTool={stroke(){}},attack=-1,place=null,pressed=true,hit=false,cost=0
const noop=()=>{},v=()=>({copy(){return this},addScaledVector(){return this}}),tip=v(),audio=noop,variant=()=>0,cl=n=>clamp(n,0,1)
p.stamina=100;p.useStamina=()=>cost++
${steer}
${controls}
return {guide,drive,stop(){pressed=false},cost:()=>cost}
`)(p)
p.ctrl.x=.12;p.ctrl.y=0;p.yaw=0
for(let i=0;i<8;i++){held.guide(-27,0);held.drive(1/60)}
for(let i=0;i<3;i++){held.guide(29,0);held.drive(1/60)}
for(let i=0;i<60;i++)held.drive(1/60)
assert.equal(held.cost(),2)
p.ctrl.x=.5;p.yaw=0
held.guide(200,0)
assert.ok(Math.abs(p.yaw+200*.0021*1.7)<1e-6)
console.log('Single return after recovery and Bloodmoor turning speed passed')
