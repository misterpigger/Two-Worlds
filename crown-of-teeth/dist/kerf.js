import * as T from 'three'
// Insert local rings in the original taper. Each row follows the same bent
// centreline as the adjacent live bark, even across a cylindrical UV seam.
export function openCut(log,cut){
 const src=cut.original, {radialSegments:n,heightSegments:m}=src.parameters
 const {position:p,uv}=src.attributes,vertices=[],coords=[],outer=[],inner=[]
 const {level,depth:front,back,style,x,z}=cut
 const rise=[.108,.178,.059,.137][style]*(.24+front),fall=[.038,.112,.055,.086][style]*(.29+front)
 const rows=Array.from({length:m+1},(_,i)=>p.getY(i*(n+1)))
 const heights=[level+rise+.005,level+rise,level+.003,level-.003,level-fall,level-fall-.005]
 if(back>0)heights.push(level+.081+.042*back,level+.076+.042*back,level+.071,level+.06-.025*back,level+.055-.025*back)
 for(const mark of cut.marks||[])heights.push(mark.level-.049,mark.level-.023,mark.level,mark.level+.024,mark.level+.049)
 for(const h of rows)if(heights.every(y=>Math.abs(h-y)>.004))heights.push(h)
 heights.sort((a,b)=>b-a)
 const stride=n*4+1,cl=u=>Math.max(0,Math.min(1,u))
 const relief=[]
 let k=0
 for(const y of heights){
  while(k<m-1&&rows[k+1]>y)k++
  const t=cl((rows[k]-y)/(rows[k]-rows[k+1]))
  const cx=.42*((y+.057)/5.6)**2,cz=.091*Math.sin((y+.057)*1.23)
  for(let i=0;i<stride;i++){
   const j=k*(n+1)+Math.min(n-1,Math.floor(i/4)),w=i===4*n?1:i%4/4
   const interp=f=>{
    const a=f(j)*(1-w)+f(j+1)*w,b=f(j+n+1)*(1-w)+f(j+n+2)*w
    return a+(b-a)*t
   }
   let u=interp(j=>p.getX(j)),v=interp(j=>p.getZ(j))
   const radius=Math.hypot(u-cx,v-cz)
   const cosine=((u-cx)*x+(v-cz)*z)/Math.max(.001,radius)
   const ridges=.005*Math.sin(i*12*Math.PI/n)+.002*Math.sin(i*4*Math.PI/n)
   const h=(y-level)*(1+.12*Math.sin(i*3.14159265*6/n))
   const a=cl(1-(h>0?h/rise:-h/fall))
   const b=cl(1-Math.abs(h-.071)/(h>.071?.005+.042*back:.011+.025*back))
   const face=Math.max(0,.222*front*a-radius*(1-cosine)+ridges*a)
   const heel=back?Math.max(0,.136*back*b-radius*(1+cosine)+ridges*b):0
   u-=x*(face-heel);v-=z*(face-heel)
   let chip=0
   for(const mark of cut.marks||[]){
    const lip=1-Math.abs(y-mark.level)/.048
    if(lip<=0)continue
    const loss=Math.max(0,mark.depth*lip-radius+(u-cx)*mark.x+(v-cz)*mark.z)
    u-=loss*mark.x;v-=loss*mark.z;chip+=loss
   }
   vertices.push(u,y+(ridges*1.4+.004*Math.sin(9*i))*Math.min((face+heel)*75,1),v)
   coords.push(interp(j=>uv.getX(j)),interp(j=>uv.getY(j)))
   relief.push(face+heel+chip)
  }
 }
 // Clip the pale sapwood to the depth contour. Coloring a whole quad
 // for one chipped corner produced rectangular marks on the intact bark.
 const rim=new Map(),limit=.002
 function crossing(a,b){
  const key=Math.min(a,b)*65536+Math.max(a,b)
  if(rim.has(key))return rim.get(key)
  const t=(limit-relief[a])/(relief[b]-relief[a])
  const index=relief.length
  for(let k=0;k<3;k++)vertices.push(vertices[a*3+k]*(1-t)+vertices[b*3+k]*t)
  for(let k=0;k<2;k++)coords.push(coords[a*2+k]*(1-t)+coords[b*2+k]*t)
  relief.push(limit);rim.set(key,index)
  return index
 }
 function triangle(a,b,c){
  const A=relief[a]>limit,B=relief[b]>limit,C=relief[c]>limit
  if(A===B&&B===C){(A?inner:outer).push(a,b,c);return}
  if(A===B)[a,b,c]=[c,a,b]
  else if(A===C)[a,b,c]=[b,c,a]
  const u=crossing(a,b),v=crossing(a,c),wood=relief[a]>limit
  ;(wood?inner:outer).push(a,u,v)
  ;(wood?outer:inner).push(u,b,c,u,c,v)
 }
 for(let r=1;r<heights.length;r++)for(let j=1;j<stride;j++){
  const i=r*stride+j,a=i-stride-1,b=i-1,c=i,d=a+1
  triangle(a,b,d);triangle(b,c,d)
 }
 const geo=new T.BufferGeometry()
 // Keep end caps for high views over the grove without generating cuts in them.
 const start=(n+1)*(m+1)
 const cap=src.index.array.slice(6*n*m)
 const shift=vertices.length/3-start
 for(let i=start;i<p.count;i++){
  vertices.push(p.getX(i),p.getY(i),p.getZ(i));coords.push(uv.getX(i),uv.getY(i))
 }
 outer.push(...Array.from(cap,i=>i+shift))
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 geo.setIndex(outer.concat(inner));geo.computeVertexNormals()
 geo.addGroup(0,outer.length,0);geo.addGroup(outer.length,inner.length,1)
 const tones=new Float32Array(vertices.length).fill(1)
 for(let i=0;i<relief.length;i++){
  const shade=.96-.46*Math.min(1,relief[i]*10)+.11*Math.sin(61*(i%stride))+.049*Math.cos(21*i)
  const rimTone=.22+.78*Math.min(1,relief[i]*73)
  tones.set([shade*rimTone,shade*.95*rimTone,shade*.92*rimTone],i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(tones,3))
 if(log.geometry!==src)log.geometry.dispose()
 log.geometry=geo
 log.material=[cut.bark,cut.raw]
}
