const groups=[
 ['aim','Archery','A clear sightline','Hold left to draw from low carry. The bow stays left as the shaft rises below your target. Release to shoot. Right click lets the string down.',
  ['Full draw','aim10','First person','Check the gap between the stave and the target. No aim assist. V cycles close, wide, high and first person.','archery&aim=b','blocked9','Try the bow'],
  ['Raising','raise9','Low carry','The drawing hand starts low and comes up to the cheek. The limbs bend with the draw.','archery&aim=a'],
  ['Half draw','draw9','Short draw','Release early for a softer shot. The near and far targets register where the arrow landed.','archery&aim=a']],
 ['crest','Pteranodon','From sand to air','The wing folds against the body on land. Watch the joints spread on takeoff and follow the rider through a bank.',
  ['Profile','wing10','Pteranodon longiceps','Approach the harnessed animal and press G. Use W to fly, Space to climb, C to descend and G to land.','flight','crest-a','Try flight'],
  ['Head','beak10','Beak and crest','Inspect the jaw seam, orbital rim and crest in the same beach light.','flight'],
  ['Flight','fly10','Low pass','Use left click to strike within beak reach. Keep enough stamina for the return.','flight']],
 ['hide','Parasaurolophus','A moving herd','Follow the water north from the landing. Approach slowly to study the head, or run toward the animal to see it turn.',
  ['Profile','para10','Parasaurolophus','Look at the crest, shoulder, tail and feet as the animal changes stance.','shore&aim=b','hide-a','Approach the herd'],
  ['Head','face10','Bill and eye','The nostril, lower jaw and eye socket are easier to judge at feeding distance.','shore&aim=b'],
  ['In motion','passage11.mp4','Along the shore','Chrome capture with fixed simulation steps. Press O for the side view.','passage&pass=c']],
 ['ride','Saddles','Weight in the saddle','The rider sits relative to the animal’s back. Compare the saddle at rest and during a turn. In the trial, use W to move, left click to work and J to get down.',
  ['Saddle','seat9','Brachiosaurus','Check the seat, grip and stirrups from the side. Left click sweeps low brush. Right click browses a palm.','ride&ride=c','seat8','Ride Brachiosaurus'],
  ['Turning','move9','In a turn','The pelvis and feet follow the saddle as its heading changes.','ride&ride=c'],
  ['Platform','ride-c','Above the palms','Carry supplies on a back platform. The close view shows where the rider sits in front of the cargo.','ride&ride=c']],
 ['gear','Equipment','One kit, three ways in','The shortcuts, belt and crafting pack all share the same tools. This trial starts with a bow, spear, axe and pick.',
  ['Quick swap','stow9','Tap Q','Tap Q to switch between your last two tools. X puts your tool away and frees both hands. X again recalls it.','archery','', 'Try the kit'],
  ['Wheel','wheel9','Hold Z','Move toward the tool and release. Middle mouse works too. On a phone, swipe from a belt slot.','archery'],
  ['Field pack','gear-c','Tab','Craft in the pack or choose any carried tool below the condition meters.','archery']],
 ['route','Exploration','Three trips from shore','M opens the terrain chart. The gold marker shows the current objective and the red arrow shows your position. Each outing below has its own starting supplies.',
  ['Water','water9','Water run','Start empty-handed. Follow the shore south, lift the shell, take it to the ford and press 5 to fill it. Bring it back to the landing.','expedition&route=a','','Find water'],
  ['Quarry','quarry9','Black Teeth','Start with a pick and fibre. Cross the ford and chip the dark seam. Lift two pieces of flint and bind a better edge in Tools.','expedition&route=b','','Go mining'],
  ['Caravan','caravan9','First caravan','Start with fruit and saddle materials. Hold G and lift to offer fruit. Lead the grazer away, fit a saddle and return together.','expedition&route=c','','Train a hauler']],
 ['work','Mount abilities','Different jobs','The same buttons do different work depending on the animal. You can compare the historical roles in the ARK field index.',
  ['Hunt','ride-a','Deinonychus','Bite within reach. If the prey drops, bite again for meat and hide, or get down and dress the carcass yourself.','ride&ride=a','','Hunt from the saddle'],
  ['Clear','ride-b','Triceratops','Left click fells a palm. Right click strips several patches of low fruit, fibre or dusk pods in front of the horns.','ride&ride=b','','Work the brush'],
  ['Carry','ride-c','Brachiosaurus','Left click to sweep the tail through brush or repel attackers. Right click to browse a palm crown.','ride&ride=c','','Harvest the canopy']]
]
const $=q=>document.querySelector(q),storage='brinewild-ratings-10'
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
let scores=read(storage),i=0,j=0,key
const src=f=>'review/'+f+(f.endsWith('.mp4')?'':'.jpg')
const names=groups.flatMap(g=>g.slice(4).map(o=>g[1]+' / '+o[0]))
function save(){
 try{localStorage.setItem(storage,JSON.stringify(scores));$('#saved').textContent='Saved locally'}
 catch{$('#saved').textContent='Copy before leaving'}
 progress()
}
function progress(){$('#progress').textContent=names.filter(n=>scores[n]?.score).length+' / '+names.length+' rated'}
function full(f){$('#full').src=src(f);$('#full').alt=key;$('#zoom').showModal()}
function show(angle=0,compare=false){
 j=angle
 const [id,name,title,hint,...opts]=groups[i]
 const [caption,file,subject,desc,mode,old,link]=opts[j]
 key=name+' / '+caption
 $('#angles').replaceChildren()
 for(const [a,o] of opts.entries()){
  const b=document.createElement('button');b.textContent=o[0];b.onclick=()=>show(a);b.setAttribute('aria-pressed',String(j===a&&!compare));$('#angles').append(b)
 }
 if(old){
  const b=document.createElement('button');b.textContent=compare?'Single view':'Compare';b.onclick=()=>show(j,!compare);b.setAttribute('aria-pressed',String(compare));$('#angles').append(b)
 }
 const view=$('#viewer')
 view.classList.toggle('compare',compare)
 view.replaceChildren()
 function picture(f,container){
  const el=document.createElement(f.endsWith('.mp4')?'video':'img');el.src=src(f);el.alt=subject
  if(el.tagName==='VIDEO'){el.playsInline=el.muted=el.loop=el.controls=el.autoplay=true}
  else el.onclick=()=>full(f)
  container.append(el)
 }
 if(compare){
  for(const [f,label] of [[old,'Previous'],[file,'Current']]){
   const block=document.createElement('div'),c=document.createElement('small');c.textContent=label;block.append(c);picture(f,block);view.append(block)
  }
 }else picture(file,view)
 $('#detail').innerHTML='<h3>'+subject+'</h3><p>'+desc+'</p>'
 $('#play').href='./index.html?test='+mode+'&from='+id+'&v=11'
 $('#play').textContent=link||'Play this trial'
 $('#saved').textContent='1–10'
 $('#notes').value=scores[key]?.notes||''
 for(const b of document.querySelectorAll('.scale button'))b.setAttribute('aria-pressed',String(+b.textContent===scores[key]?.score))
}
for(let n=1;n<=10;n++){
 const b=document.createElement('button');b.textContent=n
 b.onclick=()=>{const r=scores[key]??={};r.score=r.score===n?0:n;for(const btn of b.parentNode.children)btn.setAttribute('aria-pressed',String(+btn.textContent===r.score));save()}
 $('.scale').append(b)
}
$('#notes').oninput=e=>{(scores[key]??={}).notes=e.target.value;save()}
$('#tabs').innerHTML=groups.map(([id,n])=>'<a href="#'+id+'">'+n+'</a>').join('')
function page(){
 const tab=location.hash.slice(1)
 i=Math.max(0,groups.findIndex(g=>g[0]===(tab==='gait'?'hide':tab==='hold'?'aim':tab)))
 const [id,name,title,hint]=groups[i]
 $('#count').textContent='Playtest 09   /   '+name
 $('h1').textContent=title;$('#subtitle').textContent=hint
 for(const a of $('#tabs').children){if(a.hash==='#'+id){a.setAttribute('aria-current','page');a.parentNode.scrollLeft=a.offsetLeft-120}else a.removeAttribute('aria-current')}
 $('#previous').style.visibility=i?'visible':'hidden'
 $('#next').textContent=i===groups.length-1?'My ratings':'Next · '+groups[i+1][1]
 show(tab==='gait'?2:0);progress();window.scrollTo(0,0)
}
$('#next').onclick=()=>{if(groups[i+1])location.hash=groups[i+1][0];else $('#results').click()}
$('#previous').onclick=()=>{if(i)location.hash=groups[i-1][0]}
$('#results').onclick=()=>{
 $('#summary').value='Crown of Teeth · 09\n'+names.filter(k=>scores[k]?.score||scores[k]?.notes).map(k=>k+'   '+(scores[k].score||'–')+'/10   '+(scores[k].notes||'')).join('\n')
 $('#copy').textContent='Copy ratings';$('#sheet').showModal()
}
$('#older').onclick=()=>{$('#summary').value='Previous playtest\n'+JSON.stringify(read('brinewild-feedback-8'),null,2)}
$('#copy').onclick=async()=>{try{await navigator.clipboard.writeText($('#summary').value);$('#copy').textContent='Copied'}catch{$('#summary').select()}}
window.addEventListener('hashchange',page);page()
