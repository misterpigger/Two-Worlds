import {stock} from './range.js'
const main=document.querySelector('main')
const labels={a:'A · Original',b:'B · First rebuild',c:'C · Build 11'}
const sheet={
 pt:{name:'Pteranodon',mode:'flight',label:'Bank and glide',
  notes:['The narrow bill dips at the tip. The wings fold low against the body.','The skull is deeper and the jaw closes along a flatter edge. The wing still folds low.','The palate and lower jaw meet along a shared curve. The wing fingers rise above the shoulder on land, then extend as the forelimbs push off.'],
  prompt:'Press G by the harness. Hold W and Space to climb, steer with the mouse, then use C to descend and G to land.',
  compare:'Watch the shoulder line against the horizon. The rider banks inland and the wings settle into a glide as the climb ends. The camera follows the turn with a small delay.',
  credit:'<a href="https://youtu.be/FW9vsrPWujI?t=153">ARK announcement trailer</a> · 2015 · 2:33.7',
  reference:'The crest and jaw profile draw on <a href="https://commons.wikimedia.org/wiki/File:Pteranodon_longiceps_skulls.jpg">P. longiceps skulls</a>. A human passenger is a gameplay concession.'},
 pa:{name:'Parasaurolophus',mode:'passage',label:'Mounted stride',
  notes:['The tall shoulder and narrow beak show the previous build.','The rib cage carries more weight between the hips and the shoulders.','The head has a broader cropping edge and a longer crest. Look for weight passing onto the front feet and the tail following each change of direction.'],
  prompt:'Hold W to move. Add Shift for the running stride. V switches to the rider’s view and O returns to the side.',
  compare:'Follow the forefeet as the rider accelerates. The chest rises over alternating hind feet, the tail counterbalances and the rider folds closer to the saddle. Slowing down brings the forefeet back into contact.',
  credit:'<a href="https://store.steampowered.com/app/508150/Primitive_ARK_Total_Conversion/">ARK Primitive+ trailer</a> · 2016 · 1:21.2',
  reference:'The head and crest use the proportions of the ROM 768 skeleton as a guide. The four-footed stride is one interpretation of the gait.'}
}
const pic=(f,t,lazy=false)=>`<figure><img ${lazy?'loading="lazy"':''} src="fieldwork/${f}.jpg" alt="${t}"><figcaption>${t}</figcaption></figure>`
const link=(test,text)=>`<a class="play" href="index.html?test=${test}">${text}</a>`
const mast=(t,k,action='')=>`<div class="row mast"><div><div class="eyebrow">${k}</div><h1>${t}</h1></div>${action}</div>`
const buttons=(set,selected,key)=>`<div class="switch">${Object.entries(set).map(([v,t])=>`<button data-${key}="${v}" aria-pressed="${v===selected}">${t}</button>`).join('')}</div>`
const rating=id=>`<select data-id="${id}" aria-label="Score for ${id}"><option value="">Rate</option>${Array.from({length:10},(_,i)=>`<option value="${i+1}">${i+1} / 10</option>`).join('')}</select>`
let ratings={}
try{ratings=JSON.parse(localStorage.getItem('wildlife10'))||{}}catch{}
function bind(){
 for(const el of main.querySelectorAll('select')){
  const id=el.dataset.id
  el.value=ratings[id]||''
  el.onchange=()=>{
   if(el.value)ratings[id]=el.value
   else delete ratings[id]
   try{localStorage.setItem('wildlife10',JSON.stringify(ratings))}catch{el.after(' Storage unavailable')}
  }
 }
}
function animal(key,pass='c',view='body',split=true,prior=false){
 const d=sheet[key],moving=view==='motion',other=pass==='a'?'c':'a'
 const current=pass==='c'&&!prior
 const version=current?'11':pass
 const motionText=current?d.compare:key==='pt'?'Earlier flight. Watch how long the wings keep beating and how little the body rolls through the turn.':'Earlier ride. The animal travels on all four feet, with its chest held at nearly the same height.'
 const still=v=>pic(key+'-'+v+(view==='head'?'-head':''),labels[v])
 main.innerHTML=mast(d.name,'In game &nbsp; / &nbsp; '+d.label,link(d.mode+'&pass='+pass+'&v=11',prior?'Play current':'Play '+pass.toUpperCase()))+
 `<div class="row bar">${buttons(labels,pass,'pass')}${buttons({body:'Profile',head:'Head',motion:'Gameplay vs ARK'},view,'view')}</div>`+
 (moving?`<figure><video src="fieldwork/${key}-${version}.mp4" controls loop autoplay muted playsinline aria-label="ARK and Crown of Teeth gameplay comparison"></video><figcaption>ARK</figcaption><figcaption>Crown of Teeth · ${prior?"Build 10":current?"Build 11":pass.toUpperCase()}</figcaption></figure>`:
 split?`<div class="pair">${still(other)}${still(pass)}</div>`:`<div class="solo">${still(pass)}</div>`)+
 `<div class="row bar">${moving?buttons({'1':'Normal','0.5':'Half speed'},'1','speed'):`<button id="solo">${split?'Enlarge '+pass.toUpperCase():'Side by side'}</button>`}${moving&&pass==='c'?'<button id="prior">'+(prior?'Show current':'Watch previous build')+'</button>':''}${prior?'':'<label>Rate '+pass.toUpperCase()+' &nbsp;'+rating(d.name+' '+pass.toUpperCase()+(current?' 11':''))+'</label>'}</div>
 <div class="row meta"><div><p>${moving?motionText:d.notes['abc'.indexOf(pass)]}</p><small>${current?d.prompt:"The play button opens the selected playable trial. Earlier recordings use different routes and speeds."}</small></div>
 <a class="action" href="#all">See every land species →</a></div>
 ${moving?`<p><small>Reference · Studio Wildcard, ${d.credit}. Right · Chrome gameplay, sampled at 15 frames per simulation second. The clips show different routes and speeds. They cannot establish real-time performance.</small></p>`:''}
 <details><summary>About these versions</summary><p>A uses the previous animal. B shows the first rebuild. C is the current playtest. All three share the current controls. Scores stay in this browser.</p><p>${d.reference} Soft tissue and colour are interpretations. The stills use inspection angles in the game renderer.</p></details>`
 for(const el of main.querySelectorAll('[data-pass]'))el.onclick=()=>animal(key,el.dataset.pass,view,split)
 for(const el of main.querySelectorAll('[data-view]'))el.onclick=()=>{
  const mode=el.dataset.view
  history.replaceState(null,'','#'+key+(mode==='motion'?'-motion':''))
  animal(key,pass,mode,split)
 }
 for(const el of main.querySelectorAll('[data-speed]'))el.onclick=()=>{
  main.querySelector('video').playbackRate=Number(el.dataset.speed)
  for(const b of main.querySelectorAll('[data-speed]'))b.setAttribute('aria-pressed',el===b)
 }
 if(main.querySelector('#prior'))main.querySelector('#prior').onclick=()=>animal(key,pass,view,split,!prior)
 if(!moving)main.querySelector('#solo').onclick=()=>animal(key,pass,view,!split)
 bind()
}
function combat(){
 const sequence=['Hide broken','Muscle','Rib exposed','24 hours','48 hours','96 hours']
 const recovery=`<section id="recovery"><div class="row bar"><h2>One flank over four days</h2><label>Wounds &amp; recovery &nbsp; ${rating('Local injury 14')}</label></div>
 <p>Three controlled impacts on the same Parasaurolophus. The last three frames advance the survival clock without further attacks. Select a frame to inspect the skin at full size.</p>
 <div class="grid">${sequence.map((label,i)=>{
  const src='fieldwork/injury-'+'bcdefg'[i]+'.jpg'
  return '<a href="'+src+'" target="_blank" rel="noopener"><figure><img loading="lazy" src="'+src+'" alt="Parasaurolophus flank · '+label+'"><figcaption>'+label+'</figcaption></figure></a>'
 }).join('')}</div>
 <p>Strike the other side and the wound starts there. Reopen this one and the next blow can reach deeper. A deep track through the heart, a lung or the liver is fatal. Larger animals with thicker hides can withstand more force.</p></section>`

 const rows=[
  ['rex&run=lift','Lift a Deinonychus','Try the lift','Hold the left mouse button to grip the flank. Look up, then back away with S while holding. Release and watch the feet take the landing. O gives a side view.'],
  ['rex','Drag a Parasaurolophus','Try the drag','Grip the flank and ease backward. The feet brace against the pull. A sudden sideways wrench can tear the grip loose.'],
  ['rex&run=armour','Ankylosaurus','Try the plates','Press O for the side view. Bite the back, release, and try to hit the same spot again. Compare the reaction with a bite to the exposed flank.'],
  ['rex&run=plates','Stegosaurus','Try the ridge','Aim between the plates or turn the head toward an exposed leg. The plates absorb a glancing blow and transmit some of the impact.'],
  ['rex&run=carcass','Fallen Apatosaurus','Approach the body','Walk up slowly. Sweep the lower jaw along the ribs, then bite at the surface to feed. Press O to return to the saddle view.'],
  ['shore&ecology=15','Bare hands','Start on the beach','Hold either mouse button and swing a fist. Scroll to adjust reach. Press G to open your hands, hold either button over a stone or stick and lift with the mouse. Sweep with that hand. X passes the object to your other hand. Release Q during a swing to let it fly. G lets go, E packs and F kicks.'],
  ['rex&run=timber','Through the palms','Ride the Rex','Hold W and meet the trunk squarely. A healthy palm bends under pressure and springs back as you move away. Hold Shift on the approach for a head-on charge.'],
  ['ride&ride=c&run=timber','A heavier stride','Ride Brachiosaurus','Walk into the first palm, then back off and charge it with Shift. J gets you down beside the saddle. Use an axe at the two joins in the trunk to free the logs, or press J to climb back on.'],
  ['hunt','Spear against rex','Hunt on foot','Guide the point with the mouse. Hold left and sweep, or use Left Alt to extend and release to withdraw. The wheel changes reach. Hold right to look around. Brace against the charge, or release Q during the stroke to throw. To recover the weapon, hold E and lift.'],
  ['hunt&weapon=bow&ground=ridge','Ridge hunt','Hunt with a bow','Start with eight arrows. Hold left to draw, follow the head and release. Right click cancels the draw. Recover arrows by holding E and pulling up.'],
  ['archery','Arrow recovery','Practice at the shore','The straw targets give you time to check the sight line. Try the same shot from first person and over the shoulder. Press N to switch.'],
  ['spikes','Stegosaurus','Try the spikes','The animal faces away from the target. Click to sweep the four spikes. Move forward a few steps and strike again to test the edge of their reach.'],
  ['club','Ankylosaurus','Try the club','Click to swing the club behind you. Look for an injured leg taking less weight. A glancing impact transfers less force than the middle of the stroke.']
 ]
 main.innerHTML=mast('Tyrannosaurus','Combat trials &nbsp; / &nbsp; 19',link('rex&run=lift','Try the lift'))+
 `<div class="fight"><figure><video src="fieldwork/lift19.mp4" controls loop autoplay muted playsinline aria-label="A Tyrannosaurus lifts a Deinonychus, backs away and lets go"></video><figcaption>Lift · Deinonychus</figcaption></figure>
 <aside><h2>Hold, shake or release</h2>${buttons({lift:'Lift',shake:'Shake',fling:'Fling',drag:'Drag',timber:'Trees',stride:'Walking',bite:'Tear'},'lift','angle')}
 <p>Hold the left mouse button and look up to lift a Deinonychus. Sweep sideways and release mid-swing to fling it. Keep holding and reverse hard to tear the bite loose. An adult Parasaurolophus stays grounded. Back up with S to drag it.</p>
 <p>The <a href="https://www.nhm.ac.uk/discover/dino-directory/parasaurolophus.html">museum masses</a> are estimates. Lift depends on reach, grip and stamina. The limit is a game assumption informed by <a href="https://doi.org/10.1666/06059.1">neck mechanics</a>.</p>
 <p>O shows the bite from the side. V cycles riding views. Scroll to adjust height. J mounts or dismounts. On touch, hold Bite and swipe to steer the head.</p><div class="switch"><a href="#drills">Try each encounter ↓</a><a href="#neck">Neck comparison ↓</a><button id="inspect">See wound stages ↓</button><a href="#all-25">Inspect the model →</a></div></aside></div>`+
 `<section class="fight" id="neck">
 <figure><video src="fieldwork/neck17.mp4" controls loop muted playsinline preload="metadata" aria-label="Build 16 above build 17 with the same walking, steering and biting inputs"></video></figure>
 <aside><div class="eyebrow">Matched inputs &nbsp; / &nbsp; Chrome</div><h2>Under the jaw</h2>
 <p>Watch the fold behind the cheek as the head drops. The overhead view shows how the shoulders follow a reversal. The last view shows the stride.</p>
 <p>Both runs use the same mouse movements and bite timing. Each second of gameplay is shown in 15 captured frames.</p>
 ${buttons({'1':'Normal','0.5':'Half speed','step':'Next frame'},'1','neck')}
 <p><label>Neck and stride &nbsp; ${rating('Neck and stride 17')}</label></p></aside></section>`+
 '<section id="drills">'+rows.map(([key,title,button,text])=>'<article><div class="row"><h3>'+title+'</h3>'+link(key,button)+'</div><p>'+text+'</p></article>').join('')+'</section>'+
 `<section id="charge"><div class="row bar"><h2>Closing distance · 16</h2>${buttons({hunt:'Spear',volley:'Bow',compare:'Ridge changes',seat:'Camera changes'},'volley','take')}${buttons({'1':'Normal','0.5':'Half speed'},'1','speed')}</div>
 <figure><video controls loop muted playsinline preload="auto" src="fieldwork/volley16.mp4" aria-label="First person comparison of a rex closing on a bow in ARK and Crown of Teeth"></video><figcaption>ARK · 2015</figcaption><figcaption>Crown of Teeth · Chrome</figcaption></figure>
 <div class="row meta"><p>Watch how the head and chest follow the turn. Bow and Spear pair the ARK trailer with two fights in Chrome. Ridge changes and Camera changes repeat the same inputs in builds 15 and 16.</p>
 <label>Rex in motion &nbsp; ${rating('Rex in motion 16')}</label></div>
 <small>Reference · Studio Wildcard, <a href="https://youtu.be/FW9vsrPWujI?t=200">ARK announcement trailer, 3:20</a>. Right · Crown of Teeth in Chrome. Crown of Teeth footage uses 15 rendered frames per simulation second. Press F3 in a trial to check live performance.</small></section>
 ${recovery}<section><h3>What a bite changes</h3><p>Contact is sampled between opposing tooth rows. Pulling can tear a connected patch from the torso. The wound follows the moving hide. Injury, support and relative mass affect the struggle. The body still falls as a rigid core with jointed legs.</p><a href="palaeontology.md">Research notes and sources</a></section>`
 main.querySelector('#inspect').onclick=()=>main.querySelector('#recovery').scrollIntoView()
 const saddle=main.querySelector('.fight video')
 const captions={lift:'Lift · Deinonychus',shake:'Shake · Grip tears free',fling:'Release · Rider view',drag:'Drag · Parasaurolophus',stride:'Walking · Build 17',bite:'Tear · Build 17',timber:'Tree flex · Walking'}
 for(const el of main.querySelectorAll('[data-angle]'))el.onclick=()=>{
  for(const other of main.querySelectorAll('[data-angle]'))other.setAttribute('aria-pressed',el===other)
  const view=el.dataset.angle
  saddle.src='fieldwork/'+view+(view==='stride'||view==='bite'?'17':'19')+'.mp4'
  main.querySelector('.fight figcaption').textContent=captions[view]
  saddle.setAttribute('aria-label',captions[view])
  saddle.play().catch(()=>{})
 }
 const neck=main.querySelector('#neck video')
 for(const v of [saddle,neck,main.querySelector('#charge video')]){
  v.addEventListener('play',()=>{for(const other of main.querySelectorAll('video'))if(other!==v)other.pause()})
 }
 main.querySelector('a[href="#neck"]').onclick=e=>{
  e.preventDefault()
  const target=innerWidth<=820?neck:neck.parentNode
  target.scrollIntoView({block:'center'})
  neck.play().catch(()=>{})
 }
 for(const el of main.querySelectorAll('[data-neck]'))el.onclick=()=>{
  const mode=el.dataset.neck
  if(mode==='step'){
   neck.pause()
   neck.currentTime=((Math.floor(neck.currentTime*15+.001)+1)/15)%(neck.duration||5.6)
  }else{
   neck.playbackRate=Number(mode)
   neck.play().catch(()=>{})
  }
  for(const other of main.querySelectorAll('[data-neck]'))other.setAttribute('aria-pressed',el===other)
 }
 const clip=main.querySelector('#charge video')
 const [left,right]=main.querySelectorAll('#charge figcaption')
 for(const button of main.querySelectorAll('[data-take]'))button.onclick=()=>{
  const take=button.dataset.take,compare=take==='compare'||take==='seat',speed=clip.playbackRate
  for(const other of main.querySelectorAll('[data-take]'))other.setAttribute('aria-pressed',other===button)
  left.textContent=compare?'Crown of Teeth · 15':'ARK · 2015'
  right.textContent=take==='volley'?'Crown of Teeth · Bow':'Crown of Teeth · 16'
  clip.setAttribute('aria-label',left.textContent+' compared with '+right.textContent)
  clip.src='fieldwork/'+take+'16.mp4'
  clip.defaultPlaybackRate=clip.playbackRate=speed
  clip.play().catch(()=>{})
 }
 for(const el of main.querySelectorAll('[data-speed]'))el.onclick=()=>{
  clip.playbackRate=Number(el.dataset.speed)
  clip.play().catch(()=>{})
  for(const b of main.querySelectorAll('[data-speed]'))b.setAttribute('aria-pressed',el===b)
 }
 bind()
}
function roster(v='d'){
 main.innerHTML=mast('Land animals','30 species &nbsp; / &nbsp; Field comparisons',link('shore','Play survival'))+
 `<div class="row bar">${buttons({d:'Current',c:'Build 11'},v,'album')}<button id="copy">Copy my ratings</button></div>
 <p>Open an animal to see its profile and meet it on the beach. The retired rex is omitted. The camera fits each animal separately, so these images show shape and posture at different scales.</p>
 <div class="grid">${stock.map((d,i)=>`<article><a href="#all-${i}">${pic((i===25&&v==='c'?'d':v)+i,d.ref+(i===25&&v==='c'?' · Build 14':''),true)}</a><div class="row"><a class="action" href="#all-${i}">Inspect →</a>${rating(d.ref+(i===25?' 14':v==='d'?' 12':' 11'))}</div></article>`).join('')}</div>
 <section><small>Shape and posture references include the <a href="https://www.nhm.ac.uk/discover/dino-directory.html">Natural History Museum Dino Directory</a> and <a href="https://doi.org/10.1098/rspb.2008.1909">Mateus et al. on Miragaia</a>. Genera follow the game roster. Some classifications, including Stygimoloch, are debated. Ratings are saved on this device.</small></section>`
 for(const el of main.querySelectorAll('[data-album]'))el.onclick=()=>roster(el.dataset.album)
 main.querySelector('#copy').onclick=async e=>{
  const out=Object.entries(ratings).map(([k,v])=>k+'  '+v+'/10').join('\n')
  const b=e.currentTarget
  if(!out){b.textContent='Rate an animal first';return}
  try{await navigator.clipboard.writeText(out);b.textContent='Copied'}catch{const t=document.createElement('textarea');t.value=out;b.after(t);t.select()}
 }
 bind()
}
function detail(i){
 const d=stock[i]
 main.innerHTML=mast(d.ref,'Land animals &nbsp; / &nbsp; '+(i+1)+' of 30',link('observe&animal='+i,'Meet on shore'))+
 `${i===25?'<div class="pair">'+pic('d25','Build 14')+pic('rex14','Orbit and jaw')+'</div>':'<div class="pair">'+pic('c'+i,'Build 11')+pic('d'+i,'Build 12')+'</div>'}
 <div class="row bar"><a href="#all">← All animals</a><label>Rate current &nbsp;${rating(d.ref+(i===25?' 14':' 12'))}</label><a class="action" href="#all-${(i+1)%stock.length}">Next · ${stock[(i+1)%stock.length].ref} →</a></div><p>In the beach trial you start facing this animal. It pauses briefly, then resumes its normal behaviour. V cycles cameras. Press P to return.</p>`
 bind()
}
function giants(){
 const text={
  0:'The raised shoulder and steep neck bring the head above the palms.',
  3:'The neck projects almost horizontally. A long tapered tail balances the low head.',
  12:'The wide chest supports a heavier neck with a lower arc than Brachiosaurus.',
  21:'A shorter neck carries paired ridges along the top. Their soft covering is speculative.'
 }
 main.innerHTML=mast('Four body plans','Sauropods &nbsp; / &nbsp; Matched camera')+
 '<p>Both builds use the same camera, distance and terrain. Compare the eye height, shoulder line and tail against the same palms. The sizes are in-game choices.</p>'+
 [3,0,12,21].map(i=>`<section><div class="row"><h2>${stock[i].ref}</h2>${link('observe&animal='+i+'&v=11','Meet on shore')}</div><p>${text[i]}</p>
 <div class="pair">${pic('a-size'+i,'Build 10')}${pic('c-size'+i,'Build 11')}</div>
 <div class="row bar"><small>In-game inspection camera</small><label>Rate current &nbsp;${rating(stock[i].ref+' C 11')}</label></div></section>`).join('')
 bind()
}
function kit(){
 main.innerHTML=mast('Archery','Equipment &nbsp; / &nbsp; Camera views',link('archery&aim=a&v=10','Try the bow'))+
 `<p>Cycle with V. N switches between first and third person. Hold left to draw, release to fire. At the target, hold E and pull up to retrieve the shaft. A spent coating is lost.</p>
 <div class="pair">${pic('close','Close')}${pic('wide','Wide')}${pic('high','High')}${pic('fp','First person')}</div>
 <p>Tap Z to stow or draw, Q for the last tool. Hold either for the wheel. I or Tab opens the pack. X still stows. On a phone use View, the belt and Lift.</p>
 <section class="pair">${pic('harvest','Brachiosaurus')}<div style="padding:4%"><h2>Harvest with the tail</h2><p>Turn your flank toward low plants. Left click or T sweeps the tail through brush and pushes back nearby threats. Walls and rocks interrupt the sweep. Right click or R reaches for the crown of a palm.</p><br>${link('ride&ride=c&v=10','Try the sweep')}</div></section>`
}
function page(){
 const [slug,arg]=location.hash.slice(1).split('-'),key=['pt','pa','all','kit','giants','combat'].includes(slug)?slug:'pt'
 for(const el of document.querySelectorAll('nav a'))el.toggleAttribute('aria-current',el.hash==='#'+key)
 if(key==='combat')combat()
 else if(key==='all')arg&&/^\d+$/.test(arg)&&stock[+arg]?detail(+arg):roster()
 else if(key==='giants')giants()
 else if(key==='kit')kit()
 else animal(key,'c',arg==='motion'?'motion':'body')
 window.scrollTo(0,0)
}
window.onhashchange=page
page()
