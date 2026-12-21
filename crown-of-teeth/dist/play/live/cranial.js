import * as T from 'three'
import {v,mesh,cl} from '../island.js'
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
 const {family,mark,color}=def,horned=family==='horned',big=family==='sauropod',hunter=family==='hunter'
 const base=tint(mark==='pipe'?0x6a5638:color),dark=tint(0x221c16),sand=tint(0xb49462),list=[],iris=[],lids=[],closed=[]
 const pipe=mark==='pipe',magnitude=pipe?.92:mark==='jaw'?.93:1
 const ox=mark==='pipe'?.132:horned?.203:family==='duckbill'?.156:big?.156:hunter||family==='runner'?.154:.186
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
    const x=ox+.005+.004*sin(10*u)-.051*u*u+.013*u*sp
    const y=cy+r*sp*(.69+.34*u)-.003*cp
    const z=r*cp*(1.1+.18*u)
    const ease=(1-u)**2
    const edge=cy-.003*cp-.002*(1-cp*cp)
    const c=dark.clone().lerp(base.clone().multiplyScalar(1.43),cl(1.86*u)).lerp(sand,.27*cl(sp)*sin(u*PI))
    c.multiplyScalar(.91+.16*cos(14*u+sp)+.14*sin(13*a))
    return [side*(x+.006*ease+shut*ease*.009*(1-cp*cp)),y+shut*ease*(edge-y),z,c,y*2,z*2]
   })
  }
  lids.push(lid(0));closed.push(lid(1))
  iris.push(surface(10,32,(r,a)=>{
   const c=tint(r<(mark==='pipe'?.47:.41)?0x070603:r<.73?(mark==='jaw'?0xb77633:hunter?0xc27a29:pipe?0x795125:0x9d6529):0x291e16)
   c.multiplyScalar((1+.27*sin(21*a)+.31*cos(a*9))*(1-.48*sin(a)))
   const shine=cl(1-5*Math.hypot(r*cos(a)-.32,r*sin(a)-.29))
   c.lerp(tint(0xb8d7e9),shine)
   return [side*(ox+.014-r*r*.011),cy+r*magnitude*.018*sin(a),r*magnitude*.023*cos(a),c]
  }))
  const [x,y,z]=mark==='pipe'?[.084,-.132,.288]:horned?[.117,-.137,.267]:big?[.122,-.138,.307]:family==='duckbill'?[.086,-.091,.264]:hunter||family==='runner'?[mark==='jaw'?.099:.079,mark==='jaw'?-.064:-.039,.369]:[.129,-.018,.248]
  list.push(surface(5,20,(u,a)=>{
   if(pipe){
    const dy=.0128*sin(a)*u,dz=.026*cos(a)*u
    const c=tint(0x14100b).lerp(base,cl((u-.56)*2.5))
    const rise=.007*sin(Math.PI*u)**2
    return [side*(.08+rise+.12*dz-.012*u**5),y+dy-.47*dz,z+dz,c,dy,dz]
   }
   const dy=.013*sin(a)*u,dz=.029*cos(a)*u
   const c=tint(0x140f0b).lerp(base,cl((u-.56)*2.8))
   return [side*(x+.003*sin(PI*u)-.022*u**4),y+dy+.16*dz,z+dz,c,dy,dz]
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
  list.push(surface(segments,12,(u,t)=>{
   const p=arc.getPoint(u),dir=arc.getTangent(u)
   const lateral=v(1,0,0).cross(dir).normalize(),up=dir.clone().cross(lateral)
   const size=r*(.014+pow(1-u,.92))*(1+.037*sin(76*u+sin(t*3))*(1-u)+.022*cos(t*5))
   p.addScaledVector(lateral,size*cos(t)).addScaledVector(up,size*sin(t))
   const ink=base.clone().lerp(shade,cl((u-.14)*2)).lerp(dark,cl((u-.61)*2.45))
   ink.multiplyScalar(.78+.15*sin(76*u+t*.7)+.08*cos(t*8))
   return [p.x,p.y,p.z,ink,t*r*3.1,u*.071]
  }))
 }
 if(horned){
  // Scalloped parietal and squamosal shield. Concave face grades into
  // an irregular thickened perimeter and a convex rear surface.
  const w=mark==='star'?.388:.439
  for(const back of [false,true]){
   list.push(surface(14,64,(u,t)=>{
    const a=sin(t),b=cos(t),lobe=cos(16*t+.4*sin(5*t))
    const r=u*(1+.029*lobe*u**3+.014*sin(5*t))
    const x=w*r*a*(1+.14*b),y=.17+.398*r*b
    const z=-.159-.36*(y-.11)+.081*a*a*r+.036*u**4+(back?-1:1)*(.066*(1-u**4)+.011*lobe*u*(1-u))-.011*cos(10*t)*r
    const c=base.clone().lerp(dark,.8*u).lerp(tint(0xa7552d),.94*cl(1-abs(u-.71)*7)*cl(.46+cos(12*t+.22*sin(t*11))))
    c.lerp(sand,.41*u**9).multiplyScalar(.75+.21*cos(t*12+1.7*u)+.15*sin(t*33+u*5))
    return [x,y,z,c,x*1.92,y*1.92]
   }))
  }
  for(let i=-5;i<=5;i++){
   const a=i*PI/8,b=cos(a),x=w*.942*sin(a)*(1+.14*b),y=.17+.386*b,z=-.159-.36*(y-.11)+.081*sin(a)**2+.026
   const len=mark==='star'&&abs(i)<4?.31:.047+.012*cos(i*3)
   sheath(v(x,y,z),v(x+len*.6*sin(a),y+len*.65*b,z-.017),v(x+len*sin(a),y+b*len,z-.71*len),.029,sand,5)
  }
  if(mark==='trident')for(const s of [-1,1])sheath(v(s*.116,.084,-.028),v(s*.21,.206,.242),v(s*.213,.208,.586),.078,tint(0xc8ad7f),26)
  if(mark!=='shield')sheath(v(0,-.142,.262),v(0,-.019,.308),v(0,mark==='star'?.361:.073,.316),.082,tint(0xb2946b))
 }
 mesh(muzzle,mergeGeometries(list),skin)
 for(const g of [...list,...iris,...lids,...closed])g.dispose()
 return eyes
}
