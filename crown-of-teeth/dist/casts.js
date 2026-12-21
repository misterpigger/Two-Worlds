import {v,cl} from './island.js'

// Bloodmoor's grip remains live during the wind-up. The other throwing
// forms change the hand's arc around the shoulder, not just launch speed.
export function arc(shoulder,forward,sign,k,style){
 const side=v(-forward.z,0,forward.x),q=cl(k),u=q*q*(3-2*q)
 const swing=Math.sin(u*Math.PI)
 const [ahead,across,up]=[
  [.142+.412*u,.17-.13*u,.247*(1-.69*u)+.079*swing],
  [.03+.46*u,.2-.15*u,.39+.134*swing-.137*u],
  [-.17+.68*u,.42+.14*swing-.39*u,.039-.089*u],
  [-.22+.74*u,.18-.1*u,-.46-.11*swing+.46*u]
 ][style]
 const offset=forward.clone().multiplyScalar(ahead).addScaledVector(side,sign*across)
 offset.y=up
 return offset.clampLength(0,.616).add(shoulder)
}
export function ballistics(forward,pitch,style,motion,speed){
 // The overarm aims at the player's sightline; height gained/lost for
 // alternate arm motions is paid for in horizontal range.
 const angle=Math.max(-1.35,Math.min(1.48,pitch+[.115,.42,.045,.235][style]))
 const aim=forward.clone().multiplyScalar(Math.cos(angle))
 aim.y=Math.sin(angle)
 const dir=motion.lengthSq()>.25?motion.clone().normalize().lerp(aim,.88):aim
 return dir.normalize().multiplyScalar(speed)
}
