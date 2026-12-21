import * as T from 'three'
import {watch} from './strand.js'
import {fibrePalm,gathered} from './botany.js'
const {abs,sin,cos,pow,PI}=Math
const v=(...p)=>new T.Vector3(...p)

// Swap shared geometry rather than the parent so an item in the hand,
// in flight or lying in the sand keeps its transform and inventory id.
export function interchangeable(name,make){
 const shared=new T.BufferGeometry()
 watch(name,i=>{
  const g=make(i)
  shared.dispose();shared.copy(g)
  shared.computeBoundingSphere()
 })
 return shared
}

// All four shafts have exactly the same grip and impact points. The end
// grain is inset individually in the ragged break on each broken limb.
function branch(style){
 const pos=[],uv=[],col=[],tri=[]
 const tints=[0xcdb394,0x95623c,0xf6e6c6,0xa7875f]
 const skin=new T.Color(tints[style]),cut=new T.Color(0xfdd695)
 function vertex(q,u,t,tone,b){
  const n=pos.length/3
  pos.push(...q);uv.push(u,t);col.push(tone.r*b,tone.g*b,tone.b*b)
  return n
 }
 function limb(list,side=16){
  // Blend through the branch collars. Preserve the end stations used by contact tests.
  if(side>=16){
   side=21
   const c=new T.CatmullRomCurve3(list.map(([x,y,z])=>v(x,y,z)))
   const points=[]
   for(let j=0;j<list.length-1;j++)for(let k=0;k<4;k++){
    const f=k/4,t=(j+f)/(list.length-1)
    const p=c.getPoint(t)
    const r=(list[j][3]*(1-f)+list[j+1][3]*f)*(1+.035*sin(40*t))
    points.push([p.x,p.y,p.z,r])
   }
   list=points.concat([list.at(-1)])
  }
  const p=list.map(([x,y,z])=>v(x,y,z))
  for(let j=0;j<p.length;j++){
   const point=p[j],r=list[j][3],tip=j===p.length-1
   const axis=p[Math.min(j+1,p.length-1)].clone().sub(p[Math.max(j-1,0)]).normalize()
   const east=axis.clone().cross(v(0,1,0)).normalize()
   const top=east.clone().cross(axis)
   const start=pos.length/3
   for(let i=0;i<=side;i++){
    const a=2*PI*i/side+.083*j*(side===21?.25:1)
    const scale=r*(1+.057*cos(a*3+point.x*5)+.086*sin(a*5+j*.3))
    const q=point.clone().addScaledVector(east,scale*cos(a)).addScaledVector(top,scale*sin(a))
    q.addScaledVector(axis,(tip||!j)?(style===2?.32:.61)*r*(sin(a*4.)+.64*cos(a*7.+.6)):0)
    // Bleaching follows the grain of washed wood. Leave bark in
    // crevices instead of recoloring the entire shaft uniformly.
    const wear=style===2?.48+.44*sin(4*a+point.x*4)+.14*cos(3*a+j*.61):0
    const bark=sin(9*a+point.x*4.8+.41*sin(point.x*16+3*a))+.56*sin(17*a+point.x*7.4)
    const peel=Math.max(0,Math.min(1,(bark+.39*cos(47*point.x)-.52)*1.25))
    const base=skin.clone().lerp(cut,Math.min(.8,.41*peel+Math.max(0,wear)*.36))
    base.multiplyScalar(1-.39* Math.max(0,-bark))
    const n=vertex(q,i/side*.347,1.14*point.x+j*(side===21?.011:.044),base,(.9+.2*sin(a)+.087*sin(j*2.7+a))*(1+1.81*wear))
    if(i&&j)tri.push(n-side-2,n-1,n,n,n-side-1,n-side-2)
   }
   if(!j||tip){
    const center=vertex(point.clone().addScaledVector(axis,(tip?-.3:.3)*r),.5,.5,cut,2.1)
    for(let i=0;i<=side;i++){
     const n=vertex(v().fromArray(pos,3*(start+i)),.5+.034*cos(i*2*PI/side),.5+.034*sin(i*2*PI/side),cut,1.24+.34*cos(i*2*PI/side))
     if(i)tri.push(center,n-1,n)
    }
   }
  }
 }
 const shaft=[[-.433,.046,-.108,.033],[-.356,.054,-.089,.027],[-.231,.054,-.057,.026],[-.105,.054,-.025,.027]]
 if(style===0){
  limb([...shaft,[.032,.049,.015,.038],[.132,.047,.067,.041],[.323,.041,.108,.029],[.52,.053,.135,.021]])
  limb([[.064,.049,.04,.031],[.158,.048,-.008,.026],[.246,.061,-.133,.018],[.37,.054,-.208,.009]],7)
  limb([[.295,.042,.098,.021],[.325,.109,.137,.011]],8)
  limb([[.241,.059,-.127,.012],[.275,.076,-.182,.007],[.278,.086,-.229,.002]],6)
  limb([[.379,.049,.119,.018],[.406,.066,.132,.011],[.435,.068,.168,.006]],7)
 }else if(style===1){
  limb([...shaft,[.07,.062,.025,.036],[.26,.084,.093,.047],[.344,.079,.102,.069],[.394,.082,.128,.081],[.473,.069,.147,.061],[.52,.053,.135,.046]])
  for(let i=0;i<4;i++)limb([[.389,.074,.12,.038],[.404+sin(i)*.07,.085+sin(i*2)*.07,.137+cos(i*2)*.085,.024],[.441+sin(i)*.066,.093+sin(i*2)*.084,.132+cos(i*2)*.129,.008]],7)
 }else if(style===2){
  limb([...shaft,[.03,.049,.069,.034],[.141,.053,.117,.045],[.249,.055,.098,.047],[.305,.06,.04,.042],[.386,.053,.063,.029],[.52,.053,.135,.015]])
  limb([[.136,.045,.112,.033],[.286,.04,.202,.019],[.332,.042,.218,.007]],7)
  limb([[-.348,.056,-.092,.022],[-.388,.067,-.15,.011]],6)
 }else{
  limb([...shaft,[.043,.05,.024,.044],[.108,.043,.045,.034],[.207,.059,.03,.046],[.321,.041,.073,.03],[.395,.065,.102,.052],[.52,.053,.135,.036]])
  for(let j=0;j<3;j++){
   const x=.044+j*.174,d=(j%2?1:-1)
   limb([[x,.055,.25*x,.029],[x+.016,.074,.25*x+d*.04,.028],[x+.036,.085,.25*x+d*.072,.012]],7)
  }
 }
 const g=new T.BufferGeometry()
 for(const [k,a,n] of [['position',pos,3],['uv',uv,2],['color',col,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
 g.setIndex(tri);g.computeVertexNormals()
 return g
}

function stone(style){
 const g=new T.IcosahedronGeometry(1,[6,10,7,8][style])
 const p=g.attributes.position,col=[]
 const [a,b,c]=[[.095,.071,.074],[.099,.059,.069],[.103,.042,.078],[.09,.076,.083]][style]
 const tint=new T.Color([0x96a6a7,0x656773,0x94a4b7,0xdac6b1][style])
 const t=s=>Math.sign(s)*pow(abs(s),[.97,.78,.71,.86][style])
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=1+.088*sin(5*x+3*y)*cos(3*z+x)+.043*sin(8*z+3*y)
  const w=style===1?.79-.305*x:1
  const lip=style===2?Math.round(y*3)*.033:0
  p.setXYZ(i,t(x)*a*d,.056+(t(y)+lip)*b*w,t(z)*c*d*w)
  const vein=y*6+x*2.1+z*.87+.28*cos(z*4.12+x)
  const crossing=style===3?Math.exp(-((vein+.3)**2)*6):0
  const quartz=Math.exp(-((vein+.28*sin(x*11)-1.44)**2)*14)
  const value=(.85+.22*y+.069*cos(vein*8)+.054*sin(x*32+z*13))*(1+crossing*1.6+.7*quartz)
  col.push(tint.r*value,tint.g*value,tint.b*value)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 if(style!==1||g.attributes.position.count>1000){
  const n=g.attributes.normal
  for(let i=0;i<n.count;i++){
   const q=v(p.getX(i)/a**2,(p.getY(i)-.056)/b**2,p.getZ(i)/c**2).normalize()
   q.lerp(v().fromBufferAttribute(n,i),style===0?.22:.4).normalize()
   n.setXYZ(i,q.x,q.y,q.z)
  }
 }
 return g
}
export function forage(wood,stoneMat,shore){
 const woodMat=wood.clone(),rockMat=stoneMat.clone()
 woodMat.vertexColors=rockMat.vertexColors=true
 woodMat.color.setHex(0xffffff);woodMat.side=T.DoubleSide
 const original=shore.clone().scale(1.51,1.24,1.37).translate(0,-.022,0)
 const colors=new Float32Array(original.attributes.position.count*3).fill(1)
 if(!original.attributes.color)original.setAttribute('color',new T.BufferAttribute(colors,3))
 watch('stone',i=>{rockMat.roughness=[stoneMat.roughness,.29,.82,.72][i]})
 return {
  woodMat,rockMat,branch:interchangeable('stick',branch),
  // Variant A follows habitat. Explicit B, C and D still override all wood.
  flotsam:interchangeable('stick',i=>branch(i||2)),stone:interchangeable('stone',i=>i?stone(i):original),
  fibre:interchangeable('fibre',fibrePalm),
  berries:interchangeable('fruit',i=>gathered(false,i)),
  seeds:interchangeable('seed',i=>gathered(true,i))
 }
}
