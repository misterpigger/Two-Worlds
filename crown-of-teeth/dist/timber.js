import {openCut} from './kerf.js'
import {variant} from './choices.js'
import * as T from 'three'
import {v,cl,terrain,mesh,mat,beam,group} from './island.js'

// A crosscut releases the two adjoining faces. A connected piece stays
// on the ground until every joint it touches has been cut.
export function timber({world,items,p,trees=[],riding,materials,S,save,notice,audio,chips,logSite}){
 const sap=mat(0xc99459),heart=mat(0x87562d),cut=mat(0xe4b775)
 const raw=mat(0xeec08b,{roughness:.92,vertexColors:true,flatShading:true})
 raw.onBeforeCompile=sh=>{
  sh.vertexShader='varying vec3 cutXYZ;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n cutXYZ=position;')
  sh.fragmentShader='varying vec3 cutXYZ;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float fibre=cutXYZ.x*387.+cutXYZ.z*513.+1.9*sin(cutXYZ.y*32.);
    float edge=.13*sin(fibre)+.065*cos(1.7*fibre)+.08*sin(.247*fibre);
    diffuseColor.rgb*=1.+edge*(1.-smoothstep(.85,3.,fwidth(fibre)));
   `)
 }
 const knots=[],{sin,cos,abs,min,max}=Math
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 const fresh=(on,r,z)=>{
  for(let i=0;i<3;i++){
   const cap=mesh(on,new T.CircleGeometry(r*(.96-.23*i),16),[sap,heart,cut][i],0,z+Math.sign(z)*i*.002,0)
   cap.rotation.x=-Math.sign(z)*Math.PI*.5
  }
 }
 // Elastic rotation about the root plate. Only disturbed palms are solved.
 const active=new Set(),axis=v()
 // Bend the stem above the roots. Only moving trees get a private
 // position buffer, and the original (including axe cuts) is kept intact.
 function relax(o){
  if(!o.flex)return
  const {top,stem,rest,leaf,pose}=o.flex
  stem.geometry.dispose()
  stem.geometry=rest
  leaf.position.copy(pose)
  delete top.userData.bow
  o.flex=null
 }
 function flex(o,bx,bz){
  if(!o.flex){
   const top=o.root.children[0],[stem,leaf]=top.children
   const rest=stem.geometry
   stem.geometry=rest.clone()
   o.flex={top,stem,rest,leaf,pose:leaf.position.clone()}
   top.userData.bow=v()
  }
  const {top,stem,rest,leaf,pose}=o.flex
  const c=cos(top.rotation.y),s=sin(top.rotation.y)
  const bow=top.userData.bow.set(c*bx-s*bz,0,s*bx+c*bz).multiplyScalar(3.92)
  bow.y=-.119*bow.lengthSq()
  const src=rest.attributes.position.array,dst=stem.geometry.attributes.position
  for(let i=0,j=0;i<dst.count;i++,j+=3){
   const u=cl(src[j+1]/5.6),t=u*u
   dst.setXYZ(i,src[j]+t*bow.x,src[j+1]+t*u*bow.y,src[j+2]+t*bow.z)
  }
  dst.needsUpdate=true
  stem.geometry.computeVertexNormals()
  leaf.position.copy(pose).addScaledVector(bow,.96)
 }
 function press(o,dir,load,leverage=1){
  if(o.kind!=='palm')return false
  active.add(o)
  const momentum=load*leverage/Math.pow(o.k,2.1)
  o.vx=(o.vx||0)+sin(dir)*momentum*.54
  o.vz=(o.vz||0)+cos(dir)*momentum*.54
  const strength=Math.pow(o.k,2.06)*(.17+.83*(o.hp/3)**1.39)
  if(o.hp>0&&load*leverage<strength)return false
  const yaw=Math.atan2(o.vx,o.vz)
  o.rate=min(1.86,.39+.36*Math.hypot(o.vx,o.vz))
  o.angle=Math.hypot(o.bx||0,o.bz||0)
  delete notches[o.id]
  S.stumps[o.id]={dir:yaw,joints:[false,false]}
  relax(o);logSite(o);save()
  return true
 }
 function ram(o,dir,energy){
  if(o.kind!=='palm'||o.recover>0||energy<.033)return false
  o.recover=.57
  const broken=press(o,dir,energy)
  if(energy>.19){
   const point=v(o.x,o.root.position.y+(broken?.39:1.42),o.z)
   chips(point,broken?sap:materials.wood)
   audio(broken?'crush-2':'crush-1',min(.55,energy*.39))
  }
  return broken
 }
 // A sliding scrape transmits little energy. Use only the component
 // moving into the trunk, and charge the mount for the momentum lost.
 function shoulder(a,o,nx,nz,heading,dt,drive,depth=0){
  const approach=a.speed*(sin(heading)*nx+cos(heading)*nz)
  // Loading the trunk with the muzzle also works at rest. Cap the
  // elastic impulse independently of the kinetic energy for fracture.
  if(depth>0&&o.kind==='palm'){
   const force=min(1,.21+depth*18+max(0,drive)*.14)
   active.add(o);o.pressure=max(o.pressure||0,force)
   o.vx=(o.vx||0)+nx*dt*14*force/o.k
   o.vz=(o.vz||0)+nz*dt*14*force/o.k
  }
  if(approach<=0)return false
  const square=Math.pow(a.scale/(a.big?1.48:2.14),2)
  const impact=approach*approach*(a.big?.239:.073)*square
  const normal=approach/max(.01,abs(a.speed))
  const dir=Math.atan2(nx,nz)
  // Sustained contact deflects a live trunk to an elastic equilibrium.
  // Resting against a tree cannot add up to a running impact.
  const forward=riding()===a&&drive>0&&normal>.23
  const strength=o.k**2.06*(.17+.83*(o.hp/3)**1.39)
  const speedRatio=approach/(a.big?1.65:4.98/Math.sqrt(a.scale))
  if(forward&&!depth){
   active.add(o)
   const force=min(1,drive/(a.big?1.65:3.26))*normal
   o.pressure=max(o.pressure||0,force)
   const bend=dt*(a.big?11.2:8.6)*force/o.k
   o.vx=(o.vx||0)+nx*bend
   o.vz=(o.vz||0)+nz*bend
  }
  // Strong, healthy palms resist everyday walking. A cut trunk can
  // still be brought down at a walk. Glancing shoulders slide off.
  const charge=speedRatio>1.17||o.hp<3
  const energy=charge?impact*1.13:min(strength*.62,impact*.61)
  if(energy>=strength)o.recover=0
  if(!ram(o,dir,energy))return false
  // Match angular speed at shoulder height to the normal speed left
  // after root failure. Otherwise a charging head can pass the trunk.
  a.speed*=max(.38,1-.59*o.k**2/max(.7,energy))
  const height=a.big?2.45:1.75
  o.rate=max(o.rate,min(2.94,approach/height*.92))
  a.vigor=cl((a.vigor??1)-.047*o.k)
  a.trauma=max(a.trauma||0,min(.22,.094*o.k))
  return true
 }
 function advance(dt){
  for(const o of active){
   o.recover=max(0,(o.recover||0)-dt)
   if(o.kind==='palm'){
    o.pressure=max(0,(o.pressure||0)-dt*1.36)
    const spring=47/o.k
    o.vx-=dt*(spring*(o.bx||0)+7.4*o.vx)
    o.vz-=dt*(spring*(o.bz||0)+7.4*o.vz)
    o.bx=(o.bx||0)+dt*o.vx;o.bz=(o.bz||0)+dt*o.vz
    const theta=min(.335,Math.hypot(o.bx,o.bz))
    if(theta===.335){
     const f=theta/Math.hypot(o.bx,o.bz)
     o.bx*=f;o.bz*=f;o.vx*=.68;o.vz*=.68
    }
    flex(o,o.bx,o.bz)
    o.root.quaternion.setFromAxisAngle(axis.set(o.bz,0,-o.bx).normalize(),theta*.30)
    if(!o.pressure&&!o.recover&&theta+Math.hypot(o.vx,o.vz)<.002){
     relax(o);active.delete(o);o.root.quaternion.identity()
    }
    continue
   }
   if(o.kind!=='falling'){active.delete(o);continue}
   const x=sin(o.dir),z=cos(o.dir),length=5.52*o.k
   // Gravity torque about a pin, with a higher centre of mass at the
   // crown. Resolve the first ground contact along the whole trunk.
   o.rate+=dt*(14.2/length*sin(o.angle+.06)-.077*o.rate*abs(o.rate))
   const tilt=o.angle+dt*o.rate,reach=sin(tilt)*length
   let limit=2.15
   if(tilt>.64)for(let i=2;i<=10;i++){
    const u=i*.1,h=terrain(o.x+reach*u*x,o.z+reach*u*z)-o.root.position.y
    limit=min(limit,Math.acos(max(-.95,min(.95,(h-(.082*u)*o.k)/(length*u)))))
   }
   // A log meeting another standing palm transmits part of the impulse.
   if(tilt>.31&&o.rate>0)for(const other of trees){
    if(other===o||other.kind!=='palm'||o.deflected?.has(other))continue
    const dx=other.x-o.x,dz=other.z-o.z,u=dx*x+dz*z,lateral=dx*z-dz*x
    if(u<.5||u>reach||abs(lateral)>other.r+.16*o.k||u*cos(tilt)>5.6*other.k*sin(tilt))continue
    ;(o.deflected??=new Set()).add(other)
    const transfer=.011*(u*o.rate*o.k)**2
    if(!ram(other,o.dir,transfer)){
     const yaw=Math.atan2(other.r+.19*o.k-abs(lateral),u)
     o.dir+=lateral>0?-yaw:yaw
     S.stumps[o.id].dir=o.dir
    }
    o.rate*=.76
   }
   if(tilt>1&&o.rate>0&&!o.hit&&dist(p.pos,o)<length+.4&&!riding()){
    const dx=p.pos.x-o.x,dz=p.pos.z-o.z,u=dx*x+dz*z
    if(u>.39&&u<reach&&abs(dx*z-dz*x)<.37+.16*o.k&&o.root.position.y+u/Math.tan(tilt)<p.pos.y+1.62){
     o.hit=true
     const power=min(5,u*o.rate*.56)
     p.shove(v(x,0,z),power);p.hp-=power*2.7
    }
   }
   o.angle=min(tilt,limit)
   o.root.quaternion.setFromAxisAngle(axis.set(cos(o.dir),0,-sin(o.dir)),o.angle)
   if(tilt<limit)continue
   if(o.rate>.64){
    audio('crush-3',min(.65,o.rate*.29))
    const xHit=o.x+x*reach*.86,zHit=o.z+z*reach*.86
    chips(v(xHit,terrain(xHit,zHit)+.16,zHit),materials.leaves)
    o.rate*=-.113
   }else{
    active.delete(o);down(o);save()
    if(dist(p.pos,o)<6.4)notice('Chop across the trunk at each third',3)
   }
  }
 }
 const notches=S.notches??={}
 function opening(o,record){
  const log=o.root.children[0].children[0]
  o.scar={log,original:log.geometry,bark:log.material,raw,...record}
  return o.scar
 }
 for(const o of trees)if(notches[o.id]&&!S.stumps[o.id]){
  const scar=opening(o,notches[o.id])
  o.hp=scar.hp;openCut(scar.log,scar)
 }
 function hitTree(o,point,yaw,speed,impact,lateral=false,wind=0){
  relax(o)
  const k=o.k
  const log=o.root.children[0].children[0],local=log.worldToLocal(point.clone())
  const cy=local.y+.057
  const radial=v(local.x-.42*(cy/5.6)**2,0,local.z-.091*sin(cy*1.23)).normalize()
  if(!o.scar){
   opening(o,{level:Math.max(.13,Math.min(4.9,local.y)),angle:yaw,x:radial.x,z:radial.z,depth:0,back:0})
  }
  const {level,angle,x,z}=o.scar
  // An oblique face cut and an opposing back cut leave a narrow hinge.
  // Glancing strokes and scattered cuts waste energy in the bark.
  const facing=radial.x*x+radial.z*z,height=local.y-level
  const same=abs(height)<.28&&facing>.53
  const back=facing<-.64&&height>-.08&&height<.29&&o.hp<2.22
  const square=impact?cl(impact.speed/max(speed,2.1)):1
  const steel=impact?.bit?1.12:.87
  const style=variant('chop')
  const heightChange=local.y-(o.scar.last??local.y)
  const edgeStep=abs(heightChange)
  const wedge=edgeStep>.073&&edgeStep<.36&&facing>.44
  // Every genuine contact cuts fibres. Reworking the same band advances
  // the existing wedge much faster, regardless of technique.
  const aligned=same||back
  let mark=o.scar.marks?.find(m=>abs(m.level-local.y)<.085&&m.x*radial.x+m.z*radial.z>.86)
  const technique=[1,wedge?1.19:1,lateral?1.18:1,1+.29*wind*wind][style]
  const focus=technique*(back?1.52:same?1.01+.28*cl(1-abs(height)/.28):.42)
  o.scar.last=local.y
  const bite=min(1.42,max(.18,speed*.16))*focus*steel*(.64+.36*square)/k**1.36
  o.hp=max(0,o.hp-bite)
  const scar=o.scar
  scar.style=style
  if(back)scar.back=cl(scar.back+.54*bite)
  else if(same)scar.depth=cl(scar.depth+bite*.39)
  if(!aligned){
   const marks=scar.marks??=[]
   if(!mark){
    if(marks.length>=8)marks.shift()
    marks.push(mark={level:local.y,x:radial.x,z:radial.z,depth:0})
   }
   mark.depth=min(.071,mark.depth+.009+.048*bite)
  }
  openCut(log,scar)
  notches[o.id]={level,angle,x,z,hp:o.hp,last:scar.last,depth:scar.depth,back:scar.back,marks:scar.marks,style}
  save()
  chips(point,sap);audio('crush-2',.21+.23*bite)
  const dir=angle+Math.atan2(sin(yaw-angle),cos(yaw-angle))*.26
  if(press(o,dir,.064*bite))notice('Stand clear of the fall',1.45)
  else if(!aligned)notice('Wood chipped · same spot cuts faster',1.25)
  else if(style===1&&!wedge)notice('Work the other lip of the notch')
  else if(style===2&&!lateral)notice('Sweep the edge sideways')
  else if(style===3&&wind<.65)notice('Lift the bit higher before the cut')
  else if(!style&&o.hp<1.6&&same)notice('Cut opposite, just above the notch',1.8)
  else if(!same)notice('Work the pale notch for a deeper cut',1.6)
 }
 function down(o){
  const k=o.k,X=sin(o.dir),Z=cos(o.dir),a=S.stumps[o.id]
  o.kind='felled';o.root.visible=false
  const at=d=>{const x=o.x+d*k*X,z=o.z+d*k*Z;return v(x,terrain(x,z)+(.223-.017*d)*k,z)}
  const stump=beam(world,materials.wood,at(0).add(v(0,-.25*k,0)),at(0).add(v(0,.15*k,0)),.28*k,.22*k,16)
  fresh(stump,.217*k,stump.geometry.parameters.height/2+.001)
  const bark=(o.scar?.bark||o.root.children[0].children[0].material).clone()
  bark.vertexColors=false
  const logs=[]
  for(let i=0;i<3;i++){
   if(a[i])continue
   const start=at(.08+i*1.7),end=at(1.78+i*1.7)
   const r=(.217-.027*i)*k
   const chunk=beam(world,bark,start,end,r,r-.027*k,20),{x,z}=chunk.position
   const len=chunk.geometry.parameters.height
   const endGrain=side=>fresh(chunk,side<0?r:r-.027*k,side*(len/2+.001))
   if(i===0||!a.joints||a.joints[i-1])endGrain(-1)
   if(i===2||!a.joints||a.joints[i])endGrain(1)
   const obj={x,z,kind:'log',root:chunk,trunk:o,i,joins:[],endGrain}
   logs[i]=obj;items.push(obj)
  }
  // Old saves contained already-separated logs.
  for(let i=0;i<2;i++)if(a.joints&&!a.joints[i]&&logs[i]&&logs[i+1]){
   const pt=at(1.78+i*1.7),r=(.191-.027*i)*k
   const join={...pt,i,a,pt,r,damage:a.work?.[i]||0,logs:[logs[i],logs[i+1]]}
   for(const part of join.logs)part.joins.push(join)
   knots.push(join)
   if(join.damage)splitMark(join)
  }
  if(a.joints&&!a.crown){
   const point=at(5.47),crown=group(world,point.x,point.y,point.z)
   const leaf=o.root.children[0].children[1].clone()
   crown.add(leaf);leaf.position.set(0,0,0);leaf.scale.set(.55,.28,.55)
   items.push({kind:'frond',id:'frond'+o.id,x:point.x,z:point.z,root:crown,stump:a})
  }
 }
 function splitMark(join){
  const A=join.logs[0].root
  if(join.mark){A.remove(join.mark);join.mark.geometry.dispose();join.mark=null}
  if(!join.damage||join.a.joints[join.i])return
  const g=new T.TorusGeometry(join.r,.004+.009*join.damage,5,20,1.3+2.25*join.damage)
  const mark=join.mark=mesh(A,g,cut,0,A.geometry.parameters.height/2-.012,0)
  mark.rotation.set(Math.PI/2,0,-.65-1.125*join.damage)
 }
 function crosscut(line,speed,pos,hit){
  if(hit){
   const links=hit.o.joins
   if(!links?.length)return false
   const best=links.reduce((a,b)=>a.pt.distanceToSquared(hit.point)<b.pt.distanceToSquared(hit.point)?a:b)
   return release(best,speed,hit.point,hit.bit)
  }
  for(const join of knots){
   if(join.a.joints[join.i]||dist(pos,join.pt)>2.24)continue
   const q=line.closestPointToPoint(join.pt,true,v())
   if(q.distanceTo(join.pt)>join.r+.29)continue
   return release(join,speed,q,true)
  }
  return false
 }
 function release(join,speed,q,edge){
   chips(q,cut);audio('crush-1',.39)
   const precision=cl(1-max(0,q.distanceTo(join.pt)-join.r)*2.65)
   join.damage+=min(1,speed/4)*(.27+.73*precision)*(edge?1:.94)
   ;(join.a.work??=[0,0])[join.i]=join.damage
   splitMark(join)
   if(join.damage<.96){notice(precision<.5?'Wood chipped · the split cuts faster':'Strike the pale split again');save();return true}
   join.a.joints[join.i]=true;splitMark(join)
   join.logs[0].endGrain(1);join.logs[1].endGrain(-1)
   for(const part of join.logs){
    part.joins=part.joins.filter(j=>j!==join)
    if(!part.joins.length){part.root.position.y+=.038;part.root.rotation.y+=.043}
   }
   notice('Timber free · hold E and lift');save();return true
 }
 return {hitTree,down,crosscut,ram,shoulder,advance}
}
