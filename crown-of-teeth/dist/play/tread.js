// An impact excites a low, damped ground resonance, followed by loose
// material displaced by the outside of the pad. Cache once per surface.
export function footSound(rate,land,take){
 const data=new Float32Array(Math.ceil(.64*rate))
 let s=11969+take*379+land*109,hi=0,lo=0,deep=0
 const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/2147483648-1)
 const rock=land===2, frequency=(rock?69:54)+take*2
 for(let i=0;i<data.length;i++){
  const t=i/rate,n=rand(),attack=1-Math.exp(-440*t)
  hi+=(n-hi)*.41;lo+=(hi-lo)*.085;deep+=(lo-deep)*.013
  const body=.51*Math.sin(6.283*(frequency*t+.86*(1-Math.exp(-54*t))))+deep*2.15+.18*Math.sin(t*frequency*10.83)
  const grit=(hi-lo)*(.31*frag(t,0,.029)+.16*frag(t,.064+.007*take,.052)+.085*frag(t,.121,.092))
  const pad=lo*(1.46*frag(t,.003,.073)+.82*frag(t,.042,.084))
  data[i]=Math.tanh(attack*body*Math.exp(-t*(rock?10:12))+pad+grit*[.68,1.08,1.65][land])
 }
 return data
}
function frag(t,start,span){return t<start?0:Math.min(1,(t-start)*850)*Math.exp((start-t)/span)}
export function footForce(animal,step,player){
 const distance=Math.hypot(step.x-player.x,step.z-player.z,(step.y-player.y)*.86)
 const mass=Math.min(1,Math.max(.15,Math.cbrt((animal.mass||1)/17)))
 const strength=(.25+.75*step.load)*(.5+.5*mass)*(step.front?.84:1)*(.68+.32*Math.min(1,step.speed/2))
 const reach=10+mass*26,edge=Math.max(0,1-distance/reach)
 return {gain:.78*strength*edge*edge,rate:1.28-.56*mass+(step.front?.08:0),kick:.029*strength*mass*Math.max(0,1-distance/(4+15*mass))**2}
}
