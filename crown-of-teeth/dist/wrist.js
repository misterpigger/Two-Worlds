import * as T from 'three'
import {v} from './island.js'
// Bloodmoor's gripHand puts the centre of a round grip ten centimetres
// along the hand and four inward, measured in the posed hand's axes.
export const woodGrip=v(-.231,.054,-.057)
export const woodEnd=v(.52,.053,.135)
export const woodAxis=woodEnd.clone().sub(woodGrip).normalize()
export const anchor=o=>o.kind==='wood'?woodGrip.clone():v(0,o.quarried?0:.056,0)
export function palmPoint(bone,k,wrap){
 const socket=bone.userData?.fieldGrip
 if(wrap&&socket)return v(-socket.along*k,-socket.inset,0)
  .applyQuaternion(bone.getWorldQuaternion(new T.Quaternion())).add(bone.getWorldPosition(v()))
 return v((wrap?-.1:-.082)*k,wrap?-.04:-.03,0)
  .applyQuaternion(bone.getWorldQuaternion(new T.Quaternion())).add(bone.getWorldPosition(v()))
}
export function attach(o,palm){
 const m=o.root
 m.position.copy(palm).sub(anchor(o).applyQuaternion(m.quaternion))
 o.x=m.position.x;o.z=m.position.z
}
export function align(o,axis){
 const q=o.root.quaternion
 const local=woodAxis.clone().applyQuaternion(q)
 q.premultiply(new T.Quaternion().setFromUnitVectors(local,axis)).normalize()
}
