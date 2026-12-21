const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)]
const groups=[],views=[]
let category
function add(title,items,info,slot){
 const subject={title,category,info,slot,items:[]}
 for(const [id,label] of Object.entries(items)){
  const v={id,label,subject,index:views.length}
  views.push(v)
  subject.items.push(v)
 }
 subject.first=subject.items[0].id
 groups.push(subject)
}
const names="Brachiosaurus Parasaurolophus Deinonychus Diplodocus Triceratops Ankylosaurus Stegosaurus Baryonyx Gallimimus Pachycephalosaurus Edmontosaurus Dilophosaurus Apatosaurus Styracosaurus Sauropelta Kentrosaurus Carnotaurus Caudipteryx Iguanodon Corythosaurus Spinosaurus Amargasaurus Pachyrhinosaurus Euoplocephalus Miragaia Tyrannosaurus Stygimoloch Therizinosaurus Ouranosaurus Utahraptor".split(' ')
const studies={
 20:'The previous sail merged into the abdomen. Look for the thinner, upright sail, the long tooth-bearing snout, the short hindlimbs and the deeper tail. The beach shot uses the playable observer camera.',
 17:'A shorter tail and flared feather fan replace the long counterweight. Watch the hands fan out as its short steps accelerate.',
 2:'Look at the low weight shift, folded forearms and the tip of the feathered tail as the hips turn. Compare with the larger Utahraptor.',
 8:'The long shank swings under a narrow trunk. Watch how the head stays level over a longer step.',
 27:'The belly drops beneath a rising chest. Compare the long arms, claw arc, short tail and deliberate steps.',
 9:'A wider flank and shorter face support the dome. The skull dips toward the line of travel as speed increases.',
 16:'The new head is deeper and shorter. Watch the short forelimbs and stiff tail through the turn.',
 11:'Twin crests rise over a longer jaw with a notch near the tip. Watch the recoil through the neck.',
 26:'A lighter frame and smaller beak. This form may be a young Pachycephalosaurus, so it remains a study rather than another resident.',
 29:'A heavier chest, longer step and more muscular forelimbs distinguish the larger raptor.',
 7:'Movement pass only. Follow the lower foot recovery and the delayed bend down the tail. This still uses the first study’s skull.'
}
const fresh=[20,17,2,8,27,9,16,11,26,29,7]
const recent=[2,17,27,8,29,11,9,26,16]
const revised={
 2:'Follow the wrist as the wing folds, then the short feathers crossing onto the breast. In the encounter, watch the exposed shoulder as the hunter closes.',
 17:'The wrist feathers spread for balance. The striped tail fan narrows at speed and opens when the head dips.',
 27:'The outer shoulder rolls forward under the coverts. Follow one claw through its defensive arc in the encounter.',
 8:'Shorter arm feathers leave the long legs free. Watch how the wrist lags behind the elbow on a turn.',
 29:'A heavier arm and longer, darker flight feathers. Compare the narrower balance corrections with Deinonychus.',
 9:'Small forearms tuck in as the skull lowers. Look for flexion through the wrist.',
 11:'Watch the palms turn inward and the fingers close as the upper arm moves.',
 16:'Reduced forelimbs set high into the chest. Most movement here comes from the shoulder.',
 26:'Watch the short forelimbs collect under the chest as the head drops.'
}
function profile(n){
 const items={['d'+n]:'Profile',['snout'+n]:'Head'}
 if(recent.includes(n))items['arm'+n]='Shoulder'
 if(n===20)items.beach20='On shore'
 add(names[n],items,revised[n]||studies[n],n)
}
category='Feathers & movement'
for(const n of recent.slice(0,5))profile(n)
category='Other forelimbs'
for(const n of recent.slice(5))profile(n)
category='Earlier comparisons'
profile(20)
add('Player',{manface:'Face',manfaceprofile:'Profile',manfacebehind:'Hair',manback:'Back',man:'Body',manhand:'Hand'},'Look at the hairline, temples, eye reflections and beard. The stiff hide panels and the bundle that appeared when carrying wood are gone. The player keeps the original survival rig.')
add('Field pack',{pack:'Desktop',packphone:'Phone'},'Matched level-two test inventory over a fixed shore view. The new pack opens onto a hide work surface. Tap or drag ingredients and track what you still need while exploring.')
add('Torch',{torchlitclose:'Flame',torchclose:'Binding',torchlit:'Lit',torch:'Unlit'},'The original rush bundle and cord grip remain. Compare the crossed ties, split ends, char and ember bed at the same instant in the flame cycle.')
add('Island',{land2:'Forest',land8:'Riverbank',land0:'Shore',land4:'Reedwater',land6:'Cinder Shelf'},'Matching game cameras at 09:42, with actors hidden and reduced vegetation for software rendering. Look at the wet banks, the transition from soil to bedrock and the light under the canopy.')
category='New animal studies'
for(const n of fresh.slice(1))if(!recent.includes(n))profile(n)
category='First study'
add('Basalt · T. rex',{hip:'Hip',d25:'Profile',snout25:'Head',ride25:'Saddle'},'Watch where the thigh joins the belly at the front of each step. The new hip and abdomen share one surface. Both versions use the Basalt head and coat.',25)

