import {watch} from './strand.js'
import {variant} from './choices.js'
import * as T from 'three'
// Clouds are projected onto a high layer. Their edges light up towards the sun,
// while a low haze band stays in the same colour family as the terrain fog.
export function skyDome(sky,time,day){
 const m=sky.material
 const ready={value:0},dome={value:null},squall={value:null},front={value:0}
 const cache=[]
 const profiles=[[1.49,1,.04,1],[2.28,1.1,0.,.9],[1.87,.74,.36,1.13],[1.55,.29,.88,1.22]].map(v=>new T.Vector4(...v))
 const weather={value:profiles[0].clone()}
 let clear=0,bearing=-1
 function source(i){
  if(cache[i])return cache[i]
  const file=['grove/kloofendal','strand/qwantani','strand/aristea','strand/kloofendal'][i]
  const url=new URL('./'+file+'.webp',import.meta.url)
  return cache[i]=new T.TextureLoader().loadAsync(url.href).then(p=>{
   p.colorSpace=T.SRGBColorSpace;p.wrapS=T.RepeatWrapping
   return p
  })
 }
 function show(i){
  if(bearing===i)return
  bearing=i
  source(i).then(p=>{
   if(i===bearing){dome.value=p;ready.value=1}
  }).catch(()=>{console.warn('Missing sky',i)})
 }
 watch('sky',i=>show(i||clear))
 const smooth=x=>x*x*(3-2*x)
 const clamp=x=>Math.min(1,Math.max(0,x))
 // The same ephemeris drives clouds, sky fill, sun, sea and distance haze.
 // On storm days the bank builds before the rain and clears behind it.
 function update(t,hour,rain,pos){
  const h=hour%24
  clear=[0,2,1,0,1,2,0][Math.floor(hour/24)%7]
  const lock=variant('sky')
  show(lock||clear)
  if(!lock&&!cache[3]&&h>12&&h<18)source(3).then(p=>squall.value=p).catch(()=>{})
  const amount=lock?0:smooth(clamp(Math.min((h-12.72)/1.58,(17.68-h)/1.28)))
  front.value=squall.value?amount:0
  weather.value.copy(profiles[lock||clear]).lerp(profiles[3],amount)
  if(!lock&&amount<1){
   const shade=.5+.3*Math.sin(.024*t+.036*pos.x-.009*pos.z)+.2*Math.sin(.047*t+.028*pos.z)
   weather.value.y*=1-smooth(clamp((shade-.53)*2.1))*(.12+.27*weather.value.z)
  }
  return amount
 }
 Object.assign(m.uniforms,{phase:{value:0},nightDir:{value:new T.Vector3()},time,day,dome,ready,weather,squall,front})
 m.fragmentShader=`uniform vec3 top,mid,hor,glowCol,glowDir;
 uniform vec4 weather; uniform float phase; uniform vec3 nightDir; uniform sampler2D dome,squall;uniform float front; uniform float ready,stars,time,day;
 varying vec3 vD;
 float randomAt(vec2 x){
  vec3 q=fract(vec3(x.xyx)*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
 }
 float cloud(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(randomAt(i),randomAt(i+vec2(1,0)),u.x),mix(randomAt(i+vec2(0,1)),randomAt(i+1.),u.x),u.y);
 }
 float mass(vec2 p){
  mat2 m=mat2(1.72,1.26,-1.26,1.72);
  float a=cloud(p);p=m*p;
  a+=cloud(p)*.47;p=m*p;
  a+=cloud(p)*.23;p=m*p;
  a+=cloud(p)*.11;p=m*p;
  return (a+cloud(p)*.064)*.54;
 }
 void main(){
  vec3 d=normalize(vD);float h=max(0.,d.y),g=max(0.,dot(d,glowDir));
  vec3 air=mix(hor,mid,smoothstep(.0,.39,h));
  air=mix(air,top,smoothstep(.22,.97,h));
  float noon=1.-stars;
  air*=.43+1.28*noon;
  vec3 sun=glowCol*(.24*pow(g,3.)+.7*pow(g,12.)+3.9*pow(g,155.)+14.*smoothstep(.99976,.99994,g));
  vec2 uv=d.xz*1.58/(h+.12)+vec2(time*.004,2.57);
  float a=0.,b=0.;
  if(ready<.5||h<.124){a=mass(uv);b=mass(uv+glowDir.xz*.16+vec2(.058,.1));}
  float vapor=smoothstep(.462,.675,a)*smoothstep(0.,.13,h);
  float facing=clamp(.66+4.*(a-b),.16,1.3);
  vec3 cloudTint=mix(vec3(.41,.53,.69),vec3(1.43,1.37,1.26),facing);
  vec3 c=mix(air+sun,cloudTint*day*(1.3+pow(g,9.)*2.1)+sun*.18,vapor);
  // Keep the solar azimuth on the key light. Ease through solar noon
  // with the same horizontal direction used to cast the tree shadows.
  vec2 pano=vec2((atan(d.z,d.x)-atan(glowDir.z,glowDir.x))*.15915494+.52+time*.000039,asin(min(1.,h))*.31830989+.5);
  vec2 dx=dFdx(pano),dy=dFdy(pano);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 clouds=textureGrad(dome,pano,dx,dy).rgb;
  if(front>.001)clouds=mix(clouds,textureGrad(squall,pano,dx,dy).rgb,front);
  // Approximate single scattering. Forward Mie lobe for moist air, broad
  // Rayleigh lobe for the blue vault. Suppress the hot disc under cloud.
  float mu=dot(d,glowDir),veil=weather.z;
  float rayleigh=.05968*(1.+mu*mu);
  float mie=.03142/pow(max(.048,1.6084-1.56*mu),1.5);
  vec3 scatter=(vec3(.21,.41,.81)*rayleigh+glowCol*mie*.074)*day;
  float optical=exp(-h*(6.4-2.7*veil));
  clouds=mix(clouds,vec3(dot(clouds,vec3(.21,.72,.07)))*vec3(.76,.85,.96),veil*.93);
  // Reserve the bright central disc for the direct sun. The scans
  // supply the diffuse layer through the rise and fall of the light.
  clouds=min(clouds,vec3(.75,.79,.84));
  float cloudiness=smoothstep(.31,.77,clouds.r);
  clouds=mix(clouds*vec3(.64,.8,.96),clouds,cloudiness);
  clouds=mix(clouds,clouds*vec3(1.47,1.08,.72),.86*(1.-smoothstep(.0,.31,glowDir.y)));
  sun*=mix(.045,1.,weather.y)*(1.-.91*veil);
  vec3 light=mix(vec3(.57,.71,.9),vec3(1.,1.,.98),day);
  c=mix(c,clouds*light*day*weather.x+sun,ready*smoothstep(.002,.124,h)*(.65+.35*noon));
  c=mix(c+scatter*(.53+.47*optical),hor,clamp(optical*(.14+.24*veil),0.,1.));
  c+=vec3((1.-veil)*step(.9982,randomAt(floor(d.xz*381.)))*stars*smoothstep(.13,.33,h));
  // Resolve the terminator on a sphere. Phase and illumination are
  // shared with the directional light, including over the water.
  vec3 east=normalize(cross(nightDir,vec3(0.,1.,0.)));
  vec2 disc=vec2(dot(d,east),dot(d,cross(east,nightDir)))/.027;
  float r=dot(disc,disc),mz=sqrt(max(0.,1.-r));
  float moon=max(0.,dot(d,nightDir));
  float phaseLight=.5-.5*cos(phase);
  float lunar=smoothstep(-.075,.075,disc.x*sin(phase)-mz*cos(phase));
  float opacity=mix(1.,.32,smoothstep(.35,.96,clouds.r));
  float relief=0.;if(r<1.1&&moon>.9&&stars>.001)relief=.61+.31*mass(disc*5.)+.17*cloud(disc*26.);
  vec3 tintMoon=vec3(.57,.74,1.);
  c+=stars*tintMoon*phaseLight*(.079*pow(moon,42.)+.33*pow(moon,617.))*opacity;
  c=mix(c,tintMoon*(.012+2.7*relief*lunar),stars*opacity*(1.-smoothstep(.77,1.09,r))*step(.9,moon));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
 m.needsUpdate=true
 return update
}
export function hoofShade(world,shade){
 const g=new T.PlaneGeometry(1,1);g.rotateX(-Math.PI/2)
 const patch=new T.InstancedMesh(g,shade,64),shape=new T.Object3D()
 patch.frustumCulled=false;patch.castShadow=patch.receiveShadow=false
 world.add(patch)
 return (herd,pos)=>{
  let n=0
  for(const a of herd){
   if(!a.root.visible||a.hp<=0||a.root.position.distanceToSquared(pos)>700)continue
   for(const b of a.legs){
    if(!b.plant)continue
    const lift=Math.sin(b.f*Math.PI)
    const size=(a.big?1.11:a.guard?.77:.62)*a.scale*(1-.96*lift)
    shape.position.copy(b.plant);shape.position.y+=.02-lift*.22*a.scale
    shape.rotation.set(b.slope||0,b.heading,b.bank||0,'YXZ')
    shape.scale.set(size,1,size*1.29);shape.updateMatrix();patch.setMatrixAt(n++,shape.matrix)
   }
  }
  patch.count=n;patch.instanceMatrix.needsUpdate=true
 }
}
