// The stone circle is made from 13 separate 7x11 patches in art/camp.py.
// Vary their seating depth before instancing. UV seams stay coincident.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {cos,sin}=Math
export function seat(geometry){
 const p=geometry.attributes.position
 if(p.count!==13*77)return
 for(let i=0;i<13;i++){
  const a=i*Math.PI*2/13,c=cos(a),s=sin(a),h=.67+.185*cos(3.2*i+.6)+.112*sin(5*i+2)
  for(let j=i*77;j<(i+1)*77;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j),u=c*x-s*z-.49,v=c*z+s*x
   const warp=.048*sin(i*31)+.03*cos(22*v+4*i)+.105*u*sin(27*i)
   p.setXYZ(j,x+c*warp,.004+y*h+.17*u*sin(i*11)+.16*v*cos(i*8),z-s*warp)
  }
 }
 geometry.deleteAttribute('normal')
 geometry.computeVertexNormals()
 for(let j=0;j<p.count;j+=11){
  const n=geometry.attributes.normal
  const a=new T.Vector3().fromBufferAttribute(n,j).add(new T.Vector3().fromBufferAttribute(n,j+10)).normalize()
  for(let i of [j,j+10])n.setXYZ(i,a.x,a.y,a.z)
 }
}
const clock={value:0},cache=new WeakMap()
let clinker
function fragments(){
 if(clinker)return clinker.clone()
 // Ash flakes, coal chips and split pieces of rock bank the fire on the sand.
 const groups=[]
 for(let j=0;j<102;j++){
  const a=j*2.39996,ash=j<55,r=ash?.305+.094*cos(32*j):.497+.121*(.5+.5*sin(j*6.02))
  const k=.007+.023*(.5+.5*sin(j*9.73)),g=new T.IcosahedronGeometry(1,1)
  g.scale(k*1.3,k*(.61+.28*cos(j)),k*.87).rotateY(19*j).rotateX(.34*sin(j))
  const col=new T.Color(ash?0x403832:0x594e43).multiplyScalar(1+.47*sin(45*j))
  const rgb=new Float32Array(g.attributes.position.count*3)
  for(let i=0;i<rgb.length;i+=3)col.toArray(rgb,i)
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
  g.translate(r*cos(a),ash?.071:.002,r*sin(a))
  groups.push(g)
 }
 clinker=new T.Mesh(mergeGeometries(groups),new T.MeshStandardMaterial({roughness:.98,vertexColors:true}))
 clinker.receiveShadow=true
 return clinker.clone()
}
function finish(base,id,noise){
 if(!cache.has(base))cache.set(base,[])
 const set=cache.get(base)
 if(set[id])return set[id]
 const m=base.clone()
 m.emissive.set(0)
 m.roughness=.97
 m.customProgramCacheKey=()=> 'hearth26-'+id
 m.onBeforeCompile=sh=>{
  sh.uniforms.tFire=clock;sh.uniforms.fireNoise={value:noise}
  sh.vertexShader='varying vec3 site;varying vec2 grain;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n site=position;grain=uv;')
  sh.fragmentShader=`
  varying vec3 site;
  varying vec2 grain;
  uniform sampler2D fireNoise;
  uniform float tFire;
  float flake(vec2 p){return texture2D(fireNoise,p*.0078125).r;}
  `+sh.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb*=1.24;
    vec2 uvFire=site.xz+site.y*vec2(.31,.82);
    float rFire=length(site.xz);
    float mottling=flake(uvFire*26.);
    float grit=flake(uvFire*169.);
    float seam=flake(grain*vec2(36.,11.)+mottling*.87);
    float pulse=.88+.16*sin(8.7*tFire+uvFire.x*32.)+.081*sin(17.2*tFire+uvFire.y*22.);
    float warmth=1.-smoothstep(.15,.55,rFire);
    vec3 coalLight=vec3(1.,.129,.009)*pulse;
    ${id===0?`
     // Cool exposed mineral, ochre veins, a scorched inner rim.
     diffuseColor.rgb*=mix(vec3(.72,.74,.83),vec3(1.17,1.08,.94),mottling)*(.5+.75*grit);
     diffuseColor.rgb*=mix(.24,1.,smoothstep(.352,.525,rFire+.089*(mottling-.5)));
     diffuseColor.rgb*=.72+.28*smoothstep(-.01,.087,site.y);
     totalEmissiveRadiance+=coalLight*warmth*.16;
    `:id===4?`
     float heat=smoothstep(.32,.68,.33*seam+.67*mottling+.17*(grit-.5));
     totalEmissiveRadiance+=pulse*(1.9*heat+.17)*vec3(1.,.052+.25*heat,.004);
     diffuseColor.rgb*=.108;
    `:id===5?`
     diffuseColor.rgb*=.43+.75*grit;
     totalEmissiveRadiance+=coalLight*warmth*smoothstep(.48,.98,mottling)*grit;
    `:`
     // Black split bark broken by seams of glowing pitch and powdery grey ash.
     float burn=smoothstep(.05,.81,warmth+.4*(mottling-.5));
     float crack=1.-smoothstep(.011,.067,abs(seam-.27));
     float coal=smoothstep(.4,.83,.62*seam+.38*mottling);
     vec3 ash=vec3(.113,.097,.083)*(.6+grit)*coal;
     diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.51*grit),vec3(.009,.007,.006)+ash,burn);
     totalEmissiveRadiance+=coalLight*burn*(.014+.095*coal+crack*(.24+mottling)*.78)*(.68+.49*grit);
    `}
  `)
 }
 return set[id]=m
}
export function heat(host,noise){
 host.add(fragments())
 let last
 return t=>{
  clock.value=t
  if(last?.parent===host)return
  last=host.children.find(c=>c.name==='fire')
  if(!last)return
  last.children.forEach((m,j)=>{
   if(!m.isMesh||m.userData.beachRing)return
   // The alternate wood stacks are batched by material in camp.js.
   m.material=finish(m.material,m.userData.fireID??(j===1?0:j===2?4:1),noise)
  })
 }
}

// Reuse the gatherable stone's scan, UVs and normal map. One merged
// buffer per ring design is shared across all fires and placement ghosts.
export function beachRing(beach,style,watch){
 const ring=new T.BufferGeometry(),count=[13,10,9,16][style]
 watch('stone',()=>{
  const base=beach.shape,parts=[]
  base.computeBoundingBox()
  const size=base.boundingBox.getSize(new T.Vector3())
  for(let j=0;j<count;j++){
   const a=j*Math.PI*2/count+.024*sin(3*j),h=style===2?.18+.23*Math.max(0,sin(a)):.165+.034*cos(j*71)
   const g=base.clone().center()
   g.scale(3.21/count/size.x,h/size.y,(.207+.04*sin(j*87))/size.z)
   g.rotateX(.21*cos(j*83)).rotateZ(.18*sin(38*j)).rotateY(-a+Math.PI*.5+.26*cos(38*j)+(j%2)*Math.PI)
   const r=.49+.02*cos(j*4)
   g.translate(r*cos(a),h*.31,r*sin(a))
   const {position:p,color:c}=g.attributes
   for(let i=0;i<p.count;i++){
    const d=Math.hypot(p.getX(i),p.getZ(i))
    const ash=(.88+.11*cos(j*35))*(.36+.64*T.MathUtils.smoothstep(d,.36,.484))
    c.setXYZ(i,c.getX(i)*ash,c.getY(i)*ash,c.getZ(i)*ash)
   }
   parts.push(g)
  }
  ring.dispose();ring.copy(mergeGeometries(parts));ring.computeBoundingSphere()
 })
 return ring
}
