import {v,cl} from './island.js'
// Local moving-frame lattice. The skin is the top layer. Each active point
// has a deeper fascial attachment, with stiffer anchors over the skeleton.
// Link displacements (instead of positions) so walking doesn't stretch springs.
export function tissuePatch(g,nodes,hit,size){
 const active=new Map(nodes.map((a,i)=>[a.i,i])),links=[],index=g.index.array
 for(const a of nodes){
  a.deep=v();a.speed=v();a.force=v();a.support=v()
  a.rigid=!!hit.wound?.bone
 }
 for(let i=0;i<index.length;i+=3)for(let k=0;k<3;k++){
  const first=index[i+k],other=index[i+(k+1)%3]
  if(first>=other)continue
  const a=nodes[active.get(first)],b=nodes[active.get(other)]
  if(!a||!b)continue
  const x=g.attributes.position
  const length=Math.hypot(x.getX(first)-x.getX(other),x.getY(first)-x.getY(other),x.getZ(first)-x.getZ(other))
  links.push({a,b,inverse:1/Math.max(.025,length),yielding:0})
 }
 const delta=v(),squeeze=v(),spring=v()
 let strain=0
 return function integrate(dt,pull,up,pressure,fade){
  const n=Math.max(1,Math.ceil(Math.min(dt,.06)*120)),h=Math.min(.06,dt)/n
  const damping=Math.exp(-h*31),inside=Math.exp(-h*25)
  let load=0
  for(let i=0;i<n;i++){
   for(const a of nodes){
    const y=a.rest.dot(up)
    squeeze.copy(pull).multiplyScalar(1.34).addScaledVector(up,-y*.81*pressure)
    // The compressed centre displaces the ungripped margin radially.
    squeeze.addScaledVector(a.rest,pressure*.28*(1-a.w))
    const bind=a.rigid?1370:685
    spring.copy(a.offset).sub(a.deep).multiplyScalar(488*(1-.46*(hit.wound?.depth||0)))
    a.force.copy(squeeze).multiplyScalar(1300*a.w*fade).addScaledVector(a.offset,-420-660*a.w).sub(spring)
    a.support.copy(spring).addScaledVector(a.deep,-bind)
   }
   for(const l of links){
    delta.subVectors(l.a.offset,l.b.offset)
    const stretch=delta.length()*l.inverse
    l.yielding=Math.max(l.yielding,cl((stretch-.41)*1.32))
    load+=Math.min(1,stretch)
    delta.multiplyScalar(105*(1-.84*l.yielding))
    l.a.force.sub(delta);l.b.force.add(delta)
    delta.subVectors(l.a.deep,l.b.deep).multiplyScalar(79)
    l.a.support.sub(delta);l.b.support.add(delta)
   }
   for(const a of nodes){
    a.vel.addScaledVector(a.force,h).multiplyScalar(damping)
    a.speed.addScaledVector(a.support,h).multiplyScalar(inside)
    a.offset.addScaledVector(a.vel,h).clampLength(0,size*.4)
    a.deep.addScaledVector(a.speed,h).clampLength(0,size*(a.rigid?.078:.19))
   }
  }
  strain+=(load/Math.max(1,links.length*n)-strain)*(1-Math.exp(-dt*17))
  return strain
 }
}
