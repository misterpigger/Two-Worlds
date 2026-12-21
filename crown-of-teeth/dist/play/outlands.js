import {reaches,newMines,eastRange,hollowStream,eastPath,area} from './east.js'

// This is appended after the old island. Its IDs and layout must be
// identical across render tiers, including the low-foliage setting.
export function outlands({terrain,pickup,tree,trees,items,stone,fixed,crag,seam,ironCliff,wetCliff,chalkCliff,stain,bushes,bloom,cycads,spiky,reeds,banana,understory,solids,weak}){
 const {sin,cos,hypot,abs,min,max}=Math
 let state=216221
 const roll=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
 const camp=(x,z)=>reaches.some(a=>(a.x-x)**2+(a.z-z)**2<45)
 const blocked=(x,z,margin)=>solids.some(o=>o.x< -112&&(o.x-x)**2+(o.z-z)**2<(o.r+margin)**2)
 const bare=(x,z,w=0)=>camp(x,z)||eastPath(x,z)<2.35+w||newMines.some(([a,b])=>(a-x)**2+(b-z)**2<(3+w)**2)||eastRange.some(([,a,b])=>(a-x)**2+(b-z)**2<(3.8+w)**2)
 const stable=(x,z)=>abs(terrain(x-.55,z)-terrain(x+.55,z))+abs(terrain(x,z+.55)-terrain(x,z-.55))<.75
 // The dykes stand in staggered, eroded ranks. Breaks in the
 // southern ridge expose three seams, accessible from either path.
 for(const [x,z,h,w,n] of [
  [-128,-12,4,1.9,4],[-144,26,4.2,2,6],[-170,-23,6,2.1,5],
  [-185,-5,9,2.3,4],[-193,-2,15,2.7,6],[-192,-21,10,2.1,5],
  [-202,4,11,2.4,6],[-211,-3,9,1.9,6],[-216,22,6,1.6,4],
  [-234,22,6.4,2,5],[-242,-22,5.3,2.2,7],[-262,-5,5.8,1.9,4],
  [-266,18,8,2,6],[-245,24,4.7,1.9,4]
 ]){
  for(let i=0;i<n;i++){
   const k=i===0?1:.27+roll()*.5
   const u=x+(i?sin(i*2.39)*(1+roll())*w:0),v=z+(i?cos(i*2.39)*(1+roll())*w:0)
   if(bare(u,v,w*k*.71))continue
   stone(u,v,w*(.43+.58*k),h*k,w*(.32+.59*k))
  }
 }
 for(const [i,[x,z]] of newMines.entries()){
  const h=terrain(x,z)
  items.push({kind:'vein',rich:true,id:'fang-'+i,x,z})
  stone(x-1.42,z,1.22,2.38,1.28)
  fixed(crag,seam,x-.35,h+.26,z,.62,.97,.76,-.38)
  for(let j=0;j<12;j++){
   const u=x-.21+cos(j*7)*.36,v=z+.74*sin(j*7)
   fixed(crag,seam,u,terrain(u,v)+.14,v,.15,.23+roll()*.32,.16,j)
  }
 }
 // The cape faces a short chain of stacks. All lie beyond the tide line.
 for(const [x,z,w,h] of [[-281,22,5,27],[-284,-10,5,18],[-285,-17,4,12],[-287,17,4,13],[-241,-44,7,23],[-170,44,7,19],[-202,46,6,16]]){
  stone(x,z,w,h,w*.85,-3,false)
  for(let i=0;i<4;i++)stone(x+w*.96*cos(i*2),z+w*.89*sin(i*2),w*.63,h*(.12+roll()*.6),w*.45,-3,false)
 }
 // Sheltered pockets retain water. The uplands are open ground with
 // timber scarce on the final approach to the bluff.
 for(const [u,v,n] of [[-133,13,31],[-154,24,27],[-164,9,18],[-160,-23,29],[-140,-14,22],[-175,20,16],[-189,17,14],[-215,-25,11],[-228,10,11],[-245,-11,9]]){
  for(let i=0;i<n;i++){
   const k=.74+.88*roll(),x=u+18*roll()-9,z=v+14*roll()-7
   if(terrain(x,z)<.24||abs(z)>31||bare(x,z)||blocked(x,z,1.1)||!stable(x,z)||trees.some(t=>t.x< -112&&hypot(t.x-x,t.z-z)<3.54))continue
   tree(x,z,k,roll()*6.28)
  }
 }
 const supply={grove:['seed','frond','fruit','wood','frond','seed','fruit'],split:['stone','frond','wood','stone','stone','frond','fruit'],crown:['frond','wood','stone','wood','fruit','stone','frond']}
 for(const d of reaches){
  for(let i=0;i<47;i++){
   const a=i*2.39996,r=6.9+roll()*20
   let x=d.x+r*cos(a),z=d.z+r*.8*sin(a)
   const kind=supply[d.id][i%7]
   if(kind==='seed'){
    x=-134-31*roll();z=hollowStream(-x)+(i%2?1:-1)*(3.9+roll()*1.7)
   }
   if(area(x,z)!==d||camp(x,z)||abs(z)>31||terrain(x,z)<.1||blocked(x,z,.81)||!stable(x,z)||trees.some(t=>t.x< -112&&hypot(t.x-x,t.z-z)<.7))continue
   pickup(x,z,kind);items.at(-1).id=d.id+'-crop-'+i
  }
  stain(d.x,d.z,.55)
 }
 // Vary density by patch, rather than a uniform blanket or regular rows.
 // The last loop alone varies by render tier. It creates no colliders.
 for(let i=0;i<(weak?3550:7010);i++){
  const x=-118-roll()*156,z=roll()*65-32.5,y=terrain(x,z)
  if(y<-.24||camp(x,z)&&i%12||eastPath(x,z)<1.2)continue
  const wet=x> -175&&x< -127, high=x< -225
  const stand=.5+.3*cos(x*.32+z*.51)+.26*sin(x*.53-z*.35)
  const k=.29+roll()*.78+stand*.34
  if(wet&&abs(z-hollowStream(-x))<3.65){
   fixed(reeds,bushes,x,y-.06,z,k,k*1.1,k,i,false)
  }else if(wet&&i%5&&stand>.24){
   const f=i%8?cycads:banana
   fixed(f,bushes,x,y-.068,z,k*1.17,k*(.8+stand*.8),k*1.17,i,false)
  }else if(stand>.47&&i%3||high&&i%3===0){
   fixed(understory.grassShape,understory.grass,x,y-.036,z,k*.92,k*(high?.56:.78),k*.92,i,false)
   if(i%11===0)fixed(bloom,bushes,x,y,z,k,k,k,i,false)
  }else if(stand>.3&&i%4===0){
   fixed(spiky,bushes,x,y-.038,z,k,k*.87,k,i,false)
  }else{
   const face=high?chalkCliff:wet?wetCliff:ironCliff
   const w=k*(.11+roll()*.16)
   fixed(crag,face,x,y-.042,z,w,w*(.38+roll()*.37),w*.86,i,false)
  }
 }
}
