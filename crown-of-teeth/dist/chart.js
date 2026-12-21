import {award,hearths,seals} from './lore.js'
import {batchYield,mines,districts,district,road as trail,springWater,workshop} from './frontier.js'
import {bank,river,terrain} from './island.js'
import {track} from './interior.js'
export const runs=[
 ['Water run','Use a conch as a cup. Look underneath the arch south of the beach, then cross to the shallow ford and fill it. Bring the water back.'],
 ['Black Teeth','The south trail crosses the stream and climbs between broken basalt columns. Strike the dark seam with the pick, lift two shards and bind a flint edge with palm fibre.'],
 ['First caravan','Bring fruit to a Parasaurolophus. Hold G and lift the food, let it take a bite, then lead it away. Fit a saddle in the pack and bring your new hauler home.']
]
runs.push(...districts.map(d=>[d.name,d.prey+' and '+d.danger+'. '+d.tip]))
export function task(S,p,herd){
 const at=(x,z,title)=>({x,z,title})
 const home=at(0,-8,'Return to the landing')
 const grazer=herd.find(a=>a.def.ref==='Parasaurolophus'&&a.root.visible&&a.hp>0)
 const r=S.run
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
 return t.title+(d>2?'  ·  '+dir+' '+Math.round(d)+' m':'')
}
let cached
function contour(){
 if(cached)return cached
 const c=document.createElement('canvas');c.width=1080;c.height=600
 const ctx=c.getContext('2d'),im=ctx.createImageData(1080,600),data=im.data
 for(let j=0,n=0;j<600;j++)for(let i=0;i<1080;i++,n+=4){
  const x=18-i/8,z=37.5-j/8,h=terrain(x,z),dx=terrain(x+.17,z)-h,dz=terrain(x,z+.17)-h
  const wet=x>bank(z)+1||Math.abs(x-river(z))<1.6&&z>-17&&z<28||h<-.26||springWater(x,z)
  const region=district(x,z)
  const road=region?trail(x,z)<.44:track(x,z)<.94
  const base=wet?[58,108,111]:road?[223,199,147]:h<.65?[215,193,144]:region===districts[0]?[98,132,100]:region===districts[1]?[190,156,89]:region===districts[2]?[163,109,80]:[136,149,103]
  const line=!wet&&!road&&(h%.55)<.036
  const shade=1+(Math.sin(i*348+j*7.9)*.026+Math.sin(j*.83)*.011)+(!wet?Math.min(.26,Math.max(-.29,(dx-dz)*1.62))-(line?.19:0):.08*Math.sin(z*12+x*.9))
  for(let k=0;k<3;k++)data[n+k]=base[k]*shade
  data[n+3]=255
 }
 ctx.putImageData(im,0,0);cached=c;return c
}
export function showChart(S,p,herd,trees,save,resume){
 const root=document.getElementById('shore')
 root.innerHTML='<div id="chart"><section><canvas width="1080" height="600"></canvas><div><h2>The eastern reaches</h2><p id="routeGoal"></p><div id="runs"></div><button id="leaveChart">Return to shore · M</button></div></section></div>'
 const chart=root.querySelector('canvas'),ctx=chart.getContext('2d')
 const X=x=>144-8*x,Z=z=>300-8*z
 function draw(){
  ctx.drawImage(contour(),0,0)
  for(const t of trees)if(t.hp>0){ctx.fillStyle='#203e2a66';ctx.beginPath();ctx.arc(X(t.x),Z(t.z),5.8,0,7);ctx.fill()}
  ctx.lineWidth=4;ctx.font='bold 18px Georgia';ctx.strokeStyle='#e3c18f';ctx.fillStyle='#30251b'
  for(const [x,z,title] of [...districts.map(d=>[d.x+6,d.z,d.name]),[15,31,'N ↑'],[-30,20,'Fern Spring'],[10,-5,'Landing'],[16,-26,'Tide Arch'],[-19,-18,'Black Teeth'],[-21,1,'Split ridge'],[-11,14,'Ribs'],[-13,28,'High cave'],[-6,-15,'Ford']]){
   ctx.strokeText(title,X(x),Z(z));ctx.fillText(title,X(x),Z(z))
  }
  const dot=(x,z,col,r=6)=>{ctx.beginPath();ctx.arc(X(x),Z(z),r,0,7);ctx.strokeStyle='#35291d';ctx.fillStyle=col;ctx.stroke();ctx.fill()}
  for(const [x,z] of mines){
   ctx.save();ctx.translate(X(x),Z(z));ctx.rotate(Math.PI/4);ctx.fillStyle='#252126';ctx.fillRect(-6,-6,12,12);ctx.strokeStyle='#f6d69d';ctx.lineWidth=2;ctx.strokeRect(-6,-6,12,12);ctx.restore()
  }
  for(const [k,x,z,,,,,,,,id] of S.built)if(S.restAt&&id===S.restAt)dot(x,z,'#fff6d2',9);else if(k==='chest')dot(x,z,'#893f21',5);else if(k==='shelter'||k==='palmroof'||k==='fire')dot(x,z,'#ffb053')
  const target=task(S,p,herd)
  if(target?.x!==undefined)dot(target.x,target.z,'#ffcc58',10)
  ctx.save();ctx.translate(X(p.pos.x),Z(p.pos.z));ctx.rotate(-p.yaw)
  ctx.beginPath();ctx.moveTo(0,-17);ctx.lineTo(10,12);ctx.lineTo(0,7);ctx.lineTo(-10,12);ctx.closePath()
  ctx.strokeStyle='#fff4c9';ctx.fillStyle='#a13219';ctx.stroke();ctx.fill();ctx.restore()
  root.querySelector('#routeGoal').textContent=target?.title||'◆ Flint seams · Build a chest within 8 m of a fire and shelter.'
  root.querySelectorAll('#runs button').forEach((el,i)=>el.setAttribute('aria-pressed',String(S.run===Number(el.dataset.route))))
 }
 for(const i of [3,4,5,0,1,2]){
  const [name,base]=runs[i]
  const d=districts[i-3]
  const desc=d?base+' Yield · '+batchYield(S,Object.values(d.makes)[0])+' '+d.product:base
  const b=document.createElement('button')
  b.innerHTML='<strong>'+((i>=3&&seals(S)%3===2?hearths(S).includes(districts[i-3].id):S.finished&(1<<i))?'✓ ':'')+name+'</strong>'+desc
  b.onclick=()=>{S.run=S.run===i?-1:i;save();draw()}
  b.dataset.route=i;root.querySelector('#runs').append(b)
 }
 root.querySelector('#leaveChart').onclick=resume;draw()
}
