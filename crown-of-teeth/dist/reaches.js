import {mines,distance,districts,district,road,channel} from './frontier.js'
// Dedicated seed stream. Append only, never disturb old saves or tree slots.
export function reaches({terrain,pickup,tree,trees,items,stone,fixed,crag,seam,ironCliff,stain,bushes,bloom,cycads,spiky,reeds,banana,understory}){
 const {sin,cos,hypot}=Math
 let seed=77031
 const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const open=(x,z)=>districts.some(s=>distance(x,z,s)<6.1)

 const clear=(x,z)=>open(x,z)||road(x,z)<1.9||mines.some(([u,v])=>hypot(u-x,v-z)<3.2)
 // Separate bands of wind-cut ironstone and marsh outcrops.
 for(let i=0;i<53;i++){
  const x=-54-roll()*52,z=(i%2?-1:1)*(27+roll()*5)
  if(clear(x,z))continue
  const k=.74+roll()*1.36
  stone(x,z,k,(z<0?2.3:.85)*k,k)
 }
 for(let i=0;i<43;i++){
  const x=-56-roll()*48,z=-26+roll()*52
  if(terrain(x,z)<.35||clear(x,z))continue
  const k=.61+roll()*.75
  stone(x,z,k,k*(z< -11?2:.98),k)
 }
 for(const [i,[x,z]] of mines.entries()){
  const h=terrain(x,z)
  items.push({kind:'vein',rich:true,id:'cinder-'+i,x,z})
  stone(x-1.42,z,1.22,2.38,1.28)
  fixed(crag,seam,x-.35,h+.26,z,.62,.97,.76,-.38)
  for(let j=0;j<12;j++){
   const u=x-.21+cos(j*7)*.36,v=z+.74*sin(j*7)
   fixed(crag,seam,u,terrain(u,v)+.14,v,.15,.23+roll()*.32,.16,j)
  }
 }
 for(let i=0;i<185;i++){
  const x=-55-roll()*49,z=-27+roll()*57
  if(terrain(x,z)<.16||clear(x,z)||trees.some(t=>distance(x,z,t)<3.6))continue
  if(z<10&&roll()<.74)continue
  tree(x,z,.81+roll()*.65,roll()*6)
 }
 for(let i=0;i<4150;i++){
  const x=-49-roll()*61,z=roll()*66-33,y=terrain(x,z)
  if(y<-.1||road(x,z)<1.12||open(x,z)&&i%9)continue
  const k=.37+roll()*.84
  if(z>10){
   const g=channel(x,z)<3.4?reeds:i%7?cycads:banana
   fixed(g,bushes,x,y-.06,z,k,k,k,i,false)
  }else if(z<-10&&i%3){
   if(i%5===0)fixed(spiky,bushes,x,y-.04,z,k,k,k,i,false)
   else fixed(crag,ironCliff,x,y-.039,z,k*.22,k*.14,k*.28,i,false)
  }else{
   fixed(understory.grassShape,understory.grass,x,y-.036,z,k*.77,k*.54,k*.77,i,false)
   if(i%11===0)fixed(bloom,bushes,x,y,z,k,k,k,i,false)
  }
 }
 // Stone fins frame the ore, with two uninterrupted approaches to each seam.
 for(const [x,z] of mines){
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const u=x-2.7-j*1.33,w=z+side*(2.5+.7*sin(u*.4))
   if(open(u,w)||road(u,w)<1.37||trees.some(t=>distance(u,w,t)<1.2))continue
   stone(u,w,1.21,2.1+2.4*cos(j*1.06)**2+.75*side,1.17)
  }
 }
 const supply={fen:['seed','frond','fruit','seed','wood','frond'],plain:['fruit','wood','frond','fruit','wood','stone'],ridge:['stone','wood','frond','stone','stone','fruit']}
 for(const d of districts){
  for(let i=0;i<36;i++){
   const a=i*2.39996,r=6.3+roll()*14,x=d.x+r*cos(a),z=d.z+r*.69*sin(a)
   if(mines.some(([u,v])=>hypot(x-u,z-v)<1.9)||district(x,z)!==d||x<-107||Math.abs(z)>32||terrain(x,z)<.12||trees.some(t=>distance(x,z,t)<.65))continue
   pickup(x,z,supply[d.id][i%6])
   items.at(-1).id=d.id+'-crop-'+i
  }
  stain(d.x,d.z,.55)
 }
}
