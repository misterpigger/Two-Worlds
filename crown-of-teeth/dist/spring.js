import * as T from 'three'
export const spring={x:-35,z:20}
export const atSpring=p=>Math.hypot(p.x-spring.x,p.z-spring.z)<1.86
// A break in the basalt catches a trickle from the ridge. Keep all
// decoration independent of the coast generator's random stream.
export function makeSpring({world,terrain,mesh,fixed,wall,crag,wetCliff,addCircle,solids,pickup,items,fern,foliage,stain}){
 const {x,z}=spring,y=terrain(x,z)+.14
 const water=new T.MeshStandardMaterial({color:0x468f89,roughness:.14,transparent:true,opacity:.81})
 const pool=mesh(world,new T.CircleGeometry(1.05,48).rotateX(-Math.PI/2),water,x,y,z)
 pool.castShadow=false
 const foam=new T.MeshStandardMaterial({color:0xc2ece4,transparent:true,opacity:.54,roughness:.18})
 const rings=new T.InstancedMesh(new T.RingGeometry(.94,1,40).rotateX(-Math.PI/2),foam,3)
 const drops=new T.InstancedMesh(new T.OctahedronGeometry(1,1),foam,96)
 const trans=new T.Matrix4()
 world.add(rings,drops)
 rings.frustumCulled=drops.frustumCulled=false
 for(let j=0;j<28;j++){
  const a=j*2.39996,u=x+1.07*Math.cos(a),w=z+1.07*Math.sin(a),b=terrain(u,w)
  const h=Math.abs(y-b)+.09
  fixed(crag,wetCliff,u,(b+y)*.5,w,.2+.12*Math.sin(a*6)**2,h*.67,.25,a)
  if(j%3===0&&u<x)fixed(fern,foliage,u,b-.04,w,.65,.56,.67,a,false)
 }
 stain(x,z,2.4)
 for(const [id,dx,dz,kind] of [['fig',1.8,-1.7,'fruit'],['reed',.84,2.1,'frond'],['seed',-.53,-2.36,'seed'],['plum',-.83,2.87,'fruit']]){
  pickup(x+dx,z+dz,kind)
  items.at(-1).id='spring-'+id
 }
 function banks(S){
  for(const [dx,dz,r,h] of [[-2.4,1.67,1.27,5.6],[-2.15,0,1.32,3.8],[-1.88,-1.64,.94,2.8],[-.7,2.03,.71,1.34],[-2.15,-2.76,.77,1.56]]){
   const u=x+dx,w=z+dz,b=terrain(u,w)-.29
   if(S.built.some(([,a,c])=>Math.hypot(a-u,c-w)<r+2.5)||Math.hypot(S.x-u,S.z-w)<r+.54)continue
   const block=mesh(world,wall,wetCliff,u,b,w)
   block.scale.set(r,h,r);block.rotation.y=dz*.32;block.updateMatrix()
   solids.push({x:u,z:w,r:r*.88,rock:{extent:1.4*r,g:wall,m:block.matrix.clone()}})
   addCircle(u,w,r*.88,b+h)
  }
 }
 function update(t,pos){
  rings.visible=drops.visible=atDistance(pos)<23
  if(!drops.visible)return
  for(let i=0;i<96;i++){
   const k=(i*.618+t*1.67)%1
   drops.setMatrixAt(i,trans.makeScale(.017,.017+.12*k,.018).setPosition(x-1.42+1.14*k,y+1.76*(1-k*k),z+.054*Math.sin(i*i*2.7)))
  }
  for(let i=0;i<3;i++){
   const s=.62*((t*.91+i/3)%1)+.04
   rings.setMatrixAt(i,trans.makeScale(s,1,s).setPosition(x-.28,y+.009,z))
  }
  drops.instanceMatrix.needsUpdate=rings.instanceMatrix.needsUpdate=true
 }
 function atDistance(p){return Math.hypot(p.x-x,p.z-z)}
 return {banks,update}
}
