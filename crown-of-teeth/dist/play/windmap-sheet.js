import {divide,trail,summit,course,zone,lake} from './divide.js'
import {gates,waterfall} from './arches.js'
import {travelPlans} from './lore.js'

// The chart is north-up, as on the HUD. A pixel of the relief represents
// one metre on the ground, running east from x = -140.
export const X=x=>-140-x,Z=z=>750-z
const launch={...summit,name:'Kite’s Rest'}
const landing={x:-460,z:0,name:'Landing meadow'}
const bluff={x:-253,z:8,name:'Crown Bluff'}
const points=[launch,...gates,landing,waterfall,bluff]
const regions={snow:'The White Teeth',alpine:'Larch Steps',forest:'Amberwood',ochre:'Red Basin',coast:'The Narrows'}
const ground=a=>divide(a.x,a.z)
const level=a=>Math.round(a.y??ground(a))
export const ascent=7
export function climb(pos){
 const {x,z,y}=pos
 if(Math.hypot(x-summit.x,z-summit.z)<9&&Math.abs(y-summit.y)<7)return {title:'Kite’s Rest · Ascent complete',done:true}
 if(x>-112)return {x:-118,z:3,title:'Cross the causeway'}
 if(x>-143)return {x:-152,z:14,title:'Follow the path to Cycad Hollow'}
 if(x>-195)return {x:-202,z:-13,title:'Cross Split Fang Pass'}
 if(x>-243)return {...bluff,title:'Follow the path to Crown Bluff'}
 if(x>-275)return {x:-286,z:0,title:'Cross to the Divide'}
 if(x<summit.x+14)return {...summit,title:'Reach Kite’s Rest'}
 const next=Math.max(summit.x,x-18)
 return {x:next,z:trail(next),title:'Follow the ridge',remaining:Math.round(Math.hypot(x-summit.x,z-summit.z))}
}

const paper='#fff1ca',charcoal='#211e18',rust='#a03920',blue='#084e60'
let relief
export function sheetImage(redraw){
 if(!relief){
  relief=new Image()
  relief.src=new URL('./windmap-relief.webp',import.meta.url).href
 }
 if(!relief.naturalWidth)relief.onload=relief.onerror=()=>{relief.onload=relief.onerror=null;redraw()}
}
export function readPoint(x,z){
 const near=points.find(a=>Math.hypot(x-a.x,z-a.z)<78||
  Math.abs(x-a.x+(a===bluff?60:0))<a.name.length*13&&Math.abs(z-a.z+(a===bluff?-90:83))<38)
 if(near)return near
 const h=divide(x,z)
 const shore=lake(x,z)<1
 return {x,z,y:shore?192:Math.max(h,0),name:h<=0?'Sea':shore?'Glacial lake':x>=-272?'Crown Bluff':regions[zone(x,z,h)]}
}
export function surveyText(a,pos){
 if(!a)return 'Tap a landmark or slope to check elevation and distance.'
 const gate=gates.includes(a)
 return a.name+'  ·  '+(gate?'Opening at ':'')+level(a)+' m  ·  '+Math.round(Math.hypot(a.x-pos.x,a.z-pos.z))+' m away'
}
const cleared=(S,a)=>S.windows?.includes(a.name)
export function fieldNotes(S){
 // Sample the floor along the exact course and draw the air corridor
 // through the centres of the arches. Horizontal axis is distance flown.
 const stops=points.slice(0,4)
 const profileX=x=>348-336*(x-summit.x)/(landing.x-summit.x)
 const profileY=y=>106-.225*y
 const pt=a=>profileX(a.x)+','+profileY(level(a))
 let floor=''
 for(let i=0;i<=168;i++){
  const x=summit.x+i*(landing.x-summit.x)/168
  floor+='L'+(348-2*i)+' '+profileY(divide(x,course(x))).toFixed(1)
 }
 const touch=document.documentElement.classList.contains('shore-touch')
 const instructions=!S.wingsuit||!S.chute?
  'Open Travel in your pack. Make the parachute at level '+travelPlans.chute.level+' before the wingsuit at level '+travelPlans.wingsuit.level+'.':
  touch?'Face west at Kite’s Rest. Tap Wings to launch and steer with the stick. Tap Chute above the meadow.':
  (S.spyglass?'Hold N to scout. ':'')+'Face west at Kite’s Rest and press Space to launch. Bank with A or D, dive with W and flare with S. Press P for the chute.'
 return `<div id="flightNotes">
 <div class="windTitle">Flight west <span>${((landing.x-summit.x)/1000).toFixed(2)} km</span></div>
 <svg viewBox="0 0 360 112" role="img" aria-label="Flight profile from Kite’s Rest through both stone arches to the landing meadow">
 <path d="M12 16H348M12 61H348M12 106H348" fill="none" stroke="#dac49b40" stroke-dasharray="2 4"/>
 <path d="M348 106${floor}V106Z" stroke="#9eab91" fill="#46665499"/>
 <polyline points="${stops.map(pt).join(' ')}" fill="none" stroke="#ffd088" stroke-width="1.8" stroke-dasharray="4 3"/>
 ${stops.map(a=>`<circle cx="${profileX(a.x)}" cy="${profileY(level(a))}" r="4" fill="${cleared(S,a)?'#84d8be':'#ffce7e'}" stroke="#1b2724"/>`).join('')}
 </svg>
 ${stops.map((a,i)=>`<button data-site="${i}"><i>${['▲','I','II','⌖'][i]}</i>${a.name}<span>${cleared(S,a)?'✓ ':''}${level(a)} m</span></button>`).join('')}
 <p>${instructions}</p>
 <p>For a precision landing, fly through both arches and touch down inside the four red pennants. Your time stops at Horn Gate.</p>
 ${S.bestPass?'<p>Fastest pass · '+Number(S.bestPass).toFixed(1)+' s &nbsp; / &nbsp; Meadow landings · '+Number(S.landings)+'</p>':''}
 ${S.crossings?'<p>Clean crossings · '+Number(S.crossings)+'</p>':''}
 </div>`
}
export const stopAt=i=>points[i]

