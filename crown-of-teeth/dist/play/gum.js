import {Matrix3,Vector3} from 'three'
import {drawPower} from './lore.js'
// Deliver strong darts gradually so an animal can still cover ground
// before dropping. Reserve one entry per affected target, not per shot.
export function sedative(S,notice){
 const live=new Map(),normal=new Vector3(),basis=new Matrix3()
 function sleep(a){
  live.delete(a)
  a.drowsy=1;a.sleep=55;a.bite=a.time=a.alert=0
  notice(a.def.ref+' is asleep · approach with '+(a.pred?'roast':'fruit'),4)
 }
 function dart(a,contact,force){
  const skin=contact.zone,plate=skin==='armour'
  const bare=skin==='flank'||typeof skin==='object'
  const entry=plate?.19:!S.lore?1:bare?1.13:skin==='tail'?.74:1
  // A grazing point deposits less gum. Use the actual deformed
  // triangle, not the animal's heading, for a quartering target.
  let incidence=1
  if(S.lore&&contact.face?.normal&&contact.object&&contact.dir){
   basis.getNormalMatrix(contact.object.matrixWorld)
   normal.copy(contact.face.normal).applyNormalMatrix(basis)
   incidence=.31+.69*Math.min(1,Math.abs(normal.dot(contact.dir))/.61)
  }
  const dose=incidence*(.46+.85*force)*drawPower(S,a,contact,force,true)*entry/((a.big?2.36:a.guard?1.54:1)*a.scale)
  if(!S.lore||a.sleep){
   a.drowsy=(a.drowsy||0)+dose
   if(a.drowsy>=1)sleep(a)
   else notice(a.def.ref+' is slowing')
   return
  }
  const span=1.35+.46*Math.min(2,a.scale)
  const left=(live.get(a)?.left||0)+dose
  live.set(a,{left,rate:left/span})
  const name=a.def.ref+' · '
  notice(name+(plate?'Glanced off armour · aim below the plates':incidence<.63?'Glancing shot · wait for a broadside':left+(a.drowsy||0)>=1+span*.016?'Strong dose · give it room':'Weak dose · aim a second dart at the flank'))
 }
 function tick(dt){
  for(const [a,d] of live){
   if(a.hp<=0||!a.root.visible||a.sleep){live.delete(a);continue}
   const part=Math.min(d.left,d.rate*dt)
   d.left-=part
   a.drowsy=(a.drowsy||0)+part
   if(a.drowsy>=1)sleep(a)
   else if(d.left<=0)live.delete(a)
  }
 }
 return {dart,tick}
}
