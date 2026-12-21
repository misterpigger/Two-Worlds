// Fixed coordinates. Positive d runs east from the original strand.
// Three grades meet a sea-level wetland. The two passes have different
// exposure and resources, and converge at the same bluff.
const {sin,cos,hypot,min,max,abs}=Math
const fall=u=>u<=0?0:u>=1?1:u*u*(3-2*u)
export const reaches=[
 {id:'grove',name:'Cycad Hollow',x:-152,z:14,ground:2.4,ink:0x517042,prey:'Iguanodon',danger:'Corythosaurus',tip:'The channel south of camp holds fresh water. Dusk pods grow along its banks.',product:'dream gum',needs:{seed:3},makes:{resin:2}},
 {id:'split',name:'Split Fang Pass',x:-202,z:-13,ground:9.1,ink:0xb17447,prey:'Stygimoloch',danger:'Utahraptor',tip:'Flint seams at the southern pass. The northern saddle offers cover.',product:'arrows',needs:{flint:1,wood:1,frond:1},makes:{arrow:7}},
 {id:'crown',name:'Crown Bluff',x:-253,z:8,ground:14.2,ink:0x9e9058,prey:'Apatosaurus',danger:'Euoplocephalus',tip:'The open terrace overlooks the inlet. Carry water up from Cycad Hollow.',product:'leather',needs:{hide:2,wood:1},makes:{leather:4}}
]
export const newMines=[[-183,-22],[-212,-20],[-223,12]]
export const eastRange=[[14,-136,-18],[18,-157,22],[19,-163,-14],[29,-198,-22],[26,-186,11],[12,-236,-10],[23,-257,21]]
export const area=(x,z)=>reaches[x> -175+2*cos(z*.24)?0:x> -226+1.6*sin(z*.13)?1:2]
export const hollowStream=d=>-2.8+3.1*sin(d*.202)+1.2*sin(d*.39)
export const potable=(x,z)=>x< -134&&x> -166&&abs(z-hollowStream(-x))<2.1
// The undercut route flanks the pass to the north. Both meet up before
// the last ascent, useful for taking a slower companion around predators.
const south=d=>d<152?14*fall((d-119)/31)+1.15*sin((d-152)*.24):
 d<202?14-27*fall((d-152)/50)+1.7*sin((d-152)*.126):
 -13+21*fall((d-202)/51)-1.8*sin((d-202)*.246)
const north=d=>12+4.4*cos((d-207)*.175)-16*fall((d-210)/20)
const crossing=d=>-3.1+2.8*cos((d-151)*.23)
export function eastPath(x,z){
 const d=-x
 return min(abs(z-south(d))+max(0,d-258),
  abs(z-north(d))+max(0,164-d,d-231),
  abs(z-crossing(d))+max(0,128-d,d-172),
  abs(d-151+1.4*cos(.31*z))+max(0,-14-z,z-14),
  abs(z+18+4.1*cos(d*.23))+max(0,177-d,d-218))
}
const hill=(x,z,a,b,w,h)=>{
 const dx=(x-a)/w,dz=(z-b)/h
 return fall(1-dx*dx-dz*dz)
}
export function plateau(d,z){
 const trail=eastPath(-d,z)
 const bend=sin(d*.13+z*.3),swale=cos(d*.27-z*.124)
 const noise=sin(d*.56+z*.31)*.17+swale*.38+bend*.51
 // A broad dry spine across the inlet. The shingle margins are very
 // shallow, allowing a heavy animal to skirt a blockage without swimming.
 if(d<136){
  const half=7.6+25*fall((118-d)/14)+26*fall((d-118)/15)+.85*bend
  const centre=2.2*sin((d-104)*.216)+3.7*fall((d-111)/17)
  const top=1.86-1.42*fall((d-101)/15)+1.21*fall((d-118)/17)+noise*.16
  const path=min(top,(half-abs(z-centre))*.224)
  if(d<=126)return max(-3.2,path)
  return path+(shelf(d,z,noise,trail)-path)*fall((d-126)/10)
 }
 return shelf(d,z,noise,trail)
}
function shelf(d,z,noise,trail){
 const canopy=fall((d-169)/31),rise=fall((d-217)/40)
 const grade=2.22+6.84*canopy+5.73*rise
 const teeth=hill(d,z,198,2,23,11)*9.1+hill(d,z,209,23,17,12)*5.25+hill(d,z,188,-25,19,9)*5.42
 const basin=hill(d,z,177,6,9,10)*1.51+hill(d,z,161,22,18,11)*2.72
 const comb=hill(d,z,235,21,21,9)*4.42+hill(d,z,244,-18,16,10)*4.01
 const rugged=fall((trail-1.4)/6)
 let h=grade+noise*(.18+1.27*rugged)+(teeth+basin+comb)*(.37+.63*rugged)
 if(d<178){
  const bank=abs(z-hollowStream(d))
  const wet=fall((d-126)/9)*fall((175-d)/10)
  const crossing=fall((3.8-abs(d-151+1.4*cos(.31*z)))/1.8)
  const bed=-.342+.275*crossing+.04*noise
  h+=(bed-h)*wet*fall((9.6-bank)/8)
 }
 for(const s of reaches){
  const gap=(d+s.x)**2+(z-s.z)**2
  if(gap<166)h+=(s.ground+.034*noise-h)*fall((12.8-Math.sqrt(gap))/6.45)
 }
 // Coastal erosion shortens headlands where wind and waves meet.
 const rim=35.1+1.4*sin(d*.222)+2*noise-abs(z)
 const cape=275+.82*cos(z*.32)+noise*1.65-d
 h=min(h,rim*(.64+.96*canopy),cape*1.36)
 return max(-4.1,h)
}
