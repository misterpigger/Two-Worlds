import * as T from 'three'

// Follow one struck triangle even when the mesh changes index buffers at
// distance. Work in the animal's root frame, so heading is applied only once.
export function embed(root,{object,face,point}){
 const {a,b,c}=face,positions=object.geometry.attributes.position
 const local=new T.Matrix4(),basis=new T.Matrix4(),angle=new T.Quaternion()
 const A=new T.Vector3(),B=A.clone(),C=A.clone(),tx=A.clone(),ty=A.clone(),tz=A.clone()
 function frame(){
  object.updateWorldMatrix(true,false)
  local.copy(root.parent.matrixWorld).invert().multiply(object.matrixWorld)
  A.fromBufferAttribute(positions,a).applyMatrix4(local)
  B.fromBufferAttribute(positions,b).applyMatrix4(local)
  C.fromBufferAttribute(positions,c).applyMatrix4(local)
  tx.subVectors(B,A).normalize()
  tz.crossVectors(tx,ty.subVectors(C,A))
  if(tz.lengthSq()<1e-14)return false
  ty.crossVectors(tz.normalize(),tx)
  angle.setFromRotationMatrix(basis.makeBasis(tx,ty,tz))
  return true
 }
 if(!frame())return
 const origin=root.parent.worldToLocal(point.clone()),weights=new T.Vector3()
 if(!T.Triangle.getBarycoord(origin,A,B,C,weights))return
 const inverse=angle.clone().invert()
 const rotation=inverse.clone().multiply(root.quaternion)
 const offset=root.position.clone().sub(origin).applyQuaternion(inverse)
 return ()=>{
  if(!frame())return
  root.quaternion.multiplyQuaternions(angle,rotation)
  root.position.copy(offset).applyQuaternion(angle)
   .addScaledVector(A,weights.x).addScaledVector(B,weights.y).addScaledVector(C,weights.z)
 }
}
