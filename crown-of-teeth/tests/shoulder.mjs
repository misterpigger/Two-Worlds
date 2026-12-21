import assert from 'node:assert/strict'
import * as T from 'three'
globalThis.location={search:''}
globalThis.fetch=async url=>new Response((await import('node:fs')).readFileSync(url))
const {timber}=await import('../dist/timber.js')
const noop=()=>{}
function run(big,scale,hz,k,normal,drive,stopAt=Infinity){
 const dt=1/hz
 const a={speed:drive,big,scale},o={kind:'palm',hp:3,k,id:0,x:0,z:0,root:new T.Group()}
 const top=new T.Group(),stem=new T.Mesh(new T.CylinderGeometry(.132,.215,5.6,9,17).translate(0,2.79,0))
 const rest=stem.geometry,leaf=new T.Group()
 leaf.position.set(.42,5.49,0)
 top.add(stem,leaf);o.root.add(top)
 let peak=0
 const system=timber({world:new T.Group(),riding:()=>a,S:{stumps:{}},materials:{},chips:noop,audio:noop,save:noop,logSite:t=>t.kind='falling'})
 for(let i=0;i<4*hz;i++){
  const target=i*dt<stopAt?drive:0
  a.speed+=(target-a.speed)*Math.min(1,dt*(big?1.93:5.52))
  if(system.shoulder(a,o,Math.sqrt(1-normal**2),normal,0,dt,target))return i*dt
  a.speed*=Math.exp(-23*dt*normal**2)
  system.advance(dt)
  peak=Math.max(peak,Math.abs(leaf.position.z))
  assert.ok(Number.isFinite(peak))
 }
 if(drive>0&&normal===1){
  assert.ok(peak>.03)
  for(let i=0;i<hz*5;i++)system.advance(dt)
  assert.equal(stem.geometry,rest)
  assert.equal(leaf.position.z,0)
 }
 return Infinity
}
for(const [big,scale,speed] of [[false,2.14,3.4],[true,1.48,1.65],[true,1.19,1.65]]){
 const times=[]
 for(const hz of [30,60,120]){
  const t=run(big,scale,hz,1.69,1,speed)
  assert.equal(t,Infinity)
  times.push(run(big,scale,hz,1.04,1,1.73*speed))
  assert.ok(run(big,scale,hz,1.04,1,speed)>run(big,scale,hz,1.04,1,1.73*speed))
  assert.equal(run(big,scale,hz,1.04,.26,speed),Infinity)
  assert.equal(run(big,scale,hz,1.04,1,0),Infinity)
  assert.equal(run(big,scale,hz,1.69,1,speed,.05),Infinity)
 }
 console.log('Charge contact at 30, 60 and 120 Hz',scale,times)
 assert.ok(Math.max(...times)-Math.min(...times)<.08)
}
