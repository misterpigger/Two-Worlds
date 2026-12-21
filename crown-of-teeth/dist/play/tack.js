import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {v,mat,group,mesh,beam} from './island.js'

// Slice the actual indexed hide, once per fitted piece. A belt follows the
// outer intersections, so it accommodates a deep chest or a narrow waist.
export function section(a,z){
 const g=a.body.children[0].geometry,p=g.attributes.position,I=g.index.array
 let high=-Infinity,low=Infinity
 const lines=[]
 for(let i=0;i<I.length;i+=3){
  let x,y
  for(let k=0;k<3;k++){
   const j=I[i+k],l=I[i+(k+1)%3],h=p.getZ(j),w=p.getZ(l)
   if((h<z)===(w<z))continue
   const t=(z-h)/(w-h),X=p.getX(j)*(1-t)+p.getX(l)*t,Y=p.getY(j)*(1-t)+p.getY(l)*t
   high=Math.max(Y,high);low=Math.min(Y,low)
   if(x===undefined){x=X;y=Y}
   else lines.push([x,y,X-x,Y-y])
  }
 }
 if(!lines.length){high=a.big?3.2:1.55;low=high-.85}
 const center=(high+low)*.5
 function at(angle,lift=0){
  const u=Math.sin(angle),w=Math.cos(angle)
  let r=.001
  for(const [x,y,dx,dy] of lines){
   const t=(x*w-(y-center)*u)/(dy*u-dx*w)
   if(t>=0&&t<=1)r=Math.max(r,(x+t*dx)*u+(y-center+t*dy)*w)
  }
  return v((r+lift)*u,center+(r+lift)*w,z)
 }
 return {high,at}
}
export function batch(g){
 const mats=new Map()
 for(const o of [...g.children]){
  if(!o.isMesh)continue
  if(!mats.has(o.material))mats.set(o.material,[])
  o.updateMatrix()
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  geo.applyMatrix4(o.matrix)
  mats.get(o.material).push(geo)
  g.remove(o)
 }
 for(const [material,parts] of mats){
  mesh(g,mergeGeometries(parts),material)
  parts.forEach(o=>o.dispose())
 }
}
export function line(g,m,ps,r,closed=false){
 const path=new T.CatmullRomCurve3(ps,closed)
 return mesh(g,new T.TubeGeometry(path,ps.length*2,r,6,closed),m)
}
import {variant,onVariant} from './choices.js'
let woven
function saddlecloth(){
 if(woven)return woven
 const pixels=new Uint8Array(512*256*4)
 function weave(style){
 for(let y=0;y<256;y++)for(let x=0;x<512;x++){
  const margin=Math.min(x,511-x,y,255-y)
  let base=(margin<5||margin>=14&&margin<18)?[53,34,26]:
   margin<11||margin>22&&margin<25?[201,156,98]:[123,64,39]
  const cx=Math.abs((x%64)-32),cy=Math.abs((y%64)-32),edge=cx+cy
  if(style===1)base=margin<6||margin>11&&margin<17?[166,91,49]:
   Math.abs(edge-28)<3||edge<6?[232,201,146]:edge<28?[67,107,105]:[35,59,61]
  if(style===2)base=margin<9?[77,34,25]:cy>30&&x%9>4?[241,197,122]:cx<2?[78,50,33]:[163+17*Math.sin(x*.027),108,64]
  if(style===3)base=margin<13||margin>18&&margin<21?[155,112,68]:
   (x+2*cy)%27<7?[97,92,77]:[40,41,38]
  const thread=(((x>>1)+(y>>1))%2?(x&1):(y&1))*.18+.79+.095*Math.sin(x*156.17+y*144.9)+.07*Math.sin(x*.29)*Math.cos(y*.4)
  const index=(y*512+x)*4
  for(let n=0;n<3;n++)pixels[index+n]=base[n]*thread
  pixels[index+3]=255
 }
 }
 weave(variant('saddle'))
 const tx=new T.DataTexture(pixels,512,256)
 tx.generateMipmaps=true;tx.minFilter=T.LinearMipmapLinearFilter;tx.magFilter=T.LinearFilter
 tx.colorSpace=T.SRGBColorSpace;tx.needsUpdate=true
 onVariant('saddle',i=>{weave(i);tx.needsUpdate=true})
 return woven=mat(0xe7d2ab,{map:tx,bumpMap:tx,bumpScale:.0012,side:T.DoubleSide})
}
export function fitSaddle(a,m){
 const scale=a.scale,station=a.big?1.12:a.weapon==='spike'?.933:a.guard?-.13:.04
 const hide=leather().clone(),trim=mat(0x492c1b),flax=mat(0xc49f6f),pad=saddlecloth()
 function upholstery(i){
  hide.color.setHex([0xffcb98,0xb89074,0xffdbac,0x72685a][i])
  trim.color.setHex([0x492c1b,0x254344,0x68351f,0x261e1b][i])
  flax.color.setHex([0xc49f6f,0xe6ca8b,0xe6c6a9,0xc1894f][i])
 }
 upholstery(variant('saddle'));onVariant('saddle',upholstery)
 const back=section(a,station)
 // Keep human dimensions independent of the height of the animal.
 const wide=a.big||a.guard||a.scale>1.3,clearance=a.weapon==='spike'?.55:a.weapon==='crush'?.19:wide?.325:.135
 const g=group(a.pack,0,back.high+clearance/scale,station)
 g.position.sub(a.pack.position)
 g.scale.setScalar(1/scale)
 const local=q=>q.sub(a.pack.position).sub(g.position).multiplyScalar(scale)
 const x=wide?.55:.405,y=wide?-.238:-.409
 g.userData.foot=v(x,y,.115)
 // A folded wool pad, with braided edge binding and two complete girths.
 const pt=[],uv=[],ix=[],N=24,M=12
 for(let j=0;j<=M;j++){
  const t=j/M,z=station+(t-.5)*.81/scale
  const slice=section(a,z),rim=[]
  for(let i=0;i<=N;i++){
   const u=i/N,k=j*(N+1)+i
   const theta=(u*2-1)*(wide?1.02:1.29)*(1-.065*Math.cos(t*2*Math.PI))
   const q=local(slice.at(theta,.040/scale))
   pt.push(...q.toArray());uv.push(u,t);rim.push(q)
   if(i&&j)ix.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
  }
  if(j===0||j===M)line(g,trim,rim,.018)
  if(j===2||j===10){
   const loop=Array.from({length:44},(_,n)=>local(slice.at(n*Math.PI/22,.059/scale)))
   line(g,trim,loop,.036,true)
  }
 }
 const cloth=new T.BufferGeometry()
 cloth.setAttribute('position',new T.Float32BufferAttribute(pt,3))
 cloth.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 cloth.setIndex(ix);cloth.computeVertexNormals();mesh(g,cloth,pad)
 for(const i of [0,N])line(g,flax,Array.from({length:M+1},(_,j)=>v().fromArray(pt,(j*(N+1)+i)*3)),.012)
 // A wooden tree transmits weight to a broad contact patch under the rider.
 for(const s of [-1,1]){
  const h=clearance+.065
  mesh(g,new T.BoxGeometry(.185,h,.57),hide,s*.114,-h/2+.009,0)
  line(g,trim,[v(s*.12,-.06,-.255),v(s*.242,-.065,.01),v(s*.15,-.025,.262)],.05)
  // Toe loop and slings. The ankle targets in rapport are solved to these.
  const point=v(s*x,y-.087,.185)
  beam(g,hide,v(.087,0,0).add(point),v(-.087,0,0).add(point),.018)
  for(const r of [-1,1])line(g,hide,[v(s*.143,.047,.145),v(s*(x*.8+.046*r),.058,.175),v(s*(x+.087*r),y-.086,.185)],.015)
  line(g,trim,[v(s*.12,.065,.222),v(s*.16,.28,.342),v(s*.155,.327,.377)],.033)
 }
 mesh(g,new T.SphereGeometry(1,26,14),hide,0,-.013,0).scale.set(.248,.077,.293)
 for(const z of [-.244,.216]){
  const rim=[v(-.212,.063,z),v(-.118,.103,z),v(0,.141,z),v(.118,.103,z),v(.212,.063,z)]
  line(g,hide,rim,.052);line(g,flax,rim.map(q=>q.clone().add(v(0,.047,0))),.009)
 }
 beam(g,hide,v(.235,.325,.378),v(-.235,.325,.378),.023,.023,14)
 for(const s of [-1,1]){
  const plait=[]
  for(let i=0;i<=63;i++){
   const a=i*Math.PI*.3
   plait.push(v(s*(.055+i*.00223),.325+.024*Math.cos(a),.378+.024*Math.sin(a)))
  }
  line(g,flax,plait,.0031)
  const cap=mesh(g,new T.TorusGeometry(.025,.007,7,14),trim,s*.213,.325,.378)
  cap.rotation.y=Math.PI/2
 }
 if(a.def.mark==='pipe'&&!['a','b'].includes(new URLSearchParams(location.search).get('pass')))travelTack(a,g,hide,trim,flax)
 finishSeat(g,hide,trim,flax)
 batch(g)
 return g
}

