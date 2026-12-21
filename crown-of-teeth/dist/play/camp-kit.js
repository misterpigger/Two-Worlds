import {stockMap} from './rift.js'
import {seat} from './hearth.js'
// Fixed order and little endian packing shared with art/camp.py.
// A single fetch contains every camp shape, including a baked BVH occlusion
// term in the linear vertex tint. The library shares GPU buffers with ghosts.
import * as T from 'three'
const records=['fire','foundation','wattle','doorway','palmroof']
const pack=await fetch(new URL('./camp-forms.bin',import.meta.url)).then(r=>{
 if(!r.ok)throw Error('Camp geometry HTTP '+r.status)
 return r.arrayBuffer()
})
export function campKit({rock,wood,leaves}){
 const data=new DataView(pack)
 let pos=0
 const byte=()=>data.getUint8(pos++)
 const word=()=>data.getUint16((pos+=2)-2,true)
 const signed=()=>data.getInt16((pos+=2)-2,true)
 const materials=[rock,wood,leaves,leaves,null,rock].map((base,id)=>{
  const o=new T.MeshStandardMaterial({roughness:id===4?1:.91,vertexColors:true,
   map:base?.map||null,side:id===3?T.DoubleSide:T.FrontSide})
  if(id===1||id===2||id===3){
   o.map=stockMap(id===1?'bark_d':id===2?'timber_d':'thatch_d')
   o.normalMap=stockMap(id===1?'bark_n':id===2?'timber_n':'thatch_n')
   o.normalScale.set(.49,.49)
  }
  if(id===0&&rock.normalMap){
   o.normalMap=rock.normalMap
   o.normalScale.set(.51,.51)
  }
  if(id===4)o.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
    '#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*1.35;')
  }
  // Existing island macro colour maps supply local variation, while each
  // billet, fibre or stone retains its own hue and contact shading.
  else if(o.map)o.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',
    'diffuseColor.rgb *= clamp(vec3(0.52)+texture2D(map,vMapUv).rgb*2.15,vec3(.55),vec3(1.46));')
  }
  return o
 })
 const result={}
 function read(key){
  const root=new T.Group()
  root.name=key
  for(let m=byte();m;m--){
   const id=byte(),n=word(),vertices=word()*3
   const xyz=new Float32Array(3*n),uv=new Float32Array(2*n),normal=new Int8Array(3*n)
   const rgb=new Uint8Array(3*n),indices=new Uint16Array(vertices)
   for(let i=0;i<n;i++){
    for(let k=0;k<3;k++)xyz[i*3+k]=signed()/8000
    for(let k=0;k<3;k++)normal[i*3+k]=data.getInt8(pos++)
    for(let k=0;k<3;k++)rgb[i*3+k]=Math.round(byte()**2/255)
    for(let k=0;k<2;k++)uv[i*2+k]=signed()/1024
   }
   for(let j=0;j<vertices;j++)indices[j]=word()
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.BufferAttribute(xyz,3))
   geo.setAttribute('normal',new T.BufferAttribute(normal,3,true))
   geo.setAttribute('color',new T.BufferAttribute(rgb,3,true))
   geo.setAttribute('uv',new T.BufferAttribute(uv,2))
   geo.setIndex(new T.BufferAttribute(indices,1))
   if(key==='fire'&&id===0)seat(geo)
   geo.computeBoundingSphere()
   const node=new T.Mesh(geo,materials[id]);node.castShadow=node.receiveShadow=true
   if(key==="fire")node.userData.fireID=id
   root.add(node)
  }
  return root
 }
 for(const key of records)result[key]=read(key)
 if(pos<data.byteLength)for(const key of records.slice(1)){
  const lod=new T.LOD()
  lod.name=key
  lod.addLevel(result[key],0)
  lod.addLevel(read(key+' LOD'),18,.16)
  result[key]=lod
 }
 if(pos!==data.byteLength)throw Error('Camp asset format mismatch')
 return result
}
