import {cfg} from './tuning.js'
import * as T from 'three'
import {controls} from './strand.js'

// Frequencies are expressed in world units. The phase derivative is
// independent of frame rate. Each family has a deep swell, a refracted
// wave train over the shoal, and oblique ripples riding their crests.
export function seaSurface(time,day,bed,sky){
 const vector=(...v)=>new T.Vector3(...v)
 const swell=controls('water',[
   // angular frequency, phase velocity, amplitude, surface cross chop
   [1.66,1.81,.086,.74],[1.21,.66,.019,.24],[2.46,2.14,.122,1.37],[1.02,1.21,.141,.76]
 ].map(v=>new T.Vector4(...v)))
 const shallow=controls('water',[
   [.009,.187,.153],[.023,.46,.39],[.016,.171,.172],[.018,.124,.188]
 ].map(v=>vector(...v)))
 const offshore=controls('water',[
   [.004,.042,.085],[.003,.153,.236],[.019,.067,.094],[.009,.021,.062]
 ].map(v=>vector(...v)))
 const depthScale=controls('water',[1.16,.38,1.4,1.93])
 // Four independent impulses in world space. A foot crossing the surface
 // deposits a ring. Trails persist as the walker turns or stops. Reuse
 // vector storage and ignore teleports, dry ground and flying creatures.
 const rings=Array.from({length:4},()=>new T.Vector4(0,0,-10,0))
 const traces=new WeakMap()
 let next=0
 function track(t,p,weight){
  let h=traces.get(p)
  if(!h){traces.set(p,{x:p.x,z:p.z,time:t});return}
  const dx=p.x-h.x,dz=p.z-h.z,r=dx*dx+dz*dz
  if(p.y<.095&&p.y>-.95&&r<3.6&&t>h.time&&t-h.time<.72){
   if(r<.086*weight||t-h.time<.145*weight)return
   const impact=Math.min(1,Math.sqrt(r)/(t-h.time)*.41)
   rings[next].set(p.x,p.z,t,impact*weight)
   next=(next+1)%rings.length
  }
  h.x=p.x;h.z=p.z;h.time=t
 }
 const material=new T.ShaderMaterial({lights:true,transparent:true,depthWrite:false,uniforms:{
   ...T.UniformsUtils.clone(T.UniformsLib.lights),
   seaLevel:{get value(){return cfg.waves*.01}},froth:{get value(){return cfg.foam*.01}},mirror:{get value(){return cfg.reflection*.01}},time,day,rings:{value:rings},key:{value:vector()},radiance:{value:vector()},bed:{value:bed},swell,offshore,shallow,depthScale,
   horizon:sky.uniforms.hor,air:sky.uniforms.mid
 },vertexShader:`
 #include <shadowmap_pars_vertex>
 uniform float seaLevel,froth,mirror;uniform vec4 swell;
 uniform float time;
 varying vec3 wp;
 void main(){
  wp=position;
  float coast=wp.x-6.-2.*sin(wp.z*.2)-3.*cos(.076*wp.z);
  float ramp=(.057+.62*smoothstep(-6.,1.,coast)+.32*smoothstep(4.,15.,coast))*(1.-smoothstep(39.,92.,abs(wp.x)));
  float phase=wp.x*swell.x+time*swell.y+.77*sin(.42*wp.z)+.32*cos(.94*wp.z);
  wp.y=seaLevel*swell.z*ramp*(sin(phase)-.13*cos(phase*2.)+.35*sin(.75*wp.x+.59*wp.z-time*.77));
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   vDirectionalShadowCoord[0]=directionalShadowMatrix[0]*vec4(wp,1.);
  #endif
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
 }`,fragmentShader:`
 #include <common>
 #include <packing>
 #include <shadowmap_pars_fragment>
 varying vec3 wp;
 uniform float seaLevel,froth,mirror;uniform vec4 swell,rings[4];
 uniform float time,day,depthScale;
 uniform vec3 key,radiance,shallow,offshore,horizon,air;
 uniform sampler2D bed;
 float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
  vec2 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 void main(){
  vec2 p=wp.xz;
  float d=p.x-6.-2.*sin(p.y*.2)-3.*cos(.076*p.y);
  float t=time*swell.y;
  vec3 eye=normalize(cameraPosition-wp);
  float range=length(cameraPosition-wp);
  float bottom=texture2D(bed,(p+vec2(285.,40.))/vec2(320.,80.)).r*2.-1.;
  float depth=max(0.,wp.y-bottom);
  float inlet=1.-smoothstep(-6.,-1.,d);
  float breaker=smoothstep(-1.,1.,d)*(1.-smoothstep(3.,12.,d));
  float close=1.-smoothstep(.0,.37,depth);
  float fade=1.-smoothstep(8.,45.,range);
  vec2 a=p*vec2(1.81,1.12)+vec2(.36*t,.08*t);
  float x=noise(a)-.5,y=noise(a*2.7+vec2(-.37*t,.53*t))-.5;
  float high=noise(p*vec2(8.,15.)+vec2(t,-.6*t))-.5;
  float train=noise(p*.27+vec2(.08*t,-.09*t));
  float local=smoothstep(.03,.81,train);
  float front=p.x*swell.x+t+.77*sin(.42*p.y)+.32*cos(.94*p.y);
  float q=front+.51*x+.25*y+(train-.5)*1.32;
  float crossSwell=sin(p.x*.65+p.y*.92-t*.73+x+7.*train);
  float slope=seaLevel*swell.x*swell.z*(.14+.74*local)*(.21+.79*fade);
  vec3 N=normalize(vec3(-slope*(cos(q)+.19*cos(2.*q)),1.,.51*slope*crossSwell)
   +vec3(.27*x+.21*y,0.,.26*y+.18*high*fade)*swell.w*(.57+.43*fade));
  N=normalize(mix(N,vec3(0.,1.,0.),.78*inlet+.1*close));
  float white=0.;
  if(range<18.)for(int i=0;i<4;i++){
   vec2 offset=p-rings[i].xy;
   float age=time-rings[i].z;
   if(age>0.&&age<1.46&&dot(offset,offset)<4.4){
    float r=length(offset);
    float phase=r-1.11*age-.074;
    float disk=1.-smoothstep(.0,.24+age*.089,abs(phase));
    float impulse=rings[i].w*disk*(1.-smoothstep(.02,1.46,age));
    N.xz+=offset/max(.05,r)*sin(phase*28.)*impulse*.29;
    white+=impulse*smoothstep(-.23,.29,y+.66*high)*.47;
   }
  }
  N=normalize(N);
  float view=mix(eye.y,dot(N,eye),.47+.53*fade);
  float fresnel=.027+.83*pow(1.-clamp(view,0.,1.),4.6);
  vec3 ray=reflect(-eye,N);
  vec3 sky=mix(horizon*.68,air,smoothstep(.04,.61,ray.y));
  // Integrate reflected cloud banks with wind-driven ripples. At grazing
  // incidence the rough surface filters all but their broadest shapes.
  vec2 az=ray.xz*1.35/(.36+max(0.,ray.y));
  float cloudCover=smoothstep(.35,.76,noise(az+time*.007)+.15*noise(az*3.2));
  sky=mix(sky,horizon*.96,cloudCover*.49);
  // Shallow water retains the seabed. The lip thickens seaward before
  // a second, more diffuse line breaks just behind the receding foam.
  float absorb=(depth*2.15+.159*max(0.,d))*depthScale;
  vec3 pigment=mix(shallow,offshore,smoothstep(.3,4.7,absorb+.34*x));
  pigment=mix(pigment,vec3(.033,.127,.097),inlet*.81);
  float ridge=sin(q)+.25*sin(2.*q);
  pigment*=1.+.11*ridge+.3*x+.12*y;
  float toe=depth+.013*x+.019*y;
  float wash=sin(36.*toe-.68*t+.82*sin(p.y*.96)+x*1.31);
  float lace=noise(vec2(9.,6.)*p+x-t*.35)+.21*high;
  float rim=1.-smoothstep(.0,.069,abs(toe-.034));
  float cells=1.-smoothstep(.036,.17,abs(lace-.44+.19*high+.16*y));
  float lip=(smoothstep(.78,1.44,wash+.72*lace)*.57+.82*rim)*(.43+.67*cells)*close;
  float crest=breaker*smoothstep(1.21,1.69,ridge+.89*lace+.18*(swell.w-.8))*(.34+.66*local);
  vec2 drift=p*vec2(1.7,3.8)+vec2(.34*t,.18*t)+vec2(y,x);
  float breakup=noise(drift)+.24*noise(drift*2.6)-.21*high;
  float outrush=(1.-smoothstep(.0,.11,abs(toe-.106+.042*sin(q))))*smoothstep(.15,.71,breakup);
  float spindrift=breaker*smoothstep(.54,.89,breakup)*smoothstep(.5,.91,ridge);
  float foam=clamp((lip+.92*crest*(.64+.53*cells)+.42*outrush+.35*spindrift+.11*close)*swell.w*(1.-inlet)+white,0.,1.);
  float light=dot(key,vec3(-eye.x,.34,-eye.z));
  vec3 transmission=radiance*vec3(.006,.039,.034)*pow(max(0.,light),3.)*smoothstep(.06,1.16,ridge)*breaker;
  float sun=clamp(dot(ray,key),0.,1.);
  vec3 color=mix(pigment*day,sky,min(.96,mirror*(fresnel+.13)));
  float width=.17+.83*fade;
  color+=transmission+radiance*(1.54*width*pow(sun,210.+371.*width)+.02*pow(sun,17.));
  color=mix(color,vec3(.76,.88,.86)*day*(.73+.48*lace),min(1.,foam*froth));
  // Reuse the sun's existing map, with a soft transition at its edge.
  // Sheltered pools still reflect the sky under the canopy.
  #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
   vec3 uvw=vDirectionalShadowCoord[0].xyz;
   float border=min(min(uvw.x,uvw.y),min(1.-uvw.x,1.-uvw.y));
   if(border>0. && uvw.z<1.){
    vec2 size=directionalLightShadows[0].shadowMapSize;
    vec2 uv=uvw.xy*size-.5+.75*N.xz;
    vec2 corner=(floor(uv)+.5)/size;
    vec2 f=fract(uv),pitch=1./size;
    float z=uvw.z-.0005;
    float a=texture2DCompare(directionalShadowMap[0],corner,z);
    float b=texture2DCompare(directionalShadowMap[0],corner+vec2(pitch.x,0.),z);
    float c=texture2DCompare(directionalShadowMap[0],corner+vec2(0.,pitch.y),z);
    float d2=texture2DCompare(directionalShadowMap[0],corner+pitch,z);
    float shelter=(1.-mix(mix(a,b,f.x),mix(c,d2,f.x),f.y))*smoothstep(.0,.11,border);
    color*=1.-shelter*(.55-.29*fresnel);
   }
  #endif
  color=mix(color,horizon*vec3(.53,.69,.79),smoothstep(41.,198.,range));
  float opacity=mix(.12,.997,1.-exp(-absorb*1.67));
  opacity=mix(opacity,1.,max(fresnel,max(foam,smoothstep(2.,11.,d))));
  gl_FragColor=vec4(color,opacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`})
 material.userData.wake=(t,pos,herd)=>{
  track(t,pos,1)
  if(herd)for(const a of herd){
   const p=a.root.position
   if(!a.dead&&p.distanceToSquared(pos)<18*18)track(t,p,Math.max(.82,Math.min(1.7,a.scale||1.15)))
  }
 }
 return material
}