add('Armor',{manvest:'Hide',manweave:'Woven',manscute:'Scutes'},'Check how the armor fits around the neck and shoulders. The hide has bound seams, the woven coat has overlapping courses and the scutes sit in rows.')
add('Pteranodon',{perch:'Folded',fly:'Flight',bridle:'Saddle',skimmer:'Distant flyer'},'Compare the slope of the bill, the crest, the throat and the leading edge of each wing. The distant flyer uses simpler geometry.')
category='Island'
add('Water & bark',{land1:'Water',land3:'Palm bark'},'Game camera views. Look at where the sand meets the water and the color of foliage under the canopy. Use Overlay to see the same view at full width.')
add('Interior',{land5:'Ochre Downs'},'The landforms keep their original positions. Compare the eroded rock silhouettes, surface grain and transition from rock to soil.')
add('Plants',{palm:'Palm crown',fibre:'Fiber palm',fruit:'Fruit',seed:'Seed'},'Isolated plant models. Look at the branching of the fronds, the edges of the leaves and the smaller structures on gathered plants.')
add('Beach finds',{stone:'Stone',branch:'Stick'},'Compare the ridges on loose stone and the irregular contour of the wood.')
category='Camp'
add('Buildings',{hut:'Hut',shelter:'Shelter',foundation:'Foundation',palmroof:'Roof'},'Look at the pitch and layering of thatch, the ends of logs and where each section rests on its supports.')
add('Walls & gates',{wattle:'Wattle',doorway:'Doorway',loophole:'Loophole',stockade:'Stockade',fence:'Fence'},'Compare the line of the weave, the thickness of the frame and the fit of each joint.')
add('Hearth & storage',{fire:'Campfire',chest:'Chest'},'Check the shape of the stones around the fire and where the lid meets the chest.')
category='Equipment'
for(const k of ['axe','pick','spear','bow','arrow']){
 const items={[k]:'Default'}
 for(let i=0;i<4;i++)items[k+'-'+i]='ABCD'[i]
 add(k[0].toUpperCase()+k.slice(1),items,k==='bow'?'Compare the tapers of the working limbs and the transition to the grip. The bow is shown without a string.':'Look at the edge profile, changes of surface across each facet and where the binding grips the shaft. Default shows the equipped design and can repeat a variant.')
}

