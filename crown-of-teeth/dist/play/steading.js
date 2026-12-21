import * as T from 'three'
import {v,mat,mesh,group,beam} from './island.js'
import {HOUR} from './sundial.js'
const {cos,sin,PI}=Math
export const isPen=k=>k==='gate'||k==='hurdle'||k==='fence'
export const fieldwork=k=>k==='drying'||k==='still'
export const title={gate:'Corral gate',hurdle:'Pole hurdle',still:'Water collector',drying:'Drying rack'}
export function steading({rope,wood,cut,thatch,batch}){
 const hide=mat(0xb17347,{side:T.DoubleSide,roughness:.89,map:thatch.map})
 const ceramics=mat(0xb25b36,{roughness:.79})
 const leather=mat(0x653425,{roughness:.74,side:T.DoubleSide})
 const water=mat(0x4f989e,{roughness:.09,metalness:.1})
 const parts={}
 function pole(g,a,b,r=.04,m=wood,end=r*.88){
  return beam(g,m,v(...a),v(...b),r,end,9)
 }
 function knot(g,x,y,z,r){
  for(let i=0;i<4;i++)pole(g,[x,y-.053+i*.03,z],[x,y-.023+i*.03,z],r+.008*sin(i*3),i===2?leather:rope,r)
 }
 function finish(g){batch(g);return g}
 function hatch(name,s){
  const g=group(null)
  for(const x of [0,.5,1.08,1.551]){
   pole(g,[s*x,.18,.006],[s*x,1.88+sin(x*14)*.05,0],.06,cut)
   for(const y of [.33,1.56])knot(g,s*x,y,0,.081)
  }
  for(const y of [.33,.945,1.56])pole(g,[-s*.064,y,.066],[s*1.6,y+.02,.08],.064)
  pole(g,[s*.04,.32,-.067],[s*1.53,1.58,-.06],.049,cut)
  for(let j=0;j<7;j++){
   const x=s*(.158+j*.213)
   pole(g,[x,.28,.009],[x+.013,1.63,.023],.023,wood)
   pole(g,[x-.057,.88,.136],[x+.057,1.012,.141],.017,rope)
  }
  for(const h of [.33,1.56]){
   pole(g,[0,h-.156,0],[0,h+.153,0],.087,leather)
   knot(g,0,h,0,.098)
  }
  pole(g,[s*1.384,1.23,.036],[s*1.384,1.23,.15],.046)
  pole(g,[s*1.384,1.23,.15],[s*1.6,1.13,.14],.032,rope)
  parts[name]=finish(g)
 }
 hatch('outer',1);hatch('inner',-1)
 {
  const g=group(null)
  for(const s of [-1,1]){
   const x=s*1.73
   pole(g,[x,-.43,0],[x,2.1,.008],.131,wood,.11)
   pole(g,[x,2.1,.008],[x,2.22,.016],.11,cut,.031)
   for(const y of [.33,1.56,1.91])knot(g,x,y,0,.135)
   for(const y of [.33,1.56])pole(g,[x,y,0],[s*1.557,y,0],.069,leather)
  }
  parts.gate=finish(g)
 }
 {
  const g=group(null)
  for(const x of [-.977,.034,.977]){
   pole(g,[x,-.39,0],[x+.012,1.36+sin(25*x)*.06,.02],.086)
   for(const h of [.34,.77,1.16])knot(g,x,h,0,.096)
  }
  for(const h of [.34,.77,1.16])pole(g,[-1.09,h,.068],[1.09,h+.01,.097],.054,cut)
  for(const s of [-1,1])pole(g,[s*.01,.36,-.062],[s*.98,1.16,-.054],.036)
  parts.hurdle=finish(g)
 }
 {
  const g=group(null)
  for(const s of [-1,1]){
   for(const d of [-1,1]){
    pole(g,[s*.825,-.23,d*.41],[s*.781,1.842,-d*.044],.055)
    pole(g,[s*.83,.08,d*.38],[s*.825,.9,0],.028,cut)
   }
   knot(g,s*.781,1.61,0,.118)
  }
  for(const h of [.53,1.65])pole(g,[-.962,h,.015],[.973,h,.019],.05,cut)
  for(let j=-1;j<2;j++)for(const s of [-1,1]){
   const x=j*.49+s*.169
   knot(g,x,1.66,0,.062)
   pole(g,[x,1.621,0],[x-s*.048,1.48,.013],.014,rope)
   pole(g,[x-s*.06,1.46,0],[x,1.495,.036],.026,cut)
  }
  parts.drying=finish(g)
  const sheet=new T.PlaneGeometry(.437,.88,14,24),p=sheet.attributes.position
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)
   p.setXYZ(i,x*(.81+.16*cos(y*14)+.08*sin(x*12+y*21)),y+.028*sin(44*x)*y,.044*sin(y*8+x*12)+.02*sin(x*18)+.009*cos(i))
  }
  sheet.computeVertexNormals()
  parts.skin=mesh(null,sheet,hide)
 }
 {
  const g=group(null),surf=new T.PlaneGeometry(1.37,1.29,20,20),p=surf.attributes.position
  function h(x,z){return .91+x*x*.48+z*z*.71+.042*sin(x*16+z)*Math.hypot(x,z)}
  for(let j=0;j<p.count;j++){
   const x=p.getX(j),z=p.getY(j)
   p.setXYZ(j,x,h(x,z),z)
  }
  surf.computeVertexNormals()
  mesh(g,surf,hide)
  for(const s of [-1,1]){
   for(const d of [-1,1]){
    const x=s*.698,z=d*.654
    pole(g,[x,-.22,z],[x,1.66,z],.05)
    knot(g,x,h(x,z),z,.072)
   }
   for(let j=0;j<12;j++){
    const u=j/6-1,w=(j+1)/6-1
    for(const dir of [true,false]){
     const pin=t=>dir?[s*.682,h(s*.682,t*.645),t*.645]:[t*.682,h(t*.682,s*.645),s*.645]
     pole(g,pin(u),pin(w),.016,leather)
    }
   }
   for(let j=0;j<4;j++)pole(g,[-.66,.25+j*.21,s*.645],[.66,.25+j*.21,s*.645],.017,cut)
  }
  const bowl=new T.LatheGeometry([[.001,.032],[.23,.032],[.349,.15],[.391,.34],[.348,.52],[.348,.544],[.318,.54],[.356,.31],[.313,.167],[.207,.11],[.001,.11]].map(([x,y])=>new T.Vector2(x,y)),32)
  mesh(g,bowl,ceramics)
  for(const y of [.403,.433,.464])mesh(g,new T.TorusGeometry(.391-.21*(y-.34),.013,5,28).rotateX(-PI/2),leather,0,y,0)
  pole(g,[0,.893,0],[.01,.71,.011],.057,leather,.023)
  parts.still=finish(g)
  parts.fill=mesh(null,new T.CircleGeometry(.331,30).rotateX(-PI/2),water)
 }
 return parts
}
export function attend(o,S){
 const record=o.record
 if(o.kind==='still'){
  if(record[6]>=1){
   if(S.water>=99)return 'Already hydrated'
   record[6]-=1;S.water=100
   o.fill.visible=record[6]>=1
   return 'Drank cool water · '+Math.floor(record[6])+' left'
  }
  return 'Collects moisture at dawn and during rain'
 }
 const hides=record[11]??=[]
 const ready=hides.filter(t=>t<=S.age).length
 if(ready){
  S.bag.leather+=ready
  record[11]=hides.filter(t=>t>S.age)
  return 'Dried leather +'+ready
 }
 if(hides.length===3)return 'Drying · '+Math.ceil((hides[0]-S.age)*HOUR)+' seconds'
 if(!S.bag.hide)return 'Bring a fresh hide'
 S.bag.hide--;hides.push(S.age+55/HOUR)
 return 'Hide stretched · '+hides.length+' of 3'
}
