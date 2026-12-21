import {board,binding,peg,split} from './rift.js'
// Split-stave gates hang on rawhide loops. Gate state is stored in the
// doorway record. Open old entrances stay open after migration.
import * as T from 'three'
import {group,mesh,v,beam} from './island.js'

export function joinery(materials,batch){
 const {rope}=materials,wood=split(),light=split(0xffefd7),dark=split(0xb08056)
 const timber=(g,a,b,r,m=wood)=>beam(g,m,v(...a),v(...b),r,r*.94,7)
 function bind(g,x,y,z,r){
  for(let i=-1;i<2;i++){
   const loop=mesh(g,new T.TorusGeometry(r,.008,4,10),rope,x,y+i*.018,z)
   loop.rotation.x=1.57+i*.034
  }
 }
 function stave(g,x,y,h,w,i){
  board(g,[wood,light,dark,wood,light][i%5],x,y+h/2,.006*Math.sin(i*18),w,h,.084)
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
  for(const x of [-.974,.974])for(const y of [.26,1.96]){
   for(const a of [-1,1])for(let i=-1;i<=1;i++)binding(g,rope,[[x+a*.074,y-.071+i*.017,.038],[x+a*.026,y-.021+i*.017,.145],[x-a*.036,y+.026+i*.017,.142],[x-a*.079,y+.075+i*.017,.038]])
  }
  for(const y of [.264,1.968])for(let i=0;i<8;i++)peg(g,dark,(i-3.5)*.254,y,.136,1,.012)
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
 for(const y of [.302,1.642]){
  timber(leaf,[.006,y,-.066],[1.031,y,-.066],.036,dark)
  for(let i=0;i<8;i++)peg(leaf,light,.065+i*.13,y,-.1,-1,.014)
  for(const x of [.112,.929])for(const side of [-1,1])for(let j=-1;j<2;j++)
   binding(leaf,rope,[[x+side*.043+.015*j,y-.071,-.042],[x+side*.022+.015*j,y-.023,-.1],[x-side*.014+.015*j,y+.017,-.103],[x-side*.056+.015*j,y+.082,-.042]])
 }
 // A diagonal compression brace carries load to the lower hinge.
 timber(leaf,[.046,.34,-.065],[.96,1.604,-.065],.04,dark)
 batch(leaf)
 return {leaf,stockade:panel('stockade'),loophole:panel('loophole')}
}
