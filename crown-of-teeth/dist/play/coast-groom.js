import * as T from 'three'
// Two passes share a fitted head mesh and texture. The undercoat is a
// separate island at the far right of the atlas. Hair at the temples can
// taper down to four strands without terminating in a solid polygon.
const stream=await fetch(new URL('./survivor/groom.bin',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
let atlas=null,locks=null
function makeAtlas(){
 const canvas=document.createElement('canvas'),w=canvas.width=1024,h=canvas.height=512,c=canvas.getContext('2d')
 c.fillStyle='#938575';c.fillRect(990,0,34,h)
 let seed=976311
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let bank=0;bank<4;bank++){
  const wisps=bank===3,span=246.784
  for(let f=0;f<(wisps?17:235);f++){
   const k=(rand()-.5)*.88
   const x0=span*(bank+.5+k)
   const phase=rand()*6.28,spread=(rand()-.5)*38
   const len=1-(.37*rand()+k*k*1.14)*(.4+rand()*.65)
   const y0=rand()**3*.04
   const dark=Math.floor((94+159*rand())*(1.-Math.abs(k)*.49))
   const shade='rgb('+dark+','+Math.floor(dark*.957)+','+Math.floor(dark*.877)+')'
   const color=c.createLinearGradient(0,y0*h,0,len*h)
   color.addColorStop(0,'transparent');color.addColorStop(.14,shade)
   color.addColorStop(.78,shade);color.addColorStop(1,'transparent')
   c.strokeStyle=color;c.lineWidth=wisps?3+rand()*2.2:f<110?4:1+3.1*rand()
   c.beginPath()
   for(let j=0;j<=32;j++){
    const t=j/32,y=y0+t*(len-y0)
    const sag=Math.sin(y*Math.PI),a=2*Math.PI*y
    const curve=Math.sin(1.34*a+bank)*16+Math.cos(1.77*a+phase)*6
    const x=x0+(spread*t+curve)*sag
    const u=Math.min(bank+.993,Math.max(bank+.007,x/span))
    c.lineTo(u*span,h*y)
   }
   c.stroke()
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace
 return tex
}
function build(hi){
 const r=new DataView(stream),n=r.getUint32(0,true),m=r.getUint32(4,true)
 const pos=[],nor=[],uv=[],rgb=[],sw=[],si=[],loose=[]
 for(let i=8;i<8+n*16;i+=16){
  pos.push(r.getInt16(i,true)*1e-5,r.getInt16(i+2,true)*1e-5+1.68,r.getInt16(i+4,true)*1e-5)
  nor.push(r.getInt8(i+6)/127,r.getInt8(i+7)/127,r.getInt8(i+8)/127)
  uv.push(r.getUint16(i+9,true)/65535,r.getUint16(i+11,true)/65535)
  const c=r.getUint8(i+13)/155
  rgb.push(c,c,c);loose.push(r.getUint8(i+14)/255)
  sw.push(1,0,0,0);si.push(hi,0,0,0)
 }
 const g=new T.BufferGeometry()
 for(const [name,vals,k] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['color',rgb,3],['aLoose',loose,1],['skinWeight',sw,4]])g.setAttribute(name,new T.Float32BufferAttribute(vals,k))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4))
 g.setIndex(new T.BufferAttribute(new Uint16Array(stream,8+n*16,m),1))
 g.computeBoundingSphere()
 return g
}
export function breakwater(o){
 if(!stream)return
 const head=o.skeleton.bones.findIndex(b=>b.name.endsWith('Head'))
 if(head<0)return
 o.geometry=locks??=build(head)
 const source=o.material,m=o.material=source.clone()
 // Preserve the game's chain-sway uniforms on both passes.
 m.onBeforeCompile=source.onBeforeCompile
 m.customProgramCacheKey=()=>source.customProgramCacheKey()+'|shore-cards'
 m.map=atlas??=makeAtlas()
 m.vertexColors=true;m.color.setHex(0x5a4130);m.sheen=.12;m.sheenRoughness=.7
 m.sheenColor.setHex(0x60442e);m.specularIntensity=.16
 m.forceSinglePass=true;m.needsUpdate=true
}
export function fitEyes(o){
 const m=o.material=o.material.clone()
 m.roughness=.205
 m.envMapIntensity=.74
 m.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 eyePos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n eyePos=position;')
  sh.fragmentShader='varying vec3 eyePos;\n'+sh.fragmentShader
   .replace('#include <map_fragment>',`#include <map_fragment>
   vec2 cornea=(eyePos.xy-vec2(sign(eyePos.x)*.0311,1.6634))/.0062;
   float rr=length(cornea);
   float pupil=1.-smoothstep(.325,.415,rr);
   float limbus=smoothstep(.745,.994,rr);
   float white=smoothstep(.96,1.1,rr);
   // Pigmented iris fibres and the warmer collar around the pupil.
   float a=atan(cornea.y,cornea.x);
   float fibers=.13*sin(a*44.+2.7*sin(a*18.)+rr*3.2)+.087*sin(a*92.+rr*9.);
   vec3 iris=mix(vec3(.24,.112,.032),vec3(.132,.126,.063),smoothstep(.41,.69,rr));
   iris*=.84+fibers-.28*cornea.y;
   iris=mix(iris,vec3(.024,.017,.012),limbus);
   iris=mix(iris,vec3(.003,.002,.001),pupil);
   vec3 sclera=diffuseColor.rgb*vec3(.72,.675,.645);
   float lid=1.-.56*smoothstep(-.44,.52,cornea.y)-.07*smoothstep(1.12,1.95,abs(cornea.x));
   diffuseColor.rgb=mix(iris,sclera,white)*lid;
   `)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     // The reflected sky is clipped by the upper lid.
     vec2 skySpot=(cornea-vec2(-.217,.114))/vec2(.138,.095);
     float skyGlimmer=exp(-dot(skySpot,skySpot))*lid;
     reflectedLight.indirectSpecular+=skyGlimmer*reflectedLight.indirectDiffuse*3.;
     #if NUM_DIR_LIGHTS>0
     // A modest corneal reflection sized for a desktop pixel footprint.
     vec3 eyeRay=reflect(-normalize(vViewPosition),normalize(normal));
     float gloss=pow(max(0.,dot(eyeRay,directionalLights[0].direction)),23.);
     reflectedLight.directSpecular+=gloss*directionalLights[0].color*1.22*lid+skyGlimmer*directionalLights[0].color*.42;
     #endif
    `)
 }
 m.customProgramCacheKey=()=>'shore-eye-1'
 m.needsUpdate=true
}
