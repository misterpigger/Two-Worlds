import * as T from 'three'

// Only the animated trunk and jaw meshes use this shader. Project the hide
// in the undeformed cage, then transport its slopes into the view-space
// tangent plane. A flexing knee doesn't swim across the pattern.
import {picks,variant,onVariant} from './choices.js'
const patterns=new Map()
function coatChoice(mark){
 const id='hide-'+mark
 if(!patterns.has(id)){
  const uniform={value:picks[id]??variant('skin')}
  patterns.set(id,uniform)
  const update=()=>{uniform.value=picks[id]??variant('skin')}
  onVariant(id,update);onVariant('skin',update)
 }
 return patterns.get(id)
}
let sharedTile
export function integument(crested=false,rex=false,mark='wild'){
 const style=coatChoice(mark)
 const plume=['quill','mane','plume','wing','scythe'].includes(mark)
 const raised=['trident','star','shield','club','thorn','shieldclub','plate','tines','lance'].includes(mark)
 const seed=[...mark].reduce((h,ch)=>(h*31+ch.charCodeAt(0))>>>0,0)
 const tile=sharedTile??=new T.TextureLoader().load(new URL('./animals/dermis.webp',import.meta.url).href)
 tile.wrapS=tile.wrapT=T.RepeatWrapping
 tile.anisotropy=4
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.72,side:T.DoubleSide})
 coat.customProgramCacheKey=()=>rex?'tyrannosaur':crested?'walkeri-dry-scales':plume?'vanes':raised?'scutes':'dermis'
 coat.onBeforeCompile=s=>{
  s.uniforms.dermis={value:tile};s.uniforms.coatStyle=style;s.uniforms.coatRate={value:.88+(seed%29)*.01}
  s.vertexShader='attribute vec3 resting,bindNormal; varying vec3 restNormal; varying vec3 hideP;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   hideP=resting;restNormal=bindNormal;
  `)
  s.fragmentShader=(rex?'#define REX\n':crested?'#define SCUTE_SKIN\n':plume?'#define VANES\n':raised?'#define RAISED\n':'')+'uniform float coatStyle,coatRate; varying vec3 restNormal; uniform sampler2D dermis; varying vec3 hideP;\n'+s.fragmentShader
   .replace('#include <map_fragment>',`
    vec3 dp=dFdx(hideP),dq=dFdy(hideP);
    vec3 faceAxes=abs(restNormal);
    faceAxes*=faceAxes;
    vec3 w=faceAxes/max(dot(faceAxes,vec3(1.)),1.e-24);
    vec3 sx=texture2D(dermis,hideP.zy).rgb,sy=texture2D(dermis,hideP.xz).rgb,sz=texture2D(dermis,hideP.xy).rgb;
    float pigment=dot(w,vec3(sx.b,sy.b,sz.b));
    float exposure=texture2D(dermis,hideP.zy*.21+hideP.xx*.13).b;
    diffuseColor.rgb*=max(.15,.38+pigment*.76+.26*(exposure-.70));
    diffuseColor.rgb*=mix(vec3(.84,.9,.98),vec3(1.08,1.02,.92),smoothstep(.41,.94,exposure));
    // Broader plates and fine uneven colour. Suppress high-frequency
    // normal variation when it becomes smaller than a pixel.
    float falloff=1.-smoothstep(.007,.041,max(length(dp),length(dq)));
    vec2 UV=vec2(hideP.z+.23*hideP.x,hideP.y-.42*hideP.x);
    vec3 scaleTile=texture2D(dermis,UV*.387+vec2(.17,.8)).rgb;
    float mottle=smoothstep(.35,.91,scaleTile.b);
    #ifdef REX
    // Separate pebbled flanks from the coarser rugose facial shields.
    vec3 uv3=hideP*.503;
    uv3+=.023*vec3(sy.b,sz.b,sx.b);
    vec3 front=texture2D(dermis,uv3.xy).rgb,side=texture2D(dermis,uv3.zy).rgb,top=texture2D(dermis,uv3.xz).rgb;
    vec3 plate=front*w.z+side*w.x+top*w.y;
    float lip=smoothstep(.33,.75,plate.b);
    float relief=1.-smoothstep(.018,.086,max(length(dp),length(dq)));
    diffuseColor.rgb*=mix(.88+.28*mottle,(.73+.34*lip)*(.9+.16*plate.b),relief);
    diffuseColor.rgb*=mix(vec3(.76,.88,1.02),vec3(1.12,1.01,.92),smoothstep(.45,.87,exposure));
    #else
    diffuseColor.rgb*=mix(vec3(.63,.65,.67),vec3(1.26,1.195,1.14),mottle);
    diffuseColor.rgb*=.91+.22*smoothstep(.43,.88,pigment);
    #endif
    #ifdef SCUTE_SKIN
    // A lower-frequency field of scutes over a fine granular hide.
    // The thin dark furrows lose contrast at grazing angles and distance.
    float closeView=1.-smoothstep(.004,.029,max(length(dp),length(dq)));
    vec3 scute=texture2D(dermis,(hideP.zy+.24*hideP.xx)*.60).rgb;
    float rim=smoothstep(.35,.76,scute.b);
    diffuseColor.rgb*=mix(1.,.51+.65*rim,.68*closeView);
    diffuseColor.rgb*=mix(vec3(.84,.9,.98),vec3(1.14,1.08,.95),smoothstep(.49,.85,scute.b));
    #endif
    // Markings stay attached to the rest mesh. Break up both the boundary
    // and the interior with the scale atlas, fading fine lines at distance.
    vec3 dapple=hideP.xyz+vec3(sx.b,sy.b,sz.b)*.043;
    vec2 hUV=vec2(dapple.z+.24*abs(dapple.x),dapple.y+.21*abs(dapple.x));
    // Retain the large-scale countershading baked into the body
    // without stacking two sets of dark bars over its shoulders.
    float broad=dot(vColor.rgb,vec3(.29,.57,.14));
    float lightness=dot(diffuseColor.rgb,vec3(.29,.57,.14));
    lightness=mix(lightness,broad,.53);
    lightness=mix(lightness,sqrt(max(lightness,0.))*.47,.49);
    float breakup=(exposure-.67)*2.1+(pigment-.61)*.37;
    float bandWidth=max(.075,length(fwidth(hUV))*3.);
    vec3 stained=vec3(lightness);
    hUV+=.058*vec2(sin(hUV.y*5.2+hUV.x*2.7),sin(3.2*hUV.x+2.3*hUV.y));
    hUV+=.044*(scaleTile.rg-.5);
    if(coatStyle<.5){
     float slash=sin(hUV.x*10.*coatRate+sin(hUV.y*5.)+.96*sin(hUV.x*6.4)+breakup*2.7);
     float bar=smoothstep(.35-bandWidth,.35+bandWidth,slash+breakup*.8);
     stained*=mix(vec3(1.5,.965,.61),vec3(.385,.285,.215),bar*.84);
    }else if(coatStyle<1.5){
     vec2 cell=hUV*vec2(2.94,3.8);
     cell.x+=floor(cell.y)*.5;
     vec2 grid=floor(cell);
     vec2 jitter=fract(sin(vec2(dot(grid,vec2(13.45,25.81)),dot(grid,vec2(79.4,44.38))))*1597.9);
     float radius=length(fract(cell)-.5+(jitter-.5)*.24)+breakup*.18;
     float ring=(1.-smoothstep(.032,.077+bandWidth*.45,abs(radius-.296)))*falloff;
     stained*=mix(vec3(.72,1.16,1.14),vec3(.23,.275,.25),ring);
     stained+=vec3(.43,.29,.12)*lightness*(1.-smoothstep(.12,.25,radius));
    }else if(coatStyle<2.5){
     float line=hUV.x*14.+hUV.y*8.+1.1*sin(hUV.x*9.-hUV.y*3.)+3.*breakup;
     float stripe=smoothstep(.24-bandWidth,.24+bandWidth,sin(line)+.41*sin(line*2.2));
     stained*=mix(vec3(.48,.51,.62),vec3(1.61,1.64,1.69),stripe);
    }else{
     float lichen=smoothstep(.41,.84,.42*exposure+.27*mottle+.31*sz.b+.18*sin(9.*hUV.y+3.*sin(hUV.x*2.)));
     stained*=mix(vec3(.385,.51,.254),vec3(1.46,1.45,.79),lichen);
    }
    // Keep the baked hue differences between crest, shields and flank.
    vec3 localHue=clamp(vColor.rgb/max(broad,.027),vec3(.39),vec3(1.82));
    vec3 nativeTone=.66*diffuseColor.rgb+.34*vColor.rgb;
    diffuseColor.rgb=coatStyle<.5?mix(nativeTone*1.07,stained*mix(vec3(1.),localHue,.65),.37):mix(nativeTone,stained,.68);
    #ifndef REX
    // Large marks are baked into the sculpt. Use the tile for local
    // scatter and relief without recolouring every breed in orange bars.
    vec3 localPigment=mix(vColor.rgb,nativeTone,.67);
    #ifdef VANES
     // Comb narrow filaments along the bind-pose tangent. The exposed
     // bill and feet keep the shorter, pebbled keratin texture.
     float quillFlow=hideP.y-.24*hideP.z+.23*abs(hideP.x)
                    +.013*sin(hideP.z*16.+4.*hideP.y)+.033*exposure;
     float nape=smoothstep(2.21,2.52,hideP.y)*smoothstep(.85,1.22,hideP.z);
     quillFlow=mix(quillFlow,hideP.z+.19*abs(hideP.x)+.051*hideP.y+.014*exposure,nape);
     vec2 downUV=vec2(quillFlow,mix(hideP.z+.27*hideP.y,hideP.y,nape));
     float veinFade=1.-smoothstep(.005,.024,fwidth(quillFlow));
     float filament=.5+.5*cos(quillFlow*334.+5.*pigment);

     vec3 vane=texture2D(dermis,downUV*vec2(1.87,.29)).rgb;
     localPigment*=mix(vec3(1.),vec3(.55+.64*vane.b),falloff);
     localPigment*=1.+.15*(filament-.5)*veinFade;
    #endif
    #ifdef RAISED
     vec3 driftP=hideP*.397+.018*vec3(sy.b,sz.b,sx.b);
     vec3 chipX=texture2D(dermis,driftP.zy).rgb,chipY=texture2D(dermis,driftP.xz).rgb,chipZ=texture2D(dermis,driftP.xy).rgb;
     vec3 chip=chipX*w.x+chipY*w.y+chipZ*w.z;
     localPigment*=mix(1.,.61+.56*smoothstep(.35,.76,chip.b),falloff);
    #endif
    diffuseColor.rgb=coatStyle<.5?mix(localPigment*1.04,diffuseColor.rgb,.22):diffuseColor.rgb;
    #endif
    vec3 slope=w.x*vec3(0.,sx.g-.5,sx.r-.5)+w.y*vec3(sy.r-.5,0.,sy.g-.5)+w.z*vec3(sz.rg-.5,0.);
   `)
   .replace('#include <normal_fragment_maps>',`
    vec3 dx=-dFdx(vViewPosition),dy=-dFdy(vViewPosition);
    vec3 xAxis=cross(dy,normal),yAxis=cross(normal,dx);
    float det=dot(xAxis,dx);
    #ifdef SCUTE_SKIN
    slope+=vec3(0.,scute.g-.5,scute.r-.5)*.49*closeView;
    slope*=1.53;
    #endif
    vec2 fillet=(scaleTile.rg-.5)*(.48+.48*falloff);
    slope+=vec3(.23*fillet.x-.42*fillet.y,fillet.y,fillet.x);
    #ifdef REX
    vec3 emboss=w.x*vec3(0.,side.g-.5,side.r-.5)+w.y*vec3(top.r-.5,0.,top.g-.5)+w.z*vec3(front.rg-.5,0.);
    slope=slope*.6+emboss*.81*relief;
    #endif
    #ifdef RAISED
     vec3 reliefNormal=w.x*vec3(0.,chipX.g-.5,chipX.r-.5)+w.y*vec3(chipY.r-.5,0.,chipY.g-.5)+w.z*vec3(chipZ.r-.5,chipZ.g-.5,0.);
     slope+=reliefNormal*falloff*.97;
    #endif
    #ifdef VANES
     slope=mix(slope,vec3(0.,vane.r-.5,vane.g-.5),falloff*.84);
     slope+=vec3(.02,.16,-.05)*veinFade*(filament-.5);
    #endif
    vec3 bump=(xAxis*dot(dp,slope)+yAxis*dot(dq,slope))*sign(det)/max(abs(det),1.e-12);
    normal=normalize(normal+mix(.23,.55,falloff)*bump/max(1.,length(bump)));
    roughnessFactor=clamp(1.04-.45*pigment-.162*mottle,.36,.91);
    #ifdef REX
    roughnessFactor=mix(.78,.385,lip*.59+.41*pigment);
    #elif defined(VANES)
    roughnessFactor=clamp(.97-.19*vane.b,.61,.96);
    #else
    roughnessFactor=clamp(.96-.22*pigment-.092*mottle,.54,.93);
    #endif
   `)
 }
 return coat
}
export function bindHide(g,density){
 const p=g.attributes.position.clone()
 for(let i=0;i<p.array.length;i++)p.array[i]*=density
 // Smooth rest normals keep projection weights continuous across triangles.
 if(!g.attributes.normal)g.computeVertexNormals()
 g.setAttribute('bindNormal',g.attributes.normal.clone())
 g.setAttribute('resting',p)
 return g
}
