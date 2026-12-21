import {stepWalk} from './longwalk.js'
import {terrain} from './island.js'
import {HOUR} from './sundial.js'
import {breeze} from './fieldwind.js'
import * as T from 'three'

// One back-to-front strip of expanding billows. Order the high, distant
// smoke first. No additional light, shadow map, post pass or texture load.
function smoke(){
 const geom=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
 const phase=Float32Array.from({length:36},(_,i)=>(35-i)/36)
 geom.setAttribute('layer',new T.InstancedBufferAttribute(phase,1))
 geom.instanceCount=phase.length
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{time:{value:0},gust:{value:new T.Vector2()},daylight:{value:.8},fade:{value:1}},
  vertexShader:`
   attribute float layer;
   uniform float time;
   uniform vec2 gust;
   varying vec2 patchUV;
   varying float opacity;
   void main(){
    float u=fract(layer+time*.143);
    float h=12.*u;
    vec2 shift=gust*(.25*h+.053*h*h);
    shift+=(.12+.043*h)*vec2(sin(h*1.1-time*1.2),cos(h-time*1.1));
    float size=.57+h*.293;
    vec4 center=modelViewMatrix*vec4(shift.x,.65+h,shift.y,1.);
    center.xy+=position.xy*size;
    gl_Position=projectionMatrix*center;
    opacity=(1.-smoothstep(.42,1.,u))*smoothstep(.0,.08,u)*smoothstep(h,h+.75,time*1.88);
    float a=layer*71.+time*.36;
    patchUV=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy*2.;
   }`,
  fragmentShader:`
   uniform float daylight,fade;
   varying vec2 patchUV;
   varying float opacity;
   void main(){
    float r=length(patchUV)+.088*sin(9.*patchUV.x)*cos(8.*patchUV.y)+.062*sin(22.*patchUV.y+5.*patchUV.x);
    float alpha=(1.-smoothstep(.14,.92,r))*opacity*.21*fade;
    gl_FragColor=vec4((.31+.22*r)*daylight*vec3(1.,.91,.73),alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geom,mat)
 mesh.frustumCulled=false
 return mesh
}
export function westward(S,p,world,save,notice,audio){
 const state={heat:0},tip={}
 let signal
 return function tick(dt,t,a,torch){
  if(!S.lore)return
  if(!S.lore.trail?.lit){
   if(S.run!==6)return
   if(torch){
    tip.x=torch.x;tip.y=torch.y-.189;tip.z=torch.z
    tip.floor=terrain(tip.x,tip.z)
   }
   const change=stepWalk(S,p,a,torch?tip:null,dt,state)
   if(change){
    save();notice(change,6)
    if(S.lore.trail?.lit)audio('spark',.33)
   }
  }
  const route=S.lore.trail
  if(!route?.lit)return
  const [x,z]=route.fire,age=Math.max(0,S.age-route.age)
  const dist=Math.hypot(x-p.pos.x,z-p.pos.z)
  if(age>24||dist>80||!S.built.some(b=>b[0]==='fire'&&b[1]===x&&b[2]===z)){
   if(signal)signal.visible=false
   return
  }
  if(!signal){signal=smoke();signal.position.set(x,terrain(x,z),z);world.add(signal)}
  signal.visible=true
  const u=signal.material.uniforms,w=breeze(signal.position,S.age)
  u.gust.value.set(w.x,w.z)
  u.time.value=age*HOUR
  u.daylight.value=.09+Math.max(0,Math.sin((S.age-6)*Math.PI/12))*.88
  u.fade.value=Math.min(1,24-age,(80-dist)*.067)
 }
}
