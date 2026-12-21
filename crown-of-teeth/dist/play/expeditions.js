import * as T from 'three'
import {trips} from './options.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {v,mat,mesh,group,beam,terrain} from './island.js'
const {cos,sin,PI}=Math

// All three landmarks exist on the connected coast. The trial just chooses
// the starting point. Only combine static objects after computing collisions.
export function landmarks({world,items,solids,addCircle,materials,fixed,crag,wall,cliffs,stain}){
 const bone=mat(0xc9ac7d,{map:materials.rock.map}),cache=[]
 function place(o){cache.push(o);return o}
 function arch(x,z,dx,dz,w,h,d,y,tip=0){
  const u=x+dx,t=z+dz,b=terrain(u,t)
  fixed(wall,cliffs,u,b+y,t,w,h,d,tip)
  if(y-h<1.6){
   const r=.87*Math.min(w,d)
   addCircle(u,t,r,b+y+h);solids.push({x:u,z:t,r});stain(u,t,w*2.35)
  }
 }
 function artifact(t,g,m,x=0,z=0){
  const u=t.x+x,w=t.z+z
  const root=mesh(world,g,m,u,terrain(u,w)+.067,w)
  items.push({id:t.kind,kind:t.kind,x:u,z:w,root})
 }
 for(const t of Object.values(trips)){
  const {x,z,kind}=t
  if(kind==='glass'){
   for(let j=0;j<12;j++){
    const s=j%2?1:-1,h=2.2+1.4*cos(j*2.2)+j*.17
    arch(x,z,s*(2.84+.47*cos(j)),(j>>1)*1.46-3.1,1.34,h,1.47,.21,j*.52)
   }
   const glass=mat(0x273440,{metalness:.39,roughness:.13})
   for(let j=0;j<14;j++){
    const u=x-1.42+.4*cos(j*3),w=z+.57*sin(7*j)
    fixed(crag,glass,u,terrain(u,w),w,.16,.29+.18*sin(j*4),.19,j)
   }
   const obsidian=new T.OctahedronGeometry(.175,0)
   obsidian.scale(.65,1.29,.43);obsidian.rotateZ(.69)
   artifact(t,obsidian,glass,-.65,-.42)
  }else if(kind==='shell'){
   for(const s of [-1,1]){
    arch(x,z,s*3,0,1.82,3.44,2.24,.19,s*.43)
    arch(x,z,s*2.81,.22,1.66,1.72,1.93,3.12,s*.48)
    arch(x,z,s*1.72,.13,1.39,1.32,1.44,4.14,.33)
   }
   arch(x,z,0,.1,1.92,.94,1.29,4.46,.04)
   const points=[]
   for(let i=0;i<34;i++){
    const u=i/33;points.push(new T.Vector2(.109*Math.sqrt(u)*(.82+.18*cos(u*34)),.31*u-.155))
   }
   const shell=new T.LatheGeometry(points,24);shell.rotateX(1.38)
   artifact(t,shell,mat(0xf0cea2,{roughness:.29}),-.12,.33)
  }else{
   // A partial carcass under erosion, with progressively shorter ribs.
   for(let j=0;j<14;j++){
    const w=z-2.4+j*.398,u=x-1.61+.31*sin(.47*j),y=terrain(u,w)
    const h=.29+1.39*Math.sin(PI*j/14)
    place(beam(null,bone,v(u,y+.19,w),v(u+.025,y+.22,w+.362),.153,.138))
    place(beam(null,bone,v(u,y+.19,w),v(u-.06,y+.43,w+.041),.08,.04))
    for(const s of [-1,1]){
     if((s===1&&j%5===1)||j%7===0)continue
     const k=h*(s>0?1:.78)
     const points=[v(u,y+.21,w),v(u+s*k*.57,y+.37,w-.085),v(u+s*k*.86,y+.55*k,w-.17),v(u+s*k*.76,y+1.05*k,w-.31),v(u+s*k*.44,y+1.19*k,w-.45)]
     if(j%4===0)points.length=3
     place(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),13,.047+.012*sin(j),6),bone))
    }
   }
   const plume=new T.SphereGeometry(1,10,7);plume.scale(.065,.017,.24);plume.rotateX(-.32)
   artifact(t,plume,mat(0x246e82,{roughness:.53}),.18,.56)
  }
 }
 const parts=cache.map(o=>{o.updateMatrix();return o.geometry.applyMatrix4(o.matrix)})
 mesh(world,mergeGeometries(parts),bone)
 for(const g of parts)g.dispose()
}
