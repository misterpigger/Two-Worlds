import {cfg} from './tuning.js'
import {refine} from './hand-detail.js'
import * as T from 'three'
// Indices, sculpt displacement (micrometres), delta normals and cavity / blood / pad / nail.
const sculpt=await fetch(new URL('./palms.bin',import.meta.url)).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null)
export function fitPalm(p){
 let hand
 p.model.traverse(o=>{if(o.isSkinnedMesh&&/^MH_Body_[A-D]$/.test(o.name))hand=o})
 if(!hand||!sculpt||sculpt.byteLength%18||hand.geometry.attributes.position.count!==14517)return
 const g=hand.geometry=hand.geometry.clone(),{position:q,normal:n}=g.attributes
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
 m.customProgramCacheKey=()=>key+'-palms24'
 m.onBeforeCompile=function(sh,r){
  pre.call(this,sh,r)
  sh.uniforms.skinStrength={get value(){return cfg.skin*.01}}
  sh.uniforms.uFolds={value:folds}
  sh.uniforms.uFurrows={value:pores}
  sh.vertexShader='attribute vec4 aManus;varying vec4 vManus;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvManus=aManus;')
  sh.fragmentShader='varying vec4 vManus;uniform float skinStrength;uniform sampler2D uFurrows,uFolds;\n'+sh.fragmentShader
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
    float bld=0.,dryA=0.;`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
    roughnessFactor=mix(roughnessFactor,clamp(.65+.16*cavity-.068*keratin-.13*pore,.52,.9),palm);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 rx=cross(dy,normal),ry=cross(normal,dx);
    float det=dot(dx,rx);
    normal=normalize(mix(normal,normalize(vNormal),arm*.83));
    float height=pore-1.84*creases+.28*low;
    vec3 grad=rx*dFdx(height)+ry*dFdy(height);
    normal=normalize(normal-grad*sign(det)*.000127*skinStrength*palm*(1.-.92*keratin)/max(abs(det),1.e-9));
   }`)
 }
 m.needsUpdate=true
}
