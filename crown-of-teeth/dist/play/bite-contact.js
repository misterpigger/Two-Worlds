import {updateHideNormals} from './cervical.js'

// Rounded sections in muzzle / mandible coordinates. The teeth extend
// beyond these surfaces. Compress the hide around the gums but leave
// the teeth free to pierce it. This runs on the animated mesh only.
function press(shell,part,lower){
 const m=part.matrixWorld.clone().invert().multiply(shell.matrixWorld)
 const e=m.elements,I=m.clone().invert().elements
 const attr=shell.geometry.attributes.position,p=attr.array
 let depth=0
 for(let j=0;j<p.length;j+=3){
  const u=p[j],v=p[j+1],w=p[j+2]
  const x=e[0]*u+e[4]*v+e[8]*w+e[12]
  if(x<-.158||x>.158)continue
  const z=e[2]*u+e[6]*v+e[10]*w+e[14]
  if(z<.018||z>.57)continue
  const y=e[1]*u+e[5]*v+e[9]*w+e[13]
  if(y<-.334||y>.064)continue
  // The outside face of the lower jaw bears against the inside flank.
  // Use one projection direction across the patch so neighbours can't
  // be sent to opposite sides of the same bone.
  let d
  if(lower){
   const r=(x/.125)**2+((y+.196)/.102)**2
   if(r>1.22)continue
   const edge=.389+.15*Math.sqrt(Math.max(0,1.08-r))
   d=(edge-z)*Math.min(1,(1.22-r)*4.5)
  }else{
   const r=(x/.142)**2+(Math.max(0,z-.39)/.153)**2
   if(r>1.2)continue
   d=(y+.075+.112*Math.sqrt(Math.max(0,1.13-r)))*Math.min(1,(1.2-r)*5)
  }
  if(d<-.011)continue
  depth=Math.max(depth,d)
  // Smooth the rim and bound the local strain. Larger errors must
  // move the animal or release the hold, not stretch triangles.
  const shift=Math.min(.072,d<.011?(d+.011)**2/.044:d)*(lower?1:-1)
  const k=lower?8:4
  p[j]+=I[k]*shift;p[j+1]+=I[k+1]*shift;p[j+2]+=I[k+2]*shift
 }
 return depth
}
export function fitBite(a,b){
 a.face.updateWorldMatrix(true,true)
 b.shell.updateWorldMatrix(true,false)
 const low=press(b.shell,a.jaw,true)
 const high=press(b.shell,a.muzzle,false)
 const geo=b.shell.geometry
 geo.attributes.position.needsUpdate=true
 updateHideNormals(geo)
 if(b.cuts)for(const fit of b.cuts)fit()
 return {low,high}
}
