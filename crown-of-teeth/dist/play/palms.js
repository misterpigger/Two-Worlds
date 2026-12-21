import {cfg} from './tuning.js'
import {refine} from './hand-detail.js'
import * as T from 'three'
// Indices, sculpt displacement (micrometres), delta normals and cavity / blood / pad / nail.
// Bind-space volumes and hemisphere visibility generated in Blender.
const relief=await fetch(new URL('./survivor/exposure.bin',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
const sculpt=await fetch(new URL('./palms.bin',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
export function fitPalm(p){
 let hand
 p.model.traverse(o=>{if(o.isSkinnedMesh&&/^MH_Body_[A-D]$/.test(o.name))hand=o})
 if(!hand||!sculpt||sculpt.byteLength%18||hand.geometry.attributes.position.count!==14517)return
 const g=hand.geometry=hand.geometry.clone(),{position:q,normal:n}=g.attributes
 const visibility=new Uint8Array(2*q.count)
 visibility.fill(255)
 for(let i=0;i<q.count;i++)visibility[2*i+1]=0
 if(relief?.byteLength===8*q.count){
  const shift=new Int16Array(relief),attr=new Uint8Array(relief)
  for(let i=0;i<q.count;i++){
   const j=i*4
   q.setXYZ(i,q.getX(i)+1e-6*shift[j],q.getY(i)+1e-6*shift[j+1],q.getZ(i)+1e-6*shift[j+2])
   visibility[2*i]=attr[8*i+6];visibility[2*i+1]=attr[8*i+7]
  }
  // Recover the low-frequency normal change, keeping split normals at UV cuts.
  const before=n.array.slice()
  g.computeVertexNormals()
  const blended=new T.Vector3()
  for(let i=0;i<q.count;i++){
   blended.fromArray(before,3*i).lerp(new T.Vector3().fromBufferAttribute(n,i),.43).normalize()
   n.setXYZ(i,...blended)
  }
 }
 g.setAttribute('aShelter',new T.BufferAttribute(visibility,2,true))
 const data=new Int16Array(sculpt),bytes=new Uint8Array(sculpt),rgba=new Uint8Array(4*q.count)
 const out=new T.Vector3()
 for(let j=0;j<data.length;j+=9){
  const i=data[j]
  q.setXYZ(i,q.getX(i)+1e-6*data[j+1],q.getY(i)+1e-6*data[j+2],q.getZ(i)+1e-6*data[j+3])
  out.set(n.getX(i)+data[j+4]/32767,n.getY(i)+data[j+5]/32767,n.getZ(i)+data[j+6]/32767).normalize()
  n.setXYZ(i,out.x,out.y,out.z)
  rgba.set(bytes.subarray(2*j+14,2*j+18),4*i)
 }
 g.setAttribute('aManus',new T.BufferAttribute(rgba,4,true))
 refine(g)
 const m=hand.material,pre=m.onBeforeCompile,key=m.customProgramCacheKey()
 const folds=new T.TextureLoader().load(new URL('./flexion.png',import.meta.url).href)
 folds.flipY=false
 const pores=new T.TextureLoader().load(new URL('./furrows.jpg',import.meta.url).href)
 pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.anisotropy=4
 m.customProgramCacheKey=()=>key+'-exposure-2'
 m.onBeforeCompile=function(sh,r){
  pre.call(this,sh,r)
  sh.uniforms.skinStrength={get value(){return cfg.skin*.01}}
  sh.uniforms.uFolds={value:folds}
  sh.uniforms.uFurrows={value:pores}
  sh.vertexShader='attribute vec4 aManus;attribute vec2 aShelter;varying vec2 vShelter;varying vec4 vManus;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvManus=aManus;vShelter=aShelter;')
  sh.fragmentShader='varying vec2 vShelter;varying vec4 vManus;uniform float skinStrength;uniform sampler2D uFurrows,uFolds;\n'+sh.fragmentShader
   // A shadow texel spans 44 mm at low settings. Filter visibility in
   // depth as well as across the light plane to avoid stair steps on skin.
   .replace('#include <shadowmap_pars_fragment>',`#include <shadowmap_pars_fragment>
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
    float skinShadow(sampler2D tex,vec2 size,float bias,float radius,vec4 coord){
      vec3 p=coord.xyz/coord.w;
      if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
      vec2 ij=p.xy*size-.5,base=floor(ij),t=fract(ij);
      float vis=0.,soft=(.018+22./size.x)/139.;
      for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){
        vec2 tap=vec2(float(x),float(y)),d=abs(tap-t);
        vec2 w=mix(.75-d*d,.5*pow(max(vec2(0.),1.5-d),vec2(2.)),step(.5,d));
        float z=unpackRGBAToDepth(texture2D(tex,(base+tap+.5)/size));
        vis+=w.x*w.y*smoothstep(-soft,soft,z-p.z-bias+soft*.43);
      }
      return vis;
    }
    #endif`)
   .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getShadow( directionalShadowMap','skinShadow( directionalShadowMap'))
   .replace('float bld=0.,dryA=0.;',`
    float arm=smoothstep(.43,.64,abs(vBind.x));
    float palm=smoothstep(.625,.745,abs(vBind.x));
    vec2 printUV=vec2(abs(vBind.x)+.31*vBind.y,vBind.z+.73*vBind.y)*17.;
    float pore=texture2D(uFurrows,printUV).r-.67;
    float keratin=smoothstep(.18,.78,vManus.a);
    vec2 palmUV=(vec2(abs(vBind.x),vBind.z)-vec2(.7,-.021))/vec2(.256,.128);
    float creases=texture2D(uFolds,palmUV).r;
    float low=texture2D(uFurrows,printUV*.18).r-.67;
    float cavity=vManus.r+creases*(.53-.29*keratin);
    vec3 handTint=mix(vec3(.94,.88,.84),vec3(1.13,.97,.92),vManus.b);
    handTint*=mix(vec3(1.),vec3(1.03,.82,.78),vManus.g);
    handTint=mix(handTint,vec3(.87,.75,.66),keratin);
    diffuseColor.rgb*=mix(vec3(1.),handTint*(1.-cavity*.57+pore*.27+low*.165),palm);
    float sheen=smoothstep(.33,.64,diffuseColor.g)*palm;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.201,.117)*(1.+.38*pore),sheen*.72);
    // Warm occlusion in creases, less sky on occluded eye sockets.
    float foldShadow=1.-vShelter.x;
    float shoreEar=smoothstep(.062,.076,abs(vBind.x)) * smoothstep(1.54,1.63,vBind.y);
    float fore=smoothstep(.11,.158,vBind.z)*smoothstep(1.54,1.63,vBind.y);
    float salt=smoothstep(.16,.36,low+pore*.65);
    vec3 sunTint=vec3(1.025,.937,.865)+vec3(.045,.018,.006)*salt;
    diffuseColor.rgb*=mix(vec3(1.),sunTint,smoothstep(.89,1.405,vBind.y));
    diffuseColor.rgb*=1.-vec3(.52,.67,.72)*foldShadow;
    diffuseColor.rgb*=1.-vec3(.12,.19,.23)*vShelter.y;
    diffuseColor.rgb*=1.+vec3(.15,-.04,-.06)*shoreEar;
    float facialZone=smoothstep(.058,.112,vBind.z)*smoothstep(1.47,1.56,vBind.y);
    vec2 sideFace=vec2(abs(vBind.x),vBind.y);
    vec2 orbit=(sideFace-vec2(.033,1.661))/vec2(.029,.016);
    vec2 malar=(sideFace-vec2(.047,1.623))/vec2(.029,.022);
    float orbitalShade=exp(-dot(orbit,orbit))*facialZone;
    float flush=exp(-dot(malar,malar))*facialZone;
    float bush=texture2D(uFurrows,vec2(vBind.x+vBind.z*.53,vBind.y)*1.8).r;
    float speck=texture2D(uFurrows,printUV*.41).r;
    float freckles=smoothstep(.19,.62,1.05-speck-.63*bush);
    float grit=clamp(.24+.27*low-.3*bush+.14*freckles,.0,.38);
    diffuseColor.rgb*=1.-grit*vec3(.69,.85,.82);
    diffuseColor.rgb*=1.-orbitalShade*vec3(.41,.44,.39);
    // A soft cheek-to-whisker falloff, close stubble and sideburn shadow.
    float chinLine=1.585+.045*smoothstep(.03,.07,abs(vBind.x))+.018*exp(-pow(abs(vBind.x/.022),2.));
    float cheek=smoothstep(.036,.073,vBind.z)*smoothstep(1.509,1.569,vBind.y)*(1.-smoothstep(chinLine-.01,chinLine+.025,vBind.y));
    float beardFade=cheek*(.715+.21*freckles+.32*pore)*smoothstep(.013,.029,length((sideFace-vec2(0.,1.601))*vec2(.73,1.7)));
    diffuseColor.rgb*=1.-beardFade*vec3(.69,.61,.53);
    // Where wisps part, shade the undergrowth at the sides of the skull.
    float earCap=smoothstep(.047,.064,abs(vBind.x))*(1.-smoothstep(.068,.106,vBind.z));
    float skullShade=earCap*smoothstep(1.678,1.694,vBind.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.076,.085,.097),skullShade);
    diffuseColor.rgb*=1.+flush*vec3(.046,-.104,-.09);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.89,.915,.96),smoothstep(.83,1.41,vBind.y));
    float bld=0.,dryA=0.;`)
   .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
     reflectedLight.indirectDiffuse*=1.-.43*foldShadow;
     reflectedLight.directSpecular*=1.-.44*foldShadow;
     reflectedLight.indirectSpecular*=1.-.62*foldShadow;
   `)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=clamp(roughnessFactor+.032-.055*fore+.16*foldShadow+.06*pore,.37,.84);
    roughnessFactor=mix(roughnessFactor,clamp(.65+.16*cavity-.068*keratin-.13*pore,.52,.9),palm);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 rx=cross(dy,normal),ry=cross(normal,dx);
    float det=dot(dx,rx);
    normal=normalize(mix(normal,normalize(vNormal),arm*.63));
    float height=pore-1.84*creases+.28*low;
    vec3 grad=rx*dFdx(height)+ry*dFdy(height);
    normal=normalize(normal-grad*sign(det)*.000127*skinStrength*palm*(1.-.92*keratin)/max(abs(det),1.e-9));
   }`)
 }
 m.needsUpdate=true
}
