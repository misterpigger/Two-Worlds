import {tree} from './skills.js'
import {progress,lock,seals,expedition} from './lore.js'
import {workshop,processBatch,batchYield,loadBatch} from './frontier.js'
import {chooseMark} from './marks.js'
import {HOUR} from './sundial.js'
import {variant} from './choices.js'
import {stage} from './wounds.js'
import {trial,trip} from './options.js'
import {bearing,gear} from './recovery.js'
import {icon as basicIcon,categories as basicCategories,fit} from './workshop.js'
import {jobs} from './jobs.js'
import {stock,niche} from './range.js'
import {role as basicRole} from './mat.js'
const categories={...basicCategories,Camp:['chest','foundation','doorway','wattle','torch',...basicCategories.Camp,'loophole','stockade','palmroof','cure','points'],Armour:[...basicCategories.Armour,'porter'],Animals:[...basicCategories.Animals,'bridle']}
const role={...basicRole,
 chest:'A lidded chest for tools and supplies. Face it and press E to open.',
 shelter:"Enclosed shelter with a hinged door. Face the door and press E, or turn inside to rest. Sleeping here sets your return point.",
 foundation:'Set four posts on dry ground. Aim beside another frame to extend it.',
 wattle:'Fit a woven wall to a frame. R cycles free edges. Leave a way inside.',
 doorway:'Hang a timber door. Face it and press E to open or close it.',
 loophole:'Watch the treeline through a narrow opening. R cycles free edges.',
 stockade:'A braced log wall withstands more than twice the impacts of wattle.',
 palmroof:'Cover a frame for sleep, storage and rainwater. Open sides let hunters through.',
 torch:"Carry a flame in your left hand. Press 7 to light or stow. Frees the hand while working.",
 edge:'Raises cutting power and yields two extra hides with an axe or two extra meat with a pick.',
 cure:'Fit a hide to the rack beside a campfire. Return in 20 seconds to collect two strips of leather.',
 porter:'Carry 10 kg more before heavy loads drain stamina.',
 points:'Make flint arrows. They fire first. Aim between plates for Deep draw.',
 saddle:'Fit beside a trained animal. Deinonychus takes a plain saddle. Larger hunters and sauropods need a bridle.',
 bridle:'Reinforce your saddle for a hunter or a sauropod. Smoke hides at the fire for leather.',
 deck:'Fit to a trained sauropod to move your stash overland.'}