category='Land animals'
for(const n of [1,0,...names.map((_,n)=>n).filter(n=>n>1&&n!==25&&!fresh.includes(n)).sort((a,b)=>names[a].localeCompare(names[b]))]){
 const items={['d'+n]:'Profile',['snout'+n]:'Head'}
 if(n<2)items['ride'+n]='Saddle'
 add(names[n],items,'Compare the skull, mandible and shape of the body. The study keeps the original skeleton and gait. Colors and soft tissues are reconstructions.',n)
}
const root=$('.panels'),slider=$('.panels input'),mag=$('#zoom'),find=$('#find'),note=$('#note'),key='crown-review-field-3'
let previous=false,v,ratings={},x=0,y=0,z=1,drag,overlay=false
try{ratings=JSON.parse(localStorage.getItem(key))||{}}catch{}
const dl=$('#export')
function highlight(){
 const list=$$('nav a')
 list.forEach(a=>a.classList.toggle('active',a.hash==='#'+v.subject.first))
 const active=$('nav a.active')
 if(active&&!find.value){
  const n=$('nav'),top=active.offsetTop-n.scrollTop
  if(top<0||top+active.offsetHeight>n.clientHeight)n.scrollTop+=top-64
 }
 $('#mobile').value=v.subject.first
}
function pickState(){
 const selected=ratings[v.id]?.pick
 $$('#picks button').forEach(b=>b.setAttribute('aria-pressed',selected===b.textContent))
 $('#saved').textContent=ratings[v.id]?'Your pick · saved':'Your pick'
 const mark=$('nav a.active b')
 if(mark)mark.textContent=v.subject.items.filter(i=>ratings[i.id]).length||''
}
function save(pick=ratings[v.id]?.pick){
 if(!pick&&!note.value)delete ratings[v.id]
 else ratings[v.id]={pick,note:note.value,baseline:$('#base').textContent,subject:v.subject.title,view:v.label}
 pickState()
 try{localStorage.setItem(key,JSON.stringify(ratings))}catch{$('#saved').textContent='Export to save'}
}
dl.onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify({study:'Crown of Teeth · Field study III',ratings,studyII:JSON.parse(localStorage.getItem('crown-review-field-2')||'{}'),earlier:JSON.parse(localStorage.getItem('crown-review-v31')||'{}')},null,2)],{type:'application/json'}))
 link.download='crown-of-teeth-picks.json'
 link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