export function drawRange(ctx,S,site){
 if(relief.naturalWidth)ctx.drawImage(relief,0,0)
 else {ctx.fillStyle='#95896d';ctx.fillRect(0,0,1800,1500)}
 ctx.lineJoin='round';ctx.lineCap='round'
 function line(path,color,size,dash=[]){
  ctx.strokeStyle=color;ctx.lineWidth=size;ctx.setLineDash(dash);ctx.stroke(path);ctx.setLineDash([])
 }
 function text(s,x,y,size,ink=charcoal,outline=paper,font='Georgia'){
  ctx.font='bold '+size+'px '+font;ctx.textAlign='center'
  ctx.lineWidth=size*.165;ctx.strokeStyle=outline;ctx.fillStyle=ink
  ctx.strokeText(s,x,y);ctx.fillText(s,x,y)
 }
 function disc(x,y,r,ink,outline=paper,width=6){
  const ring=new Path2D();ring.arc(x,y,r,0,7);ctx.fillStyle=ink;ctx.fill(ring);line(ring,outline,width)
 }
 // Indexed graticule with fine ticks every fifty metres.
 const ticks=new Path2D()
 for(let x=10;x<1800;x+=50){
  const d=(x+140)%250?13:24
  ticks.moveTo(x,0);ticks.lineTo(x,d);ticks.moveTo(x,1500);ticks.lineTo(x,1500-d)
 }
 for(let z=50;z<1500;z+=50){
  const d=z%250?13:24
  ticks.moveTo(0,z);ticks.lineTo(d,z);ticks.moveTo(1800,z);ticks.lineTo(1800-d,z)
 }
 line(ticks,'#f8eaca9c',6);line(ticks,'#281e1880',3)
 ctx.save();ctx.translate(143,183)
 disc(0,0,71,'#29474a88',paper,3);disc(0,0,54,'transparent',paper,1.8)
 for(let i=0;i<8;i++){
  const d=i%2?52:92
  const p=new Path2D('M0 -'+d+' L12 -12 0 0 -12 -12Z')
  ctx.fillStyle=i?paper:'#df7451';ctx.fill(p);line(p,paper,2)
  ctx.fillStyle='#263734';ctx.fill(new Path2D('M0 -'+d+' L12 -12 0 0Z'))
  ctx.rotate(Math.PI/4)
 }
 disc(0,0,7,paper);text('N',0,-110,40,paper,charcoal)
 ctx.restore()
 const ascentPath=new Path2D(),glide=new Path2D()
 ascentPath.moveTo(X(bluff.x),Z(bluff.z))
 for(let x=-272;x>=summit.x;x-=2)ascentPath.lineTo(X(x),Z(trail(x)))
 for(const a of points.slice(0,4))glide.lineTo(X(a.x),Z(a.z))
 line(ascentPath,'#fff0c8cc',14);line(ascentPath,rust,8,[17,14])
 line(glide,paper,14);line(glide,blue,8)
 for(const x of [1400,985,560]){
  const p=new Path2D('M'+(x-22)+' 750 l41 -22 -10 22 10 22Z')
  line(p,paper,5);ctx.fillStyle=blue;ctx.fill(p)
 }
 text('A S C E N T',903,397,38,rust)
 text('T H E   W H I T E   T E E T H',1340,208,38,'#25303a','#f7f0dabf')
 text('R E D   B A S I N',444,1114,40,'#442d1c','#fff0c8bf')
 const compact=ctx.canvas.clientWidth<510
 if(!compact){
  text('A M B E R W O O D',695,974,32,'#203d22','#fff0c8bf')
  text('L A R C H   S T E P S',553,187,33,'#362d21','#f9f0e2bf')
 }
 for(const [i,a] of points.entries()){
  const x=X(a.x),y=Z(a.z),ink=i===5?rust:blue
  disc(x,y,30,cleared(S,a)?'#257052':ink)
  text(['▲','I','II','⌖','≈','◆'][i],x,y+13,38,paper,'transparent')
  text(a.name,i===5?174:x,y+(i===5?-65:101),compact?65:45,charcoal,paper,compact?'camp':'Georgia')
 }
 if(site)disc(X(site.x),Z(site.z),points.includes(site)?46:18,'#ffec672a','#782617',7)
 ctx.save();ctx.translate(54,1435)
 for(let i=0;i<4;i++){ctx.fillStyle=i%2?paper:charcoal;ctx.fillRect(62.5*i,0,62.5,12)}
 ctx.strokeStyle=paper;ctx.lineWidth=2;ctx.strokeRect(0,0,250,12)
 text('250 m',125,-20,38,paper,charcoal);ctx.restore()
}
