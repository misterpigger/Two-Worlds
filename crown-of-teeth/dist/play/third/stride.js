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
 const swing=[],body=[]
 for(let i=0;i<=32;i++){
  const t=i/32,w=PI*t,step=2*w,beat=2*step-.51
  const u=w+(roll-.24)*sin(w)
  swing.push([Math.max(0,sin(u))**(flight?1.17:1.41),cos(u),roll*(1.55*cos(u)-.28)])
  if(i<32)body.push([transfer*sin(step-.38),-bounce*cos(beat)*(flight?.85:.35)+.009*sin(step),transfer*.89*sin(step+.57),
   -transfer*1.41*sin(step+.11),-.011*sin(beat-.4),.088*flex*sin(step-.27),bounce*cos(beat)])
 }
 return {y,z,femur,tibia,hock,duty,clearance,flight,swing,body,roll,pitch,duck,links,flex,length:d=>walk+(run-walk)*d,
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
