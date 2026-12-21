import {variant,onVariant} from './choices.js'
import {section,batch,line} from './tack.js'
import * as T from 'three'
import {group,v,mesh,beam} from './island.js'
export const jobs={duckbill:'Carry timber',armoured:'Break flint',plated:'Guard camp',runner:'Scout for hunters',horned:'Fell palms',sauropod:'Carry camp',hunter:'Defend'}
export function platform(a,S,m){
 if(!a?.big||!S.deck)return
 if(!a.deck){
  // The deck is a removable cargo cradle, carried on two fitted bolsters.
  const stations=[-.91,.336].map(z=>({z,slice:section(a,z)}))
  const top=Math.max(...stations.map(f=>f.slice.high))+.232
  const g=a.deck=group(a.body,0,top,-.27)
  const belt=new T.MeshStandardMaterial({color:0x68432e,roughness:.89})
  for(const x of [-.78,.78]){
   beam(g,m.wood,v(x,-.116,-.931),v(x,-.116,.931),.081)
   for(const z of [-.705,.705])for(const offset of [-.039,.006,.051]){
    const wrap=new T.TorusGeometry(.144,.019,6,12)
    mesh(g,wrap,m.rope,x+offset,-.057,z+offset).rotation.y=.7854
   }
  }
  for(const {z,slice} of stations){
   const ring=Array.from({length:54},(_,i)=>slice.at(Math.PI*i/27,.019).sub(g.position))
   line(g,belt,ring,.047,true)
   const d=z-g.position.z
   beam(g,m.wood,v(-.91,-.153,d),v(.91,-.153,d),.076)
   for(const sign of [-1,1]){
    const q=slice.at(.52*sign,.012).sub(g.position)
    beam(g,belt,q,v(.415*sign,-.148,d),.165,.133)
    beam(g,m.wood,q,v(.787*sign,-.14,d),.054)
    beam(g,belt,v(.72*sign,-.161,d),slice.at(sign,0).sub(g.position),.038)
   }
  }
  batch(g)
  const base=group(g)
  const replace=i=>{clear(base);deck(base,m,belt,i);batch(base)}
  onVariant('deck',replace);replace(variant('deck'))
 }
 if(S.awning&&!a.roof){
  const g=a.roof=group(a.deck)
  const hide=new T.MeshStandardMaterial({color:0xb1794a,roughness:.92,side:T.DoubleSide})
  const replace=i=>{clear(g);canopy(g,m,hide,i);batch(g)}
  onVariant('awning',replace);replace(variant('awning'))
 }
}
function clear(g){
 for(const child of g.children)child.geometry?.dispose()
 g.clear()
}
const {sin,cos,PI}=Math
function wrap(g,m,x,y,z){
 for(let j=0;j<3;j++)beam(g,m.rope,v(x,y+.025*j,z),v(x,y+.025*j+.019,z),.065,.064,10)
}
function deck(g,m,belt,i){
 for(let j=-6;j<=6;j++){
  const z=j*.135
  if(i===0||i===2){
   beam(g,m.wood,v(-1.11,0,z),v(1.11,0,z),.072)
   if(i===0)for(let k=-1;k<=1;k++) {
    const x=k*.852+.059*sin(j*91)
    beam(g,m.rope,v(x,0,z),v(x+.022,0,z),.077)
   }
  }else mesh(g,new T.BoxGeometry(2.208,.12,.128),m.wood,0,.005,z)
 }
 for(const s of [-1,1]){
  const x=s*1.03
  beam(g,m.wood,v(x,.103,-.91),v(x,.103,.91),.046)
  if(i===1){
   // Paired willow baskets straddle the outer stringers.
   mesh(g,new T.CylinderGeometry(.293,.237,.53,12),m.leaves,x,.18,0).scale.z=1.48
   for(let j=0;j<7;j++){
    const hoop=mesh(g,new T.TorusGeometry(.244+.01*j,.014,5,16),j===6?belt:m.rope,x,-.05+j*.081,0)
    hoop.rotation.x=PI/2;hoop.scale.y=1.47
   }
   for(const z of [-.242,.242])line(g,belt,[v(x-s*.32,.12,z),v(x-s*.18,.44,z),v(x,.477,z),v(x+s*.18,.433,z),v(x+s*.24,.021,z)],.028)
  }
  if(i>=2){
   for(const z of [-.78,0,.78]){
    beam(g,m.wood,v(x,.0,z),v(x,.648,z),.051)
    wrap(g,m,x,.512,z)
   }
   if(i===2){
    for(const z of [-.78,0]){
     for(const y of [.329,.54])line(g,m.rope,[v(x,y,z),v(x,.78*y,z+.39),v(x,y,z+.78)],.022)
     for(let j=1;j<=4;j++){
      const u=z+.156*j
      beam(g,m.rope,v(x,.126,u),v(x,.453,u),.012)
     }
    }
   }else{
    beam(g,m.wood,v(x,.558,-.893),v(x,.558,.893),.05)
    beam(g,m.wood,v(x,.237,-.834),v(x,.237,.834),.033)
    for(const z of [-.78,0])beam(g,m.wood,v(x,.237,z),v(x,.558,z+.78),.029)
    for(let j=-2;j<=2;j++){
     const z=.127*j
     beam(g,m.wood,v(x,.082,z),v(x*1.25,.84,z),.018)
     beam(g,belt,v(x*1.25,.84,z),v(x*1.289,.97,z),.039,.002,5)
    }
   }
  }
 }
 if(i!==1){
  for(let j=0;j<4;j++)mesh(g,new T.BoxGeometry(.61,.101,.764),m.wood,.61,.112+.102*j,.015)
  mesh(g,new T.BoxGeometry(.645,.063,.804),m.wood,.61,.549,.015)
  for(const z of [-.235,.265])mesh(g,new T.BoxGeometry(.662,.524,.048),belt,.61,.324,z)
  beam(g,m.rope,v(.255,.446,-.067),v(.255,.446,.09),.028)
 }
}
function canopy(g,m,hide,i){
 const height=x=>i===0?1.52-.402*Math.abs(x):i===1?1.63-.43*x*x:1.324-.225*x
 for(const x of [-.92,.92]){
  for(const z of [-.69,.69]){
   beam(g,m.wood,v(x,0,z),v(x,1.08,z),.044)
   wrap(g,m,x,.927,z)
  }
  beam(g,m.wood,v(x,1.061,-.89),v(x,1.061,.89),.049)
 }
 if(i===3){
  for(const z of [-.69,.69])for(const x of [-.92,.92])beam(g,m.wood,v(x,1.06,z),v(0,1.68,0),.041)
  const dome=mesh(g,new T.ConeGeometry(1.47,.624,24,1,true),m.leaves,0,1.378,0)
  dome.scale.z=.82
  for(let j=0;j<28;j++){
   const a=PI*j/14
   const x=1.47*cos(a),z=1.21*sin(a)
   beam(g,m.wood,v(0,1.68,0),v(x,1.07,z),.027,.017,6)
   beam(g,m.leaves,v(.48*x,1.446,.48*z),v(x,1.042+.073*sin(j*9),z),.158,.029,5)
  }
  return
 }
 for(const x of [-.92,.92])for(const z of [-.69,.69])beam(g,m.wood,v(x,1.06,z),v(x,height(x),z),.045)
 for(const z of [-.77,0,.77]){
  const pts=Array.from({length:13},(_,j)=>v((j-6)*.207,height((j-6)*.207),z))
  line(g,m.wood,pts,.038)
 }
 if(i===2){
  for(let strip=-1;strip<=1;strip++){
   const q=new T.PlaneGeometry(2.61,.669,26,10),p=q.attributes.position
   for(let j=0;j<p.count;j++){
    const x=p.getX(j),z=p.getY(j)
    p.setXYZ(j,x,height(x)+.048-.062*(1-8.88*z*z)+.011*sin(26*x),z+.643*strip)
   }
   q.computeVertexNormals();mesh(g,q,hide)
  }
  for(const z of [-.323,.323])for(let n=-9;n<=9;n++){
   const x=n*.133
   beam(g,m.rope,v(x,height(x)+.046,z-.032),v(x+.023,height(x)+.053,z+.032),.009)
  }
  return
 }
 const n=i===0?3:12
 for(let j=-n;j<n;j++){
  const x=j*1.244/n,d=1.244/n,y=height(x),h=height(x+d)
  const top=mesh(g,new T.BoxGeometry(Math.hypot(d,h-y)+.045,.084,1.962),m.leaves,x+.5*d,.055+.5*(h+y),0)
  top.rotation.z=Math.atan2(h-y,d)
  for(const s of [-1,1])beam(g,i===1?m.rope:m.wood,v(x,y+.081,.925*s),v(x+d,h+.081,.925*s),.024)
 }
 if(i===0){
  beam(g,m.wood,v(0,1.64,-1.04),v(0,1.64,1.04),.064)
  for(const s of [-1,1])for(let j=-7;j<=7;j++){
   beam(g,m.leaves,v(.89*s,1.25,.131*j),v(1.34*s,.921+sin(28*j)*.057,.131*j),.098,.023,4)
  }
 }
}
