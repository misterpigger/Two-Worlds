async ()=>{
 const {renderer,camera,scene,p,herd,coast,step,render,bleed,updateBlood,terrain,injury,trace}=D
 const [{animal,hide},{stock},{choose},{jaws},{fallen},{v}]=await Promise.all(['fauna','range','choices','jaws','anatomy','island'].map(k=>import('./'+k+'.js')))
 step(40);render()
 for(const a of herd)a.root.visible=a.shadow.visible=false
 p.model.visible=p.sword.mesh.visible=false
 renderer.setPixelRatio(1)
 renderer.setSize(520,312,false)
 camera.aspect=520/312
 camera.near=.04
 // Fixed cameras allow a single color + depth copy of the static island.
 // Preserve ground occlusion. The moving meshes and particles still run
 // through the production renderer on every sampled simulation frame.
 const gl=renderer.getContext()
 let cache=!!coast.weak && !gl.getContextAttributes().antialias
 const sceneParts=[],bg=scene.background,framebuffer=gl.createFramebuffer()
 const {width:w,height:h}=renderer.domElement
 const depth=gl.getParameter(gl.DEPTH_BITS)
 const copy=gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT
 let shot=null,backgroundPixel
 function sample(){
  const px=new Uint8Array(4)
  gl.readPixels(3,3,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)
  return px.toString()
 }
 if(cache){
  scene.traverseVisible(o=>{
   if((o.isMesh||o.isPoints||o.isSprite)&&!window.testDrops.includes(o))sceneParts.push(o)
  })
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer)
  function attach(type,format){
   gl.bindRenderbuffer(gl.RENDERBUFFER,gl.createRenderbuffer())
   gl.renderbufferStorage(gl.RENDERBUFFER,format,w,h)
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,type,gl.RENDERBUFFER,gl.getParameter(gl.RENDERBUFFER_BINDING))
  }
  attach(gl.COLOR_ATTACHMENT0,gl.RGBA8)
  attach(gl.DEPTH_STENCIL_ATTACHMENT,gl.DEPTH24_STENCIL8)
  gl.bindRenderbuffer(gl.RENDERBUFFER,null)
  gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 }
 function fallback(){
  cache=false;scene.background=bg;renderer.autoClear=true
  sceneParts.forEach(o=>o.visible=true)
  renderer.render(scene,camera)
 }
 function capture(){
  if(!cache)return renderer.render(scene,camera)
  if(shot!==key){
   scene.background=bg;renderer.autoClear=true
   sceneParts.forEach(o=>o.visible=true)
   const actors=[b.root,b.shadow,rex.root,rex.shadow,...window.testDrops]
   const shown=actors.map(o=>o.visible)
   actors.forEach(o=>o.visible=false)
   renderer.render(scene,camera)
   backgroundPixel=sample()
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,framebuffer)
   gl.blitFramebuffer(0,0,w,h,0,0,w,h,copy,gl.NEAREST)
   gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,null)
   actors.forEach((o,j)=>o.visible=shown[j])
   if(gl.getError()!==gl.NO_ERROR)return fallback()
   sceneParts.forEach(o=>o.visible=false)
   scene.background=null;renderer.autoClear=false;shot=key
  }
  renderer.clear()
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,framebuffer)
  gl.blitFramebuffer(0,0,w,h,0,0,w,h,copy,gl.NEAREST)
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER,null)
  if(gl.getError()!==gl.NO_ERROR||sample()!==backgroundPixel)return fallback()
  renderer.render(scene,camera)
 }
 const material=hide(),items=[],dt=1/60
 let rex,b,teeth,t,key,noTarget,z=-6.88,hit,centre
 const shots={
  bite:Array.from({length:28},(_,i)=>i-4),
  tear:Array.from({length:37},(_,i)=>i*3),
  blood:Array.from({length:30},(_,i)=>i-2),
  wound:[1],
  reaction:Array.from({length:29},(_,i)=>i*2-4),
  fall:Array.from({length:31},(_,i)=>i*4-8)
 }
 function start(name,i){
  if(b){teeth.cancel();for(const a of [b,rex]){a.root.removeFromParent();a.shadow.removeFromParent()}}
  hit=null;noTarget=name==='free';key=noTarget?'bite':name;z=['fall','reaction','blood','wound'].includes(key) ? .5 : -6.88
  for(const id of Object.keys(shots))choose(id,id===key?i:0)
  window.cleanDrops()
  let r=7331
  Math.random=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296)
  updateBlood(dt)
  items.length=0
  const attack=key==='bite'||key==='tear'
  b=animal(coast.world,coast.shade,material,stock[key==='reaction'?8:1],key==='fall'?1.0:key==='reaction'||key==='wound'||key==='blood'?2.45:.23,z,1.48,2)
  rex=animal(coast.world,coast.shade,material,stock[25],.23,z-4.72,0,6)
  rex.vigor=1
  b.root.visible=b.shadow.visible=!noTarget
  rex.root.visible=rex.shadow.visible=attack
  teeth=jaws({items,herd:noTarget?[rex]:[b,rex],S:{parked:{},bag:{}},notice(){},audio(){},bleed,blockers:[],built:[]})
  t=-49
  while(t<-10)advance()
  centre=b.root.position.clone()
  return shots[key]
 }
 function advance(){
  t++
  const attack=key==='bite'||key==='tear'
  if(key==='fall'&&t>=-10&&t<0){b.speed=2.16;b.root.position.x+=b.speed*dt}
  if(t===0){
   if(attack)teeth.start(rex)
   else if(key==='fall')fallen(b,items)
   else{
    const to=b.body.localToWorld(key==='blood'?v(0,1.21,.17):v(0,key==='reaction'?1.09:1.68,key==='reaction'?.65:.27))
    const from=b.body.localToWorld(key==='blood'?v(-2,1.21,.17):v(-2,key==='reaction'?1.78:2.28,.55))
    hit=trace(b,from,to)
    if(!hit)throw Error('missed '+key)
    // Use outward shear, as in the final bite pull. An inward
    // puncture hides most emitted particles inside the animal.
    if(key==='blood'){hit.dir.negate();hit.pull=true}
    for(const force of key==='wound'?[6,10,14]:[key==='reaction'?9:10])
     injury(b,hit,key==='reaction'?'punch':'crush',force,items,key==='blood'?bleed:null)
   }
  }
  if(key==='tear'){
   rex.speed=t>=22&&t<43?-1.65:0;rex.root.position.z+=rex.speed*dt
   if(t===22)teeth.move(-83,-23)
   if(t===44)teeth.move(167,6)
   if(t===65)teeth.move(-202,12)
  }
  if(attack)teeth.step(rex,dt)
  for(const a of attack?[b,rex]:[b]){
   const q=a.root.position
   a.pain=Math.max(0,a.pain-dt*4)
   if(a.recoil){q.addScaledVector(a.recoil,dt);a.recoil.multiplyScalar(Math.exp(-dt*8))}
   if(a.grapple?.tow)q.addScaledVector(a.grapple.tow,dt)
   if(a.hp>0)q.y=terrain(q.x,q.z)
   a.animate(dt,(t+49)*dt)
  }
  if(attack)teeth.resolve()
  updateBlood(dt)
 }
 function frame(when,draw){
  while(t<when)advance()
  let out
  if(draw){
   const [x,y,z,dx,dy,dz,fov]={
    fall:[-.5,1.2,0,-.41,1.56,8.32,34],
    reaction:[0,1,0,2.52,1,4.6,32],
    bite:[0,2.1,-.47,3.52,1.28,-1.34,38],
    tear:[0,1.96,-.54,4.64,1.75,-1.91,39],
    blood:[.24,1.11,.63,-.54,.12,.04,37],
    wound:[.42,1.77,.42,.12,.87,1.07,29]
   }[key]
   const c=centre.clone().add(v(x,y,z))
   camera.position.copy(c).add(v(dx,dy,dz));camera.lookAt(c);camera.fov=fov;camera.updateProjectionMatrix()
   capture()
   out=renderer.domElement.toDataURL('image/jpeg',.965)
  }
  return [{t,hp:b.hp,effort:b.jolt?.amount,roll:b.fall?.roll,point:hit?.point?.toArray(),cuts:b.cuts?.length,lock:teeth.engaged,gape:rex.control?.gape,calls:renderer.info.render.calls,cache},out]
 }
 window.study={start,frame}
 return {species:herd[2].def.ref,skin:!!material,cache,depth}
}
