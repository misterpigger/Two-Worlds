'use strict'
const $=q=>document.querySelector(q), video=$('video'),still=$('#still'), seek=$('#pos')
const animals=[
 [2,'Deinonychus',5.06,3.60,'3.4','Watch the lifted inside claw and the way the tail counters the turn.','Look at the jaw hinge, brow and the feathers where the cheek meets the throat.'],
 [17,'Caudipteryx',2.14,1,'1','The fruit is the scale cue. Watch the short support steps and the tail fan.','Look for the keratin edge, nostril and shorter facial feathers.'],
 [8,'Gallimimus',3.87,6.01,'6','Follow one toe through contact. The neck steadies the head while the hips change direction.','Compare the outline of the bill and the recessed eye.'],
 [27,'Therizinosaurus',6.24,9.56,'10','Compare the weight transfer and how far the forelimbs hang from the chest.','The skull is speculative. Look at the beak profile and the transition from throat to neck.'],
 [29,'Utahraptor',6.48,5.50,'5.5','Watch the foot plant, the heavier trunk and the delay in the tail.','Compare the depth of the muzzle and the feather line just behind the eye.']
]
const fights={
 rake:[27,'Claw defence','Therizinosaurus','Watch the near forelimb as Deinonychus closes. Compare the reach of the two bodies and the point where the smaller animal checks its advance.',39],
 bite:[2,'Flank bite','Deinonychus','Watch Parasaurolophus shift its weight, turn away and open distance after the bite. The attacker is on the left of each frame.',45]
}
for(const [,name,old,now,ref] of [...animals,[0,'Brachiosaurus',15.01,21.91,'22'],[0,'Tyrannosaurus',12.51,12.51,'12–13']]){
 $('tbody').insertAdjacentHTML('beforeend','<tr><td><a href="https://www.nhm.ac.uk/discover/dino-directory/'+name.toLowerCase()+'.html" target="_blank" rel="noopener">'+name+' ↗</a></td><td>'+old.toFixed(2)+' m</td><td>'+now.toFixed(2)+' m</td><td>'+ref+' m</td></tr>')
}
let slot=2,id='',reel='walk',frames=55,speed=1,picks={}
try{picks=JSON.parse(localStorage.getItem('island-iv'))||{}}catch{}
const buttons=el=>Array.from(document.querySelectorAll(el+' button'))
const press=(el,on)=>el.setAttribute('aria-pressed',String(on))
function votes(){for(const b of buttons('#scores'))press(b,picks[id]?.pick===b.textContent)}
function save(data){
 picks[id]={...picks[id],subject:$('#subject').textContent,shot:reel,...data}
 try{localStorage.setItem('island-iv',JSON.stringify(picks))}catch{}
 votes()
}
for(const b of buttons('#scores'))b.onclick=()=>save({pick:picks[id]?.pick===b.textContent?'':b.textContent})
$('#note').oninput=e=>save({note:e.target.value})
$('#save').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({study:4,picks},null,2)],{type:'application/json'}))
 link.download='Crown-of-Teeth-IV.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
function jump(k){if(location.hash!=='#'+k)location.hash=k;window.scrollTo({top:0,behavior:'instant'})}
for(const b of buttons('#reels'))b.onclick=()=>jump(b.dataset.reel==='runner'?'stride':b.dataset.reel==='combat'?(slot===2?'bite':'rake'):(b.dataset.reel==='face'?'h':'w')+slot)
function sync(){
 const index=Math.max(0,Math.min(frames-1,Math.floor(video.currentTime*20+.0001)))
 seek.value=index
 $('output').textContent=String(index+1).padStart(2,'0')+' / '+frames
 $('#pause').textContent=video.paused?'Play':'Pause'
}
function select(){
 let k=location.hash.slice(1)
 if(k==='expedition'&&id)return
 if(k!=='stride'&&!Object.hasOwn(fights,k)&&!animals.some(([n])=>k==='w'+n||k==='h'+n))k='w2'
 if(k===id)return
 id=k
 const duel=fights[id],face=id[0]==='h',runner=id==='stride'
 $('#image').style.aspectRatio=runner?'1092/398':''
 $('#goto').hidden=runner
 slot=runner?slot:duel?duel[0]:Number(id.slice(1))
 const [,name,old,now,ref,gait,head]=animals.find(([n])=>n===slot)
 reel=runner?'runner':duel?'combat':face?'face':'walk'
 const list=runner?[[id,'Curving sprint']]:duel?Object.entries(fights).map(([v,data])=>[v,data[1]]):animals.map(([n,s])=>[id[0]+n,s])
 for(const b of buttons('#reels'))press(b,b.dataset.reel===reel)
 $('#choices').replaceChildren(...list.map(([hash,label])=>{
  const b=document.createElement('button');b.textContent=label;b.onclick=()=>jump(hash);press(b,id===hash);return b
 }))
 $('#subject').textContent=runner?'Footing on a bend':duel?duel[2]:name
 $('#desc').textContent=runner?'Watch the trailing foot after the first direction change. On the left, steps shorten again and again as the runner curves. On the right, the knee continues forward before the foot lands.':duel?duel[3]:face?head:gait
 $('#metric').textContent=runner?'Same input · island terrain · isolated player rig · 3 s':duel?'Live simulation · staged encounter · '+(duel[4]/20).toFixed(2)+' s':'Length   '+old.toFixed(2)+' → '+now.toFixed(2)+' m   ·   Museum estimate   '+ref+' m'
 $('#observe').href='play/index.html?test=observe&animal='+slot
 $('#study').href='play/gaits.html?animal='+slot
 $('#note').value=picks[id]?.note||'';votes()
 video.pause();video.hidden=face;still.hidden=!face
 for(const x of document.querySelectorAll('.console > :not(#wide)'))x.hidden=face
 const base='isle/'+id
 if(face){still.src=base+'.webp';return}
 frames=runner?60:duel?duel[4]:55;seek.max=frames-1;seek.step=1
 video.poster=base+'.webp'
 video.src=base+(video.canPlayType('video/mp4; codecs="avc1.42E01E"')?'.mp4':'.webm')
 video.playbackRate=speed
 sync()
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)video.play().catch(sync)
}
video.onerror=()=>{if(video.src.endsWith('.mp4')&&!video.hidden){video.src='isle/'+id+'.webm';video.playbackRate=speed;video.play().catch(sync)}}
video.onpause=video.onplay=video.onloadedmetadata=sync
function clock(){if(!video.paused)sync();requestAnimationFrame(clock)}
function seekTo(i){video.pause();video.currentTime=((i+frames)%frames+.08)/20;sync()}
$('#pause').onclick=video.onclick=()=>video.paused?video.play().catch(sync):video.pause()
seek.oninput=()=>seekTo(+seek.value)
$('#prev').onclick=()=>seekTo(+seek.value-1)
$('#next').onclick=()=>seekTo(+seek.value+1)
$('#slow').onclick=e=>{speed=speed===1?.5:speed===.5?.25:1;video.playbackRate=speed;e.target.textContent=speed+'×';press(e.target,speed!==1)}
function expand(on){document.body.classList.toggle('large',on);$('#wide').textContent=on?'Close':'Enlarge'}
$('#wide').onclick=()=>expand(!document.body.classList.contains('large'))
addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
addEventListener('hashchange',select);select();clock()
