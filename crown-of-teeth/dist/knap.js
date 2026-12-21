import * as T from 'three'
import {variant,onVariant} from './choices.js'
import {mesh,mat} from './island.js'

// Toolsmith exports four families using the same bit and grip anchors.
// A single active BufferGeometry per part keeps every instance (including
// clones in the back sling or already thrown) on the same live selection.
const data=new DataView(await (await fetch(new URL('./toolforms.bin',import.meta.url))).arrayBuffer())
const forms={},ranges={}
const parts={axe:'axe',pick:'pick',spear:'spear',limb:'bow',grip:'bow',arrow:'arrow'}
let cursor=0
for(let style=0;style<4;style++)for(const key of Object.keys(parts)){
 const n=data.getUint32(cursor,true),count=data.getUint32(cursor+4,true)
 cursor+=8
 ;(ranges[key]??=[]).push({n,count,start:cursor})
 cursor+=16*n+2*count
}
function replace(key,style){
 const g=forms[key]
 if(!g)return
 const {n,count,start}=ranges[key][style]||ranges[key][0]
 let offset=start
 const pos=new Float32Array(3*n),norm=new Int8Array(3*n),rgb=new Uint8Array(3*n),uv=new Uint16Array(2*n)
 for(let i=0;i<n;i++,offset+=16){
  for(let k=0;k<3;k++){
   pos[3*i+k]=data.getInt16(offset+k*2,true)/16000
   norm[3*i+k]=data.getInt8(offset+6+k)
   rgb[3*i+k]=data.getUint8(offset+9+k)
  }
  uv[2*i]=data.getUint16(offset+12,true)
  uv[2*i+1]=data.getUint16(offset+14,true)
 }
 if(g.index)g.dispose()
 g.boundingSphere=g.boundingBox=null
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('normal',new T.BufferAttribute(norm,3,true))
 g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
 g.setIndex(new T.BufferAttribute(new Uint16Array(data.buffer,offset,count),1))
}
for(const [key,option] of Object.entries(parts))onVariant(option,i=>replace(key,i))

const grain=typeof document==='undefined'?null:new T.TextureLoader().load(new URL('./toolgrain.jpg',import.meta.url).href)
if(grain){grain.colorSpace=T.SRGBColorSpace;grain.anisotropy=4}
const relief=typeof document==='undefined'?null:new T.TextureLoader().load(new URL('./toolrelief.jpg',import.meta.url).href)
if(relief)relief.anisotropy=4
const finish=mat(0xffffff,{vertexColors:true,map:grain,normalMap:relief,side:T.DoubleSide,roughness:1})
// The packed stone, wood, hide and bast atlas carries linear roughness
// in B and tangent normal X/Y in RG. Reuse one sample for both, and
// leave Three's tangent frame, normal orientation and mip filters intact.
finish.onBeforeCompile=s=>{
 const normal=T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','vec3( toolFinish.rg, 1.0 )')
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>',normal)
  .replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   #ifdef USE_NORMALMAP
    vec3 toolFinish=texture2D(normalMap,vNormalMapUv).rgb;
    roughnessFactor*=toolFinish.b;
   #endif
  `)
}

export function fittedPart(parent,key){
 if(!forms[key]){
  forms[key]=new T.BufferGeometry()
  replace(key,variant(parts[key]))
 }
 const part=mesh(parent,forms[key],finish)
 part.name='Field kit · '+key
 return part
}
export function dressTool(sw,id){
 for(const child of sw.mesh.children)child.visible=false
 if(!['pick','spear','axe'].includes(id))return
 // The short survival haft ends 27.5 cm below the palm. Leave the
 // lower hand room for the little finger, including during a downswing.
 if(sw.def?.kind==='axe'&&sw.def.grip2<-.22)sw.def={...sw.def,grip2:-.213}
 const part=sw.mesh.children.find(o=>o.geometry===forms[id]&&o.geometry)||fittedPart(sw.mesh,id)
 part.visible=true
 part.scale.y=sw.len/(id==='spear'?1.84:1)
}
