import * as T from 'three'
// World-anchored displacement, shared by every clump, independent of the
// instance indices that are compacted by the visibility pass.
const N=320,step=.5,start=-N*step/2
export function brush(){
 const data=new Uint8Array(N*N*4),active=new Set()
 const tex=new T.DataTexture(data,N,N)
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.needsUpdate=true
 let last=-1
 function update(t,pos,animals){
  if(t>=last&&t-last<1/36)return
  const dt=Math.max(.016,Math.min(.2,t-last)),relax=Math.exp(-dt*3.1)
  last=t
  let dirty=active.size>0
  for(const i of active){
   const f=Math.floor(data[i+2]*relax)
   data[i+2]=f
   if(f<2){data[i+2]=0;active.delete(i)}
  }
  for(const a of animals||[]){
   if(!a.root.visible||a.haul||a.hp<=0)continue
   const q=a.root.position,dx=q.x-pos.x,dz=q.z-pos.z
   if(dx*dx+dz*dz>22*22)continue
   const scale=a.scale||1,large=a.big||a.def?.mark==='jaw'
   const r=(a.big?1.32:large?.885:a.guard?.94:.73)*scale+.28
   const h=(a.big?1.48:large?.93:.68)*scale
   const u=Math.sin(a.yaw),w=Math.cos(a.yaw),reach=h+r
   const x0=Math.floor((q.x+46-start)/step),z0=Math.floor((q.z-start)/step),n=Math.ceil(reach/step)
   for(let z=Math.max(0,z0-n);z<=Math.min(N-1,z0+n);z++)for(let x=Math.max(0,x0-n);x<=Math.min(N-1,x0+n);x++){
    const bx=(x+.5)*step+start-46-q.x,bz=(z+.5)*step+start-q.z
    const f=bx*u+bz*w,lateral=bx*w-bz*u,end=f-Math.min(h,Math.max(-h,f))
    const d=Math.sqrt(lateral*lateral+end*end)/r
    if(d>=1)continue
    const i=4*(z*N+x),s=Math.min(1,(1-d)*1.5)
    const pressure=Math.round(255*s*s*(3-2*s)*Math.min(1,.54*scale+.32))
    if(pressure<=data[i+2])continue
    const side=lateral/Math.max(.15,Math.abs(lateral)),ahead=end/r+.19
    const mag=126/Math.hypot(side,ahead||.001)
    data[i]=128+mag*(side*w+ahead*u);data[i+1]=128+mag*(ahead*w-side*u)
    data[i+2]=pressure
    data[i+3]=Math.min(255,Math.max(0,Math.round((q.y+8)*8)))
    active.add(i);dirty=true
   }
  }
  if(dirty)tex.needsUpdate=true
 }
 function bind(m){
  if(m.userData.brush)return
  m.userData.brush=true
  const before=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-brush27'
  m.onBeforeCompile=function(sh,r){
   before.call(this,sh,r)
   sh.uniforms.trackMap={value:tex}
   sh.vertexShader='uniform sampler2D trackMap;\n'+sh.vertexShader.replace('#include <project_vertex>',`
   #ifdef USE_INSTANCING
   {
    vec3 rootPos=instanceMatrix[3].xyz;
    vec4 track=texture2D(trackMap,(rootPos.xz+vec2(46.,0.))/${(N*step).toFixed(2)}+.5);
    float load=track.b;
    if(load>.012){
     vec2 push=track.rg*2.-1.;
     mat3 basis=mat3(instanceMatrix);
     vec3 offset=basis*transformed;
     float height=max(0.,offset.y);
     float flex=load*smoothstep(0.,.21,height);
     // Keep the pivot in the soil and shorten the vertical projection
     // as the stem bows. Broad leaves fold closer to the ground.
     vec3 delta=vec3(push.x,-.77*flex,push.y)*height*flex*.94;
     transformed+=transpose(basis)*delta/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
    }
   }
   #endif
   #include <project_vertex>`)
  }
 }
 function bend(o){
  const x=Math.floor((o.x+46-start)/step),z=Math.floor((o.z-start)/step)
  const i=4*(x+N*z),m=o.root.children[0]
  if(!m)return
  const f=(o.gone||o.inHand||o.moving||x<0||x>=N||z<0||z>=N)?0:data[i+2]/255
  if(!f&&!o.bent)return
  o.bent=!!f
  m.rotation.set(f*(data[i+1]-128)*.008,m.rotation.y,-f*(data[i]-128)*.008,'ZXY')
 }
 return {update,bind,bend,tex}
}
