import * as T from 'three'
import {mat} from './island.js'
import {onVariant,variant} from './choices.js'

export const protection=S=>S.scute?.57:S.vest?.37:S.weave?.16:0

// Painted on a 1.15 m circumference in the bind pose. Over-and-under
// reeds, dressed grain, punched holes, and individual overlapping plates
// all run continuously around the wearer, including the side seams.
function surface(kind,k){
 const tile=document.createElement('canvas')
 tile.width=1024;tile.height=512
 const c=tile.getContext('2d',{willReadFrequently:true})
 let seed=k*1171+4711
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const stroke=(color,lineWidth,x,y,u,v)=>{
  c.strokeStyle=color;c.lineWidth=lineWidth;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
 }
 const lace=(x,y,u,v,thread)=>{
  stroke('#1f120ed0',5,x+1,y+1,u+1,v+1)
  stroke(thread,3.8,x,y,u,v)
  stroke('#f9dab88a',1,x,y-1,u,v-1)
 }
 if(kind==='weave'){
  const [base,dark,light,trim]=[
   ['#a68048','#584126','#d4b87b','#523220'],
   ['#806f4c','#513d2b','#ddc99f','#543b2c'],
   ['#897c3e','#433e28','#b0af68','#4a4733'],
   ['#c5a372','#68452a','#e9c384','#833e28']
  ][k]
  rect(dark,0,0,1024,512)
  const n=[16,10,20,12][k]
  for(let j=0;j*n<512;j++)for(let i=0;i*n<1024;i++){
   const h=k===1?(j+(i%10<5?i:9-i%10))%4<2:k===2?i%3===0||j%3===0:k===3?j%4!==1:(i+j)%2===0
   c.save();c.translate(i*n,j*n)
   if(!h){c.translate(n,0);c.rotate(Math.PI/2)}
   const grad=c.createLinearGradient(0,0,0,n)
   grad.addColorStop(0,dark);grad.addColorStop(.21,light);grad.addColorStop(.78,base);grad.addColorStop(1,dark)
   c.globalAlpha=.78+.22*random()
   rect(grad,0,0,n,n)
   for(let j=0;j<3;j++)rect('#402b132e',0,n*(.15+.28*j),n,.92)
   c.restore()
  }
  for(const y of k===3?[92,114,135,360,382,404,439,461]:[430,451]){
   rect(trim,0,y,1024,15)
   for(let x=-10;x<1024;x+=18)lace(x,y+1,x+13,y+11,base)
  }
 }else if(kind==='vest'){
  const [light,base,dark,thread]=[
   ['#c09564','#9d7046','#6e492e','#efcd83'],
   ['#a76c47','#814735','#452a1e','#d7a663'],
   ['#75513f','#4c3229','#2b1d1b','#aa8054'],
   ['#9b7955','#755434','#452d1c','#e3b976']
  ][k]
  rect(base,0,0,1024,512)
  for(let i=0;i<3300;i++){
   const x=random()*1024,y=random()*512,r=2+random()**3*80
   const grad=c.createRadialGradient(x,y,.1,x,y,r)
   grad.addColorStop(0,(random()>.5?light:dark)+'45');grad.addColorStop(1,base+'00')
   rect(grad,x-r,y-r,2*r,2*r)
  }
  for(let i=0;i<5800;i++){
   const x=random()*1024,y=random()*512
   stroke(random()>.55?'#ffe9be2a':'#2e190e45',.5,x,y,x+random()*9-4,y-random()*7)
  }
  for(let x of (k===1?[0,210,405,619,814,1024]:k===3?[0,320,512,704,1024]:k===2?[248,776]:[152,414,610,870])){
   const X=y=>x+Math.sin(y*.013)*4+Math.sin(y*.05)*1.3
   const width=k===3?26:16
   for(let y=0;y<512;y++){
    rect(dark,X(y)-width/2,y,width,1)
    rect(light,X(y)+width/2,y,2,1)
   }
   for(let y=0;y<512;y+=k===3?18:11){
    const l=X(y)-width*.75,r=X(y)+width*.75
    if(k===3){
     rect('#2b160a',l-5,y-5,10,10);rect('#2b160a',r-5,y-5,10,10)
     lace(l,y,r,y+17,thread);lace(r,y,l,y+17,thread)
    }else lace(l,y,r,y+4,thread)
   }
  }
  if(k===2){
   for(const sign of [-1,1]){
    stroke(dark,31,512+sign*267,92,512,260)
    stroke(light,20,512+sign*267,92,512,260)
    for(let i=0;i<22;i++)lace(512+sign*i*12,253-i*7.5,512+sign*(i+1)*12,259-i*7.5,thread)
   }
  }
 }else{
  const [hi,mid,lo,thread]=[
    ['#dccda8','#aa906a','#5d432c','#bd9355'],
    ['#b68857','#644534','#332319','#e4ba74'],
    ['#e7d5b6','#b1a385','#624b38','#60362b'],
    ['#8c9294','#3b3f42','#1b1b20','#b98754']
  ][k]
  rect('#37251a',0,0,1024,512)
  const w=[64,40,89,55][k],h=[47,77,64,62][k]
  // Bottom rows first. Each subsequent row casts a narrow shadow
  // on the rounded lower edge of the plates underneath.
  for(let j=12;j>=-2;j--)for(let i=-1;i<30;i++){
   const x=i*w+(j%2&&k!==1?w*.5:0),y=j*h+random()*3
   c.save();c.translate(x,y)
   c.beginPath();c.moveTo(1,0);c.lineTo(w-1,0);c.lineTo(w-2,h)
   if(k===0)c.bezierCurveTo(w-4,h*1.65,4,h*1.65,1,h)
   if(k===1){c.lineTo(w-7,h+12);c.lineTo(7,h+12);c.lineTo(1,h)}
   if(k===2){c.lineTo(w*.83,h+14);c.lineTo(3,h+19)}
   if(k===3){c.lineTo(.5*w,h+26);c.lineTo(2,h)}
   c.closePath()
   const band=c.createLinearGradient(0,10,6,h+7)
   band.addColorStop(0,lo);band.addColorStop(.52,mid);band.addColorStop(1,hi)
   c.shadowColor='#100c08da';c.shadowBlur=6;c.shadowOffsetY=5
   c.fillStyle=band;c.fill();c.shadowBlur=c.shadowOffsetY=0;c.lineWidth=2;c.strokeStyle=lo;c.stroke()
   c.clip();rect(random()>.5?'#fff1c914':'#2216101a',0,0,w,h+28)
   for(let r=1;r<18;r++){
    const u=random()*w
    stroke(r%2?'#fffade26':'#0a090710',1+random()*2,u,6,u+(u-w*.5)*.11,h+12)
   }
   if(k===3){
    c.fillStyle='#14111b67';c.beginPath();c.moveTo(.45*w,4);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(.5*w,h+26);c.fill()
   }
   for(const s of [-1,1]){
    const u=w*(.5+s*.23),v=h*.59
    c.fillStyle=lo;c.beginPath();c.arc(u,v,4,0,Math.PI*2);c.fill()
    lace(u,v,k===1?u:u+s*4,k===1?v+18:v-8,thread)
   }
   c.restore()
  }
 }
 // A dark edge binding follows the hem of all three garments.
 rect('#412819',0,482,1024,30);rect('#866344',0,484,1024,11)
 for(let x=0;x<1024;x+=16)lace(x,490,x+10,490,'#bd965f')
 const color=c.getImageData(0,0,1024,512)
 for(let i=0;i<color.data.length;i+=4){
  const tone=1+.205*(random()-.5)+.07*(random()-.5)
  for(let j=i;j<i+3;j++)color.data[j]*=tone
 }
 c.putImageData(color,0,0)
 const map=new T.CanvasTexture(tile);map.wrapS=T.RepeatWrapping
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return mat(kind==='scute'?0xb3a38e:0xd9c7b1,{map,normalMap:detail(kind),normalScale:new T.Vector2(.25,.25),bumpMap:map,bumpScale:kind==='scute'?.006:.002,roughness:kind==='scute'?(k===3?.28:.59):kind==='vest'?.77:.92,side:T.DoubleSide})
}

