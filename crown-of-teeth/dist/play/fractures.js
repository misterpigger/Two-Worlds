import * as T from 'three'
import {v} from './island.js'
// Cast short rays onto the actual lobe under the pick. Facets are clipped at a
// step or a silhouette so the damaged surface never bridges an empty gap.
const base=new T.MeshStandardMaterial({roughness:.93,vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-2,polygonOffsetFactor:-1})
export function fracture(o,record){
 if(o.fracture){
  o.root.remove(o.fracture);o.fracture.geometry.dispose();delete o.fracture
 }
 if(!record?.marks?.length)return
 o.root.updateWorldMatrix(true,true)
 const vertices=[],colors=[]
 for(const [center,normal,mode,force,bearing] of record.marks){
  const at=v(...center),n=v(...normal).normalize(),u=v().crossVectors(n,Math.abs(n.y)>.96?v(1,0,0):v(0,1,0)).normalize()
  const w=v().crossVectors(n,u).normalize(),ray=new T.Raycaster(v(),n.clone().negate(),0,.105)
  // Small chips stay on the original contact patch.
  function sample(x,y){
   ray.ray.origin.copy(at).addScaledVector(u,x).addScaledVector(w,y).addScaledVector(n,.052)
   const hit=ray.intersectObjects(o.root.children,false)[0]
   if(!hit)return
   return o.root.worldToLocal(hit.point.addScaledVector(n,.0016))
  }
  function triangle(a,b,c,tone){
   if(!a||!b||!c||a.distanceToSquared(b)>.011||a.distanceToSquared(c)>.011)return
   for(const p of [a,b,c]){vertices.push(p.x,p.y,p.z);colors.push(tone,tone*.94,tone*.86)}
  }
  let seed=Math.floor((at.x+at.z)*124930+at.y*3179)
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const centerPoint=sample(0,0)
  let last
  const factor=.67+force*.44,wide=[.035,.051,.041,.028][mode]*factor
  const first=sample(wide,0)
  last=first
  for(let i=1;i<=12;i++){
   const angle=i*Math.PI/6,R=wide*(.7+rand()*.45)
   const p=i===12?first:sample(R*Math.cos(angle),R*Math.sin(angle)*(mode===2?.32:.79))
   triangle(last,centerPoint,p,i%3===0?.085:.19+rand()*.26);last=p
  }
  const ends=[[1.14,4.27,.03],[.24,2.52,4.11,5.65],[.07,3.07],[bearing,bearing+3.14]][mode]
  for(const a of ends){
   let A,B,C
   const len=[.173,.114,.273,.31][mode]*factor
   for(let j=0;j<=8;j++){
    const angle=a+.11*(rand()-.5),r=j/8
    const width=(1-r*.94)*(.0043+rand()*.006)*factor
    const x=Math.cos(angle)*r*len,y=Math.sin(angle)*r*len
    const side=d=>sample(x-d*Math.sin(a)*width,y+d*Math.cos(a)*width)
    const p=side(-1),q=side(.14),e=side(1)
    if(j){
     triangle(A,p,B,.014);triangle(B,p,q,.02)
     triangle(B,q,C,.29);triangle(C,q,e,.36)
    }
    A=p;B=q;C=e
   }
  }
 }
 if(!vertices.length)return
 const g=new T.BufferGeometry()
 for(const [name,arr] of [['position',vertices],['color',colors]])g.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 g.computeVertexNormals()
 o.fracture=new T.Mesh(g,base)
 o.fracture.userData.decorative=true;o.fracture.receiveShadow=true
 o.root.add(o.fracture)
}
export function flake(i){
 const g=new T.IcosahedronGeometry(.167,1)
 const p=g.attributes.position
 for(let j=0;j<p.count;j++){
  const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  const split=Math.min(y,.068+.24*x-.19*z)
  const r=1+.088*Math.sin(i+32*x+17*z)*Math.cos(14*z-8*y)
  p.setXYZ(j,x*r+.14*y,Math.max(-.082,split)*r,z*r-.22*x)
 }
 g.computeVertexNormals()
 return g
}
