// Use the same set of ground scans throughout a catchment. Their distribution,
// cut by grade and local humidity, gives each watershed a different character.
export function catchment(load) {
 const maps={}
 for(const name of ['duff','talus','wash','moor']){
  maps[name+'Map']={value:load(name)}
  maps[name+'N']={value:load(name+'_n',false)}
 }
 return shader=>{
  Object.assign(shader.uniforms,maps)
  shader.fragmentShader='uniform sampler2D duffMap,duffN,talusMap,talusN,washMap,washN,moorMap,moorN;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec2 hUV=vMapUv*.85;
    vec2 mUV=vec2(-vMapUv.y,vMapUv.x)*.64;
    vec2 sUV=vMapUv*1.56;
    vec2 tUV=vMapUv*.91;
    vec3 detritus=texture2D(duffMap,hUV).rgb;
    vec3 lowland=texture2D(moorMap,mUV).rgb;
    vec3 mineral=texture2D(washMap,sUV).rgb;
    vec3 volcanic=texture2D(talusMap,tUV).rgb;
    float forestEdge=sin(shoreP.x*.24+shoreP.y*.08)*.17+.19*sin(shoreP.y*.73+.22*shoreP.x);
    float breakup=1.28*(detritus.g-.06)+.61*(trail-.12)+.079*wrinkle+.22*(jumble-.32);
    float grade=smoothstep(.15,.56,length(vec2(dFdx(beachY)/max(.001,length(dFdx(shoreP))),dFdy(beachY)/max(.001,length(dFdy(shoreP))))));
    float high=smoothstep(.42,.93,beachY+breakup*.48+.19*forestEdge);
    float swathe=smoothstep(.21,.76,-shoreP.x*.15+forestEdge+breakup);
    float field=smoothstep(.19,.84,high+.66*swathe+.44*breakup-.35*wet)*smoothstep(.17,.55,beachY);
    float bog=smoothstep(.91,2.1,beachY+breakup+forestEdge*.84)+.4*smoothstep(3.,16.,shoreP.y)+.41*clearing;
    float wetland=clamp(bog,0.,1.);
    float ledge=smoothstep(1.7,3.8,beachY+.88*breakup+1.6*forestEdge+2.*grade-.92*clearing);
    ledge=max(ledge,.67*grade*high);
    float salt=smoothstep(.06,.32,localAO.r);
    float cavities=.5+.5*localAO.r;
    float breakupLarge=texture2D(talusMap,vec2(vMapUv.y,vMapUv.x)*.143).r;
    float gleam=mix(.88,1.3,smoothstep(.02,.23,breakupLarge));
    // Damp along the shore, shell sand loses warmth in shadows.
    vec3 beach=diffuseColor.rgb*vec3(.77,.94,1.36);
    beach=mix(beach,vec3(2.26,2.05,1.83)*mineral*cavities,(1.-wet)*.32);
    vec3 leafSoil=mix(detritus*vec3(1.83,1.81,1.77),lowland*vec3(1.38,1.49,1.15),wetland);
    vec3 greenSoil=texture2D(moorMap,hUV*.42+vec2(.21,.4)).rgb;
    leafSoil=mix(leafSoil,greenSoil*vec3(.64,1.11,.57),.22*wetland);
    vec3 dirt=mix(leafSoil,volcanic*vec3(1.14,1.06,1.04),ledge*.95);
    dirt=mix(dirt,lowland*vec3(2.2,1.97,1.06),clearing*.43);
    // A tall terrace need not be bare rock. Keep the red ironstone
    // exposed in the cut and let the gentler faces hold grass or duff.
    if(shoreP.x< -112.){
     float reach=-shoreP.x+breakup*2.+3.2*forestEdge;
     float valley=smoothstep(113.,131.,reach)*(1.-smoothstep(165.,184.,reach));
     float split=smoothstep(165.,184.,reach)*(1.-smoothstep(216.,234.,reach));
     float crown=smoothstep(216.,234.,reach);
     float grassBank=smoothstep(.04,.31,greenSoil.g+.24*breakup);
     vec3 grove=mix(detritus*vec3(1.48,1.6,1.13),lowland*vec3(.76,1.41,.63),grassBank);
     vec3 steppe=mix(lowland*vec3(1.75,1.35,.62),mineral*vec3(1.15,.88,.57),.22+.46*grade);
     dirt=mix(dirt,grove,valley*(1.-grade*.71));
     dirt*=mix(vec3(1.),vec3(1.27,.83,.66),split);
     dirt=mix(dirt,steppe,crown*(.63+.2*grassBank));
     ledge*=1.-(crown+valley)*.68*(1.-grade);
    }
    diffuseColor.rgb=mix(beach,dirt*gleam*cavities*(.94+.39*loam)*mix(vec3(1.),vColor,.18),field);
    diffuseColor.rgb*=.79+.21*salt;
   `)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 duneSlope=texture2D(washN,sUV).xy*2.-1.;
    vec2 debrisSlope=texture2D(duffN,hUV).xy*2.-1.;
    vec2 moorSlope=texture2D(moorN,mUV).xy*2.-1.;
    vec2 rockSlope=texture2D(talusN,tUV).xy*2.-1.;
    vec2 surface=mix(debrisSlope,vec2(moorSlope.y,-moorSlope.x),wetland);
    surface=mix(.22*duneSlope,mix(surface,rockSlope,ledge),field);
    vec3 deltaN=mat3(viewMatrix)*vec3(surface.x,0.,surface.y);
    normal=normalize(normal+(deltaN-normal*dot(normal,deltaN))*.84);
   `)
 }
}
