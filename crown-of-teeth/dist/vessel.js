import * as T from 'three'
import {interchangeable} from './forage.js'

// The workshop and the objects in the hand share a single indexed
// surface per design. Keep the centre of the grip at the local origin.
const {cos,sin,PI,abs}=Math,turn=PI*2
const point=(...p)=>new T.Vector3(...p)
const flax=0xbe995d,light=0xe6c990,tan=0x9b622f,hide=0x623620,dark=0x351b14
function craft(){
 const pos=[],rgb=[],idx=[]
 function add(q,c,k){
  pos.push(q.x,q.y,q.z);rgb.push(c.r*k,c.g*k,c.b*k)
  return pos.length/3-1
 }
 function lathe(rows,shape,segments=32){
  let j=0
  for(const [r,y,tone] of rows){
   const color=new T.Color(tone)
   for(let i=0;i<segments;i++){
    const a=turn*i/segments
    let q=point(r*cos(a),y,r*sin(a))
    const grain=.934+.087*sin(a*13+.2*j)+.13*cos(a*7-.31*j)+.069*sin(j*9+a)
    // Small departures from a cylinder are continuous around the seam.
    q.x+=r*.028*sin(a*3+9*y);q.z+=r*.024*cos(5*a-14*y)
    q.y+=r*.018*sin(5*a-11*y)
    if(shape)shape(q,a,j)
    const n=add(q,color,grain)
    const next=i===segments-1?n-segments+1:n+1
    if(j)idx.push(n-segments,n,next,next,next-segments,n-segments)
   }
   j++
  }
 }
 function thread(align,r,tone,m=32,loop=false,sides=5){
  const c=new T.Color(tone)
  const path=[]
  for(let i=0;i<=m;i++)path.push(align(i/m))
  const at=i=>path[loop?(i+m)%m:Math.max(0,Math.min(m,i))]
  let axis=point(0,1,0)
  for(let i=0;i<=m;i++){
   const dir=at(i+1).clone().sub(at(i-1)).normalize()
   if(abs(dir.dot(axis))>.96)axis.set(1,0,0)
   const perp=dir.clone().cross(axis).normalize()
   axis=perp.clone().cross(dir)
   for(let k=0;k<sides;k++){
    const a=turn*k/sides
    const q=at(i).clone().addScaledVector(axis,r*cos(a)).addScaledVector(perp,r*sin(a))
    const n=add(q,c,.83+.17*cos(a+i*1.1))
    const j=k===sides-1?n+1-sides:n+1
    if(i)idx.push(n-sides,n,j,j,j-sides,n-sides)
   }
  }
 }
 const ring=(r,y,w,c,squash=1,x=0)=>thread(u=>point(x+r*cos(turn*u),y,r*squash*sin(turn*u)),w,c,28,true)
 const cord=(r,y,w,c,squash=1)=>thread(u=>point(r*cos(turn*u),y+w*.62*sin(turn*u*16),r*squash*sin(turn*u)),w,c,56,true,4)
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(idx);g.computeVertexNormals()
  return g
 }
 return {lathe,thread,ring,cord,finish}
}

