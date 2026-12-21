import * as T from 'three'

// Eroded sea cliffs behind the channel. The second crest appears in the
// saddles of the first. Colour follows slope and wetness down to the sea.
export function headland(world,canopy,weak,highland,rock,day,time){
 const {sin,cos,abs,exp,max,min}=Math
 const c=new T.Color(),up=new T.Color(0x273c2c),scree=new T.Color(0x47474a)
 // The same mesh and scan back the grove, the forest edge and the
 // high ridge. Build a full-height view and a shorter crossing crown so
 // the silhouette keeps its volume at grazing angles and on flyovers.
 const cards=new T.BufferGeometry()
 const points=[],UV=[],order=[],tones=[]
 for(let j=0;j<(weak?2:3);j++){
  const h=j===2
  for(let i=0;i<4;i++){
   const k=i%2-.5,l=i>>1
   points.push(j===1?0:k,h?.664+.12*k:l,j===1?k:h?l-.5:0)
   UV.push(k+.5,h?.38+.59*l:j?.25+.75*l:l)
   const f=h?.85:l?1.14:j?.52:.16
   tones.push(f,f,f)
  }
  const i=j*4
  order.push(i,i+1,i+2,i+1,i+3,i+2)
 }
 cards.setAttribute('position',new T.Float32BufferAttribute(points,3))
 cards.setAttribute('uv',new T.Float32BufferAttribute(UV,2))
 cards.setAttribute('color',new T.Float32BufferAttribute(tones,3))
 cards.setIndex(order);cards.computeVertexNormals()
 const leaf=new T.MeshLambertMaterial({map:canopy,vertexColors:true,side:T.DoubleSide,alphaTest:.22})
 leaf.onBeforeCompile=sh=>{
  sh.uniforms.elapsed=time;sh.uniforms.skyFill=day
  sh.vertexShader='uniform float elapsed;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   vec3 base=instanceMatrix[3].xyz;
   transformed.x+=.016*position.y*position.y*sin(elapsed*1.35+.53*base.x+.91*base.z);
  `)
  sh.fragmentShader='uniform float skyFill;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
   // Broadleaf transmission increases towards the unoccluded tips.
   outgoingLight=diffuseColor.rgb*skyFill*.58+outgoingLight*.82;
   #include <opaque_fragment>`)
 }
 const form=new T.Object3D(),q=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3()
 const escarpment=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:rock})
 escarpment.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 ridgePos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ridgePos=(modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader='varying vec3 ridgePos;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
   vec2 wall=vec2(ridgePos.x+ridgePos.z*.63,ridgePos.y-.19*ridgePos.x);
   float crag=texture2D(map,wall*.083).g;
   float bed=texture2D(map,wall*.178+vec2(.11*crag,0.)).r;
   float seam=smoothstep(.03,.61,crag+bed*.71);
   float crown=smoothstep(.03,.53,bed+.2*crag);
   diffuseColor.rgb*=mix(vec3(.72,.74,.76),vec3(2.33,2.14,1.96),seam);
   diffuseColor.rgb*=mix(vec3(.42,.48,.43),vec3(1.),smoothstep(.15,2.9,ridgePos.y+crag));
   diffuseColor.rgb+=vec3(.017,.041,.013)*crown;
   `)
 }
 // Deterministic area sampling on the rendered terrain, keeping root
 // points below the surface. Avoid seeding steep, salt-washed faces.
 function plant(m){
  m.material=escarpment
  m.updateMatrix()
  let seed=16335,ls=[]
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const {index,attributes:{position:p}}=m.geometry
  for(let j=0;j<index.count;j+=3){
   const i=index.getX(j)
   q.fromBufferAttribute(p,i);a.fromBufferAttribute(p,index.getX(j+1)).sub(q);b.fromBufferAttribute(p,index.getX(j+2)).sub(q)
   const area=Math.abs(a.x*b.z-a.z*b.x)*.5
   const trials=Math.floor(area*(weak?.288:.361)+rnd())
   for(let k=0;k<trials;k++){
    const s=Math.sqrt(rnd()),t=rnd()
    const base=form.position.copy(q).addScaledVector(a,s*(1-t)).addScaledVector(b,s*t).applyMatrix4(m.matrix)
    const {x,y,z}=base
    if(y<1.29||y>29)continue
    const rain=.51+.24*sin(.41*x+z*.17)+.18*cos(.69*z+.55*x)+.13*sin(1.11*z+.32*x)
    const exposure=Math.min(1,Math.max(0,(y-6)/17))
    if(rain<.072+.42*exposure+rnd()*.23)continue
    const h=(2.65+1.84*rnd()+1.44*rain)*(1-.65*exposure)*min(1,.15+.17*y)
    base.y-=.169*h
    form.rotation.y=rnd()*Math.PI
    form.scale.set(h*(1.12+.43*rnd()),h,h*(1.09+.25*rnd()))
    form.updateMatrix()
    ls.push([form.matrix.clone(),new T.Color().setRGB(2.03+1.59*rnd(),2.72+1.53*rain,1.69+.93*rnd())])
   }
  }
  if(!ls.length)return
  const stand=new T.InstancedMesh(cards,leaf,ls.length)
  for(const [i,[matrix,tone]] of ls.entries()){stand.setMatrixAt(i,matrix);stand.setColorAt(i,tone)}
  stand.name='Escarpment grove'
  world.add(stand)
 }
 if(highland)plant(highland)
 const clamp=v=>min(1,max(0,v))
 for(const [x,z,height,span,theta] of [[11,-76,33,86,.07],[-13,-62,21,54,-.22],[12,-53,13,57,.26],[64,-14,14,44,1.31],[-163,65,21,55,.07],[-215,-73,40,87,-.08],[-287,-58,17,32,.14]]){
  const g=new T.PlaneGeometry(1,1,weak?98:182,weak?14:35),p=g.attributes.position
  const colors=[],hues=[]
  for(let i=0;i<p.count;i++){
   let u=p.getX(i)*2,w=p.getY(i)*2,l=u*span
   const warp=u+.023*sin(w*5+u*7)+.003*sin(w*11+l)
   const shelf=(s,t)=>exp(-(((warp-s)/t)**2))
   const offset=.18*sin(x*2+theta)
   const mountain=.77*shelf(-.11+offset,.225)+.43*shelf(.18+offset,.164)+.52*shelf(-.51,.245)+.32*shelf(.72,.15)
   const ravine=abs(sin(l*.45+w*1.54)+.21*sin(l*1.49+w*3))
   const shape=mountain*(1-.71*abs(w))+.043*cos(l*2.7-w*.3)*sin(l*1.78)+.025*Math.cos(21*w+l*2.9)+.087*cos(15*warp+w)+.035*sin(33*warp-w*4)+.015*sin(l*2+w*3)
   const h=(shape+.061*ravine+.019*sin(l*3-w*7)+.014*cos(l*23+w*16))*height*(1-w*w)*clamp((1-abs(u))*6)
   p.setXYZ(i,l,-3+max(0,h),-w*(height*.64+3))
   hues.push(.32+.32*ravine+.28*sin(l*8+w*24))
  }
  g.computeVertexNormals()
  for(let i=0;i<p.count;i++){
   const h=p.getY(i),slope=g.attributes.normal.getY(i)
   c.copy(scree).lerp(up,clamp((slope-.21)*2+hues[i]*.37)).multiplyScalar((.57+hues[i]*.62)*(.52+.48*clamp(h/3)))
   colors.push(c.r,c.g,c.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  const m=new T.Mesh(g,escarpment)
  m.position.set(x,0,z);m.rotation.y=theta;plant(m);world.add(m)
 }

}
