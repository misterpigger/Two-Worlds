// Sweep the Blender mantle through a continuous series of chest-to-skull
// frames. Interpolate rotations before applying them to a whole cross
// section so that the wide throat doesn't collapse into a neck hinge.
import {Quaternion,Matrix4} from 'three'
const count=80,root=.26,top=1.60,span=top-root,axis=1.26
export function cervical(base,face,eye,muscle){
 const entries=[],mask=new Uint8Array(base.length/3)
 for(let j=0;j<base.length;j+=3){
  const z=base[j+2]
  if(z<=root||muscle[j/3])continue
  const p=Math.min(1,(z-root)/span)*count,i=Math.min(count-1,Math.floor(p))
  mask[j/3]=1
  entries.push(j,i*9,p-i)
 }
 const coeff=new Float32Array(entries),frames=new Float64Array((count+1)*9)
 const q=new Quaternion(),m=new Matrix4()
 function bend(out,breath,load,gape){
  const S=face.matrix.elements
  // Hermite centre line tangent to the ribs at the first section and to
  // the base of the cranium at the last. Beyond it use the skull rigidly.
  const dy=axis-eye[1],dz=top-eye[2]
  const dx=S[12]+S[4]*dy+S[8]*dz
  const drop=S[13]+S[5]*dy+S[9]*dz-axis
  const shift=S[14]+S[6]*dy+S[10]*dz-top
  for(let i=0,b=0;i<=count;i++,b+=9){
   const t=i/count,f=t*t*(3-2*t),end=span*t*t*(t-1)
   // Spread bending over the muscular base, with greater mobility
   // just behind the skull. Ease the derivatives at both attachments.
   const middle=16*t*t*(1-t)*(1-t)
   const eased=t<.1?t*t*(20-100*t):t>.9?1-(1-t)**2*(20-100*(1-t)):t
   q.identity().slerp(face.quaternion,.72*eased+.28*f-.099*middle)
   const R=m.makeRotationFromQuaternion(q).elements
   const width=1+.014*breath*(1-f)+middle*(.038*load+.024*gape-.076*shift)
   frames[b]=R[0]*width;frames[b+1]=R[1]*width;frames[b+2]=R[2]*width
   frames[b+3]=R[4];frames[b+4]=R[5];frames[b+5]=R[6]
   frames[b+6]=f*dx+end*S[8]
   frames[b+7]=f*drop+end*S[9]+middle*(.038*load-.068*drop)
   frames[b+8]=f*shift+end*(S[10]-1)
  }
  for(let n=0;n<coeff.length;n+=3){
   const j=coeff[n],b=coeff[n+1],w=coeff[n+2],x=base[j],y=base[j+1]-axis,z=base[j+2]
   if(z>=top){
    for(let i=0;i<3;i++)out[j+i]=S[i]*x+S[4+i]*(y+dy)+S[8+i]*(z-eye[2])+S[12+i]
    continue
   }
   for(let i=0;i<3;i++){
    const k=b+i
    out[j+i]=(i===0?0:i===1?axis:z)+(frames[k]*x+frames[k+3]*y+frames[k+6])*(1-w)+(frames[k+9]*x+frames[k+12]*y+frames[k+15])*w
   }
  }
 }
 bend.mask=mask
 return bend
}

// Same area weighting as BufferGeometry.computeVertexNormals. The moving
// animal already has indexed triangles and contiguous position/normal
// buffers. Accumulate directly to avoid per-triangle object operations.
export function updateHideNormals(g){
 const index=g.index.array,p=g.attributes.position.array
 const normal=g.attributes.normal,n=normal.array
 n.fill(0)
 for(let t=0;t<index.length;t+=3){
  const i=index[t]*3,j=index[t+1]*3,k=index[t+2]*3
  const x=p[k]-p[j],y=p[k+1]-p[j+1],z=p[k+2]-p[j+2]
  const u=p[i]-p[j],v=p[i+1]-p[j+1],w=p[i+2]-p[j+2]
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u
  n[i]+=nx;n[i+1]+=ny;n[i+2]+=nz
  n[j]+=nx;n[j+1]+=ny;n[j+2]+=nz
  n[k]+=nx;n[k+1]+=ny;n[k+2]+=nz
 }
 for(let i=0;i<n.length;i+=3){
  const x=n[i],y=n[i+1],z=n[i+2],len=Math.sqrt(x*x+y*y+z*z)
  if(len>0){n[i]=x/len;n[i+1]=y/len;n[i+2]=z/len}
 }
 normal.needsUpdate=true
}
