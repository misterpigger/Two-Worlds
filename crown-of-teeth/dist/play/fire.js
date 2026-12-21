import {heat} from './hearth.js'
// Combustion follows the end of the shaft. Its draft is measured in world
// coordinates so a flame inclines into the wake, even when the grip rolls.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {variant,onVariant} from './choices.js'
import {v,mat,group,mesh,terrain,cl} from './island.js'
import {torchFrame} from './grip-frame.js'
import {palmPoint} from './wrist.js'
import {trace,injury} from './anatomy.js'
const {cos,sin,PI,min,max,exp}=Math,tau=PI*2
let field
function turbulence(){
 if(field)return field
 const n=128,a=new Uint8Array(n*n)
 let seed=2175
 for(let i=0;i<a.length;i++){seed=Math.imul(seed,1664525)+1013904223|0;a[i]=seed>>>24}
 field=new T.DataTexture(a,n,n,T.RedFormat)
 field.wrapS=field.wrapT=T.RepeatWrapping
 field.minFilter=field.magFilter=T.LinearFilter
 field.needsUpdate=true
 return field
}
const sharedPlane=new T.PlaneGeometry(1,1)
// Four smaller plumes threaded between the billets. One draw call for
// all five layers. Their offsets stay in the log bed when the eye orbits.
const plumes=mergeGeometries(Array(5).fill(sharedPlane))
// Width, height, burn rate, and draft for pitch, dry reeds, a steady fat
// wick and a gust. All distances are metres relative to the glowing fuel.
const burn=[[1,1,1,0],[1.1,.84,1.29,.046],[.7,1.17,.7,0],[1.08,.94,1.16,.41]]
const tint=[0xffad59,0xffad59,0xffca80,0xffad6a]
function flame(host,size){
 const U={t:{value:0},gust:{value:v()},gain:{value:new T.Vector4()},noiseMap:{value:turbulence()},hearth:{value:+(size>1)},scaleM:{value:size},fuel:{value:0}}
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,uniforms:U,
  vertexShader:`
   uniform float scaleM;
   varying vec2 uv0;
   uniform vec3 gust;
   varying float drift,jet;
   void main(){
    vec4 origin=modelViewMatrix[3];
    jet=floor(float(gl_VertexID)/4.);
    float a=jet*1.5708+.53;
    if(jet>0.)origin+=modelViewMatrix*vec4(.18*cos(a),-.068,.18*sin(a),0.);
    vec3 stream=(viewMatrix*vec4(gust,0.)).xyz;
    drift=stream.x;
    float look=max(.24,length(viewMatrix[1].xy));
    uv0=vec2(uv.x-.5,(uv.y-.117)/.883);
    vec2 shift=vec2(uv0.x*.86,(uv0.y*.74)*look);
    shift+=stream.xy*(.27*max(0.,uv0.y));
    if(jet>0.)shift*=vec2(.324,.38+.065*sin(a));
    origin.xy+=shift*scaleM;
    origin.z+=(jet>0.?.024:.065)*scaleM;
    gl_Position=projectionMatrix*origin;
   }`,
  fragmentShader:`
   uniform float t,hearth,fuel;
   uniform vec4 gain;
   uniform sampler2D noiseMap;
   varying vec2 uv0;
   varying float drift,jet;
   float n(vec2 p){return texture2D(noiseMap,p*(1./128.)).r-.5;}
   float fractal(vec2 p){return n(p)+.52*n(p*2.15+8.41)+.24*n(p*4.44-4.1)+.14*n(p*8.15);}
   void main(){
    float x=uv0.x/gain.x, y=uv0.y/gain.y;
    float tt=t*gain.z+jet*7.9;
    vec2 q=vec2(x*12.,y*6.-tt*3.47);
    float h=max(y,.0);
    float shear=(n(vec2(tt*1.52,h*3.-tt*1.6))*.22+drift*.066)*h;
    q.x+=shear*10.;
    float swirl=fractal(q+vec2(tt*.69,.0));
    float warp=fractal(q*vec2(1.7,.76)+vec2(swirl,2.1-.94*tt));
    float w=(x+shear+warp*(.022+.123*h))/(1.+hearth*.58);
    float edge=abs(w)*5.62;
    float envelope=1.-1.74*h-edge-.27*edge*edge-.25*edge*(1.-smoothstep(.0,.03,h));
    float hot=envelope+(.17+.85*h)*swirl+(.33+.17*h)*warp;
    // Rising sheets separate into thin filaments, then peel off the tip.
    float split=n(vec2(q.x*1.22+warp*1.4,q.y*.58));
    hot+=split*smoothstep(.04,.31,h)*.61;
    hot+=n(q*vec2(4.,2.)+warp)*.09;
    if(fuel==1.){
     // Flames split around the dry stalks, then mix into the plume.
     float sheet=n(vec2(w*45.+warp*.93,h*4.-tt*1.83));
     hot+=.36*sheet+.13*n(vec2(w*77.,q.y*2.))-.08*h;
     hot-=.21*(1.-smoothstep(-.05,.14,h))*max(.0,.63+sheet);
    }
    if(fuel==2.)hot-=.18*abs(swirl);
    hot-=max(0.,-y)*12.;
    // The handheld bundle releases overlapping sheets of flame. Keep
    // the same tinder profile but break up its edge into a few thin tongues.
    float fold=0.;
    if(hearth<.5&&fuel==1.){
     fold=n(vec2(q.x*1.95+warp*2.0,q.y*.69-tt*.52));
     hot+=fold*.23+n(q*vec2(4.3,1.65)+warp*2.9)*.103;
     hot-=.13*max(0.,1.-y*7.)*(.54+n(vec2(x*54.,tt)));
    }
    float thickness=smoothstep(-.075,.23,hot)*(1.-smoothstep(.165,.26,abs(x)/(1.+hearth*.58)));
    float core=smoothstep(.15,.83,hot);
    vec3 flame=mix(vec3(1.,.049,.003),vec3(1.,.49,.018),smoothstep(.0,.44,hot));
    flame=mix(flame,vec3(1.,.968,.604),core);
    if(fuel==2.)flame=mix(flame,vec3(.11,.29,.88),.65*(1.-smoothstep(.0,.08,y)));
    vec2 glowPos=vec2(x+shear*.54,y-.117);
    float halo=(fuel==1.?.24:.38)*exp(-8.*length(glowPos))*smoothstep(-.13,-.03,y);
    float smoke=.15*smoothstep(.23,.52,y)*(1.-smoothstep(.52,.98,uv0.y))
      *smoothstep(-.2,.43,swirl+warp-.06)*max(0.,1.-abs(w)*4.1);
    float a=clamp(thickness+halo+smoke,.0,1.);
    if(jet>0.)a*=.68;
    if(a<.006)discard;
    if(fuel==1.)flame*=vec3(1.,.84+.16*core,.68+.23*core);
    if(hearth<.5&&fuel==1.){
     float body=smoothstep(.28,.65,hot+.21*fold);
     flame=mix(flame,vec3(1.,.936,.72),body*.71);
     flame*=vec3(1.,.864+.15*body,.67+.25*body);
    }
    vec3 color=mix(mix(vec3(1.,.18,.014),vec3(.079,.071,.061),smoke/max(.001,halo+smoke)),flame,thickness);
    gl_FragColor=vec4(color,a*(1.-smoothstep(.885,.99,uv0.y)));
    #include <colorspace_fragment>
   }`
 })
 const o=new T.Mesh(size>1?plumes:sharedPlane,mat);host.add(o);o.frustumCulled=false;o.renderOrder=4
 const embers=new T.BufferGeometry(),pts=new Float32Array((size>1?24:11)*3)
 embers.setAttribute('position',new T.BufferAttribute(pts,3))
 const sparks=new T.Points(embers,new T.ShaderMaterial({
  depthWrite:false,transparent:true,blending:T.AdditiveBlending,uniforms:U,
  vertexShader:`
   uniform float t,scaleM,fuel;uniform vec3 gust;
   varying float life;
   void main(){
    float f=float(gl_VertexID)+1.;
    float u=fract(t*(1.12+.26*sin(f*3.))+f*.1924);
    vec3 q=vec3(.065*sin(f*2.41+4.*u),u*.71+.02,.05*cos(f*1.49));
    q.xz+=gust.xz*u*.29;
    q.x+=u*sin(f+u*5.)*.069;
    vec4 p=modelViewMatrix[3]+viewMatrix*vec4(q*scaleM,.0);
    life=sin(u*3.141593)*(.51+.49*sin(f*14.+t*9.));
    if(fuel==2.)life*=.14;
    if(fuel==1.)life*=1.7;
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp((1.8+life*1.3)*scaleM/max(.12,-p.z),1.,4.);
   }`,
  fragmentShader:`
   varying float life;
   void main(){
    float a=1.-smoothstep(.08,.51,length(gl_PointCoord-.5));
    gl_FragColor=vec4(1.,.53,.14,life*a);
   }`
 }))
 sparks.frustumCulled=false;sparks.renderOrder=5;host.add(sparks)
 return (time,wind,source)=>{
  const mode=variant('flame'),profile=burn[mode]
  U.t.value=time;U.fuel.value=mode
  U.gain.value.fromArray(profile)
  U.gust.value.copy(wind)
  U.gust.value.x+=.1*sin(time*1.57)+profile[3]*(1.7+sin(time*2.4)*.43)
  if(source)source.color.setHex(tint[mode])
  return (.94+.063*sin(time*13*profile[2])+.047*sin(time*21.35+.46*sin(time*6.4)))*profile[0]**.42
 }
}
export function hearth(host){
 const anchor=group(host,0,.172,0)
 const update=flame(anchor,1.47),glow=heat(host,turbulence())
 const wind=v(.14,0,-.04)
 return (time,source)=>{glow(time);return update(time,wind,source)}
}
// A turned, irregular section defined by successive bands of varying
// radius, colour and eccentricity, with a continuous bark seam.
export function torchBody(id){
 const g=new T.Group,parts=[],coal=[]
 const ring=(stations,x=0,z=0,n=12,glowing=false,reed=-1)=>{
  const p=[],uv=[],rgb=[],index=[],c=new T.Color
  for(let j=0;j<stations.length;j++){
   const [y,r,color,dx=0,dz=0]=stations[j]
   for(let i=0;i<=n;i++){
    const a=tau*i/n
    const radius=r*(1+.064*sin(5*a+id)+.033*sin(2*a+y*14))
    // A hollow stalk splits along its grain. Vary the split across the rim,
    // tapering back to a straight section below the exposed flame front.
    const tip=reed<0?0:Math.min(1,Math.max(0,(j-7)*.5))
    const split=.0038*sin(a*2+reed*17)+.0023*cos(a*3+reed*2.7)+.004*sin(a+reed)
    p.push(x+dx+radius*cos(a),y+tip*split,z+dz+radius*sin(a))
    uv.push(i/n,y*1.83)
    c.setHex(color).multiplyScalar(.92+.092*sin(7*a+j*.61))
    rgb.push(c.r,c.g,c.b)
    if(i&&j){
     const u=j*(n+1)+i
     index.push(u-n-2,u-1,u,u,u-n-1,u-n-2)
    }
   }
  }
  const geo=new T.BufferGeometry
  for(const [k,a,d] of [['position',p,3],['uv',uv,2],['color',rgb,3]])geo.setAttribute(k,new T.Float32BufferAttribute(a,d))
  geo.setAttribute('lay',new T.Float32BufferAttribute(new Float32Array(p.length/3).fill(reed<0?0:.5),1))
  geo.setIndex(index);geo.computeVertexNormals()
  // Weld the normals alone. A smooth round stalk still needs a split UV.
  if(n>4)for(let k=0;k<p.length/3;k+=n+1){
   const normal=geo.attributes.normal,unit=v().fromBufferAttribute(normal,k).add(v().fromBufferAttribute(normal,k+n)).normalize()
   normal.setXYZ(k,unit.x,unit.y,unit.z);normal.setXYZ(k+n,unit.x,unit.y,unit.z)
  }
  ;(glowing?coal:parts).push(geo)
 }
 function cord(y,r,turns,twist,d,shade,slant=0,phase=0){
  // Let the cord track the non-round section instead of floating above it.
  const path=[]
  for(let i=0;i<=turns*18;i++){
   const a=tau*i/18+phase,t=i/18
   const R=r*(1+.023*sin(a*3+id)+.015*cos(a*7-t))
   path.push(v(cos(a)*R,y+t*twist+slant*sin(a-phase)+.00085*sin(a*2.1+t),sin(a)*R))
  }
  twine(path,turns*20,d,shade)
 }
 function twine(path,steps,d,shade){
  const curve=new T.CatmullRomCurve3(path)
  const q=new T.TubeGeometry(curve,steps,d,6,false)
  const pitch=curve.getLength()/(d*4.85)
  const attr=q.attributes.uv
  for(let i=0;i<attr.count;i++)attr.setX(i,attr.getX(i)*pitch)
  q.setAttribute('lay',new T.Float32BufferAttribute(new Float32Array(attr.count).fill(1),1))
  const n=q.attributes.position.count,color=new T.Color(shade),rgb=[]
  for(let i=0;i<n;i++){
   const v=.87+.13*sin(i*.27)+.06*cos(i*.822)
   rgb.push(color.r*v,color.g*v,color.b*v)
  }
  q.setAttribute('color',new T.Float32BufferAttribute(rgb,3));parts.push(q)
 }
 // Individual slivers follow the local grain. The grip and shaft share
 // the same bark, with the highest ridges worn smooth by the fingers.
 function strip(a,stations,w=.002){
  ring(stations.map(([y,r,c,d=0,k=1])=>[y,k*w,c,cos(a+d)*r,sin(a+d)*r]),0,0,4)
 }
 const base=[0x865131,0x93633b,0x684129,0x9e673c][id]
 ring([[-.202,.001,base,.01],[-.2,.014,base,.009],[-.172,.021,base,.007],[-.105,.019,base],[-.085,.016,base],[.09,.016,base],[.12,.021,base],[.2,.024,base,-.006],[.255,.027,base],[.34,.023,0x371b0f],[.35,0,0x1b130f]])
 for(let i=0;i<17;i++){
  const a=i*2.399,dy=.024*sin(i*8)
  const c=[0x3f261c,0x77411e,0xb0834d,0x623922][i%4]
  strip(a,[[-.172,.019+.007*cos(a),c,0,0],[-.107,.018,c,.09],[-.071+dy,.015,c,.06,.55],[.066+dy,.015,c,-.07,.6],[.126,.02,c,.05],[.212,.022-.006*cos(a),c,.13,0]],.0018)
 }
 cord(-.081,.016,9,.018,.0026,0x674529,.003)
 cord(-.129,.02,4,.004,.0021,0x80552d,-.002)
 cord(.101,.019,3,.005,.00255,0x9f713e,.002)
 if(id===0){
  ring([[.201,.024,base],[.245,.048,0x9f6136],[.292,.056,0xa46d43],[.339,.053,0x7c4527],[.378,.047,0x2a1812],[.393,.018,0x160e0a],[.4,0,0x201412]],0,0,22)
  cord(.234,.048,3,.01,.006,0xe3b878,.008)
  cord(.269,.054,6,.014,.009,0xb9874a,.011)
  cord(.272,.059,3,.024,.004,0x412814,-.017)
  cord(.351,.051,3,.008,.005,0x5c311c,-.004)
 }else if(id===1){
  // Dry rushes gathered around a resinous core. Each outer stalk
  // blackens and cracks at its own height. Short pieces of frayed
  // bast are trapped under the two bindings, with cut ends above.
  ring([[.121,.021,base],[.163,.03,0x613619],[.219,.036,0x60391e],[.284,.041,0x583216],[.327,.04,0x28150b],[.346,.036,0x1d0f09],[.355,.02,0x341506],[.359,0,0x1a110c]],0,0,19)
  // Shorter, thinner inner rushes settle into the bed as they burn.
  // Leave fissures between the tips so the bright core is still visible.
  for(let i=0;i<13;i++){
   const a=tau*i/13+.1,top=.368+.012*cos(i*83)
   ring([[.336,.006,0x180f08],[top-.012,.0061,0x180e09],[top-.004,.0059,0x1e1309],[top+.001,.0053,0x4c3824],[top+.0007,.003,0x23170e],[top-.004,0,0x0d0a07]],.031*cos(a),.031*sin(a),6,false,i)
  }
  for(let i=0;i<27;i++){
   const a=tau*(i+.083*sin(i*17))/27,x=cos(a),z=sin(a)
   const R=.0059+.00053*cos(23*i)
   const low=.153+.015*sin(i*4.4),high=.386+.029*cos(i*48)+.011*sin(i*31)
   const brown=[0xad713a,0xa9703f,0xddb172,0xa37b58,0xdfb774][i%5]
   const top=.05+.008*sin(i*2.4)
   const stalk=(y,r,c,k=1)=>[y,k*R,c,x*r,z*r]
   ring([stalk(low-.009,.021,0x583119,.16),stalk(low,.027,brown),stalk(.19,.03,brown),
         stalk(.236,.035,brown),stalk(.291,.039,brown),stalk(.323,.043,0x76421e),
         stalk(high-.027,top-.003,0x34281a),stalk(high-.016,top-.002,0x33231b),
         stalk(high-.006,top,0x1d1611,.95),stalk(high,top,0x675342,.88),
         stalk(high-.0002,top,0x392c21,.52),stalk(high-.008,top,0x130c09,.31),
         stalk(high-.011,top,0x100807,0)],0,0,8,false,i)
   // Light catches the interrupted node and a few frayed sheath fibres.
   const band=.217+.034*cos(i*19)
   const br=.032+.052*(band-.20)
   if(i%3!==1)ring([stalk(band-.003,br,0x714523,.89),stalk(band,br,0xc59758,1.08),stalk(band+.0014,br,0xa88454,1.09),stalk(band+.002,br,0x6a4631,.89)],0,0,7)
   if(i%2===0){
    strip(a,[[.202,.037,0x6a4122,.022,0],[.213,.039,0xddab65,-.023,.77],[.234,.043,0xba8d52,-.082,.68],[.253+.017*cos(i),.047,0xe0c18b,-.072,.42],[.286,.046,0x95612d,-.02,0]],.001)
   }
   if(i%4!==1){
    strip(a,[[high-.042,top-.002,0x15100b,.03,.3],[high-.033,top+.004,0x241d19,.031,.87],[high-.014,top+.007,0x3f3933,-.03,.86],[high-.001,top+.007,0x887568,.028,.7],[high+.003,top+.009,0x5c514b,.06,0]],.0016)
   }
   const r=top+.0047
   ring([[high-.016,.0001,0x630b00],[high-.01,.0012,0xe03103],[high,.0003,0xff8423]],x*r,z*r,4,true)
   const loose=.002+.012*(1+sin(i*79))
   strip(a+.104,[[.228,.038,brown,0,0],[.247,.041,brown,.065],[.277,.044,0xdda361,.012,.69],[.294,.044,brown,.01,.83],[.313,.047,brown,0,.72],[.323+loose,.047+loose*.63,0x53290c,.15,.44],[.348+loose,.044+loose*1.4,0x251408,.29,0]],.0021)
  }
  for(const [y,r] of [[.176,.036],[.288,.046]]){
   for(let j=0;j<5;j++){
    const c=[0x613a22,0xab7740,0x905e32,0xc48740,0x7d5027][j]
    cord(y+j*.0042,r+j*.00035,1,.002,.00267,c,.004,j*.11)
   }
   cord(y+.008,r+.004,1,.002,.0023,0x976435,-.011,.62)
   cord(y+.011,r+.004,1,.002,.0022,0xb5814a,-.011,.62)
   // Crossing hitch under the working end. Keep the two lashings at
   // slightly different angles and leave one short sprig hanging clear.
   const off=y<.2?1.27:1.04
   const knot=(h,rad,a)=>v((r+rad)*cos(off+a),y+h,(r+rad)*sin(off+a))
   twine([knot(.018,.001,.1),knot(.022,.005,.14),knot(.016,.006,.12),knot(.009,.007,.035),knot(.003,.007,-.07),knot(-.003,.009,-.071),knot(-.008,.009,-.021),knot(-.007,.01,.088),knot(-.001,.01,.113),knot(.009,.008,.077),knot(.014,.002,-.07)],15,.00232,0xc28d54)
   twine([knot(.018,.002,-.03),knot(.015,.006,-.08),knot(.011,.009,-.082),knot(.006,.011,.003),knot(.003,.012,.095),knot(-.003,.01,.029),knot(-.016,.009,.035),knot(-.021,.011,.076)],12,.00261,0xaf7944)
   for(let j=0;j<4;j++)strip(off+.08,[ [y-.02,r+.011,0x815323,0,1],[y-.023,r+.012,0xc69057,.017*cos(j),.82],[y-.028-.004*cos(3*j),r+.013+.003*sin(j),0xd19955,.032*(j-1),.47],[y-.031-.008*cos(3*j),r+.014+.004*sin(j),0xcda16e,.063*(j-1),0] ],.00112)
  }
 }else if(id===2){
  for(let i=0;i<5;i++){
   const a=i*1.257,x=cos(a),z=sin(a)
   ring([[.167,.013,0x79502d,x*.009,z*.009],[.23,.019,0x86522d,x*.018,z*.018],[.269,.022,0xd89a58,x*.031,z*.031],[.343,.021,0x995227,x*.067,z*.067],[.403+.022*cos(i),.012,0x291e17,x*.071,z*.071],[.42+.022*cos(i),.002,0x23170e,x*.072,z*.072]],0,0,8)
  }
  cord(.177,.037,5,.009,.006,0xc48d4b)
  cord(.26,.049,3,.009,.006,0x704526,.003)
  ring([[.285,.022,0x29180e],[.343,.061,0x4c2814],[.378,.061,0x2e180c],[.393,0,0x1d120c]])
 }else{
  cord(.209,.025,5,.009,.006,0xcb9b6b,.006)
  ring([[.248,.021,0x75381c],[.263,.043,0xbf6330],[.28,.045,0x8e4525],[.305,.071,0x99451d],[.351,.088,0xb0532e],[.362,.093,0x723417],[.371,.086,0x5c2410],[.37,.074,0x5c2410],[.343,.063,0x39211a],[.34,0,0x291d18]],0,0,26)
  ring([[.34,.047,0x271810],[.378,.036,0x331908],[.392,0,0x612c10]])
  cord(.321,.078,3,.007,.0049,0x3e2418)
 }
 for(let i=0;i<9;i++){
  const a=i*2.399
  ring([[.36,.009,0x9c1b02],[.381+.008*sin(i),.019,0xed3b01],[.402+.008*sin(i),.001,0xff6305]],.032*cos(a),.032*sin(a),6,true)
 }
 const q=mergeGeometries(parts)
 const burning={value:0}
 const m=mat(0xe6d4c8,{vertexColors:true,roughness:.92})
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute float lay; varying vec3 vBast; varying vec3 vShaft;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShaft=position;vBast=vec3(uv,lay);')
  s.uniforms.grainMap={value:turbulence()}
  s.uniforms.burning=burning
  s.fragmentShader='uniform sampler2D grainMap; uniform float burning; varying vec3 vShaft; varying vec3 vBast;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 wood=vec2(vShaft.x+.069*vShaft.z,vShaft.z-.08*vShaft.x)+vec2(.0016*sin(39.*vShaft.y));
   float vein=sin(wood.x*1980.+wood.y*498.+3.*sin(wood.y*733.));
   float hatch=sin(wood.y*1655.+wood.x*613.);
   float f=1.-smoothstep(.001,.006,length(fwidth(vShaft)));
   vec2 bark=vec2(length(wood)*.52+wood.x+.71*wood.y,vShaft.y*.11);
   float pith=texture2D(grainMap,3.8*bark).r-.5;
   float straw=texture2D(grainMap,14.*bark).r-.5;
   float lay=vBast.z;
   float cane=smoothstep(.15,.43,lay)*(1.-smoothstep(.59,.83,lay));
   float binder=smoothstep(.62,.85,lay);
   float thread=(vBast.x-vBast.y)*2.;
   float twist=cos(thread*6.283185);
   float micro=1.-smoothstep(.125,.52,fwidth(thread));
   float rope=.79+micro*(.26*twist-.10*cos(12.56637*thread))+.41*straw;
   float warp=.86+.23*sin(63.*vBast.x+.9*pith)+.17*straw;
   float shell=1.-.49*pow(.5+.5*cos(vBast.x*6.283185),3.);
   float ashLine=smoothstep(.314,.376,vShaft.y+.024*pith+.018*straw);
   vec2 surface=wood.xy*23.+vShaft.y*vec2(.13,.01);
   float ashNoise=texture2D(grainMap,vec2(surface.x+.61*surface.y,vShaft.y*8.)*.093).r;
   float fracture=texture2D(grainMap,vec2(surface.x-.42*surface.y,vShaft.y*14.)*.28).r;
   float flake=texture2D(grainMap,vec2(surface.x-.31*surface.y,vShaft.y*18.)*1.27).r;
   float fleck=smoothstep(.5,.91,ashNoise+.27*straw+.44*(fracture-.5)+.47*(flake-.5));
   float shadow=min(abs(vShaft.y-.185),abs(vShaft.y-.296));
   float occl=1.-.40*exp(-pow(shadow*46.,2.));
   diffuseColor.rgb*=1.+.63*pith+f*(.09*vein+.08*hatch+.54*straw);
   diffuseColor.rgb*=mix(1.,rope,binder);
   diffuseColor.rgb*=mix(1.,mix(1.,warp,.92*f)*(.81+.24*shell)*occl,cane);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.006,.005)+diffuseColor.rgb*.14+vec3(.084,.073,.065)*fleck,ashLine*.94);
   float relief=mix(.09*pith,twist*.17*micro,binder)+f*(straw*.04+cane*warp*.072);
  `).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Derivative bump in physical shaft coordinates. Keep the width of
   // the twine constant under perspective and fade finer fibres with LOD.
   vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
   vec3 cx=cross(dy,normal),cy=cross(normal,dx);
   float detT=dot(cx,dx);
   vec3 grad=sign(detT)*(dFdx(relief)*cx+dFdy(relief)*cy);
   normal=normalize(normal-min(.00072,.37*max(1e-12,abs(detT))/max(length(grad),1.e-10))*grad/max(abs(detT),1e-11));
  `).replace('#include <opaque_fragment>',`
   vec3 torchIrradiance=clamp(outgoingLight/max(diffuseColor.rgb,vec3(.001)),vec3(.0),vec3(128.));
   vec3 torchRollOff=torchIrradiance/(1.+torchIrradiance*vec3(.39,.58,.94));
   outgoingLight=diffuseColor.rgb*(vec3(.19,.132,.087)+torchRollOff);
   // The cut ends char from inside out. Let pinholes in the ash and
   // the gaps between stalks show the red of the bed below the flame.
   float emberLine=smoothstep(.34,.401,vShaft.y-.021*straw+.047*pith);
   float crack=fracture+.24*ashNoise+.44*(flake-.5)+.17*straw;
   float coal=smoothstep(.68,.92,crack);
   float spark=smoothstep(.93,1.12,crack);
   float rimGlow=emberLine*(.053+.61*pow(1.-cane,2.)+.54*coal+.24*spark);
   outgoingLight+=burning*rimGlow*(1.-.94*fleck)*vec3(1.,.017+.19*spark,.003);
   #include <opaque_fragment>`)
 }
 const bundle=mesh(g,q,m)
 const bed=mesh(g,mergeGeometries(coal),new T.MeshBasicMaterial({vertexColors:true}))
 bundle.castShadow=bed.castShadow=false
 if(id===1)bundle.onBeforeRender=()=>{burning.value=bed.visible?1:0}
 for(const o of parts.concat(coal))o.dispose()
 return g
}
export function brand({world,S,p,forward,gripHand,blockers,built,herd,items,bleed,audio,notice,friend}){
 const root=group(world),anchor=group(root,0,.389,0)
 const lamp=new T.PointLight(0xffbf78,0,9,2);world.add(lamp)
 const burn=flame(anchor,.616),models=[]
 const up=v(0,1,0),wake=v(),prev=v(),old=v()
 let mesh,held=false,x=0,y=0,u=0,w=0,age=1,cool=0,active=false
 function form(i){
  mesh?.removeFromParent()
  mesh=models[i]??=torchBody(i);root.add(mesh)
 }
 root.visible=false
 onVariant('torch',i=>{if(mesh)form(i)})
 function pause(){
  held=false;x=y=0;age=1
 }
 function input(name,e){
  if(name==='mousedown'&&e.button===0){
   if(!held&&age>.27){held=true;age=0;x=y=0}
   return true
  }
  if(name==='mouseup'&&e.button===0){held=false;return true}
  if(name==='mousemove'&&held){
   const turn=x+e.movementX*.005
   x=max(-1,min(1,turn))
   p.yaw-=(turn-x)*.72
   y=max(-1,min(1,y-e.movementY*.005))
   return true
  }
  return false
 }
 function hide(){if(active){active=false;pause();root.visible=false;lamp.intensity=0;u=w=0}}
 function tick(dt,pitch,t){
  if(!mesh)form(variant('torch'))
  age+=dt;cool=max(0,cool-dt)
  const was=active;active=true;root.visible=true
  // The winding motion is small. A quick tap drives the terminal end
  // forwards. A held drag takes over from the tap along the player's arc.
  const blend=1-exp(-dt*(held?15:10))
  u+=((held?x:0)-u)*blend;w+=((held?y:0)-w)*blend
  const impulse=sin(PI*cl((age-.036)/.29))**2*(1-cl(Math.hypot(u,w)*1.3))
  const stroke=cl(Math.hypot(u,w)*1.18+impulse+(held?.16:0))
  // The shoulder follows a backhand across the ribs but gaze stays on aim.
  // The base animation rebuilds the spine and neck on every physics step.
  if(stroke>.01&&p.bones.Spine1){
   const twist=-.56*impulse-.83*u
   p.bones.Spine1.rotateY(.083*twist)
   p.bones.Spine2.rotateY(.127*twist)
   p.bones.Neck.rotateY(-.183*twist)
   p.bones.Spine1.updateWorldMatrix(true,true)
  }
  const f=forward(),left=v(f.z,0,-f.x),s=p.bones.LeftArm.getWorldPosition(v())
  const elevation=max(-1.04,min(.58,pitch*.68+w*.76-.28*impulse))
  const swing=-u*.78+.21-.495*impulse
  const aim=f.clone().multiplyScalar(cos(swing)*cos(elevation)).addScaledVector(left,sin(swing)*cos(elevation))
  aim.y=sin(elevation)
  const hand=s.clone().addScaledVector(aim,.468+.11*stroke)
  hand.y+=(-.103+.011*sin(t*3.1))*(1-stroke)
  const axis=up.clone().multiplyScalar(1-.84*stroke).addScaledVector(aim,.58+.46*stroke)
  axis.addScaledVector(left,-.15*u+.041-.19*impulse).normalize()
  const end=hand.clone().addScaledVector(axis,.394)
  const pathEnd=end.clone().addScaledVector(axis,.055)
  const velocity=was?end.clone().sub(prev).multiplyScalar(1/dt):v()
  const dx=pathEnd.x-s.x,dz=pathEnd.z-s.z
  const reachXZ=Math.hypot(dx,dz),far=pathEnd.distanceTo(s)
  let depth=0,hit,animal
  // Find the first obstruction on the way out, never strike through a trunk.
  const solid=o=>{
   if(o.hp===0||Math.abs(o.x-s.x)>1.3+o.r||Math.abs(o.z-s.z)>1.3+o.r)return
   // Cast the reach against the trunk in plan. A rising swing can hit
   // anywhere along its height, even when the flame is above the wrist.
   const x=o.x-s.x,z=o.z-s.z,r=o.r+.062
   const along=(x*dx+z*dz)/(reachXZ||1),off2=x*x+z*z-along*along
   if(off2>=r*r)return
   const extent=Math.sqrt(r*r-off2)
   if(along+extent<=0||along-extent>reachXZ)return
   depth=max(depth,far*(1-max(0,along-extent)/(reachXZ||1)))
  }
  for(const b of blockers)solid(b)
  for(const b of built)for(const o of b.contacts)solid(o)
  for(const a of herd){
   if(!a.root.visible||a.root.position.distanceToSquared(s)>(1.23+a.scale*(a.big?9:4))**2)continue
   let h=trace(a,s,pathEnd)
   if(!h&&was&&prev.distanceToSquared(end)<.16&&stroke>.15)h=trace(a,prev,pathEnd)
   if(!h)continue
   const d=h.point.distanceTo(pathEnd)+.021
   if(d>depth){depth=d;animal=a;hit=h}
  }
  if(depth>0){
   const push=pathEnd.clone().sub(s).normalize()
   const correct=min(.32,depth)
   hand.addScaledVector(push,-correct)
   // Tilt the head up at the end of the available reach, instead of
   // wrenching the wrist backwards through the player's shoulder.
   if(depth>correct)axis.lerp(up,cl((depth-correct)/.34)).normalize()
   const speed=velocity.length()
   if(hit&&far-depth>.1&&(stroke>.08&&age<.253||held&&stroke>.21)){
    if(cool<=0&&speed>1.3&&animal.hp>0&&animal!==friend()&&!S.parked[animal.id]){
     const force=min(9.4,speed*1.09)
     hit.dir.copy(velocity).normalize()
     const result=injury(animal,hit,'club',force,items,bleed)
     p.useStamina(2.4);audio('hitLeather-1',.34);cool=.31
     notice(animal.def.ref+' · '+result.zone+' · '+Math.ceil(result.damage))
    }
   }
  }
  hand.y=max(hand.y,terrain(end.x,end.z)+.094-axis.y*.42)
  const pole=s.clone().addScaledVector(left,.27).addScaledVector(f,-.17);pole.y-=.326
  gripHand(p.bones,'Left',hand,f,axis,pole,p.armLen||[.309,.319],1.085,true)
  root.position.copy(p.bones.LeftHand?palmPoint(p.bones.LeftHand,-1,true):hand);torchFrame(root.quaternion,axis,f)
  prev.copy(end)
  anchor.getWorldPosition(lamp.position)
  const draft=was?old.clone().sub(lamp.position).multiplyScalar(.23/dt).clampLength(0,1.35):v()
  draft.y*=.32;old.copy(lamp.position)
  wake.lerp(draft,1-exp(-dt*12))
  lamp.position.y+=.189
  lamp.intensity=11.7*burn(t,wake,lamp)
 }
 return {input,pause,tick,hide,lamp}
}
