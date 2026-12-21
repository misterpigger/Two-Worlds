// Nominal adult masses in kg for handling prey. Independent of combat HP
// and the dimensionless response weights used by anatomy.js. See loading.md.
const kg={
 high:46900,deep:20000,whip:15000,comb:9000,pipe:5000,bill:3400,thumb:4000,helmet:3000,fin:2200,
 jaw:7000,bull:1500,quill:100,mane:350,fisher:2000,sail:7400,twin:400,
 plate:4000,tines:1000,lance:1800,club:8000,shieldclub:2000,thorn:1500,
 shield:4000,trident:10000,star:2700,scythe:4000,plume:490,wing:2,dome:450,spurs:80
}
export const massKg=a=>kg[a.def.mark]??Math.max(1,a.mass*1000)
const clamp=x=>Math.min(1,Math.max(0,x))
// Independent limits for lifting torque and horizontal traction. Torque is
// the game's *spare* neck moment after supporting the skull itself.
export function capacity(a,b,arm,zone){
 const predator=massKg(a),mass=massKg(b)
 const grip=zone==='tail'||zone==='leg'?.58:zone==='armour'?0:1
 const stamina=.55+.45*clamp(a.vigor??1)
 const moment=predator*9.81*.094*grip*stamina
 const limit=moment/(9.81*Math.max(1.7,arm))
 return {mass,limit,ratio:mass/predator,lift:mass<=limit&&grip>0}
}
