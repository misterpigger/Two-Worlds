import * as T from 'three'
import {embed} from '../dist/shaft.js'
import assert from 'node:assert/strict'
const mount=new T.Group(),arm=new T.Group(),shaft=new T.Group()
mount.add(arm,shaft)
mount.scale.setScalar(2.14)
mount.rotation.y=1.2
mount.position.set(1,2,-4)
arm.position.set(.1,.42,.67)
const object=new T.Mesh(new T.PlaneGeometry())
arm.add(object)
const v=(...args)=>new T.Vector3(...args)
const start=v(-.25,.25,0)
shaft.position.copy(arm.position).add(start).add(v(0,0,-.14))
const follow=embed(shaft,{object,face:{a:0,b:2,c:1},point:arm.localToWorld(start.clone())})
for(let i=0;i<200;i++){
 arm.rotation.y=i*.031
 mount.rotation.y=i*.012
 const h=.2*Math.sin(i*.031)
 object.geometry.attributes.position.setZ(0,h)
 follow()
 const tip=shaft.localToWorld(v(0,0,.14))
 assert(tip.distanceTo(arm.localToWorld(v(-.25,.25,h*.5)))<1e-6)
}
console.log('200 shaft poses stayed on the moving surface')
