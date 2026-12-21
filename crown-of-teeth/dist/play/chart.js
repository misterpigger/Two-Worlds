import {camps,circuit,campTask} from './whitewake.js'
import {X as eastX,Z as eastZ,ascent,climb,sheetImage,drawRange,fieldNotes,surveyText,readPoint,stopAt} from './windmap-sheet.js'
import {longWalk,walkRoute} from './longwalk.js'
import {award,hearths,seals} from './lore.js'
import {ease,batchYield,mines,newMines,reaches,districts,district,road as trail,springWater,workshop} from './frontier.js'
import {bank,river,terrain} from './island.js'
import {track} from './interior.js'
export const runs=[
 ['Water run','Use a conch as a cup. Look underneath the arch south of the beach, then cross to the shallow ford and fill it. Bring the water back.'],
 ['Black Teeth','The south trail crosses the stream and climbs between broken basalt columns. Strike the dark seam with the pick, lift two shards and bind a flint edge with palm fibre.'],
 ['First caravan','Bring fruit to a Parasaurolophus. Hold G and lift the food, let it take a bite, then lead it away. Fit a saddle in the pack and bring your new hauler home.']
]
runs.push(...districts.map(d=>[d.name,d.prey+' and '+d.danger+'. '+d.tip]))
runs[walkRoute]=['The Long Walk','After Three Hearths, load 1 leather, 1 dream gum and 1 flint on one tame. Escort it through Cycad Hollow and Split Fang Pass. Light the bluff fire with a torch for +20% animal pack space. Changing animals restarts the walk.']
runs[ascent]=['Ascent to Kite’s Rest','Cross from Crown Bluff and follow the red trail along the north ridge. Carry water for the climb.']
runs[circuit]=['Whitewake circuit','After the Long Walk, fletch at Kite Meadow. Carry 3 arrows to Whitewake Bank and process them with 2 dusk pods. Fly both gates and parachute into the meadow for a five-drink waterskin.']
export function task(S,p,herd){
 const at=(x,z,title)=>({x,z,title})
 const home=at(0,-8,'Return to the landing')
 const grazer=herd.find(a=>a.def.ref==='Parasaurolophus'&&a.root.visible&&a.hp>0)
 const r=S.run
 if(r===circuit){
  const job=campTask(S,workshop)
  if(job)return job
  if(!S.wingsuit)return {title:'Craft the chute and wingsuit · B  Travel'}
  const climbTo=climb(p.pos)
  return climbTo.done?{title:'Face west · Space to launch · Land inside the pennants'}:climbTo
 }
 if(r===ascent)return climb(p.pos)
 if(r===walkRoute)return longWalk(S,p,herd)
 if(r>=3&&districts[r-3]){
  const d=districts[r-3]
  if(seals(S)%3===2?hearths(S).includes(d.id):S.batches?.[d.id])return {title:d.name+' camp established',done:true}
  const record=S.built.find(b=>b[0]==='chest'&&district(b[1],b[2])===d)
  if(!record)return at(d.x,d.z,d.name+' · build a storage chest')
  const job=workshop(S,record)
  return at(record[1],record[2],job.ready?'Open chest · '+(job.enough?'process batch':'load ingredients'):'Add '+[!job.fire&&'fire',!job.roof&&'shelter'].filter(Boolean).join(' and ')+' within 8 m')
 }
 if(r===0){
  if(!S.cup&&!S.skin)return at(4.58,-22.67,'Lift the conch under Tide Arch')
  if(!S.sips)return at(river(-11.6),-11.6,'Fill your vessel at the ford · 5')
 }else if(r===1){
  if(!S.edge){
   if(!S.pick)return at(0,-8,'Make a stone pick in Tools')
   if(S.bag.flint<2)return at(-30.8,-12,'Mine Black Teeth · '+S.bag.flint+' / 2 flint')
   if(!S.bag.frond)return at(-2.8,-3,'Gather palm fibre')
   return {title:'Open Tools and bind a flint edge'}
  }
 }else if(r===2){
  if(!grazer)return {title:'The herd has moved on. Try again after dawn.'}
  const q=grazer.root.position
  if(S.friend!==grazer.id){
   if(!S.bag.fruit)return {title:'Gather orange fruit near the palms'}
   return at(q.x,q.z,'Offer fruit to the Parasaurolophus')
  }
  if(!S.saddle)return at(q.x,q.z,'Bind a saddle in Animals beside the grazer')
  if(Math.hypot(q.x,q.z+8)>6&&Math.hypot(q.x-p.pos.x,q.z-p.pos.z)>6)return at(q.x,q.z,'Get your hauler to follow')
  if(Math.hypot(q.x,q.z+8)>6)return home
 }else return null
 if(Math.hypot(p.pos.x,p.pos.z+8)>3.4)return home
 return {title:runs[r][0]+' complete',done:true}
}
export function runHint(S,p,herd){
 const t=task(S,p,herd)
 if(!t)return ''
 if(t.done){
  if(S.run<3)award(S,'trip',S.run)
  S.finished=(S.finished||0)|(1<<S.run)
  S.run=-1;S.accomplished=t.title
  S.untilRun=S.age+.24
 }
 if(t.x===undefined)return t.title
 const dx=t.x-p.pos.x,dz=t.z-p.pos.z,d=Math.hypot(dx,dz)
 const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round(-Math.atan2(dx,dz)*4/Math.PI)+8)%8]
 if(t.remaining)return t.title+'  ·  '+dir+'  ·  '+t.remaining+' m to Kite’s Rest'
 return t.title+(d>2?'  ·  '+dir+' '+Math.round(d)+' m':'')
}
// Both sheets share the same surveyed elevations. Sample once at
// quarter-metre spacing, using the neighbouring pixels for hillshade.
const width=1200,height=300
let cached
function contour(){
 if(cached)return cached
 const c=document.createElement('canvas');c.width=width;c.height=height
 const ctx=c.getContext('2d'),im=ctx.createImageData(width,height),data=im.data
 const relief=new Float32Array(width*height)
 for(let j=0,n=0;j<height;j++)for(let i=0;i<width;i++)relief[n++]=terrain(18-i*.25,37.5-j*.25)
 const inks={fen:[98,132,100],plain:[190,156,89],ridge:[163,109,80],grove:[95,136,90],split:[164,95,58],crown:[193,167,102]}
 for(let j=0,n=0;j<height;j++)for(let i=0;i<width;i++,n++){
  const x=18-i*.25,z=37.5-j*.25,h=relief[n],dx=i?relief[n-1]-h:0,dz=j?relief[n-width]-h:0
  const wet=x>bank(z)+1||Math.abs(x-river(z))<1.6&&z>-17&&z<28||h<-.26||springWater(x,z)
  const region=district(x,z)
  const road=!wet&&(region?trail(x,z)<.56:track(x,z)<.94)
  let base=wet?[58,108,111]:road?[242,210,152]:h<.65?[215,193,144]:region?inks[region.id]:[136,149,103]
  if(!wet&&!road&&x< -112&&h>=.65){
   const d=-x+1.36*Math.sin(.24*z)+.94*Math.sin(z*.78)*Math.cos(x*.96)
   const r=ease((d-166)/18),s=ease((d-216)/18)
   base=inks.grove.map((v,k)=>(v+(inks.split[k]-v)*r)*(1-s)+inks.crown[k]*s)
  }
  const line=!wet&&!road&&(h%.77)<.037
  const shade=1+(Math.sin(i*348+j*7.9)*.026+Math.sin(j*.83)*.011)+(!wet?Math.min(.26,Math.max(-.29,(dx-dz)*1.17))-(line?.19:0):.08*Math.sin(z*12+x*.9))
  for(let k=0;k<3;k++)data[4*n+k]=base[k]*shade
  data[4*n+3]=255
 }
 ctx.putImageData(im,0,0);cached=c;return c
}
function coast(ctx,X,Z,east,trees,surveyed){
  ctx.drawImage(contour(),east?552:0,0,648,300,0,0,1296,600)
  for(const t of trees)if(t.hp>0){ctx.fillStyle='#203e2a66';ctx.beginPath();ctx.arc(X(t.x),Z(t.z),5.8,0,7);ctx.fill()}
  ctx.lineWidth=4;ctx.font='bold 24px Georgia';ctx.strokeStyle='#e3c18f';ctx.fillStyle='#30251b'
  ctx.lineJoin='round'
  const labels=east?[[-135,3,'Fresh water'],[-194,21,'North saddle'],[-124,-7,'← First Shore'],[-250,-15,'Sea stacks'],[-256,28,'Great Divide →']]:
   [[-30,20,'Fern Spring'],[10,-5,'Landing'],[16,-26,'Tide Arch'],[-19,-18,'Black Teeth'],[-21,1,'Split ridge'],[-11,14,'Ribs'],[-13,28,'High cave'],[-6,-15,'Ford'],[-108,-7,'Causeway →']]
  for(const [x,z,title] of [...labels,[east?-124:15,31,'N ↑']]){
   ctx.strokeText(title,X(x),Z(z));ctx.fillText(title,X(x),Z(z))
  }
  ctx.textAlign='center';ctx.font='bold 29px Georgia'
  for(const d of east?reaches:districts){
   ctx.save();ctx.beginPath();ctx.arc(X(d.x),Z(d.z),surveyed===d?14:7,0,Math.PI*2)
   ctx.fillStyle=surveyed===d?'#ffcd68':'#3e2218';ctx.strokeStyle='#fde2af';ctx.stroke();ctx.fill();ctx.restore()
   ctx.strokeText(d.name,X(d.x),Z(d.z)-22);ctx.fillText(d.name,X(d.x),Z(d.z)-22)
  }
  ctx.textAlign='left'
  for(const [x,z] of [...mines,...newMines]){
   ctx.save();ctx.translate(X(x),Z(z));ctx.rotate(Math.PI/4);ctx.fillStyle='#252126';ctx.fillRect(-6,-6,12,12);ctx.strokeStyle='#f6d69d';ctx.lineWidth=2;ctx.strokeRect(-6,-6,12,12);ctx.restore()
  }
  // The range bar is as long as a 20 m walk, independent of screen size.
  ctx.fillStyle='#fff2c6';ctx.shadowColor='#362015';ctx.shadowBlur=4
  ctx.fillRect(1092,575,160,4);ctx.fillRect(1092,569,3,10);ctx.fillRect(1249,569,3,10)
  ctx.font='bold 23px Georgia';ctx.fillText('20 m',1148,564);ctx.shadowBlur=0
}
const sheets=['First Shore','Crown Bluff','The Great Divide']
const homeSheet=x=>x< -272?2:x< -131?1:0
function workshopText(S,d){
 const names={seed:'dusk pods',frond:'fibre',fruit:'fruit',wood:'wood',flint:'flint',hide:'hide'}
 const input=Object.entries(d.needs).map(([k,v])=>v+' '+names[k]).join(' + ')
 return d.name+' · '+d.tip+' Workshop · '+input+' → '+batchYield(S,Object.values(d.makes)[0])+' '+d.product
}
export function showChart(S,p,herd,trees,save,resume){
 const root=document.getElementById('shore')
 const home=homeSheet(p.pos.x)
 const atSummit=climb(p.pos).done&&S.wingsuit&&S.chute
 let sheet=home,surveyed=null
 root.innerHTML=`<link rel="stylesheet" href="${new URL('./windmap-style.css',import.meta.url).href}">
 <div id="chart" role="dialog" aria-label="Island charts"><section>
  <div id="survey">
   <nav id="sheets" aria-label="Map sheets">
    ${sheets.map((name,i)=>`<button><small>${['I','II','III'][i]}</small> ${name}</button>`).join('')}
   </nav>
   <canvas width="1296" height="600" aria-label="Island map. North is up. Red marks your position."></canvas>
   <div id="chartKey"></div>
   <p id="chartLegend" aria-live="polite"></p>
  </div>
  <div id="itinerary">
   <div id="chartHead"><h2></h2><button id="leaveChart">Resume <kbd>M</kbd></button></div>
   <p id="routeGoal" aria-live="polite"></p>
   <div id="runs"></div>
  </div>
 </section></div>`
 const get=id=>root.querySelector('#'+id)
 const chart=root.querySelector('canvas'),ctx=chart.getContext('2d')
 const tabs=root.querySelectorAll('#sheets button')
 const X=x=>sheet===2?eastX(x):144-sheet*1104-8*x,Z=z=>sheet===2?eastZ(z):300-8*z
 chart.onclick=e=>{
  const box=chart.getBoundingClientRect()
  const u=(e.clientX-box.x)*chart.width/box.width,v=(e.clientY-box.y)*chart.height/box.height
  const x=(144-sheet*1104-u)/8,z=(300-v)/8
  if(sheet===1&&x< -251&&z>21)return open(2)
  if(sheet===1&&x> -142&&Math.abs(z+7)<5)return open(0)
  if(!sheet&&x< -106&&Math.abs(z+7)<5)return open(1)
  surveyed=sheet===2?readPoint(-140-u,750-v):(sheet?reaches:districts).find(d=>Math.hypot(d.x-x,d.z-z)<14)
  draw()
 }
 function paint(){
  const target=task(S,p,herd),high=sheet===2
  ctx.save()
  if(high)drawRange(ctx,S,surveyed)
  else coast(ctx,X,Z,sheet===1,trees,surveyed)
  ctx.restore()
  function dot(x,z,col,r=6){
   ctx.beginPath();ctx.arc(X(x),Z(z),high?r*1.6:r,0,7);ctx.lineWidth=4
   ctx.strokeStyle='#35291d';ctx.fillStyle=col;ctx.stroke();ctx.fill()
  }
  if(high)for(const d of camps){
   ctx.save();ctx.beginPath();ctx.arc(X(d.x),Z(d.z),32,0,Math.PI*2)
   ctx.fillStyle='#95401f63';ctx.fill();ctx.strokeStyle='#832f1e';ctx.lineWidth=5;ctx.stroke()
   ctx.font='44px camp';ctx.textAlign='center';ctx.lineWidth=8;ctx.strokeStyle='#fff4c9';ctx.fillStyle='#542812'
   ctx.strokeText(d.name,X(d.x),Z(d.z)-46);ctx.fillText(d.name,X(d.x),Z(d.z)-46);ctx.restore()
  }
  for(const [k,x,z,,,,,,,,id] of S.built)if(S.restAt&&id===S.restAt)dot(x,z,'#fff6d2',9);else if(k==='chest')dot(x,z,'#893f21',5);else if(k==='shelter'||k==='palmroof'||k==='fire')dot(x,z,'#ffb053')
  if(target?.x!==undefined)dot(target.x,target.z,'#ffcc58',10)
  ctx.save();ctx.translate(X(p.pos.x),Z(p.pos.z));ctx.rotate(-p.yaw)
  const scale=high?2.45:1.32
  ctx.scale(scale,scale)
  ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(10,12);ctx.lineTo(0,7);ctx.lineTo(-10,12);ctx.closePath()
  ctx.strokeStyle='#25120c';ctx.lineWidth=5;ctx.stroke()
  ctx.strokeStyle='#fff4c9';ctx.lineWidth=3;ctx.fillStyle='#bc2817';ctx.stroke();ctx.fill();ctx.restore()
  const other=a=>X(a.x)<0||X(a.x)>chart.width||Z(a.z)<0||Z(a.z)>chart.height?sheets[homeSheet(a.x)]:''
  const marker=target?.x!==undefined?other(target):''
  const prompt=!high?'Select a route below to track it.':atSummit?'Fly through both arches. Land by parachute.':'Track the ascent or inspect a flight landmark.'
  get('routeGoal').textContent=target?.title?target.title+(marker?'  ·  See '+marker:''):prompt
  get('chartKey').innerHTML=(other(p.pos)?'<span>On '+sheets[home]+'</span>':'<span><b>▲</b> You</span>')+(high?'<span>┄ Ascent</span><span>⟵ Flight</span><span>20 m contours</span>':'<span>◆ Flint</span><span>● Camp</span><span>● Objective</span>')
  get('chartLegend').textContent=high?surveyText(surveyed,p.pos):surveyed?workshopText(S,surveyed):
   (sheet?'Bring water uphill. Utahraptor hunts the southern cut.':'Build a chest within 8 m of a fire and shelter.')+' Tap a district to see its workshop.'
  root.querySelectorAll('[data-route]').forEach(el=>el.setAttribute('aria-pressed',String(S.run===Number(el.dataset.route))))
  root.querySelectorAll('[data-site]').forEach(el=>el.setAttribute('aria-pressed',String(surveyed===stopAt(el.dataset.site))))
 }
 function draw(){if(chart.isConnected)paint()}
 function open(i){
  sheet=i;surveyed=null
  const high=sheet===2
  get('chart').classList.toggle('greatDivide',high)
  chart.width=high?1800:1296;chart.height=high?1500:600
  chart.setAttribute('aria-label',sheets[sheet]+'. North is up. Red arrow marks your position.')
  tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===sheet)))
  root.querySelector('#chart h2').textContent=high?sheets[2]:'The eastern reaches'
  const order=high?(S.lore?[ascent,circuit]:[ascent]):sheet||seals(S)>=3?[walkRoute,3,4,5,0,1,2]:[3,4,5,walkRoute,0,1,2]
  const entries=get('runs')
  entries.replaceChildren()
  entries.scrollTop=0
  for(const n of order){
   const [name,base]=runs[n],d=districts[n-3]
   const desc=d?base+' Yield · '+batchYield(S,Object.values(d.makes)[0])+' '+d.product:base
   const b=document.createElement('button')
   const done=d&&seals(S)%3===2?hearths(S).includes(d.id):S.finished&(1<<n)
   b.innerHTML='<strong>'+(done?'✓ ':'')+name+'</strong>'+desc
   b.onclick=()=>{
    surveyed=null;S.run=S.run===n?-1:n
    save()
    const to=n===ascent||n===circuit?2:n===walkRoute?1:0
    if(S.run>=0&&sheet!==to)open(to)
    else draw()
   }
   b.dataset.route=n;entries.append(b)
  }
  if(high){
   if(S.lore){
    const stages=[S.whitewake?.fletched,S.whitewake?.coated,S.whitewake?.home]
    entries.querySelector('[data-route="8"]').insertAdjacentHTML('beforeend','<div class="stages">'+['Fletch','Coat','Land'].map((name,i)=>'<span class="'+(stages[i]?'signed':'')+'">'+(stages[i]?'✓ ':i+1+' · ')+name+'</span>').join('')+'</div>')
   }
   entries.insertAdjacentHTML('beforeend',fieldNotes(S))
   entries.querySelectorAll('[data-site]').forEach(b=>b.onclick=()=>{
    const a=stopAt(b.dataset.site)
    surveyed=surveyed===a?null:a
    draw()
   })
   sheetImage(draw)
  }
  draw()
 }
 tabs.forEach((b,i)=>b.onclick=()=>open(i))
 get('leaveChart').onclick=resume
 open(home)
 if(document.fonts)document.fonts.ready.then(draw)
}
