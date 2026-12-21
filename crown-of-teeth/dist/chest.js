import * as T from 'three'
import {group,mesh,beam,v} from './island.js'

// Split timber case. Grain runs along each plank, across the two
// short ends and up the four posts. The lid pivots on the rear rail.
export function coffer(materials,batch){
 const {wood,rope}=materials,base=group(null),lid=group(null)
 const oak=wood.clone(),bark=wood.clone()
 oak.color.setHex(0xb48552);bark.color.setHex(0x714931)
 const box=(g,m,x,y,z,w,h,d)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
 box(base,bark,0,.033,0,.94,.085,.58)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const h=.116+i*.102
   box(base,i===2?oak:wood,0,h,s*.264,.93,.098,.047)
   box(base,i===1?oak:wood,s*.44,h,0,.048,.098,.49)
  }
  for(const a of [-1,1]){
   box(base,bark,s*.444,.248,a*.272,.079,.52,.079)
   for(let j=0;j<3;j++)box(base,rope,s*.444,.414+j*.019,a*.272,.088,.016,.088)
  }
  for(const x of [-.32,.32])box(base,bark,x,.262,s*.296,.055,.467,.026)
  for(const a of [-1,1])beam(base,rope,v(s*.478,.344,.117*a),v(s*.547,.274,.087*a),.019,.02)
  beam(base,rope,v(s*.547,.274,-.087),v(s*.547,.274,.087),.019,.019)
 }
 for(let i=0;i<6;i++)box(lid,i%2?oak:wood,0,.027,-.004-i*.103,.98,.054,.099)
 for(const x of [-.32,.32]){
  box(lid,bark,x,.067,-.26,.06,.03,.619)
  for(let j=0;j<5;j++)beam(lid,rope,v(x-.027+.013*j,.045,.02),v(x-.027+.013*j,-.084,.033),.009,.009)
 }
 box(lid,bark,0,-.013,-.568,.098,.152,.025)
 beam(base,wood,v(0,.429,-.3),v(0,.429,-.625+.28),.018,.024)
 mesh(lid,new T.TorusGeometry(.034,.009,6,16),rope,0,-.052,-.589)
 batch(base);batch(lid)
 lid.name='hinge';lid.position.set(0,.489,.262);base.add(lid)
 return base
}
