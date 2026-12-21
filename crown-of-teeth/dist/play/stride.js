// Joint distances are in model space before individual scale. The columns are
// orbit, femur, shank, hock, walking & running cycle distances, swing duty,
// clearance, pelvis shift, dorsal bounce, hand counter-swing, hand abduction,
// tail links, transverse compliance, toe roll, strike depth, beak pitch.
// These are reconstructed motions, not measured speeds of extinct animals.
const records={
 quill:[1.73,1.18,.451,.466,.223,1.17,2.18,.394,.087,.036,.038,.15,.41, 7,.39,.39,.225,.32],
 mane: [1.81,1.32,.497,.428,.222,1.22,2.05,.362,.084,.048,.045,.105,.32,9,.43,.36,.25,.29],
 plume:[2.28,1.26,.413,.509,.254,1.33,2.39,.415,.098,.024,.032,.088,.07,10,.63,.49,.13,.15],
 wing: [1.92,1.06,.431,.461,.229,.96,1.79,.396,.075,.033,.052,.25,.72, 5,.88,.38,.16,.29],
 scythe:[2.82,1.27,.484,.413,.205,1.02,1.66,.301,.061,.063,.029,.11,.25,8,.69,.19,.114,.09],
 dome: [1.73,1.26,.477,.429,.2,1.06,1.99,.336,.067,.041,.045,.09,.13, 9,.41,.26,.38,.68],
 spurs:[1.77,1.22,.458,.46,.214,.99,1.91,.37,.075,.033,.04,.14,.15,8,.58,.34,.31,.52],
 twin: [1.84,1.4,.455,.484,.232,1.24,2.25,.4,.088,.036,.044,.123,.19,10,.56,.4,.29,.26],
 bull: [1.8,1.37,.468,.479,.228,1.35,2.34,.385,.079,.046,.048,.025,.02,8,.28,.31,.31,.34],
 sail:[0,0,.527,.511,.237,1.33,2.1,.331,.074,.047,.03,.072,.15,16,.91,.29,.405,.21],
 fisher:[0,0,.487,.441,.204,1.14,1.94,.331,.064,.043,.027,.073,.18,12,.71,.22,.35,.23]
}
const {sin,cos,PI}=Math
export function makeStride(mark){
 if(!records[mark])return
 const [y,z,femur,tibia,hock,walk,run,duty,clearance,transfer,bounce,arms,spread,links,flex,roll,duck,pitch]=records[mark]
 const flight=mark==='plume'||mark==='wing',ram=mark==='dome'||mark==='spurs'
 const refined=['quill','mane','plume','wing','scythe'].includes(mark)
 const swing=[],body=[]
 for(let i=0;i<=32;i++){
  const t=i/32,w=PI*t,step=2*w,beat=2*step-.51
  const u=w+(roll-.24)*sin(w)
  swing.push([Math.max(0,sin(u))**(flight?1.17:1.41),cos(u),roll*(1.55*cos(u)-.28)])
  if(i<32)body.push([transfer*sin(step-.38),-bounce*cos(beat)*(flight?.85:.35)+.009*sin(step),transfer*.89*sin(step+.57),
   -transfer*1.41*sin(step+.11),-.011*sin(beat-.4),.088*flex*sin(step-.27),bounce*cos(beat)])
 }
 return {refined,y,z,femur,tibia,hock,duty,clearance,flight,swing,body,roll,pitch,duck,links,flex,length:d=>walk+(run-walk)*d,
  hands(arm,side,phase,time,move,hit,lean){
   const slash=mark==='scythe'?sin(2*PI*hit+.41*side)*sin(PI*hit):0
   const fan=mark==='wing'?move*.44*(1+sin(2*phase-.79)):0
   arm.rotation.set(side*arms*move*sin(phase-.61)-spread*.64*sin(PI*hit)-slash*1.08+.029*sin(time*1.37),
    side*(fan*.34+.13*slash),side*(fan+spread*sin(PI*hit)+.035*sin(time*1.64))-.13*lean,'ZXY')
  },
  head(attack,move){return ram?Math.min(1,.31*move+.86*attack):attack}
 }
}
// CPU palette. Proximal joints are solved to the planted toes; the tail
// follows an inextensible chain. The same palette drives all LODs, wounds
// and vertex-coloured feather islands. No per-vertex trig or frame allocations.
export function articulate(profile,legs,curves,end){
 const start=-.35,N=profile.links,L=(start-end)/N
 const tail=Array.from({length:N+1},(_,i)=>({parent:i-1,x:0,z:start-L*i,c:1,s:0,bend:0}))
 const links=legs.map(leg=>{
  const hip=leg.hip.clone(),joint=leg.bind.clone(),ankle=leg.ankleBind.clone(),toe=leg.footBind.clone()
  return leg.chain={hip,joint,ankle,toe,solve(h,k,m,t){
   hip.copy(h);joint.copy(k);ankle.copy(m);toe.copy(t)
   leg.delta.subVectors(joint,leg.bind);leg.hock.subVectors(ankle,leg.ankleBind);leg.paw.subVectors(toe,leg.footBind)
  }}
 })
 const bind=curves.map(({pt,base})=>{
  const pair=[]
  for(let i=0;i<base.length;i+=3)if(base[i+2]<start){
   const f=Math.min(N,(start-base[i+2])/L),j=Math.min(N-1,Math.floor(f))
   pair.push(i,j,f-j)
  }
  return {pt,base,pair}
 })
 return {tail,links,pose(dt,wave,drive,lift){
  const k=1-Math.exp(-dt*(18+N*1.24)),target=Math.tanh(1.46*drive)*profile.flex
  for(let i=1;i<=N;i++){
   const p=tail[i-1],j=tail[i],f=i/N
   j.bend+=k*((i===1?target:p.bend)-j.bend)
   const theta=(j.bend+.045*sin(wave-3*f)*profile.flex)*f*(1.72-.72*f)
   j.s=sin(theta);j.c=cos(theta)
   j.x=p.x+L*.5*(p.s+j.s);j.z=p.z-L*.5*(p.c+j.c)
  }
  for(const {pt,base,pair} of bind){
   const v=pt.array
   for(let i=0;i<pair.length;i+=3){
    const ix=pair[i],a=tail[pair[i+1]],b=tail[pair[i+1]+1],u=pair[i+2],x=base[ix]
    v[ix]=a.x+(b.x-a.x)*u+x*(a.c+(b.c-a.c)*u)
    v[ix+2]=a.z+(b.z-a.z)*u+x*(a.s+(b.s-a.s)*u)
    const f=(pair[i+1]+u)/N
    v[ix+1]=base[ix+1]+lift*f*f
   }
  }
 }}
}


