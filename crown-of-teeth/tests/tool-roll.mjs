import assert from 'node:assert/strict'
import {Vector3,Quaternion} from 'three'
import {torchFrame,hewingFrame} from '../dist/grip-frame.js'
const up=new Vector3(0,1,0),rest=new Vector3(.1,.85,.4).normalize(),q=new Quaternion()
const reference=torchFrame(q,rest,new Vector3(0,0,1)).clone()
for(let i=-240;i<=240;i++){
 const yaw=i*Math.PI/60,axis=rest.clone().applyAxisAngle(up,yaw)
 torchFrame(q,axis,new Vector3(Math.sin(yaw),0,Math.cos(yaw)))
 assert.ok(up.clone().applyQuaternion(q).distanceTo(axis)<1e-6)
 q.premultiply(new Quaternion().setFromAxisAngle(up,-yaw))
 assert.ok(reference.angleTo(q)<1e-6,'turning rotated grip')
}
for(const hz of [30,60,120]){
 const driver=hewingFrame()
 const sw={edge:new Vector3(0,0,1),axis:up,owner:{yaw:0},tipVel:new Vector3()}
 for(const dir of [-1,1,-1,1]){
  sw.tipVel.set(dir*7,0,0)
  driver.stroke(-dir*50,0)
  for(let i=0;i<Math.floor(hz*.18);i++){
   const prev=sw.edge.clone()
   driver.fit(sw,1/hz)
   assert.ok(sw.edge.angleTo(prev)<=21.5/hz+.0001,'unbounded roll')
   assert.ok(Math.abs(sw.axis.dot(sw.edge))<1e-6)
  }
  assert.ok(sw.edge.x*dir>.99,'axe poll leading on return')
 }
 driver.stroke(0,-29)
 const prev=sw.edge.clone()
 sw.tipVel.negate()
 driver.fit(sw,1/hz)
 assert.ok(prev.equals(sw.edge),'backswing rolled bit')
}
console.log('Torch bearing through eight turns and alternating axe cuts at 30, 60 and 120 Hz passed.')
