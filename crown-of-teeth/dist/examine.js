import * as T from 'three'
import {fittedPart} from './knap.js'

// An opt-in detail view. Use exactly the live BufferGeometry, its atlas and
// the game's environment probe. Rotation here never reaches player input.
const poses={
 // focus X, focus Y, close frame, centre Y, full length, starting angle
 axe:[.024,.827,.355,.311,1.51,-.39],
 pick:[.046,.812,.417,.311,1.53,-.42],
 spear:[0,1.711,.325,.639,2.77,-.32],
 arrow:[0,.845,.116,.445,1.02,-.31],
 bow:[0,.021,.386,0,1.66,1.09]
}
export function equipmentDetail({renderer,scene,camera,bow}){
 let bench,view,bg,field,turn,mount,key,yaw,roll,drag,expanded=false,dirty=false
 const canvas=renderer.domElement,models={}
 function make(){
  bench=new T.Scene()
  view=new T.PerspectiveCamera(29,1,.005,24)
  const lamp=new T.DirectionalLight(0xffedcd,3.54),edge=new T.DirectionalLight(0xd8eaff,3.18)
  lamp.position.set(-3.2,3.1,3.05)
  edge.position.set(2.8,.85,-.22)
  bench.add(lamp,edge,new T.HemisphereLight(0xe8f5ff,0xd4b997,1.82))
  turn=new T.Group();mount=new T.Group()
  bench.add(turn);turn.add(mount)
  // Photograph the coast on entry only. Blur it behind the tool, leaving
  // the actual simulation and its camera settings alone.
  field=new T.WebGLRenderTarget(240,136,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
  bg=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms:{coast:{value:field.texture}},
   vertexShader:'varying vec2 v;void main(){v=uv; gl_Position=vec4(position.xy,1.,1.);}',
   fragmentShader:`uniform sampler2D coast; varying vec2 v;
   void main(){
    vec3 b=textureLod(coast,v,3.2).rgb;
    float rim=smoothstep(.35,.8,length(v-.5));
    gl_FragColor=vec4(mix(vec3(.021,.028,.029),min(b,vec3(1.)),.255-.16*rim),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
  }))
  bg.frustumCulled=false;bg.renderOrder=-100
  bench.add(bg)
 }
 function change(id){
  if(key===id)return
  key=id;drag=null
  canvas.classList.toggle('examine',!!key)
  if(!id)return
  if(!bench)make()
  dirty=true
  for(const g of Object.values(models))g.visible=false
  if(!models[id]){
   if(id==='bow'){models[id]=bow.backBow();mount.add(models[id])}
   else models[id]=fittedPart(mount,id)
  }
  models[id].visible=true;yaw=poses[id][5];roll=.11;expanded=false
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!key)return
  canvas.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,roll}
 })
 canvas.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  yaw=drag.yaw+(e.clientX-drag.x)*.012
  roll=drag.roll+(e.clientY-drag.y)*.009
 })
 canvas.addEventListener('lostpointercapture',()=>drag=null)
 function paint(portrait,frameH,width,east){
  if(dirty){
   const old=renderer.getRenderTarget()
   renderer.setRenderTarget(field)
   renderer.render(scene,camera)
   renderer.setRenderTarget(old)
   dirty=false
  }
  const [x,y,close,cy,length]=poses[key]
  const side=portrait?0:Math.min(width*.47,372)
  const ratio=(width-side)/frameH
  const size=(expanded?length:close)*Math.max(1,(expanded?.67:.88)/ratio)
  const distance=size/(2*Math.tan(29*Math.PI/360))
  view.aspect=width/frameH
  view.position.set(0,0,distance)
  view.setViewOffset(width,frameH,(east?1:-1)*side*.5,0,width,frameH)
  mount.position.set(expanded?0:-x,expanded?-cy:-y,key==='bow'&&expanded?.085:0)
  turn.rotation.set(roll,yaw,-.37,'ZXY')
  bench.environment=scene.environment
  renderer.render(bench,view)
 }
 return {change,paint,get active(){return !!key},scale(){return expanded=!expanded}}
}
