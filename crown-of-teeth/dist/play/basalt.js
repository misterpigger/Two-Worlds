import {fitHaunch} from './haunch.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bindHide} from './integument.js'
export function prepare(model){
 const bone=name=>model.getObjectByName(name)
 const skull=bone('Skull_pivot'),hinge=bone('Mandible_hinge'),trunk=bone('Trunk').geometry
 const w=trunk.attributes.uv,weights=new Float32Array(w.count)
 for(let i=0;i<w.count;i++)weights[i]=w.getX(i)*3
 trunk.setAttribute('muscle',new T.BufferAttribute(weights,1))
 fitHaunch(trunk)
 function batch(node){
  const sets=new Map()
  for(const o of node.children){
   if(!o.isMesh||o.morphTargetInfluences?.length||o.name==='skull'||o.name==='jaw')continue
   const key=o.material.uuid+Object.keys(o.geometry.attributes).join()
   if(!sets.has(key))sets.set(key,[])
   sets.get(key).push(o)
  }
  for(const list of sets.values()){
   if(list.length<2)continue
   const geometry=mergeGeometries(list.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)}))
   if(geometry){node.remove(...list);node.add(new T.Mesh(geometry,list[0].material))}
  }
 }
 const limbs=['L','R'].map((side,i)=>({
  side:i?1:-1,arm:bone('Arm'+side),elbow:bone('Elbow'+side),wrist:bone('Palm'+side),
  digits:[1,2].map(j=>bone('Finger'+side+j)),toes:[1,2,3].map(j=>bone('Toe'+side+j))
 }))

 // The exported arm and foot meshes use local pivots. Project the same
 // rest-space hide as the trunk across those pivots before reparenting.
 const hideParts=[],horn=new T.MeshStandardMaterial({vertexColors:true,roughness:.48})
 model.updateMatrixWorld(true)
 const toTrunk=bone('Trunk').matrixWorld.clone().invert()
 for(const side of ['L','R'])for(const part of ['Arm','Pes']){
  bone(part+side).traverse(o=>{
   if(!o.isMesh)return
   if(o.name.startsWith('Keratin')){o.material=horn;return}
   const bind=toTrunk.clone().multiply(o.matrixWorld)
   const g=bindHide(o.geometry,1)
   g.attributes.resting.applyMatrix4(bind)
   for(let i=0;i<g.attributes.resting.array.length;i++)g.attributes.resting.array[i]*=2.14
   g.attributes.bindNormal.applyNormalMatrix(new T.Matrix3().getNormalMatrix(bind))
   hideParts.push(o)
  })
 }
 // Resolve the enamel tips before batching. The bite solver uses
 // twelve opposing samples per side, ordered from hinge to incisors.
 function cuspRow(parent,prefix,upper){
  const points=parent.children.filter(o=>o.name.startsWith(prefix)).map(o=>{
   const p=o.geometry.attributes.position
   let tip=0
   for(let i=1;i<p.count;i++)if(upper?p.getY(i)<p.getY(tip):p.getY(i)>p.getY(tip))tip=i
   return new T.Vector3().fromBufferAttribute(p,tip)
  })
  return [-1,1].flatMap(side=>{
   const row=points.filter(v=>v.x*side>0).sort((a,b)=>a.z-b.z)
   return Array.from({length:12},(_,i)=>row[Math.round(i*(row.length-1)/11)])
  })
 }
 const upper=cuspRow(skull,'Maxillary',true),lower=cuspRow(hinge,'Dentary',false)
 const skins=[bone('skull'),bone('jaw')]
 const membranes=skull.children.filter(o=>o.morphTargetInfluences?.length)
 for(const node of [skull,hinge])batch(node)
 model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 return {trunk,mount(a,rig,coat){
  for(const piece of hideParts)piece.material=coat
  for(const l of limbs)for(const obj of [l.elbow,l.wrist,...l.digits,...l.toes])batch(obj)
  for(const l of limbs)for(const toe of l.toes)toe.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
  for(const skin of skins){bindHide(skin.geometry,4.7);skin.material=coat}
  for(const o of a.face.children)o.visible=false
  skull.position.setScalar(0);a.face.add(skull)
  a.basalt={skull,hinge,skins}
  a.jaw.userData.cusps=lower
  a.muzzle.userData.cusps=upper
  a.muzzle.scale.copy(skull.scale)
  a.jaw.matrixAutoUpdate=false
  skull.updateMatrix()
  skins[1].updateMatrix()
  function attach(parent,piece){
   parent.clear();parent.scale.setScalar(1);piece.position.setScalar(0);parent.add(piece)
  }
  for(const [arm,s] of rig.forearms)attach(arm,bone(s<0?'ArmL':'ArmR'))
  for(const l of a.legs){
   const foot=bone(l.sg<0?'PesL':'PesR')
   attach(l.foot,foot)
   l.surfaces=[]
   foot.traverse(o=>{if(o.isMesh)l.surfaces.push(o)})
  }
  for(const l of limbs)l.leg=a.legs.find(leg=>leg.sg===l.side)
  const update=a.animate
  a.animate=(dt,t)=>{
   update(dt,t)
   for(const {side,arm,elbow,wrist,digits,toes,leg} of limbs){
    const drive=arm.parent.rotation.x,brace=a.gripLoad||0
    // Let the elbow absorb the shoulder swing before it reaches the wrist.
    elbow.rotation.x+=(-.58*drive-.25*brace-elbow.rotation.x)*(1-Math.exp(-14*dt))
    wrist.rotation.x+=(.46*elbow.rotation.x+.29*brace-wrist.rotation.x)*(1-Math.exp(-10*dt))
    wrist.rotation.y=-side*(.06+.09*brace)
    for(let i=0;i<2;i++){
     const r=digits[i].rotation
     r.x+=(.045+(.32-.09*i)*brace-.24*elbow.rotation.x-r.x)*(1-Math.exp(-(15-i*4)*dt))
    }
    const roll=Math.sin(Math.PI*leg.f),load=leg.padLoad||0
    for(let j=0;j<3;j++){
     const r=toes[j].rotation
     r.y=(j-1)*.048*load
     r.x=roll*(.095*roll**3-.17*Math.max(0,1-2*leg.f))*(j===1?1:.82)
    }
   }
   hinge.rotation.x=Math.max(.006,Math.min(.59,1.05*a.jaw.rotation.x-.047))
   // Use the same hinge, including its nonuniform parent scale, for
   // mounted bites, obstacle probes, grip constraints and the visible jaw.
   hinge.updateMatrix()
   a.jaw.matrix.multiplyMatrices(skull.matrix,hinge.matrix).multiply(skins[1].matrix)
   a.jaw.matrixWorldNeedsUpdate=true
   for(const web of membranes)web.morphTargetInfluences[0]=hinge.rotation.x/.6
  }
 }}
}

// Share immutable mesh data between animals. Each animal needs its own
// deformation buffers, wound surfaces and joint transforms.
export async function loadBasalt(){
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js')
 const [{scene},legacy]=await Promise.all([
  new GLTFLoader().loadAsync(new URL('./animals/Basalt.glb?fit=2',import.meta.url).href),
  fetch(new URL('./animals/pelvis-v1.bin',import.meta.url)).then(r=>r.arrayBuffer()).then(buf=>new Int16Array(buf))
 ])
 // New topology. Keep old wound anchors in bind space for saves from v30.
 scene.getObjectByName('Trunk').geometry.userData.pelvis=2
 return ()=>{
  const model=scene.clone(true)
  model.traverse(o=>{if(o.isMesh&&['Trunk','skull','jaw'].includes(o.name))o.geometry=o.geometry.clone()})
  const kit=prepare(model)
  kit.trunk.userData.oldAnchor=legacy
  return kit
 }
}