// Working estimates in metre units. The step clock advances by distance,
// with a shorter foot-on-ground fraction at higher relative speed. Alexander
// (1976), Nature 261:129–130, and La Torre trackways in Navarro-Lorbés et al.
// (2021), Sci Rep. 11:23095. Exact phases are an animation reconstruction.
const sat=x=>Math.min(1,Math.max(0,x))
export function trackway(mark){
 const heavy=mark==='scythe',bird=mark==='wing',fast=mark==='plume'
 const h=1.06,turnRadius=heavy?.51:bird?.25:.35
 const tract={speed:0,run:0,cycle:1,duty:.36,fast,heavy,bird,interval:.55,next:null,remaining:.08,
  advance(a,dt,distance,turn){
   const ds=distance/a.scale+turnRadius*Math.abs(turn)
   const speed=Math.min(bird?15.6:11,ds/dt)
   tract.speed+=(speed-tract.speed)*(1-Math.exp(-dt*17))
   const rel=Math.max(.06,tract.speed*Math.sqrt(a.scale/(9.81*h)))
   const blend=sat((rel-.32)/.88)
   tract.run=blend*blend*(3-2*blend)*(heavy?.08:1)
   const ceiling=heavy?1.64:bird?3.53:fast?3.38:3.12
   // Length is a full left-to-left stride. Cap support span at roughly
   // one hip height. Short accelerating steps lengthen into a sprint.
   const length=h*(rel/.25)**.599
   tract.cycle=Math.min(ceiling,Math.max(.69,length*(heavy?.93:1)))
   const swing=heavy?.355:bird?.382:fast?.39:.368
   tract.duty=Math.max(swing+.182*tract.run,1-(heavy?.871:.987)/tract.cycle)
   tract.interval=tract.cycle*.5
   tract.remaining-=Math.min(ds,tract.interval*.65)
   if(tract.speed<.12&&speed<.08){tract.remaining=.067;tract.next=null}
   return Math.min(ds/tract.cycle,.39)
  }
 }
 return tract
}

// Correct the hock before solving the femur / shank triangle. A stretched
// ankle rotates to align with the tibia under load. The hock never grows.
export function solveHock(gait,H,end,heel,flex,trail){
 const dy=H.y-end.y,dz=H.z-end.z,dx=H.x-end.x
 const span=Math.hypot(dy,dz),reach=gait.femur+gait.tibia-.016,L=gait.hock
 const limit=(span*span+L*L+dx*dx-reach*reach)/(2*L*Math.max(.04,span))
 const mid=Math.atan2(dz,dy)
 const arc=Math.acos(Math.max(-1,Math.min(1,limit)))
 const base=-.576+.253*flex+.252*trail
 const sweep=Math.max(mid-arc,Math.min(mid+arc,base))
 heel.y=end.y+L*cos(sweep)
 heel.z=end.z+L*sin(sweep)
}

// Correct disproportional tail lengths without scaling the feet,
// shoulders, jaws or the saddle. The adjustment starts behind the pelvis.
export function balanceTail(mark,geometry){
 const factor=mark==='quill'?-.33:mark==='scythe'?.69:0
 if(!factor)return geometry
 const attr=geometry.attributes.position
 for(let i=0;i<attr.count;i++){
  const t=-attr.getZ(i)-.49
  if(t>0)attr.setZ(i,attr.getZ(i)-factor*t*(1-.18/(.18+t)))
 }
 geometry.computeVertexNormals()
 geometry.computeBoundingSphere()
 geometry.computeBoundingBox()
 return geometry
}
