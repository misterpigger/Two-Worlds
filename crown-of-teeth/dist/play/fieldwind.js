// The coast's rain and fire blow toward positive X (west on the compass).
// Shallow shifts on higher ground account for the shelter of the passes.
export function breeze(pos,age){
 const a=-.21+.18*Math.sin(age*1.63)+.25*Math.sin((pos.z-pos.x*.3)*.075)*Math.min(1,Math.max(0,(-pos.x-35)/105))
 return {x:Math.cos(a),z:Math.sin(a)}
}
export function scent(w,pos,q,d,rain){
 if(!w||d<.01||d>18)return 0
 const c=((q.x-pos.x)*w.x+(q.z-pos.z)*w.z)/d
 // Positive when the player is blowing straight into the animal's nose.
 if(Math.abs(c)<=.52)return 0
 return Math.sign(c)*Math.max(0,(Math.abs(c)-.52)/.48)*(rain?.32:1)
}
export function direction(yaw){
 return ['N','NE','E','SE','S','SW','W','NW'][(Math.round(-yaw*4/Math.PI)+8)%8]
}
