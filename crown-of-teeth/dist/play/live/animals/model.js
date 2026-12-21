import * as T from 'three'
const archive=await fetch(new URL('./coast.bin',import.meta.url))
const stream=archive.body.pipeThrough(new DecompressionStream('gzip'))
let data=await new Response(stream).arrayBuffer()
// Only the three changed meshes differ. Overlay their table entries for
// historical playtests without downloading another entire animal library.
const pass=new URLSearchParams(location.search).get('pass')
if(pass==='a'||pass==='b'){
 const file=await fetch(new URL('../../animals/walkeri-'+pass+'.bin',import.meta.url))
 const extra=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const combined=new Uint8Array(data.byteLength+extra.byteLength)
 combined.set(new Uint8Array(data));combined.set(new Uint8Array(extra),data.byteLength);data=combined.buffer
}
const entries=new Map()
const units=[8192,4096,2048,2048,2048,8192,8192,8192,8192]
for(let p=0;p<data.byteLength;){
 const name=new TextDecoder().decode(new Uint8Array(data,p,32)).split('\0')[0]
 const header=new DataView(data,p+32)
 const count=header.getUint32(0,true),size=header.getUint32(4,true)
 p+=40
 entries.set(name,{p,count,size})
 p+=count*18+size*2
}
export function sculpt(name){
 const {p,count,size}=entries.get(name),g=new T.BufferGeometry()
 const view=new DataView(data,p)
 let offset=0
 for(const [key,n] of [['position',3],['uv',2],['color',3],['muscle',1]]){
  const values=new Float32Array(count*n)
  for(let i=0;i<count;i++)for(let j=0;j<n;j++)values[n*i+j]=view.getInt16(i*18+2*(offset+j),true)/units[offset+j]
  g.setAttribute(key,new T.BufferAttribute(values,n));offset+=n
 }
 g.setIndex(new T.BufferAttribute(new Uint16Array(data,p+count*18,size),1))
 g.computeVertexNormals()
 return g
}

// Pigment is evaluated once per mesh, in bind space. Pattern remains
// attached to the skin when the spine or neck bends.
export function pigment(a,mode){
 const {sin,cos}=Math
 const shell=a.body.children.find(o=>o.isMesh&&o.geometry.attributes.color)
 if(!shell)return
 const g=shell.geometry,c=g.attributes.color
 const xyz=g.userData.bind??=g.attributes.position.array.slice()
 const src=g.userData.tint??=c.array.slice()
 const ink=new T.Color(),gold=new T.Color(0xd2a966),dark=new T.Color(0x201c15)
 for(let i=0;i<c.count;i++){
  const n=i*3,y=xyz[n+1]/(a.big?1.8:1),z=xyz[n+2]/(a.big?2.36:1)
  ink.fromArray(src,n)
  if(mode==='Reed'){
   const f=sin(z*15+4*sin(3*y+z)+.64*sin(29*y))+.34*cos(z*24-y*8)
   ink.lerp(dark,Math.min(.78,Math.max(0,(f-.04)*1.6))*Math.min(1,Math.max(0,(y-.72)*2.1)))
   ink.lerp(gold,.17*Math.max(0,-f))
  }else if(mode==='Estuary'){
   const h=Math.min(1,Math.max(0,(y-.68)*1.38))
   const stripe=Math.exp(-(((y-1.08-.12*sin(z*3.4))/.087)**2))
   ink.lerp(new T.Color(.032,.086,.092),.7*h).multiplyScalar(1+.26*sin(15*z+4*y)*h)
   ink.lerp(gold,.87*stripe)
  }
  c.setXYZ(i,ink.r,ink.g,ink.b)
 }
 c.needsUpdate=true
}
