import * as T from 'three'
import {variant,onVariant} from './choices.js'

// A single listener per asset family. Each material family shares scans.
// Keep the displayed pair intact until both new maps have finished loading.
export function watch(key,fn){
 fn(variant(key))
 onVariant(key,fn)
}
export function controls(key,profiles){
 const u={value:profiles[variant(key)]}
 onVariant(key,i=>u.value=profiles[i])
 return u
}
export function materials(weak){
 const cache=new Map()
 const source=async name=>{
  if(!cache.has(name)){
   const t=new T.TextureLoader()
   const task=Promise.all(['Diffuse','nor_gl'].map(async channel=>{
    const url=new URL('./strand/'+name+'_'+channel+'.webp',import.meta.url)
    const map=await t.loadAsync(url.href)
    if(channel==='Diffuse')map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=weak?1:4
    return map
   }))
   cache.set(name,task)
  }
  return cache.get(name)
 }
 function bind(key,m,scans,profiles,regional=0){
  const first=[m.map,m.normalMap],tint=m.color.clone()
  const scales=m.normalScale.clone(),rough=m.roughness
  watch(key,async selection=>{
   const i=selection||regional
   let pair
   try{pair=i?await source(scans[i-1]):first}
   catch(e){console.warn('Missing surface',key,i);return}
   if(variant(key)!==selection)return
   const [tone,n,gloss]=profiles[i]
   m.map=pair[0]
   if(first[1])m.normalMap=pair[1]
   if(m.userData.relief)m.userData.relief.value=pair[1]||m.userData.baseNormal
   m.color.copy(tone?new T.Color(tone):tint)
   m.normalScale.copy(scales).multiplyScalar(n)
   m.roughness=rough*gloss
  })
 }
 return {
  sand(m){bind('sand',m,['coast_sand_03','gravelly_sand','coast_sand_05'],[
   [null,1,1],[0xe7f5ff,1.36,.94],[0xdbc0ae,.76,1.04],[0xc0d8f6,1.42,.77]
  ])},
  bark(m){bind('bark',m,['palm_bark','bark_bluegum','metasequoia_bark'],[
   [null,1,1],[0xf7faf7,1.34,.87],[0xe4ccaa,.89,.98],[0xffe7cd,1,.94]
  ])},
  rock(m,kind=0,regional=0){
   const hues=[[null,0xd7bda0,0xbcc4be,0x939c9e],[null,0x93806c,0x718984,0x697074],[null,0xfbc898,0xc0cdb6,0xc8cdcd]]
   bind('rock',m,['rock_face_03','mossy_rock','rock_boulder_dry'],hues[kind].map((h,i)=>[h,[1,.91,1.4,.74][i],[1,1,.93,1.04][i]]),regional)
  }
 }
}

// All instanced foliage takes its pose from one shared base mesh. Edit
// the local blade positions once, never the saved ground transforms.
export function habit(group,plants){
 const tints=new Map()
 for(const [g,m] of plants){
  const pos=g.attributes.position
  const vertices=pos.array.slice()
  if(!tints.has(m))tints.set(m,m.color.clone())
  const color=tints.get(m)
  const grassy=group==='grass'
  const shapes=grassy?[
   [1,1,1,0,0xffffff],[.92,1.38,.88,.15,0xffd692],[.81,1.65,.91,-.16,0xacc7c3],[1.23,.57,1.18,.21,0xc0d5ac]
  ]:[
   [1,1,1,0,0xffffff],[1.22,.72,.92,.19,0xc1eedc],[.64,1.43,.67,-.17,0xf5c680],[1.18,1.12,1.25,.04,0xa0e4b5]
  ]
  watch(group,i=>{
   const [sx,sy,sz,bend,hue]=shapes[i]
   for(let k=0;k<vertices.length;k+=3){
    const x=vertices[k],y=vertices[k+1],z=vertices[k+2]
    const curl=bend*Math.max(0,y)
    pos.setXYZ(k/3,x*sx+curl,sy*y-curl*Math.hypot(x,z)*.51,z*sz)
   }
   pos.needsUpdate=true
   if(!grassy)g.computeVertexNormals()
   g.computeBoundingSphere()
   m.color.copy(color).multiply(new T.Color(hue))
  })
 }
}
