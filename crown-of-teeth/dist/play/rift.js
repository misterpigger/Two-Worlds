// Split along the grain. Corners are pared away by hand, fasteners sit
// on the binding rails. The same photographed rind is shared across huts.
import * as T from 'three'
import {mesh,beam,v} from './island.js'
const grain=new Map()
export function stockMap(name) {
 if(!grain.has(name)){
  const tex=new T.TextureLoader().load(new URL('./assets/tex/'+name+'.jpg',import.meta.url).href)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  if(name.endsWith('_d'))tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  grain.set(name,tex)
 }
 return grain.get(name)
}
const finish=new Map()
export function split(color=0xffdca8){
 if(!finish.has(color))finish.set(color,new T.MeshStandardMaterial({color,map:stockMap('timber_d'),normalMap:stockMap('timber_n'),normalScale:new T.Vector2(.57,.57),roughness:.83}))
 return finish.get(color)
}
export function board(group,m,x,y,z,w,h,d){
 const sizes=[w,h,d],n=sizes.indexOf(Math.max(...sizes)),a=(n+1)%3,b=(n+2)%3
 const seg=[3,3,3];seg[n]=Math.max(3,Math.ceil(sizes[n]*4))
 const g=new T.BoxGeometry(w,h,d,...seg),p=g.attributes.position,uv=g.attributes.uv
 const {sin,cos,abs}=Math,s=x*43+y*119+z*13,r=Math.min(.008,Math.min(w,h,d)*.15)
 for(let j=0;j<p.count;j++){
  const q=[p.getX(j),p.getY(j),p.getZ(j)],sides=[]
  for(let k=0;k<3;k++){
   const t=q[k]/sizes[k]; sides.push(abs(t)>.499)
   if(seg[k]===3&&!sides[k])q[k]=Math.sign(t)*(.5*sizes[k]-r*1.38)
  }
  if(sides.filter(Boolean).length>1)for(let k=0;k<3;k++)if(sides[k])q[k]-=r*Math.sign(q[k])*(.41+.12*Math.sin(q[n]*24+s))
  const at=q[n]
  q[a]+=.47*r*sin(13*at+s)+r*.21*cos(19*at+q[b]*6+s)
  q[b]+=.34*r*cos(9*at+s*1.22)
  if(sides[n])q[n]+=r*.71*sin((q[a]+q[b])*49+s)
  p.setXYZ(j,...q)
  uv.setXY(j,s*.36+(q[a]+q[b])*.85,s*.19+at*.84)
 }
 g.computeVertexNormals()
 return mesh(group,g,m,x,y,z)
}
export function binding(group,m,pts,r=.008){
 const line=new T.CatmullRomCurve3(pts.map(q=>v(...q)))
 return mesh(group,new T.TubeGeometry(line,pts.length*2,r,5,false),m)
}
export function peg(group,m,x,y,z,direction=1,r=.014) {
 beam(group,m,v(x,y,z),v(x,y+r*.24,z+.013*direction),r*1.09,r,8)
}