// A bitless halter rests behind the bill. Its two cheek rings are attached
// to the skull. The leather runs independently to the ends of the hand grip.
function travelTack(a,g,hide,trim,flax){
 const halter=group(a.face)
 const front=[],metal=mat(0xb78b50,{metalness:.5,roughness:.48})
 for(const s of [-1,1]){
  const ring=v(s*.154,-.118,.117)
  line(halter,trim,[v(0,.204,-.052),v(s*.123,.157,-.076),v(s*.164,.041,-.086),v(s*.171,-.07,-.044),ring],.019)
  line(halter,hide,[ring,v(s*.112,-.067,.163),v(s*.064,.051,.198),v(0,.061,.2)],.021)
  line(halter,trim,[ring,v(s*.112,-.21,.12),v(0,-.243,.084)],.014)
  const loop=mesh(halter,new T.TorusGeometry(.049,.009,6,16),metal,...ring.toArray())
  loop.rotation.y=Math.PI/2
  front.push(ring)
 }
 batch(halter)
 // Rolled bedding with rawhide ties, and a pleated flap over each pannier.
 beam(g,hide,v(-.4,.045,-.382),v(.4,.045,-.382),.115,.115,28)
 for(const s of [-1,1]){
  // End grain of a blanket coil. The trail is attached to the buckle edge.
  const roll=[]
  for(let i=0;i<42;i++){
   const a=i/42*15.3,r=.009+i*.00172
   roll.push(v(.404*s,.045+Math.sin(a)*r,-.382+Math.cos(a)*r))
  }
  line(g,trim,roll,.004)
  for(const x of [.218,.341,.402]){
   const ring=mesh(g,new T.TorusGeometry(x>.4?.086:.117,.011,7,26),x>.4?flax:trim,s*x,.045,-.382)
   ring.rotation.y=Math.PI/2
  }
  for(const z of [-.184,.134]){
   const drop=v(s*.565,-.763,z)
   line(g,trim,[v(.257*s,-.067,z),v(s*.481,-.323,z),drop,v(s*.504,-.938,z)],.024)
   const buckle=mesh(g,new T.TorusGeometry(.05,.01,6,12),metal,s*.57,-.731,z)
   buckle.rotation.y=Math.PI/2
  }
  line(g,flax,[v(s*.546,-.694,-.258),v(s*.568,-.77,0),v(s*.546,-.694,.26)],.012)
 }
 const pts=new Float32Array(2*13*2*3),indices=[]
 for(let k=0;k<2;k++)for(let j=0;j<12;j++){
  const i=k*26+j*2
  indices.push(i,i+1,i+2,i+1,i+2,i+3)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(indices);geo.setAttribute('position',new T.BufferAttribute(pts,3))
 const lineMesh=mesh(a.pack,geo,mat(0x392012,{side:T.DoubleSide}))
 lineMesh.frustumCulled=false
 const src=v(),dst=v(),axis=v()
 a.tension=()=>{
  halter.visible=a.pack.visible
  if(!halter.visible)return
  for(let k=0;k<2;k++){
   const s=k*2-1
   src.copy(front[k]).applyQuaternion(a.face.quaternion).add(a.face.position).sub(a.pack.position)
   dst.set(s*.175,.322,.38).multiplyScalar(1/a.scale).add(g.position)
   const tension=Math.min(1,Math.max(0,src.distanceTo(dst)-1.21)+(a.sprint||0)*.44)
   for(let j=0;j<=12;j++){
    const u=j/12,t=4*u*(1-u),b=(26*k+2*j)*3
    axis.lerpVectors(src,dst,u)
    axis.x+=s*.115*t;axis.y-=t*(.274-.176*tension)
    pts[b]=pts[b+3]=axis.x;pts[b+1]=axis.y-.014;pts[b+4]=axis.y+.014
    pts[b+2]=pts[b+5]=axis.z
   }
  }
  geo.attributes.position.needsUpdate=true
  geo.computeVertexNormals()
 }
 a.tension()
}

let tanned
export function leather(){
 if(tanned)return tanned
 const load=key=>{
  const t=new T.TextureLoader().load(new URL('./assets/tex/leather_'+key+'.jpg',import.meta.url).href)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  if(key==='d')t.colorSpace=T.SRGBColorSpace
  return t
 }
 return tanned=mat(0xffcb98,{map:load('d'),normalMap:load('n'),normalScale:new T.Vector2(.65,.65),roughness:.68})
}

// Welt the pad and anchor the girths to both skirts. Reuse a single
// set of materials so stitches and fastenings batch with the seat.
// A hand-shaped, rolled edge saddle pad. The rider's hip anchor and toe
// targets remain at their original coordinates. Shared indexed strips give
// the seat a shallow dish and two load-bearing skirts over the tree.
export function finishSeat(g,hide,trim,cord,bird=false){
 const bone=mat(0xc9a268,{roughness:.62,metalness:.09})
 const width=bird?.247:.259,length=bird?.257:.316
 const seat=(x,z)=>{
  const side=Math.abs(x)
  const l=z/length
  return v(x*(1-.09*l+.07*l*l),.079+.058*l*l+.022*side/width-.093*(side/width)**3-.014*Math.sin(l*2.7),z)
 }
 function patch(material,fn,n,m){
  const pos=[],uv=[],ix=[]
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const k=pos.length/3
   pos.push(...fn(i/n,j/m).toArray());uv.push(i/n,j/m)
   if(i&&j)ix.push(k-n-2,k-1,k,k-n-2,k,k-n-1)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ix);geo.computeVertexNormals()
  mesh(g,geo,material)
 }
 const stitch=(fn,count,k=.0024)=>{
  for(let i=0;i<count;i++)beam(g,cord,fn((i+.07)/count),fn((i+.77)/count),k,k,5)
 }
 const welt=(fn,r,m=trim)=>line(g,m,Array.from({length:13},(_,i)=>fn(i/12)),r)
 hide.side=T.DoubleSide
 patch(hide,(u,t)=>seat(width*(2*u-1),length*(2*t-1)),18,18)
 for(const s of [-1,1]){
  const apron=(t,h)=>{
   const p=seat(s*width,length*(t*2-1))
   p.x+=s*(.047*Math.sin(h*Math.PI*.84)+.004*Math.sin(t*9.7)*h)
   p.y-=h*(.193+.036*Math.cos((t-.5)*Math.PI*2))
   p.z*=1-.14*h*h
   return p
  }
  patch(hide,apron,14,9)
  welt(u=>apron(u,0),.011)
  welt(u=>apron(u,1),.012)
  stitch(u=>apron(u,.89).add(v(s*.005,0,0)),25)
  stitch(u=>seat(s*(width-.017),length*(u*2-1)).add(v(0,.004,0)),27)
  for(const z of [.21,.737]){
   const at=h=>apron(z,h).add(v(s*.014,0,0))
   patch(hide,(u,h)=>apron(z+(u-.5)*.084,h).add(v(s*.012,0,0)),3,10)
   const knot=at(.43)
   knot.x+=s*.005
   const buckle=mesh(g,new T.TorusGeometry(.026,.0055,6,18),bone,...knot.toArray())
   buckle.rotation.y=Math.PI/2;buckle.scale.y=.8
   beam(g,bone,at(.32),at(.56),.004)
   mesh(g,new T.SphereGeometry(.008,8,6),bone,...at(.155).toArray())
   for(const u of [-.04,.04])welt(t=>apron(z+u,t).add(v(s*.011,0,0)),.0038)
  }
  const edge=t=>seat(width*(2*t-1),s*length)
  patch(hide,(u,h)=>edge(u).add(v(0,-.139*h,s*.011*Math.sin(h*Math.PI))),18,6)
  welt(edge,bird?.025:.031,hide)
  stitch(t=>edge(t).add(v(0,.016,s*(bird?.019:.027))),21,.003)
  welt(t=>edge(t).add(v(0,-.135,0)),.009)
 }
}
