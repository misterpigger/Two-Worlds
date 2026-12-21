// Split-stave gates hang on rawhide loops. Gate state is stored in the
// doorway record. Open old entrances stay open after migration.
import * as T from 'three'
import {group,mesh,v,beam} from './island.js'

export function joinery(materials,batch){
 const {rope,wood}=materials
 const dark=wood.clone(),light=wood.clone()
 dark.color.multiplyScalar(.62)
 light.color.multiplyScalar(1.24)
 const timber=(g,a,b,r,m=wood)=>beam(g,m,v(...a),v(...b),r,r*.94,7)
 function bind(g,x,y,z,r){
  for(let i=-1;i<2;i++){
   const loop=mesh(g,new T.TorusGeometry(r,.008,4,10),rope,x,y+i*.018,z)
   loop.rotation.x=1.57+i*.034
  }
 }
 function stave(g,x,y,h,w,i){
  const g2=new T.BoxGeometry(w,h,.084,2,4,1),p=g2.attributes.position
  for(let j=0;j<p.count;j++){
   const u=p.getX(j),v=p.getY(j)
   p.setX(j,u+.005*Math.cos(i*13+v*5))
   p.setZ(j,p.getZ(j)+.006*Math.sin(u*19+v*4+i))
  }
  g2.computeVertexNormals()
  mesh(g,g2,[wood,light,dark,wood,light][i%5],x,y+h/2,.006*Math.sin(i*18))
 }
 function panel(k){
  const g=group(null),window=k==='loophole'
  for(let i=0;i<16;i++){
   const x=(i-7.5)*.13,w=.127-.004*Math.cos(i*22)
   const top=2.125+.023*Math.sin(i*17)
   if(window&&Math.abs(x)<.46){
    stave(g,x,-.24,1.39,w,i)
    stave(g,x,1.81,top-1.81,w,i)
   }else stave(g,x,-.24,top+.24,w,i)
  }
  for(const x of [-.977,.977]){
   timber(g,[x,-.21,.06],[x,2.1,.06],.043)
   for(const y of [.34,1.88])bind(g,x,y,.06,.05)
  }
  for(const y of [.263,1.968])timber(g,[-1.056,y,.098],[1.056,y,.098],.044,light)
  if(window){
   for(const y of [1.161,1.81])mesh(g,new T.BoxGeometry(.92,.08,.23),light,0,y,0)
   for(const x of [-.416,.416])timber(g,[x,1.12,0],[x,1.86,0],.053)
  }else{
   for(const x of [-1,1])timber(g,[x*.994,.31,.095],[0,1.922,.095],.052,dark)
   for(const x of [-.482,0,.482])timber(g,[x,-.17,-.094],[x,2.097,-.094],.07)
  }
  batch(g)
  return g
 }
 const leaf=group(null)
 for(let i=0;i<8;i++)stave(leaf,.067+i*.13,.066,1.85+.023*Math.cos(i*92),.128,i)
 for(const y of [.302,1.642]){
  timber(leaf,[-.06,y,.068],[1.042,y,.068],.037)
  bind(leaf,.02,y,0,.097)
  bind(leaf,.983,y,0,.081)
 }
 timber(leaf,[.05,.36,.069],[.975,1.589,.069],.038,light)
 timber(leaf,[.82,1.04,-.137],[.82,1.04,.137],.027,dark)
 for(const d of [-1,1])mesh(leaf,new T.TorusGeometry(.051,.011,5,14),rope,.82,.99,.127*d)
 batch(leaf)
 return {leaf,stockade:panel('stockade'),loophole:panel('loophole')}
}