// Lay a pair of rawhide retainers over the original shell. Each sample
// inherits the weight field from its supporting triangle, including at the seam.
const skins=new Map()
function detail(kind){
 const key=kind==='weave'?'cloth':'leather'
 if(!skins.has(key)){
  const tex=new T.TextureLoader().load(new URL('./assets/tex/'+key+'_n.jpg',import.meta.url).href)
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(3.2,1.9);tex.anisotropy=4
  skins.set(key,tex)
 }
 return skins.get(key)
}
function retainers(layer,body,kind){
 const {uv,position:p,skinIndex:index,skinWeight:weight}=layer.geometry.attributes
 const pos=[],rgb=[],tex=[],ids=[],strength=[],faces=[]
 const candidates=[]
 for(let i=0;i<p.count;i+=3){
  const u=[uv.getX(i),uv.getX(i+1),uv.getX(i+2)]
  const v=[uv.getY(i),uv.getY(i+1),uv.getY(i+2)]
  if(Math.min(...v)>.29||Math.max(...v)<.05)continue
  const area=(u[1]-u[0])*(v[2]-v[0])-(v[1]-v[0])*(u[2]-u[0])
  if(Math.abs(area)>1e-8)candidates.push({i,u,v,area})
 }
 function sample(a,b,h,t){
  const s=a/(2*Math.PI),v=.147+.047*Math.sin(a-.47)+b
  let best=-1e9,tri
  for(const {i,u,v:y,area} of candidates){
   const dx=s-u[0]-Math.round(s-u[0]),dy=v-y[0]
   const j=(dx*(y[2]-y[0])-dy*(u[2]-u[0]))/area
   const k=((u[1]-u[0])*dy-(y[1]-y[0])*dx)/area
   const w=Math.min(j,k,1-j-k)
   if(w>best){best=w;tri=[i,1-j-k,j,k]}
   if(w>-.0001)break
  }
  if(!tri)return
  const q=new T.Vector3(),bones=new Map(),scale=tri.slice(1).reduce((a,v)=>a+Math.max(0,v),0)
  for(let n=0;n<3;n++){
   const j=tri[0]+n,f=Math.max(0,tri[n+1])/scale
   q.addScaledVector(new T.Vector3().fromBufferAttribute(p,j),f)
   for(let c=0;c<4;c++){
    const bone=index.getComponent(j,c)
    bones.set(bone,(bones.get(bone)||0)+f*weight.getComponent(j,c))
   }
  }
  const top=[...bones].sort((a,b)=>b[1]-a[1]).slice(0,4)
  const total=top.reduce((a,b)=>a+b[1],0)
  for(let i=0;i<4;i++){ids.push(top[i]?.[0]||0);strength.push((top[i]?.[1]||0)/total)}
  q.x-=h*Math.sin(a);q.z+=h*Math.cos(a)
  pos.push(...q);rgb.push(t,t*.64,t*.34);tex.push(s,b*3)
 }
 if(!candidates.length)return
 for(let row=0;row<2;row++){
  for(let i=0;i<=120;i++){
   const a=i/120*2*Math.PI
   for(let j=0;j<=8;j++){
    const b=j/8*2*Math.PI,k=pos.length/3
    const thread=.3+.05*Math.sin(58*a+2*b)
    sample(a,(row-.5)*.032+.019*Math.cos(b),.0055+.005*Math.sin(b),j===1||j===3?thread:.088)
    if(i&&j)faces.push(k-10,k-1,k,k-10,k,k-9)
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,data,n] of [['position',pos,3],['color',rgb,3],['uv',tex,2],['skinWeight',strength,4]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(ids,4));g.setIndex(faces);g.computeVertexNormals()
 const part=new T.SkinnedMesh(g,mat(0xe4c69f,{vertexColors:true,normalMap:detail('vest'),side:T.DoubleSide}))
 part.bind(body.skeleton,body.bindMatrix);part.frustumCulled=false;part.castShadow=part.receiveShadow=true
 layer.add(part)
}

const garments=new WeakMap()
function fitted(body,kind,fitShell){
 const shell=fitShell(body,'shore-layer-'+kind,{
   keep:(i,P,w)=>w(i,['Spine','Spine1','Spine2','LeftShoulder','RightShoulder','Hips'])>.51&&P.getY(i)>.994&&w(i,['Neck','Head'])<.14,
   off:kind==='weave'?.018:kind==='vest'?.022:.032,smooth:7,bodySmooth:2,minK:.91,rim:.005,rimSmooth:3,hemAt:1.027
 })
 // Unwrap faces crossing the front seam. Keep the original skin weights.
 const g=shell.toNonIndexed(),{position:q,uv}=g.attributes
 for(let i=0;i<q.count;i+=3){
  let base
  for(let j=i;j<i+3;j++){
   const x=q.getX(j),y=q.getY(j),z=q.getZ(j)
   let u=.5+Math.atan2(x,.018-z)/(2*Math.PI)
   if(j===i)base=u
   else u-=Math.round(u-base)
   uv.setXY(j,u,(y-1.027)/.606)
  }
 }
 return g
}

// Armament remains gameplay state. A surface option can only refresh
// a layer the player is already wearing.
export function outfit(p,S,fitShell){
 const body=p.model.getObjectByName('MH_Body_A')
 if(!body)return
 let state=garments.get(p)
 if(!state){
  state={};garments.set(p,state)
  for(const key of ['weave','vest','scute'])onVariant(key,()=>{
   if(state.kind===key)outfit(p,S,fitShell)
  })
 }
 const kind=S.scute?'scute':S.vest?'vest':S.weave?'weave':null
 const k=kind?variant(kind):0
 if(state.kind===kind&&state.k===k)return
 if(state.part){
  const part=state.part
  part.material.map.dispose();part.material.dispose()
  if(state.kind!==kind){for(const tie of part.children){tie.geometry.dispose();tie.material.dispose()}part.geometry.dispose();part.removeFromParent();state.part=null}
 }
 state.kind=kind;state.k=k
 if(!kind)return
 const skin=surface(kind,k)
 if(state.part){state.part.material=skin;return}
 const layer=state.part=new T.SkinnedMesh(fitted(body,kind,fitShell),skin)
 layer.bind(body.skeleton,body.bindMatrix)
 layer.name='Shore '+kind;layer.userData.primal=true;layer.castShadow=layer.receiveShadow=true;layer.frustumCulled=false;body.parent.add(layer)
 retainers(layer,body,kind)
}
