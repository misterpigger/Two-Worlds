import {sockets} from "./visage.js"
export {facialPart} from "./visage.js"
import * as T from 'three'
import {v,mesh,cl} from './island.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {sin,cos,PI,abs,pow}=Math
const tint=x=>new T.Color(x)
function surface(rows,n,point){
 const pos=[],uv=[],col=[],ix=[]
 for(let j=0;j<=rows;j++)for(let i=0;i<=n;i++){
  const index=pos.length/3,[x,y,z,c,s,t]=point(j/rows,i*PI*2/n)
  pos.push(x,y,z);col.push(c.r,c.g,c.b);uv.push(s??i/n,t??j/rows)
  if(j&&i)ix.push(index-2-n,index-1,index-1-n,index-1,index,index-1-n)
 }
 const g=new T.BufferGeometry()
 for(const [k,a,w] of [['position',pos,3],['color',col,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,w))
 g.setIndex(ix);g.computeVertexNormals();return g
}
export function details(muzzle,skin,def){
 const revised=sockets(muzzle,def);if(revised)return revised
 const {family,mark,color}=def,horned=family==='horned',big=family==='sauropod',hunter=family==='hunter'
 const base=tint(mark==='pipe'?0x6a5638:color),dark=tint(0x221c16),sand=tint(0xb49462),list=[],iris=[],lids=[],closed=[]
 const pipe=mark==='pipe',magnitude=pipe?.92:mark==='jaw'?.93:1
 // Sample the painted skull in local space at the orbital aperture. The
 // same family can include a narrow jaw, a broad beak or a shielded brow.
 const surfaceX=(y,z,guess)=>{
  const geometry=muzzle.children[0]?.geometry
  if(!geometry?.index)return guess
  const p=geometry.attributes.position.array,ix=geometry.index.array
  let width=0
  for(let i=0;i<ix.length;i+=3){
   const a=3*ix[i],b=3*ix[i+1],c=3*ix[i+2]
   if(p[a]<0 || Math.abs(z-p[a+2])>.125)continue
   const y1=p[b+1]-p[a+1],z1=p[b+2]-p[a+2],y2=p[c+1]-p[a+1],z2=p[c+2]-p[a+2]
   const det=y1*z2-z1*y2
   if(Math.abs(det)<1e-10)continue
   const u=((y-p[a+1])*z2-(z-p[a+2])*y2)/det
   const v=((z-p[a+2])*y1-(y-p[a+1])*z1)/det
   if(u>=0&&v>=0&&u+v<=1)width=Math.max(width,p[a]*(1-u-v)+p[b]*u+p[c]*v)
  }
  return width>.02?width:guess
 }
 const baseline=mark==='pipe'?.132:horned?.203:family==='duckbill'?.156:big?.156:hunter||family==='runner'?.154:.186
 const ox=pipe||mark==='jaw'?baseline:surfaceX(horned?-.029:0,0,baseline)-.001
 // Orbital folds are concentric with the aperture. The outermost ring
 // disappears into the cheek, and the inner rim lies over the cornea.
 for(const side of [-1,1]){
  const cy=horned?-.029:0
  // Keep the cornea fixed, sliding the palpebral margin across its curvature.
  function lid(shut){
   return surface(7,32,(u,a)=>{
    const cp=cos(a),sp=sin(a),r=(.021+.042*u)*magnitude
    if(pipe){
     // The lid rolls over the front of the cornea. Its lower edge sits
     // slightly forward of the cheek. The lid margin has a shallow fold.
     const y=.0151*sp*(1+u*2.9)-.0018*cp
     const z=.0211*cp*(1+u*2.41)
     const ease=(1-u)**2
     const edge=-.0018*cp-.002*sp*sp
     const x=.144+.0026*sin(12*u)-.032*u*u-.005*cp*u
     const c=dark.clone().lerp(tint(0x7d6038),cl(u*3.4)).lerp(tint(0x3e3122),u*u)
     c.multiplyScalar(.82+.22*cos(14*u+sp)+.123*sin(13*a))
     return [side*(x-.004*cp*cp+shut*.007*ease*sp*sp),y+shut*ease*(edge-y),z,c,y*2,z*2]
    }
    const x=ox+.008+.0024*sin(11*u)-.034*u*u+.006*u*sp-.018*cp*u
    const y=cy+r*sp*(.69+.34*u)-.003*cp
    const z=r*cp*(1.1+.18*u)
    const ease=(1-u)**2
    const edge=cy-.003*cp-.002*(1-cp*cp)
    const c=dark.clone().lerp(base.clone().lerp(tint(0x51412e),.7),cl(2.6*u)).lerp(sand,.27*cl(sp)*sin(u*PI))
    c.multiplyScalar(.91+.16*cos(14*u+sp)+.14*sin(13*a))
    return [side*(x+.006*ease+shut*ease*.009*(1-cp*cp)),y+shut*ease*(edge-y),z,c,y*2,z*2]
   })
  }
  lids.push(lid(0));closed.push(lid(1))
  iris.push(surface(14,32,(r,a)=>{
   const c=tint(r<(mark==='pipe'?.47:.41)?0x070603:r<.76?(mark==='jaw'?0xb77633:hunter?0xc27a29:pipe?0x795125:0x9d6529):0x291e16)
   c.multiplyScalar((1+.27*sin(21*a)+.31*cos(a*9))*(1-.48*sin(a)))
   const shine=cl(1-5*Math.hypot(r*cos(a)-.21,r*sin(a)-.36))
   c.lerp(tint(0xb8d7e9),shine)
   return [side*(ox+.014-r*r*.011),cy+r*magnitude*.018*sin(a),r*magnitude*.023*cos(a),c]
  }))
  const [guess,y,z]=mark==='pipe'?[.084,-.132,.288]:horned?[.117,-.137,.267]:big?[.122,-.138,.307]:family==='duckbill'?[.086,-.091,.264]:hunter||family==='runner'?[mark==='jaw'?.099:.079,mark==='jaw'?-.064:-.039,.369]:[.129,-.018,.248]
  const x=pipe||mark==='jaw'?guess:surfaceX(y,z,guess)+.002
  list.push(surface(7,24,(u,a)=>{
   if(pipe){
    const dy=.0128*sin(a)*u,dz=.026*cos(a)*u
    const c=tint(0x14100b).lerp(base,cl((u-.56)*2.5))
    const rise=.005*sin(Math.PI*u)**2
    return [side*(.08+rise+.12*dz-.012*u**5),y+dy-.47*dz,z+dz,c,dy,dz]
   }
   const dy=.013*sin(a)*u,dz=.029*cos(a)*u
   const c=tint(0x140f0b).lerp(base,cl((u-.56)*2.8))
   return [side*(x+.004*sin(PI*u)-.012*u**4),y+dy+.16*dz,z+dz,c,dy,dz]
  }))
 }
 const eyes=mesh(muzzle,mergeGeometries(iris),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.28}))
 const rim=mergeGeometries(lids)
 rim.morphAttributes.position=[mergeGeometries(closed).attributes.position]
 const blink=mesh(muzzle,rim,skin)
 eyes.userData.shut=f=>{blink.morphTargetInfluences[0]=f}
 // A keratin sheath grows along a curved axis. Vary the basal thickness,
 // wear the tip, and use transverse growth rings near the root.
 function sheath(a,b,c,r,shade,segments=16){
  const arc=new T.QuadraticBezierCurve3(a,b,c)
  list.push(surface(segments,segments>12?21:10,(u,t)=>{
   const p=arc.getPoint(u),dir=arc.getTangent(u)
   const lateral=v(1,0,0).cross(dir).normalize(),up=dir.clone().cross(lateral)
   const size=r*(.014+pow(1-u,.92))*(1+.056*sin(94*u+sin(t*3))*(1-u)+.022*cos(t*5))
   p.addScaledVector(lateral,size*cos(t)).addScaledVector(up,size*sin(t))
   const ink=base.clone().lerp(shade,cl((u-.14)*2)).lerp(dark,cl((u-.72)*2.08))
   ink.multiplyScalar(.85+.088*sin(94*u+sin(2*t))+.096*cos(13*t+3*u)+.038*sin(21*t))
   return [p.x,p.y,p.z,ink,t*r*3.1,u*.071]
  }))
 }
 if(horned){
  // Scalloped parietal and squamosal shield. Concave face grades into
  // an irregular thickened perimeter and a convex rear surface.
  const w=mark==='star'?.402:mark==='shield'?.453:.47
  for(const back of [false,true]){
   list.push(surface(25,92,(u,t)=>{
    const a=sin(t),b=cos(t),lobe=cos(16*t+.4*sin(5*t))
    const r=u*(1+.029*lobe*u**3+.014*sin(5*t))
    const x=w*r*a*(1+.095*b),y=.163+.393*r*b
    const z=-.201-.489*(y-.11)+.074*a*a*r+.036*u**4+(back?-1:1)*(.066*(1-u**4)+.011*lobe*u*(1-u))-.011*cos(10*t)*r
    const c=base.clone().lerp(dark,.8*u).lerp(tint(0xa7552d),.94*cl(1-abs(u-.71)*7)*cl(.46+cos(12*t+.22*sin(t*11))))
    const wave=cos(17*t+.4*cos(11*u))*.14+.084*sin(51*t+sin(21*u))
    const crescent=cl((.095-abs(u-.795+.068*cos(9*t+u)+wave*.21))*13)*cl(.6+b)
    c.lerp(tint(0x904426),.61*crescent).lerp(sand,.42*u**9+.18*crescent).multiplyScalar(.75+.21*cos(t*12+1.7*u)+.15*sin(t*33+u*5))
    return [x,y,z,c,x*1.92,y*1.92]
   }))
  }
  for(let i=-5;i<=5;i++){
   const a=i*PI/8,b=cos(a),x=w*.935*sin(a)*(1+.095*b),y=.163+.375*b,z=-.201-.489*(y-.11)+.074*sin(a)**2+.026
   const len=mark==='star'&&abs(i)<4?.31:.047+.012*cos(i*3)
   sheath(v(x,y,z),v(x+len*.6*sin(a),y+len*.65*b,z-.017),v(x+len*sin(a),y+b*len,z-.71*len),.029,sand,5)
  }
  if(mark==='trident')for(const s of [-1,1])sheath(v(s*.139,.083,-.029),v(s*.208,.264,.217),v(s*.216,.265,.573),.086,tint(0xc0ad8e),32)
  if(mark!=='shield')sheath(v(0,-.142,.262),v(0,-.019,.308),v(0,mark==='star'?.361:.073,.316),.082,tint(0xb2946b))
 }
 mesh(muzzle,mergeGeometries(list),skin)
 for(const g of [...list,...iris,...lids,...closed])g.dispose()
 return eyes
}
