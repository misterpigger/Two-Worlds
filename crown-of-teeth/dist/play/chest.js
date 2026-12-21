import * as T from 'three'
import {group,mesh,beam,v} from './island.js'
import {split,board,binding,peg} from './rift.js'

// A low split chest with rawhide thongs. Keep the latch on the travelling
// part, the pin on the case, and the back rail on the original hinge.
export function coffer(materials,batch){
 const {rope}=materials,base=group(null),lid=group(null)
 const oak=split(0xffe6bf),wood=split(0xdcb588),bark=split(0x9b6946)
 const hide=new T.MeshStandardMaterial({color:0x5a3421,roughness:.77})
 board(base,bark,0,.033,0,.94,.085,.58)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const h=.116+i*.102
   board(base,i%3?oak:wood,0,h,s*.264,.93,.1,.047)
   board(base,i%2?oak:wood,s*.44,h,0,.048,.098,.49)
  }
  for(const a of [-1,1]){
   const x=s*.444,z=a*.272
   board(base,bark,x,.248,z,.079,.52,.079)
   for(const h of [.066,.391])for(let j=0;j<4;j++){
    const y=h+.016*j
    binding(base,rope,[[-1,-1],[-1,1],[1,1],[1,-1],[-1,-1]].map(([i,k])=>[x+i*.044,y+i*.003,z+k*.044]),.008)
   }
  }
  for(const x of [-.32,.32]){
   board(base,bark,x,.262,s*.296,.055,.467,.026)
   for(let j=0;j<4;j++)peg(base,oak,x,.112+j*.103,s*.309,s,.011)
   for(let j=-1;j<2;j++)binding(lid,hide,[[x+.018*j,.075,-.17*s-.26],[x+.018*j,.049,-.3*s-.26],[x+.018*j,-.015,-.316*s-.26],[x+.018*j,-.047,-.304*s-.26]],.008)
  }
  // Carry loop droops between two pegs on either end of the coffer.
  for(const a of [-1,1])beam(base,bark,v(s*.437,.327,.138*a),v(s*.514,.327,.138*a),.019,.022)
  binding(base,rope,[[s*.488,.32,-.138],[s*.531,.224,-.083],[s*.54,.211,0],[s*.531,.224,.083],[s*.488,.32,.138]],.018)
  for(let j=-4;j<=4;j++)beam(base,hide,v(s*.536,.213,j*.015),v(s*.536,.213,j*.015+.014),.022,.023)
 }
 for(let i=0;i<6;i++)board(lid,i%2?oak:wood,0,.027,-.004-i*.103,.98,.054,.1)
 for(const x of [-.32,.32]){
  board(lid,bark,x,.067,-.26,.06,.03,.619)
  for(const z of [-.509,-.013])beam(lid,oak,v(x,.079,z),v(x,.089,z),.012,.011)
 }
 board(lid,hide,0,-.013,-.568,.098,.152,.025)
 beam(base,wood,v(0,.429,-.3),v(0,.429,-.345),.018,.024)
 mesh(lid,new T.TorusGeometry(.034,.009,6,16),rope,0,-.052,-.589)
 batch(base);batch(lid)
 lid.name='hinge';lid.position.set(0,.489,.262);base.add(lid)
 return base
}