function cup(i){
 const {lathe,ring,cord,thread,finish}=craft()
 if(i===0){
  lathe([[0,-.078,hide],[.057,-.078,tan],[.067,-.072,0x81632f],[.069,-.064,0x856a30],[.064,-.048,0x595629],[.063,0,0x79632c],[.067,.064,0x978141],[.069,.071,light],[.059,.071,0xe5b86e],[.057,.059,0xb58443],[.053,-.046,tan],[.049,-.059,hide],[0,-.06,dark]],
   (p,a)=>p.y+=.0014*cos(3*a),48)
  ring(.068,-.066,.0034,flax)
  for(let j=0;j<4;j++)cord(.067,.029+j*.007,.0036,j%2?hide:tan)
  for(let j=0;j<16;j++){
   const a=j*2.399
   thread(t=>point((.064+t*.0008)*cos(a),-.042+t*.068,(.064+t*.0008)*sin(a)),.00078,j%3?0x9f8046:0x56431d,3)
  }
 }else if(i===1){
  lathe([[0,-.078,0x492b18],[.036,-.077,hide],[.046,-.06,tan],[.072,-.037,0x583119],[.089,-.005,hide],[.096,.037,0x60351b],[.095,.055,0x452817],[.09,.063,light],[.084,.062,0xf5dfb9],[.082,.041,0xc8ae8a],[.077,.007,0xaa794c],[.058,-.026,0x955632],[0,-.045,hide]],
   (p,a)=>{p.x*=.88+.021*sin(a*3);p.y+=.003*sin(a*3+.4)})
  ring(.043,-.067,.008,hide,1.13)
  for(let j=0;j<3;j++)cord(.082,.012+.009*j,.0047,j%2?flax:light,1.125)
  for(let j=0;j<18;j++){
   const a=turn*j/18
   thread(t=>point(.886*(.063+.028*sin(PI*t*.46))*cos(a),-.042+.056*t,(.063+.028*sin(PI*t*.46))*sin(a)),.0016,j%3?tan:dark,6)
  }
 }else if(i===2){
  lathe([[0,-.08,dark],[.044,-.08,hide],[.068,-.061,0x985922],[.081,-.027,0xb27b26],[.082,-.006,0xcd8c24],[.067,.022,0xad6d1e],[.057,.039,0xad7029],[.061,.067,0xd18c33],[.058,.072,light],[.053,.069,0xffdb95],[.049,.039,0xbb8538],[.067,-.017,tan],[.059,-.041,tan],[0,-.06,hide]],(p,a)=>{p.x*=.95+.054*sin(a*5);p.z*=1+.04*cos(a*5)})
  ring(.06,.046,.004,hide)
  thread(t=>point(.061+.067*sin(PI*t),.041-.087*t,0),.009,tan,17)
  for(let j=0;j<2;j++)cord(.061,.053+j*.006,.0033,flax)
 }else{
  lathe([[0,-.079,hide],[.046,-.079,0x632f21],[.05,-.069,0x572a19],[.067,-.058,0x9c5137],[.079,-.028,0xba6744],[.078,.016,0xa44a2b],[.071,.029,0x2d1f1b],[.07,.05,0x401916],[.077,.068,0xa94925],[.075,.072,0xeb9969],[.066,.069,0xc66d49],[.063,.052,0xb06148],[.061,.008,0x91503e],[.056,-.037,0x70381c],[0,-.057,0x452319]])
  thread(u=>point(.071*cos(turn*u),.039+.0095*sin(turn*12*u),.071*sin(turn*u)),.0019,light,96,true,4)
  ring(.075,.023,.0021,flax)
  ring(.05,-.073,.0032,hide)
 }
 return finish()
}
function flask(i){
 const {lathe,ring,cord,thread,finish}=craft()
 const gourd=i===1,round=i===3
 const d=gourd?.88:round?.78:i===2?.56:.69
 const hue=[0x8c4c28,0xcf8228,0x4c281e,0x765030][i]
 const rows=gourd?
 [[0,-.208,hide],[.052,-.195,0x89461b],[.087,-.157,hue],[.089,-.106,0xc7822d],[.049,-.053,0x9a5421],[.043,-.021,0xb1701f],[.055,.019,hue],[.029,.066,tan]]:
 [[0,-.21,hide],[.054,-.193,hide],[.091,-.151,hue],[.103,-.082,hue],[.09,-.018,hue],[.079,.012,hue],[.051,.045,tan],[.03,.062,hide]]
 rows.push([.026,.092,tan],[.03,.112,hide],[.027,.12,flax],[.018,.12,tan],[.018,.082,dark],[0,.077,0x120b08])
 lathe(rows,(p,a,k)=>{
  if(k<8){
   p.z*=d
   if(!gourd&&!round){
    const seam=.032*sin(9*a+p.y*19)+.05*cos(6*a-p.y*8)
    p.z*=1+seam;p.y+=.004*sin(4*a)
   }
  }
 })
 for(let j=0;j<4;j++)cord(.028,.075+j*.007,.0038,j===2?flax:dark)
 if(gourd){
  for(let j=0;j<4;j++)ring(.049,-.052+j*.006,.004,j%2?flax:tan,d)
 }else if(round){
  for(let j=0;j<18;j++){
   const t=j/17,y=-.184+.201*t
   const r=.068+.037*sin(PI*t*.95)
   thread(u=>point((r+.002*sin(turn*14*u+j*PI))*cos(turn*u),y,(r+.002*sin(turn*14*u+j*PI))*d*sin(turn*u)),.0052,j%2?flax:tan,42,true,4)
  }
  for(let j=0;j<14;j++){
   const a=turn*j/14
   thread(t=>point((.071+.04*sin(PI*t*.95))*cos(a),-.186+t*.205,(.071+.04*sin(PI*t*.95))*d*sin(a)),.0032,light,12)
  }
 }else{
  const outline=u=>{
   const f=Math.min(6.999,u*7),j=Math.floor(f),p=rows[j],q=rows[j+1]
   return [(1-f+j)*p[0]+(f-j)*q[0],(1-f+j)*p[1]+(f-j)*q[1]]
  }
  for(const sign of [-1,1]){
   thread(t=>{const [r,y]=outline(t);return point(sign*r,y,0)},.0065,dark,21)
   for(let j=1;j<21;j++)thread(u=>{const [r,y]=outline((j+u*.44)/21);return point(sign*(r+.005*cos(u*PI)),y,.015*sin(u*PI))},.0027,flax,5,false,4)
  }
  if(i===2){
   for(const s of [-1,1])thread(t=>{const [r,y]=outline(1-t); return point(s*(r-.006),y,.017*sin(2*t*PI))},.011,0xb38951,20)
   for(let k=0;k<3;k++)ring(.103-.002*k,-.091+.014*k,.006,tan,d)
  }
 }
 thread(t=>point(.019+.081*sin(t*PI),.087-.156*t,-.041*sin(t*PI)),.0047,flax,21)
 return finish()
}