function nav(){
 let h='',m='',last='',mlast=''
 const q=find.value.toLowerCase().trim()
 for(const s of groups){
  if(mlast!==s.category){m+=(mlast?'</optgroup>':'')+'<optgroup label="'+s.category+'">';mlast=s.category}
  m+='<option value="'+s.first+'">'+s.title+'</option>'
  if(![s.title,s.category,...s.items.map(i=>i.label)].join(' ').toLowerCase().includes(q))continue
  if(last!==s.category){h+='<h2>'+s.category+'</h2>';last=s.category}
  h+='<a href="#'+s.first+'">'+s.title+'<b>'+(s.items.filter(i=>ratings[i.id]).length||'')+'</b></a>'
 }
 $('nav').innerHTML=h||'<h2>No matches</h2>'
 $('#mobile').innerHTML=m+'</optgroup>'
 if(v)highlight()
}
function style(k,n){root.style.setProperty('--'+k,n)}
function transform(){
 const X=$('.pic').clientWidth*(z-1)/2,Y=$('.pic').clientHeight*(z-1)/2
 x=Math.max(-X,Math.min(x,X));y=Math.max(-Y,Math.min(y,Y))
 style('z',z);style('x',x+'px');style('y',y+'px')
 $('#reset').textContent=(+z.toFixed(1))+'×'
 root.style.touchAction=z>1?'none':'pan-y'
 root.style.cursor=z>1?'grab':'zoom-in'
}
function reset(){mag.value=z=1;x=y=0;slider.value=50;slider.oninput();transform()}
slider.oninput=()=>style('at',slider.value+'%')
mag.oninput=()=>{z=+mag.value;transform()}
$('#reset').onclick=reset
root.onpointerdown=e=>{
 if(overlay&&e.target===slider)return
 drag=[e.clientX-x,e.clientY-y,e.clientX,e.clientY]
 root.setPointerCapture(e.pointerId)
}
root.onpointermove=e=>{if(drag&&z>1){x=e.clientX-drag[0];y=e.clientY-drag[1];transform()}}
root.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[2],e.clientY-drag[3])<4){
  const r=e.target.getBoundingClientRect(),b=[...$$('.pic')].find(a=>{let b=a.getBoundingClientRect();return b.left<=e.clientX&&b.right>=e.clientX&&b.top<=e.clientY&&b.bottom>=e.clientY})?.getBoundingClientRect()||r
  if(z>1)reset()
  else{mag.value=z=2;x=(b.left+b.width/2-e.clientX)*2;y=(b.top+b.height/2-e.clientY)*2;transform()}
 }
 drag=null
}
root.onpointercancel=()=>drag=null
root.onwheel=e=>{
 if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey)return
 e.preventDefault();mag.value=z-Math.sign(e.deltaY)*.15;mag.oninput()
}
function mode(on){
 overlay=on
 root.classList.toggle('wiping',on)
 $('#pair').setAttribute('aria-pressed',!on);$('#wipe').setAttribute('aria-pressed',on)
 reset()
}
$('#pair').onclick=()=>mode(false);$('#wipe').onclick=()=>mode(true)
function show(){
 v=views.find(i=>'#'+i.id===location.hash)||views[0]
 const {title,items,category,info,slot}=v.subject
 document.title=title+' · '+v.label+' | Crown of Teeth'
 $('h1').textContent=title
 $('#section').textContent=category
 $('#count').textContent=(v.index+1)+' / '+views.length
 $('#tabs').innerHTML=items.map(i=>'<button aria-pressed="'+(v===i)+'" data-id="'+i.id+'">'+i.label+'</button>').join('')
 const jump=(url,text)=>'<a href="'+url+'">'+text+'</a>'
 let links=slot!==undefined?jump('play/gaits.html?animal='+slot+(v.id==='hip'?'#hip':v.id.startsWith('snout')?'#jaw':v.id.startsWith('arm')?'#shoulder':''),'Compare motion →'):''
 const third=recent.includes(slot)
 const another=!third&&fresh.includes(slot)&&v.id!=='beach20'
 const prior=another?(ratings[v.id]?.baseline==='Previous'&&v.id!==window.lastView?true:previous):['man','manback','manface','manfaceprofile','manfacebehind','pack','packphone','land0','land2','land4','land6','land8','beach20'].includes(v.id)
 if(another)previous=prior
 window.lastView=v.id
 const base=third?'Study II':prior?'Previous':'V30'
 $('#base').textContent=base
 $('#rev').textContent=third?'Study III':another||prior||title==='Torch'?'Study II':'Study'
 $('#picks button').textContent=base
 $$('#picks button')[1].textContent=third?'Study III':'Study'
 $('#swap').hidden=!another
 $('#swap').textContent=previous?'Compare V30':'Compare previous'
 $('#swap').onclick=()=>{previous=!previous;show()}
 root.classList.toggle('phone',v.id==='packphone')
 if([25,20,17,2,27,8,29].includes(slot))links+=jump('play/gaits.html?animal='+slot+'&film=1','Recording')
 if(third)links+=jump('encounter.html','Watch fight')
 if(third||another||v.id==='beach20')links+=jump('play/index.html?test=observe&animal='+slot,'On the island')
 if(slot!==undefined)links+=jump('fieldbook.html#d'+slot,'Role & sources')
 if(title==='Field pack'||title==='Torch')links+=jump('play/index.html?test=shore&ecology=15&run=workshop','Try at camp')
 if(title==='Island')links+=jump('play/index.html?test=shore&ecology=15','Walk the island')
 const test=slot===25?'rex':title==='Pteranodon'?'flight':['Bow','Arrow'].includes(title)?'archery':''
 if(test)links+='<a target="_blank" rel="noopener" href="play/index.html?test='+test+'">'+({rex:'Ride Basalt',flight:'Fly',archery:'Try archery'})[test]+' →</a>'
 $('#links').innerHTML=links
 $('#info').textContent=v.id==='fibre'?'The young fiber palm has narrow pleats near the base, split tips and curling threads along the margins. Check it against the surrounding plants on the beach.':v.id.startsWith('ride')?'Compare the shape of the seat, bound leather edges and fit over the back. The land saddles share the same construction.':info
 $$('.pic img').forEach((img,n)=>{img.alt=(n?'Study':base)+' · '+title+' · '+v.label;img.src=(third?(n?'third/':'second/'):n?'new/':another&&previous?'last/':'old/')+v.id+'.jpg'})
 note.value=ratings[v.id]?.note||''
 highlight();pickState();reset()
}
$('#tabs').onclick=e=>{if(e.target.dataset.id)location.hash=e.target.dataset.id}
$('#mobile').onchange=e=>location.hash=e.target.value
find.oninput=nav
note.oninput=()=>save()
$$('#picks button').forEach(b=>b.onclick=()=>save(b.textContent===ratings[v.id]?.pick?null:b.textContent))
function move(d){location.hash=views[(v.index+views.length+d)%views.length].id}
$('#prev').onclick=()=>move(-1);$('#next').onclick=()=>move(1)
onkeydown=e=>{if(e.target.matches('input,select,textarea')||e.metaKey||e.ctrlKey||e.altKey)return
 if(e.key==='ArrowRight')move(1)
 if(e.key==='ArrowLeft')move(-1)
 if(e.key==='Escape')reset()
}
onhashchange=show;onresize=transform;nav();show()

