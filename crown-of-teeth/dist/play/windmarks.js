import * as T from 'three'
import {breeze} from './fieldwind.js'
import {divide,summit} from './divide.js'

// Trail cairns with a tied cloth tail. Wind comes from the same field
// as scent, so a hunter can read the direction without opening a HUD.
export const meadow={x:-460,z:0,r:34}
const {sin,cos,hypot}=Math
const stations=[[summit.x+2.35,-3.75,2.38],[summit.x+2.35,3.75,2.17],
 [meadow.x,meadow.r,4.7],[meadow.x,-meadow.r,4.7],
 [meadow.x-meadow.r,0,2.66],[meadow.x+meadow.r,0,2.66]]
export function clearMark(q,r){
 if(q.x>-398||Math.abs(q.z)>39)return
 for(const [x,z] of stations){
  const dx=q.x-x,dz=q.z-z,dist=hypot(dx,dz)
  if(dist>=r+.23)continue
  q.x=x+(dist?dx/dist:1)*(r+.23);q.z=z+(dist?dz/dist:0)*(r+.23)
 }
}
export function cairns(world,{wood,rope,rock}){
 const stripe=new T.MeshStandardMaterial({roughness:.89,vertexColors:true,side:T.DoubleSide})
 const stakes=[]
 for(const [x,z,h] of stations){
  const mount=new T.Group()
  mount.position.set(x,divide(x,z),z);world.add(mount)
  const add=(g,m,y)=>{
   const b=new T.Mesh(g,m)
   b.position.y=y;b.castShadow=b.receiveShadow=true;mount.add(b);return b
  }
  for(let i=0;i<5;i++){
   const k=i*2.412+x
   const b=add(new T.DodecahedronGeometry(.2+.065*sin(i),0),rock,.045)
   b.scale.set(1,.73,1.08);b.rotation.set(.16*sin(k),k,-.23)
   b.position.x=.225*cos(k);b.position.z=.225*sin(k)
  }
  add(new T.CylinderGeometry(.026,.078,h+.16,9),wood,h*.5-.08)
  for(const yy of [.27,h-.5,h-.1]){
   const b=add(new T.CylinderGeometry(.049,.05,.106,12),rope,yy)
   b.scale.setScalar(yy<1?1.64:1)
  }
  const geo=new T.PlaneGeometry(1,1,18,6),attr=geo.attributes.position,colors=[]
  for(let k=0;k<attr.count;k++){
   const j=k%19,i=(k-j)/19
   const stripe=i===0||i===6||j===3||j===8-Math.abs(i-3)||j===15-Math.abs(i-3)
   const dye=new T.Color(stripe?0xf9d496:0xb33813)
   colors.push(...dye.multiplyScalar(.81+.15*sin(k*33)).toArray())
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const flag=add(geo,stripe,h-.28);flag.frustumCulled=false
  stakes.push({mount,attr,geo,h,x,z})
 }
 return function update(camera,t,age){
  for(const {mount,attr,geo,h,x,z} of stakes){
   mount.visible=mount.position.distanceToSquared(camera.position)<310*310
   if(!mount.visible)continue
   const w=breeze(mount.position,age),f=h*.62
   for(let j=0;j<=18;j++){
    const u=j/18,k=t*5.1-u*9+x
    const sway=.09*f*u*(sin(k)+.34*sin(k*2.3))
    for(let i=0;i<=6;i++){
     const v=i/6,r=u*f*(1-.18*(1-Math.abs(v*2-1))*u*u)
     attr.setXYZ(19*i+j,w.x*r-w.z*sway,(.5-v)*f*(.36-.146*u)-.22*r+.081*r*sin(k*1.41+v),w.z*r+w.x*sway)
    }
   }
   attr.needsUpdate=true;geo.computeVertexNormals()
  }
 }
}