function pack(i){
 const {lathe,thread,ring,cord,finish}=craft()
 if(i===0){
  lathe([[0,0,dark],[.122,.001,hide],[.187,.036,hide],[.197,.122,0x754028],[.168,.203,0x96532d],[.11,.25,hide],[0,.252,hide]],p=>{p.z*=.77})
  lathe([[0,.18,dark],[.167,.192,dark],[.177,.219,tan],[.151,.249,0x9c5e33],[.067,.269,0x894419],[0,.269,hide]],p=>{p.z*=.86;p.x*=1.11})
  for(const s of [-1,1]){
   const x=.097*s
   thread(t=>point(x,.133+.131*sin(turn*t),.141*cos(turn*t)),.012,dark,30,true)
   for(let k=0;k<3;k++)thread(t=>point(x-.016+t*.032,.17+k*.012,.141),.003,flax,4)
  }
  thread(t=>point(.109*cos(t*PI),.261+.072*sin(t*PI),0),.009,hide,14)
 }else if(i===2){
  lathe([[0,.002,hide],[.124,.002,tan],[.183,.232,flax],[.178,.249,tan],[0,.254,tan]])
  for(let j=0;j<16;j++)cord(.128+.0037*j,.014+j*.015,.009,j%3===1?flax:tan)
  for(let j=0;j<16;j++){
   const a=j/16*turn
   thread(t=>point((.135+.056*t)*cos(a),t*.243,(.135+.056*t)*sin(a)),.005,light,4)
  }
  for(let j=0;j<9;j++)ring(.01+j*.018,.256,.01,j%2?flax:tan)
  thread(t=>point(.174*cos(t*PI),.245+.129*sin(t*PI),0),.012,hide,20)
 }else{
  const leaf=i===3
  const side=leaf?0x637029:tan,fold=leaf?0x3f471b:hide
  lathe([[0,.002,dark],[.103,.002,fold],[.168,.05,side],[.176,.126,side],[.149,.199,fold],[.082,.251,side],[.067,.288,fold],[.114,.344,side],[.081,.343,fold],[0,.306,dark]],
   (p,a)=>{const k=p.y/.35;p.multiplyScalar(1+.094*cos(9*a+3*p.y)*k*k);p.z*=.83},36)
  if(leaf)for(let j=0;j<12;j++){
   const a=turn*j/12
   thread(t=>{
    const f=t*5,k=Math.min(4,Math.floor(f)),row=[.104,.167,.176,.149,.081,.067],h=[.004,.05,.126,.199,.251,.288]
    const y=h[k]+(f-k)*(h[k+1]-h[k])
    const r=row[k]+(f-k)*(row[k+1]-row[k]),b=a+.17*t
    const scale=1+.088*cos(9*b+3*y)*(y/.35)**2
    return point(r*cos(b),y,r*.83*sin(b)).multiplyScalar(scale)
   },.005,0xb4a24e,15)
  }
  for(let k=0;k<3;k++)cord(.081,.255+.014*k,.008,flax,.84)
  for(const s of [-1,1])thread(t=>point(s*.094*t,.279-.113*t,.073+.105*sin(t*PI*.65)),.008,flax,14)
 }
 return finish()
}
// Object-space grain stays attached when a drink is lifted or the pouch
// swings with the hand. A shared, filtered tile costs one sampler.
let grain
function lining(){
 if(grain)return grain
 let x=51474
 const pixels=new Uint8Array(256*256)
 for(let i=0;i<pixels.length;i++){
  x=Math.imul(x,1664525)+1013904223>>>0
  pixels[i]=x>>>24
 }
 grain=new T.DataTexture(pixels,256,256,T.RedFormat)
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipMapLinearFilter
 grain.generateMipmaps=true;grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.needsUpdate=true
 return grain
}
function patina(sh){
 sh.uniforms.stain={value:lining()}
 sh.vertexShader='varying vec3 piece;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n piece=position;')
 sh.fragmentShader='varying vec3 piece; uniform sampler2D stain;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
  #include <color_fragment>
  vec2 seedUV=piece.xy+.63*vec2(piece.z,-piece.z);
  float weather=texture2D(stain,seedUV*.154).r;
  float grain=texture2D(stain,seedUV*2.7).r;
  float furrow=texture2D(stain,vec2(seedUV.x*.77,seedUV.y*.14)).r;
  diffuseColor.rgb*=.49+.43*weather+.47*grain+.13*furrow;
  diffuseColor.rgb*=1.-.33*smoothstep(.86,.95,grain);
 `)
}
const shapes=new Map()
function prop(world,name,build){
 if(!shapes.has(name)){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.78})
  material.onBeforeCompile=patina
  shapes.set(name,[interchangeable(name,build),material])
 }
 const o=new T.Mesh(...shapes.get(name))
 o.castShadow=o.receiveShadow=true
 world?.add(o)
 return o
}
export function vessel(world,materials,skin=false){return skin?prop(world,'waterskin',flask):prop(world,'cup',cup)}
export function pouch(world,materials){return prop(world,'pouch',pack)}