const drawings={
 chest:'<path fill="#99603a" d="M5 22L17 11H57V43L46 53H5Z"/><path fill="#c89054" d="M5 22L17 11H57L46 22Z"/><path d="M5 22H46V53M46 22L57 11M5 30H46L57 20M13 53V22L24 11M39 53V22L50 11" stroke-width="3"/><path fill="#dfc481" d="M22 27H30V36H22Z"/>',
 stockade:'<path fill="#67391d" d="M7 10H57V56H7Z"/><path stroke-width="4" stroke="#ad6d36" d="M11 9V56M18 8V56M25 10V56M32 9V56M39 7V56M46 9V56M53 8V56"/><path d="M6 14H58M6 51H58M7 49L32 16L57 49" stroke-width="4"/>',
 loophole:'<path fill="#875129" fill-rule="evenodd" d="M6 8H58V55H6ZM21 16H43V33H21Z"/><path d="M16 16H48M16 33H48M8 50H56M14 9V55M49 9V55M23 35V55M32 35V55M41 35V55" stroke-width="3"/>',
 foundation:'<path d="M22 10V44H55V10ZM8 20V54H42V20ZM8 54L22 44M42 54L55 44" stroke="#996331" stroke-width="4"/><path d="M8 20L22 10H55L42 20ZM8 20L16 32L23 20M29 20L37 32L42 20"/>',
 wattle:'<path fill="#815533" d="M8 12H56V52H8Z"/><path d="M9 8V56M24 10V54M40 11V54M55 8V56" stroke-width="4"/><path d="M6 17H20M24 17H36M41 17H56M11 24H29M35 24H52M6 31H20M24 31H36M41 31H56M11 38H29M35 38H52M6 45H20M24 45H36M41 45H56"/>',
 doorway:'<path fill="#885631" d="M7 11H57V53H44V17H20V53H7Z"/><path fill="#a16b3a" d="M21 17H43V53H21Z"/><path d="M23 49L41 20M22 23H42M22 47H42M38 35h3"/><path d="M19 54V8M45 8V54M7 13H57" stroke-width="4"/><path d="M7 21H17M7 28H17M7 35H17M7 42H17M47 21H56M47 28H56M47 35H56M47 42H56"/>',
 palmroof:'<path fill="#a18347" d="M5 43L32 10L59 43L33 52Z"/><path d="M20 26L32 31L44 26M11 36L32 43L53 36M17 47L32 10L45 47M32 11V50M29 5L32 12L37 5"/>',
 torch:'<path fill="#904b22" d="M25 29L15 58L21 60L34 32Z"/><path fill="#cf7431" d="M24 23Q18 14 41 2Q35 13 47 10Q51 27 33 33Z"/><path d="M20 24L38 32M19 29L36 37M18 34L34 42" stroke-width="4"/>',
 leather:'<path fill="#824329" d="M17 8L32 14L46 8L57 23L49 32L56 52L35 49L16 56L7 38L14 27L6 18Z"/><path d="M18 16L32 21L44 15L49 23L41 33L47 45L33 41L20 48L14 38L20 26Z" stroke-dasharray="2 4"/>',
 cure:'<path stroke-width="4" d="M7 56L16 8M57 56L48 8M6 13H58"/><path fill="#a96137" d="M19 13H45L49 42L35 40L16 46Z"/><path d="M24 13V36M42 13L44 28"/>',
 porter:'<path d="M16 33Q4 4 25 15M48 33Q60 4 39 15" stroke-width="4"/><path fill="#703b21" d="M13 18L50 17L54 54H10Z"/><path fill="#b77940" d="M11 18H52L49 32L33 37L15 33Z"/><path stroke-width="4" d="M21 19V53M42 19V53"/>',
 bridle:'<path stroke="#b37c4a" stroke-width="6" d="M14 48Q3 5 31 7Q58 8 49 48M9 29L52 22M16 46L49 44"/><circle cx="14" cy="48" r="6"/><circle cx="49" cy="46" r="6"/><path d="M18 51Q32 61 46 49"/>',
 points:'<path stroke-width="3" d="M25 35L6 54M34 40L18 57M21 26L5 42"/><path fill="#68747d" d="M9 26L41 4L29 32ZM27 40L56 14L44 46Z"/>'
}
const icon=k=>['axe','spear','pick','bow','arrow'].includes(k)?'<img alt="" class="artifact" src="./tool-icons/'+k+variant(k)+'.webp">':drawings[k]?'<svg aria-hidden="true" class="artifact" viewBox="0 0 64 64" fill="none" stroke="#e4b979" stroke-width="2.1">'+drawings[k]+'</svg>':basicIcon(k)
const $=s=>document.getElementById(s)
const names={glass:'Obsidian',shell:'Conch',plume:'Flight feathers',pouch:'Your supplies',leather:'Leather',wood:'Wood',stone:'Stone',frond:'Palm fibre',fruit:'Palm fruit',meat:'Raw meat',roast:'Roast',flint:'Flint',hide:'Hide',seed:'Dusk pods',resin:'Dream gum',arrow:'Arrow',dart:'Sleep arrow'}
const acts={chest:'Open chest',shaft:'Pull arrow free · hold and lift',palm:'Cut palm',stone:'Collect stone',wood:'Gather driftwood',fruit:'Pick fruit',water:'Drink fresh water',shelter:'Sleep until dawn',log:'Strip timber & fronds',fire:'Roast meat',carcass:'Dress carcass',vein:'Mine flint'}
const plans={chest:'Storage chest',foundation:'Timber frame',wattle:'Wattle wall',doorway:'Timber door',loophole:'Window wall',stockade:'Log wall',palmroof:'Palm roof',torch:"Hand torch",bridle:'Heavy bridle',cure:'Smoke hide',points:'Flint arrows × 3',porter:'Pack frame',axe:'Stone axe',cup:'Water cup',weave:'Woven vest',bow:'Bentwood bow',arrow:'Hunting arrows × 3',resin:'Dream gum',dart:'Sleep arrows × 3',saddle:'Riding saddle',scute:'Scale coat',spear:'Hunting spear',pick:'Stone pick',fire:'Campfire',shelter:'Palm shelter',fence:'Log palisade',vest:'Hide jerkin',edge:'Flint edge',bandage:'Wound dressing',skin:'Hide waterskin',rig:'Flight harness',deck:'Back platform',awning:'Platform canopy'}
const badges=['M12 21 3 12C-3 4 8 0 12 7 16 0 27 4 21 12Z','M12 2 C20 12 23 21 12 22 1 21 4 12 12 2Z','M3 19Q-1 5 21 3 Q21 23 5 19L16 9Z','M14 1 4 14H11L9 23 20 9H13Z']
const crest='<img class="crest" src="./crown.svg" alt="">'
export function interfaceFor({save,dropGoods,freePlan,livestock,companion,p,S,stored,craft,can,costs,requires,carried,resume,closeBook,restart,respawn,tool,eat,campAt,transferCache}){
 const root=$('shore'),day=()=>Math.floor(S.age/24)+1
 const clock=()=>String(Math.floor(S.age%24)).padStart(2,'0')+' : '+String(Math.floor(S.age*60%60)).padStart(2,'0')
 const visit=new URLSearchParams(location.search).get('run')
 const liftRun=trial==='rex'&&new URLSearchParams(location.search).get('run')==='lift'
 const timberRun=(trial==='rex'||trial==='ride')&&new URLSearchParams(location.search).get('run')==='timber'
 const legend='<aside class="keys"><b>WASD</b> Move &nbsp; <b>Shift</b> Run &nbsp; <b>Space</b> Jump &nbsp; <b>C</b> Crouch to read tracks · I companion · 7 torch · 0 unarmed · V view · Z stow or hold for belt · R swap or grip · Q wind up or release mid-stroke · X pass a stone or stick · F kick<br><b>Mouse</b> Move to look<br><b>Hands</b> Tap to punch or hold and swing · G open hands or drop · Wheel changes reach during actions, zooms at rest<br><b>Spear</b> Left Alt thrust · Hold left and sweep · Right to look · Wheel changes reach<br><b>E</b> Use / hold to lift &nbsp; <b>H</b> Eat &nbsp; <b>B</b> Pack &nbsp; <b>M</b> Map · <b>U</b> Mute</aside>'
 function title(){
  root.innerHTML='<div id="dawn"><div id="mark"><h1 id="gameLogo" aria-label="Crown of Teeth"></h1><p>'+(visit==='workshop'?'B opens camp plans. Build freely here. P compares designs.':visit==='dusk'||visit==='moon'?'7 to light or stow your torch · B to build a fire':liftRun?'Hold left to grip · Look up to lift · Release to drop':timberRun?'Walk into a palm with W · J to dismount or ride':trial==='rex'?'Mouse steers the head · Hold to bite · J to dismount or ride':trial==='hunt'?S.tool==='bow'?'Hold left to draw · Release to shoot · Right cancels':'Mouse guides the point · Left Alt thrusts · Hold left and sweep':['spikes','club'].includes(trial)?'Left click for a tail strike':trial==='expedition'?['Water run · M for map','Black Teeth · M for map','First caravan · M for map'][S.run]||'First Shore':trial==='passage'?'W to walk · Shift to sprint · O for side view':trial==='flight'?'Pteranodon · G to mount':trial==='archery'?'Hold left to draw. Release to shoot.':trial==='route'?trip.site:trial==='ride'?'J to dismount · T to work':'The tide left you here. Find water before nightfall.')+'</p><button id="land">'+(stored?'Continue · Day '+day():['rex','hunt','spikes','club'].includes(trial)?'Begin':'Step ashore')+' <span>➝</span></button></div><footer>Single player &nbsp; / &nbsp; '+(['rex','hunt','spikes','club'].includes(trial)?'Reload to reset':visit==='workshop'||trial==='observe'?'Practice · separate from survival':'Saved in this browser')+'</footer></div>'
  if(trial==='shore'&&(!visit||visit==='workshop')){
   const link=document.createElement('a')
   link.id='switchShore'
   link.href='./index.html?test=shore&ecology=15'+(visit?'':'&run=workshop')
   link.textContent=visit?'Survival':'Workshop'
   $('land').after(link)
  }
  chooseMark($('dawn'),$('gameLogo'))
  $('land').onclick=resume
 }
 const lessMotion=matchMedia('(prefers-reduced-motion: reduce)')
 let lastLeg=S.lore?.leg||0,journeyUntil=0,journeyText='',lastXP=S.lore?.xp,levelUntil=0,gainUntil=0
 let lastBelt=''
 function show(){
  lastBelt=''
  root.innerHTML='<div id="vignette"></div><div id="danger"></div><div id="conditions" role="status"></div><div id="skydate"></div><div id="rankUp" role="status"></div><div id="mission"></div><div id="meters">'+badges.map((d,i)=>'<div><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg><span><i id="bar'+i+'"></i></span></div>').join('')+'</div><div id="tools"></div><div id="act"></div><div id="updates"></div><div id="wound"></div>'
 }
 function hud({vitals,blueprints,work,task,trail,grip,grazer,camp,near,place,valid,why,msg,flash,storm}){
  const put=(id,x)=>{if($(id).textContent!==x)$(id).textContent=x}
  const compass=['N','NE','E','SE','S','SW','W','NW'][(Math.round(-p.yaw*4/Math.PI)%8+8)%8]
  put('skydate','DAY '+day()+'    /    '+clock()+'    ·    '+(storm?'RAIN':S.age%24<6||S.age%24>18?Math.cos(S.age*Math.PI/96)<-.92?'FULL MOON':'NIGHT':'CLEAR')+'    /    '+compass+'    /    V VIEW   ·   M MAP   ·   P COMPARE')
  if(S.lore&&S.lore.advanced){S.lore.advanced=false;levelUntil=performance.now()+4700}
  if(S.lore&&S.lore.xp!==lastXP){
   lastXP=S.lore.xp;gainUntil=performance.now()+2100
  }
  const showLevel=performance.now()<levelUntil
  put('rankUp',S.lore&&(showLevel||performance.now()<gainUntil)?(showLevel?'Level '+progress(S).level+'   ·   B  Skills':'+'+S.lore.gain+' XP'):'')
  if((S.lore?.leg||0)!==lastLeg){
   lastLeg=S.lore.leg
   const j=expedition(S)
   journeyText=lastLeg?j.name+' · '+j.hint:'Expedition complete · B  Skills'
   journeyUntil=performance.now()+4900
  }
  if(performance.now()<journeyUntil)put('rankUp',journeyText)
  put('updates',msg)
  put('act',place?(valid?'E   Build '+plans[place]:why)+(place==='palmroof'?'':['doorway','wattle','loophole','stockade'].includes(place)?'   ·   R Next edge':'   ·   R Rotate')+'   ·   C Range   ·   X Cancel':near?.kind==='palm'?(near.scar?'Strike the notch':'Fell palm')+'   ·   Hold left · lift and cut down':near?.kind==='vein'?'Flint   ·   Drag pick to strike':near?'E   '+acts[near.kind]:'')
  if(!place&&grazer&&(!near||['palm','vein'].includes(near.kind)))put('act',S.friend===grazer.id?'G  '+(S.follow?'Wait':'Follow')+'   ·   T  '+(niche[grazer.def.mark]||jobs[grazer.def.family])+(grazer.seat?'   ·   J  Ride':'')+'   ·   Y  Release':grazer.def.ref+'  ·  '+(grazer.sleep?'Asleep · '+Math.ceil(grazer.sleep)+' s · ':grazer.pred?'Use sleep arrows · ':'')+'Hold G and lift '+(grazer.pred?'roast':'fruit'))
  if(!place&&grazer&&S.parked?.[grazer.id])put('act','G   Recall '+grazer.def.ref)
  if(!place&&camp&&near?.kind==='shelter')put('act','B  Stash   ·   E  Rest'+(camp.record[6]>=1?'   ·   L  Drink':''))
  if(!place&&near?.kind==='fire'&&near.record[7])put('act',near.record[7]<=S.age?'E   Take roast':'Roasting · '+Math.ceil((near.record[7]-S.age)*HOUR)+' s')
  if(!place&&near?.kind==='fire'&&near.record[8]){
   const left=near.record[8]-S.age
   put('act',left<=0?'E   Collect leather':$('act').textContent+'   ·   Smoking hide '+Math.ceil(left*HOUR)+' s')
  }
  if(!place&&near?.rich&&near.kind==='vein')put('act','Rich flint   ·   Drag pick to strike')
  if(!place&&['glass','shell','plume','pouch','fruit','wood','log','flint','stone','frond','seed'].includes(near?.kind))put('act',(near.kind==='log'?'Palm section':names[near.kind])+'   ·   Hold E and lift ↑')
  if(!place&&near?.kind==='tool')put('act',({axe:'Stone axe',pick:'Stone pick',spear:'Spear'}[near.gear]||'Tool')+'   ·   Hold E and lift ↑')
  if(!place&&near?.kind==='carcass')put('act','Cut twice   ·   Axe for hide   /   Pick for meat')
  if(!place&&near?.joins?.length)put('act','Chop across the trunk at each third')
  if(!place&&near?.kind==='palm'&&S.tool!=='axe'&&!grazer)put('act',S.axe?'1   Equip stone axe':'Palm   ·   A stone axe will cut this')
  if(!place&&near?.kind==='water')put('act',(S.skin||S.cup)?'E   Drink    ·    5   Fill vessel':(near.spring?'E   Drink at Fern Spring':'E   Drink from the stream'))
  if(!place&&grazer?.warning>.1)put('act','Horns down   ·   Give it room')
  if(!place&&near?.kind==='basalt')put('act',S.picked[near.id]>Math.floor(S.age/24)?'Worked seam':S.tool==='pick'?'Stone   ·   Raise the pick and strike':'Shore rock   ·   Use a stone pick')
  if(grip&&!place)put('act',grip)
  if(near?.kind==='chest'&&!place)put('act','E  Open chest')
  if(work&&(!grip||near?.kind==='doorway'||work.startsWith('Dismantling')))put('act',near&&near.kind!=='doorway'&&!work.startsWith('Dismantling')?$('act').textContent+'   ·   '+work:work)
  const belt=[['axe','1'],['spear','2'],['pick','3'],['bow','4'],['torch','7'],[S.skin?'skin':'cup','5'],[S.bag.roast?'roast':'fruit','H']]
  const slots=belt.filter(([id,code])=>code==='H'?S.bag[id]:S[id])
  const stamp=[place,place&&S.bag.wood,place&&S.bag.frond,place&&S.built.length,S.tool,S.lit,...['axe','spear','pick','bow','arrow'].map(variant),S.sips,S.sleepAmmo,S.bag.arrow,S.bag.dart,S.bag.fruit,S.bag.roast,...slots.map(s=>s[0])].join('/')
  if(stamp!==lastBelt){
   lastBelt=stamp
   if(place)$('tools').innerHTML=blueprints.map((id,i)=>{
    const count=freePlan(id)?'∞':Math.floor(Math.min(...Object.entries(costs[id]).map(([key,n])=>S.bag[key]/n)))
    return '<div class="gearSlot '+(place===id?'equipped':'')+'" title="'+plans[id]+'" style="opacity:'+(can(id)?1:.46)+'">'+icon(id)+'<b>'+(i+1)+'</b><em>'+count+'</em></div>'
   }).join('')+'<span>1–7 &nbsp; Change piece</span>'
   else $('tools').innerHTML=(S.tool!=='hands'||S.lit?'<span>0 &nbsp; Unarmed</span>':'')+slots.map(([id,code])=>{
    const count=code==='5'?S.sips+'/'+(S.skin?3:1):code==='H'?S.bag[id]:id==='bow'?(S.sleepAmmo?'Z '+S.bag.dart:S.bag.arrow):''
    return '<div class="gearSlot '+(S.tool===id||id==='torch'&&S.lit&&S.tool==='hands'?'equipped':'')+'">'+icon(id)+'<b>'+code+'</b><em>'+count+'</em></div>'
   }).join('')+'<span>Q &nbsp; Throw · Z &nbsp; Belt &nbsp; Tab &nbsp; Pack</span>'
  }
  const has=k=>S.built.some(([id])=>id===k||k==='shelter'&&id==='palmroof')
  const action=(S.age%24>18||S.age%24<6)&&(!S.torch||!S.lit)&&Math.cos(S.age*Math.PI/96)>-.92?(S.torch?'7   Light torch':'Camp   ·   Bind a torch with wood and 2 palm fibre'):S.water<32?(S.sips?'5  Drink from your vessel':camp?.record[6]>=1?'L  Drink the collected rain':'Find fresh water inland by the purple pods'):
   S.food<32?(S.bag.fruit||S.bag.roast?'H  Eat':S.bag.meat?'Roast your meat at a campfire':'Find orange fruit beneath the palms'):
   p.loadStrain>.65&&has('shelter')?'Heavy load · stash supplies at camp':
   !S.axe?(!S.bag.stone?'Collect a loose stone':!S.bag.wood?'Find driftwood sticks near the tide line':!S.bag.frond?'Gather palm fibre beside the trees':'B  Bind a stone axe'):
   !S.cup&&!S.skin?'B  Bind a cup for the inland stream':
   !has('shelter')?(S.bag.frond<4?'Cut a palm and strip the crown':S.bag.wood<6?'Cut the trunk into thirds':'B  Make a shelter before dusk'):
   !has('fire')?(can('fire')?'B  Build a campfire':'Campfire  ·  3 stone and 2 wood'):
   !S.spear?'B  Bind a hunting spear':
   !S.pick?'B  Bind a pick for flint':
   lock(S,'edge')?'B  Skills · Flint working':
   !S.edge?(can('edge')?'B  Bind the flint edge':'Mine flint upriver or east at Black Teeth'):
   lock(S,'bow')?'B  Skills · Bowcraft':
   !S.bow?'B  String a bentwood bow':
   lock(S,'saddle')?'B  Skills · Saddlery':
   !S.saddle?(S.bag.hide<2?'Hunt for hides · dress with an axe':S.friend==null?'Feed a grazer fruit and lead it away':'Stand beside your mount to fit a saddle'):
   lock(S,'bridle')?'B  Skills · Heavy tack':
   !S.bridle?(S.bag.leather<2?'Camp recipes · smoke hide at a fire':'Fit a heavy bridle for hunters and sauropods'):
   !S.milestone?'Survive until the fourth dawn':''
  const useTool={bow:'Hold left to draw · Release to shoot · R switches arrows',spear:'Left Alt thrust · Hold left and sweep · Wheel adjusts reach',axe:'Hold left · Raise and chop down',pick:'Hold left · Swing into the stone',hands:'Swing either fist · G opens your hands'}
  const hint=trial==='spikes'?'Stegosaurus · strike behind you':trial==='club'?'Ankylosaurus · strike behind you':
   trial==='hunt'||trial==='archery'?useTool[S.tool]:
   trial==='rex'?(liftRun?'Deinonychus · grip and lift':timberRun&&!S.stumps[0]?'Walk into the palm · W':'Tyrannosaurus'):
   trial==='ride'?'J ride or dismount · T or left click to work':
   trial==='route'&&!S.picked[trip.kind]?trip.site+'   ·   '+trip.clue:
   trial==='flight'?'Pteranodon   ·   G mounts or lands   /   Space climbs':''
  put('mission',place?'Scroll to adjust range · Hold Shift while building to repeat':task||hint||trail||(S.pouches.length&&S.water>=32&&S.food>=32?bearing(S,p.pos):action))
  ;[p.hp,S.water,S.food,p.stamina].forEach((n,i)=>$('bar'+i).style.width=Math.max(0,n)+'%')
  $('wound').style.opacity=Math.max(flash,vitals.hit)
  $('danger').style.opacity=lessMotion.matches?(vitals.levels[0]===2?.63:vitals.levels[0]?.17:0):vitals.red
  const warnings=$('conditions'),code=vitals.levels.join('')
  if(warnings.dataset.code!==code){
   warnings.dataset.code=code
   const labels=[['Hurt','Critical health'],['Thirsty','Dehydrated'],['Hungry','Starving'],['Winded','Exhausted']]
   const colors=['#ff947b','#a5eaff','#efd78d','#fff3db']
   let html=''
   vitals.levels.forEach((level,i)=>{
    const meter=$('bar'+i).parentElement.parentElement
    meter.className=level===2?'warn urgent':level?'warn':''
    if(level)html+='<span style="color:'+colors[i]+'">'+labels[i][level-1]+'</span>'
   })
   warnings.innerHTML=html
  }
 }
 let stacks=false,section='Tools',choice='axe',view='kit'
 const groups={...categories,Ready:Object.values(categories).flat()}
 const $q=s=>root.querySelector(s)
 function pack(animal){
  plans.points=seals(S)>=2?'Flint arrows × 4':'Flint arrows × 3'
  if(animal==='rig'){view='kit';section='Animals';choice='rig'}
  if(animal==='stash')view='stash'
  else if(animal===false&&(view==='drop'||view==='stash'))view='kit'
  const rank=S.lore&&progress(S)
  const mount=livestock()
  if(animal===true&&mount)view='animal'
  const ready=k=>can(k)&&!S[k]
  const available=groups.Ready.filter(ready)
  if(section==='Ready'&&!available.length)section='Tools'
  if((!mount||animal===false)&&view==='animal')view='kit'
  const home=campAt(),{load,limit,assisted}=carried()
  if(view==='stash'&&!home)view='kit'

  const cells=Object.keys(names).filter(k=>k in S.bag).sort((a,b)=>(S.bag[b]>0)-(S.bag[a]>0))
  const total=cells.filter(k=>S.bag[k]).length
  const rows=cells.filter(k=>S.bag[k]).map(k=>{
   const n=S.bag[k]
   return '<div class="pocket '+(n?'':'empty')+'" title="'+names[k]+'" data-item="'+k+'">'+icon(k)+(n?'<b>'+n+'</b><small>'+names[k]+'</small>':'')+'</div>'
  }).join('')
  const meters=[['Health',p.hp],['Water',S.water],['Food',S.food],['Stamina',p.stamina]]
  root.innerHTML=`<div id="book"><article>
   <div class="braid"></div>
   <header class="packHead">${crest}<strong>Field pack</strong><span>Day ${day()} &nbsp; / &nbsp; ${clock()}</span>
   ${rank?'<button id="toSkills">Skills · Lv '+rank.level+(rank.points?' &nbsp; +'+rank.points:'')+'</button>':''}
   ${mount?'<button id="saddlebag">'+(view==='animal'?'Craft':'Companion <kbd>I</kbd>')+'</button>':''}
   ${home?'<button id="stash">Stash</button>':''}<button id="trailBook">Journal</button><button id="return">Close &nbsp; <kbd>B</kbd></button></header>
   <div class="tray">
    <section id="carried"><div class="heading">Supplies <span style="color:${load>limit?'#f29972':'inherit'}">${assisted?'Shared':'Load'} &nbsp; ${load.toFixed(1)} / ${limit} kg</span></div>
     <div id="goods">${rows||'<p class="emptyPack">Collect driftwood, stone and fibre for your first axe. Hold E and lift.</p>'}</div>
     <div class="heading">Condition<button id="dropMenu">${view==='drop'?'Craft':'Drop items'}</button></div>
     <div id="condition">${meters.map(([l,n],i)=>'<div><svg viewBox="0 0 24 24"><path d="'+badges[i]+'"/></svg><span>'+l+'</span><b>'+Math.ceil(n)+'</b><i style="--v:'+Math.min(100,n)+'%"></i></div>').join('')}</div>
     <div id="swapbar">${['hands','axe','spear','pick','bow'].map((k,i)=>i&&!S[k]?'':'<button data-arm="'+k+'" title="'+(plans[k]||'Free hands')+'" class="'+(S.tool===k&&!S.lit?'on':'')+'">'+(i?i+icon(k):'0 Unarmed')+'</button>').join('')}</div>
     <div class="loadout"><span>${S.tool==='hands'?'Empty hands':plans[S.tool]} &nbsp; / &nbsp; ${S.scute?'Scale coat':S.vest?'Hide jerkin':S.weave?'Woven vest':'Unarmoured'}</span><button id="eat" ${S.bag.fruit||S.bag.roast?'':'disabled'}>Eat <kbd>H</kbd></button></div>
    </section>
    <section id="bench"></section>
   </div>
   <div class="braid"></div>
  </article></div>`
  for(const btn of $('swapbar').children)btn.onclick=()=>{tool(btn.dataset.arm);closeBook()}
  if(rank)$('toSkills').onclick=()=>tree(root,S,save,()=>pack())
  $('return').onclick=closeBook
  $('trailBook').onclick=()=>{view=view==='trailBook'?'kit':'trailBook';pack()}
  $('eat').onclick=()=>{eat();closeBook()}
  const board=$('bench')
  $('dropMenu').onclick=()=>{view=view==='drop'?'kit':'drop';pack()}
  if(home)$('stash').onclick=()=>{view=view==='stash'?'kit':'stash';pack()}
  if(view==='drop'||view==='stash'){
   const dropping=view==='drop',cache=dropping?{}:(home.record[5]??={})
   const list=[...cells,...gear].filter(k=>gear.includes(k)?S[k]||cache[k]:S.bag[k]||cache[k])
   const label=dropping?'Drop items':home.kind==='chest'?'Storage chest':'Shelter stash'
   const rows=list.map(k=>{
    const belt=gear.includes(k),n=belt?Number(!!S[k]):S.bag[k],stored=cache[k]||0
    const action=(id,txt,disabled)=>'<button data-'+id+'="'+k+'" '+(disabled?'disabled':'')+'>'+txt+'</button>'
    return '<div>'+icon(k)+'<span>'+(names[k]||plans[k])+'</span><b>'+n+'</b>'+
     (dropping?action('drop','Drop one',!n)+(n>1?action('stack','Stack',false):''):
     action('stow','Store',!n)+action('fetch','Take',!stored||belt&&(S[k]||S.cast?.[k]))+'<b>'+stored+'</b>')+'</div>'
   }).join('')
   board.innerHTML='<div class="heading">'+label+'<button id="closeStore">Craft</button></div><div class="heading">'+
    (dropping?'Supplies and tools <button id="dropAll">Drop all supplies</button>':'Pack <button id="moveCount">'+(stacks?'Move stack':'Move one')+'</button> Stored')+
    '</div><div class="goodsList storage">'+(rows||'Empty')+'</div><div class="sackNote" id="receipt" role="status">'+
    (dropping?'Recover your pouch with E and lift. Drop all keeps tools on your belt.':'You can carry one of each tool.')+'</div>'
   const job=!dropping&&workshop(S,home.record)
   if(job){
    const box=document.createElement('section')
    box.id='hearth'
    const output=Object.entries(job.d.makes).map(([k,n])=>names[k]+' × '+batchYield(S,n)).join(', ')
    const checks=Object.entries(job.d.needs).map(([k,n])=>{
     const held=Math.min(n,home.record[5]?.[k]||0)
     const tone=held===n?'full':held+(S.bag[k]||0)>=n?'available':'short'
     return '<span class="'+tone+'">'+names[k]+' '+held+'/'+n+'</span>'
    }).join('')
    const missing=[!job.fire&&'fire',!job.roof&&'shelter or roof'].filter(Boolean).join(' and ')
    const hint=!job.ready?'Build '+missing+' within 8 m':!job.enabled&&!job.canLoad?'Gather '+job.short.filter(([k,n])=>n>(S.bag[k]||0)).map(([k,n])=>(n-(S.bag[k]||0))+' '+names[k]).join(', '):''
    box.innerHTML='<div><strong>'+job.d.name+'</strong> &nbsp; → &nbsp; '+output+'</div><div class="recipe">'+checks+'</div>'
    const button=document.createElement('button')
    button.id=job.enabled?'processBatch':'loadBatch'
    button.disabled=!!hint
    button.textContent=hint||(job.enabled?'Process batch':'Load one batch')
    button.onclick=()=>{
     if(job.enabled?processBatch(S,home.record):loadBatch(S,home.record)){
      save();refresh(job.enabled?output+' stored in chest':'Materials loaded · process to finish')
     }
    }
    box.append(button)
    board.querySelector('.storage').before(box)
    $('receipt').textContent='Ingredients shown as stored / needed. Output stays in the chest.'
   }
   $('closeStore').onclick=()=>{view='kit';pack()}
   const refresh=msg=>{
    const scroll=board.querySelector('.storage').scrollTop
    pack();$('bench').querySelector('.storage').scrollTop=scroll
    if(msg)$('receipt').textContent=msg
   }
   if(dropping){
    $('dropAll').onclick=()=>refresh(dropGoods(null,true))
    for(const btn of board.querySelectorAll('[data-drop],[data-stack]'))btn.onclick=()=>refresh(dropGoods(btn.dataset.drop||btn.dataset.stack,!!btn.dataset.stack))
   }else{
    $('moveCount').onclick=()=>{stacks=!stacks;refresh()}
    for(const btn of board.querySelectorAll('[data-fetch],[data-stow]'))btn.onclick=()=>{
     transferCache(btn.dataset.stow||btn.dataset.fetch,!!btn.dataset.stow,stacks);refresh()
    }
   }
  }
  if(mount)$('saddlebag').onclick=()=>{view=view==='animal'?'kit':'animal';pack()}
  if(view==='animal'){
   const {bird,name,near,distance,pack:animal,load,capacity}=mount
   const order=(o,on)=>'<button data-order="'+o+'" aria-pressed="'+on+'">'+o+'</button>'
   const rows=Object.keys(names).filter(k=>S.bag[k]||animal.bag[k]).map(k=>{
    const from=S.bag[k]||0,to=animal.bag[k]||0
    const action=(n,put)=>'<button data-goods="'+k+'" data-put="'+put+'" '+(!n?'disabled':'')+'>'+(put?'Store':'Take')+'</button>'
    return '<div>'+icon(k)+'<span>'+names[k]+'</span><b>'+from+'</b>'+action(from,true)+action(to,false)+'<b>'+to+'</b></div>'
   }).join('')
   board.innerHTML=`<div class="heading">${name}<span>${near?load.toFixed(1)+' / '+capacity+' kg':Math.round(distance)+' m away'}</span></div>
    ${bird?'':'<div class="orders">'+order('Come',S.follow)+order('Wait',!S.follow)+'<i></i>'+['Passive','Guard','Aggressive'].map(o=>order(o,animal.stance===o)).join('')+'</div>'}
    <div class="sackNote">${!near?'Move closer to open the saddlebags.':bird?'Light loads save energy in flight.':animal.stance==='Passive'?'Avoid fights.':animal.stance==='Guard'?'Watch for predators.':S.follow?'Engage nearby wildlife.':'Hold ground and strike within reach.'}</div>
    ${near?'<div class="heading">Your pack <button aria-pressed="false" id="amount">Move one</button> Saddlebags</div><div class="goodsList">'+(rows||'Both packs are empty.')+'</div>':''}`
   for(const btn of board.querySelectorAll('[data-order]'))btn.onclick=()=>{mount.command(btn.dataset.order);pack()}
   if(near){
    const amount=$('amount')
    const refresh=()=>{amount.textContent=stacks?'Move stack':'Move one';amount.setAttribute('aria-pressed',String(stacks))}
    amount.onclick=()=>{stacks=!stacks;refresh()};refresh()
    for(const btn of board.querySelectorAll('[data-goods]'))btn.onclick=()=>{
     mount.move(btn.dataset.goods,btn.dataset.put==='true',stacks)
     const top=board.querySelector('.goodsList').scrollTop
     pack();board.querySelector('.goodsList').scrollTop=top
    }
   }
   return
  }
  if(view==='stash'||view==='drop')return
  if(view==='trailBook'){
   board.innerHTML='<div class="heading">Field journal</div><div class="trailBook"><h3>The first shore</h3><p>Crouch near footprints to read the species and direction of travel. Rain washes tracks away. Approach down low from behind to keep out of sight. Raw meat can give you away.</p><p>Hold either mouse button and swing a fist. To wield driftwood or a stone, press G, hold a mouse button over it and lift. Swing with the same button. Press G to let go, or E to pack it. Hold E and drag upward to lift driftwood, stones and palm fibre. Lower and let go to drop. Bind an axe, hold left, raise it and chop down. Cut the fallen trunk into thirds. Gather fronds at the crown.</p><p>Eat orange fruit with H. Follow the ground inland to fresh water. Drink with E or fill a cup with 5. Slot 5 drinks away from the stream. Your shelter catches rain. Use L there to drink.</p><p>Hold left to draw your bow and release to shoot. R switches arrows. Cut a carcass with the axe for hide or the pick for more meat. Hungry predators can smell raw meat. Crouch with C and avoid chopping nearby. A raised head means a grazer has noticed you. Give lowered horns room. Flint is in the cave upriver. Purple dusk pods grow by the stream.</p><h3>Build a camp</h3><p>Raise a timber frame from Camp. Aim at its side to snap a second frame onto it. Fit a palm roof for rainwater, sleep and storage. Add woven walls and a doorway in any order. R cycles the open edges. A broken frame brings its roof and attached panels down with it.</p><h3>Beyond the beach</h3><p>Equip a pick for the upriver seam. Beyond Split Ridge to the east, the spires of Black Teeth shelter rich flint. Gather three shards per strike. Lash a flint edge to improve your butchery. In Camp recipes, knap fresh points to pierce armour. Your quiver uses these first.</p><p>Smoke hide at the campfire in Camp recipes. Collect leather after 20 seconds even while meat roasts on the spit. Build a pack frame for longer hauls or a bridle for the biggest mounts. A nearby trained duckbill or sauropod shares 22 kg of your load.</p><h3>Wildlife · '+S.seen.length+' / 30</h3><p>'+S.seen.map(n=>stock.find(b=>b.type===n)?.ref||n).join(' · ')+'</p><p>Face a grazer with fruit. Hold G, raise your hand and wait until it feeds. Walk away to lead it. Sedate hunters before offering roast. G toggles follow, Y releases, J mounts or dismounts. Hunters and sauropods need a saddle and a heavy bridle. Use T or left click to work while riding. A new bond leaves your last partner waiting. Face it and use G to recall it.</p><h3>Controls</h3>'+legend+'<p>Move the mouse to aim a spear. Hold left and swing or press Left Alt to extend. Scroll to adjust reach. Hold right to look around.</p><p>0 empty hands · 1 axe · 2 spear · 3 pick · 4 bow. Place with E, rotate with R, cancel with X.</p><button id="restart">Erase this save</button></div>'
   if(S.ecology===15)board.querySelector('.trailBook').insertAdjacentHTML('beforeend','<h3>From shore to ridge</h3><p>Hunt the small feathered Caudipteryx for meat. Roast it over a fire. A sleeping Deinonychus takes one portion and a plain saddle. For a Tyrannosaurus, carry three portions and a heavy bridle. Gather flint with an Ankylosaurus and smoke hide at the fire to make one.</p><p>A Triceratops can fell trees and strip sleeping pods from brush. Offer two fruit to a guard animal or four to a Brachiosaurus. Keep holding the offering and raise the next portion after each mouthful.</p>')
   const animal=companion()
   if(animal?.hp>0&&animal.wounds?.length){
    const notes=animal.wounds.map(w=>{
     const side=w.side>0?'Left':w.side<0?'Right':'Central'
     const place=w.leg>=0?(animal.legs[w.leg].front?'foreleg':'hind leg'):w.zone
     const days=Math.max(1,Math.ceil((w.last+1.5+w.span-S.age)/24))
     return '<p>'+side+' '+place+' · '+stage(w)+' · about '+days+(days===1?' day':' days')+' to heal</p>'
    })
    board.querySelector('.trailBook').insertAdjacentHTML('afterbegin','<h3>'+animal.def.ref+'</h3>'+notes.join(''))
   }
   board.querySelector('.trailBook').insertAdjacentHTML('beforeend','<h3>Reading an injury</h3><p>A wounded animal may favour one leg. A second strike in the same spot can open the hide to the rib beneath. A deep chest wound can be fatal even while the animal still has strength. Give a wounded mount several days free of attacks. Look for the rib to disappear, the wound to narrow and the stride to lengthen.</p>')
   $('trailBook').textContent='Crafting';$('restart').onclick=restart;return
  }
  board.insertAdjacentHTML('beforeend','<nav id="plans">'+Object.keys(groups).map(n=>'<button data-section="'+n+'" class="'+(n===section?'on':'')+'" '+(n==='Ready'&&!available.length?'disabled':'')+'>'+n+(n==='Ready'?' '+available.length:'')+'</button>').join('')+'</nav><div id="patterns"></div><div id="mat"></div>')
  for(const btn of $('plans').children)btn.onclick=()=>{section=btn.dataset.section;choice=groups[section].find(ready)||groups[section][0];pack()}
  if(section==='Ready'&&!available.includes(choice))choice=available[0]
  if(!groups[section].includes(choice))choice=groups[section].find(ready)||groups[section][0]
  for(const [name,keys] of Object.entries(categories))for(const k of keys){
   const btn=document.createElement('button')
   btn.dataset.plan=k;btn.hidden=section==='Ready'?!ready(k):name!==section
   btn.className=(can(k)&&!S[k]?'available ':'')+(S[k]?'made':'')
   const gate=lock(S,k)
   btn.title=plans[k];btn.setAttribute('aria-label',plans[k])
   btn.innerHTML=icon(k)+'<span>'+plans[k]+'</span>'+(S[k]?'<b>✓</b>':gate?'<b>Lv '+gate.level+'</b>':can(k)?'<b>Ready</b>':'')
   btn.onclick=()=>{choice=k;inspect(k)}
   $('patterns').append(btn)
  }
  function inspect(k){
   for(const btn of $('patterns').children)btn.classList.toggle('selected',btn.dataset.plan===k)
   const ready=can(k)&&!S[k],entries=Object.entries(costs[k]),done=new Set()
   const missing=entries.filter(([id,n])=>n>S.bag[id]).map(([id,n])=>(n-S.bag[id])+' '+names[id].toLowerCase())
   const tip=S[k]?S.tool===k?'Equipped':'Crafted':ready?'Drag or select each supply to assemble.':requires(k)||('Need '+missing.join(' · '))
   const purpose=k!=='rig'?role[k]:S.rig?'Fitted to Pteranodon. Carry at most 2 wood to fly.':S.fed?'This saddle fits your Pteranodon as soon as you craft it.':'Pteranodon saddle. Lift a roast to its beak to earn its trust.'
   $('mat').innerHTML='<div class="focusArt">'+icon(k)+'</div><div class="make"><h3>'+plans[k]+'</h3><div class="purpose">'+purpose+'</div><div class="sockets">'+entries.map(([id,n])=>'<div class="socket '+(S.bag[id]>=n?'enough':'')+'" data-fit="'+id+'">'+icon(id)+'<span>'+names[id]+'</span><b>'+S.bag[id]+' / '+n+'</b></div>').join('')+'</div><div id="tie">'+tip+'</div></div>'
   const gated=lock(S,k)
   if(gated){
    $('tie').innerHTML='<button id="seeSkill">Skills · '+gated.name+' · Level '+gated.level+' →</button>'
    $('seeSkill').onclick=()=>tree(root,S,save,()=>pack(),gated.id)
    return
   }
   if(freePlan(k)&&ready){
    $('tie').innerHTML='<button id="equipTool">Place · Free build</button>'
    $('equipTool').onclick=()=>craft(k)
   }
   if(S[k]&&['axe','spear','pick','bow'].includes(k)&&S.tool!==k){
    $('tie').innerHTML='<button id="equipTool">Equip '+plans[k]+'</button>'
    $('equipTool').onclick=()=>{tool(k);closeBook()}
   }
   for(const cell of root.querySelectorAll('[data-item]')){
    const id=cell.dataset.item,slot=$q('[data-fit="'+id+'"]')
    cell.onpointerdown=cell.onkeydown=cell.onclick=null;cell.removeAttribute('tabindex');cell.classList.toggle('needed',!!slot&&ready);delete cell.dataset.piece
    if(!ready||!slot){
     const recipes=groups.Ready.filter(key=>id in costs[key]&&!S[key])
     if(recipes.length){
      cell.tabIndex=0
      cell.title=names[id]+' · '+recipes.map(key=>plans[key]).join(', ')
      cell.onclick=()=>{
       const useful=recipes.filter(key=>can(key))
       const list=useful.length?useful:recipes
       choice=list[(list.indexOf(choice)+1)%list.length]
       section=Object.keys(categories).find(name=>categories[name].includes(choice))
       pack()
      }
      cell.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();cell.click()}}
     }
     continue
    }
    cell.dataset.piece=id
    const connect=()=>{
     if(done.has(id)||!slot.isConnected)return
     cell.onpointerdown=null;cell.classList.remove('needed');slot.classList.add('set');done.add(id)
     $('tie').textContent=done.size+' of '+entries.length+' fitted'
     if(done.size===entries.length)craft(k)
    }
    fit(cell,slot,connect)
    cell.tabIndex=slot.tabIndex=0
    cell.onkeydown=slot.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();connect()}}
    slot.onclick=connect;slot.classList.add('usable')
   }
  }
  inspect(choice)
 }
 function end(){
  if(['hunt','rex','club','spikes'].includes(trial)){
   root.innerHTML='<div id="dawn"><div id="mark">'+crest+'<h2>Hunt ended</h2><button id="land">Try again ➝</button></div></div>'
   $('land').onclick=()=>location.reload()
   return
  }
  root.innerHTML='<div id="dawn"><div id="mark">'+crest+'<h2>Lost on day '+day()+'</h2><p>Your tools and stash are safe. You can return for the loose supplies you dropped.</p><button id="land">Return at dawn ➝</button></div></div>'
  $('land').onclick=respawn
 }
 return {pack,hud,title,show,end}
}
