import {waterCapacity} from './whitewake.js'
import {tree} from './skills.js'
import {progress,lock,seals,expedition,travelPlans} from './lore.js'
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
// The roll is a persistent overlay. Keep it independent of the title and HUD.
if(typeof document!=='undefined'){
 const css=document.createElement('link')
 css.rel='stylesheet'
 css.href=new URL('./pack.css',import.meta.url)
 document.head.append(css)
}
const Build=['foundation','doorway','wattle','loophole','stockade','palmroof','fence','hurdle','gate','drying','still','chest']
const categories={Tools:[...basicCategories.Tools,'points'],Camp:['fire','shelter','torch','bandage','cure'],Build,Armour:[...basicCategories.Armour,'porter'],Animals:[...basicCategories.Animals,'bridle'],Travel:Object.keys(travelPlans)}
const projects={
 lodge:{title:'Lodge',parts:{foundation:1,wattle:2,loophole:1,doorway:1,palmroof:1},text:'Start on level ground. Fit two walls, a window and a door around the frame. Finish with a roof for rain and shelter.'},
 yard:{title:'Stockyard',parts:{gate:2,hurdle:4},text:'Set the first gate, then two hurdles down each side. Close the far end with a second gate for a drive-through pen.'},
 tannery:{title:'Hide camp',parts:{drying:1,still:1,chest:1},text:'Stretch three hides at once. Set a water collector beside the rack and keep finished leather in the chest.'}
}
const buildImage=k=>'<img alt="" class="artifact" src="./tool-icons/'+k+'.webp">'
const role={...basicRole,
 gate:'Two gates swing clear together. Fit hurdles to the posts. Face the centre and press E to open or shut.',
 hurdle:'A light split-pole barrier. Line up the ends to extend a pen or turn a corner. Weaker than a palisade.',
 still:'A hide funnels rain and dawn dew into a bowl. Stores five drinks. Press E to drink.',
 drying:'Stretch up to three hides. Press E for each one. Take the leather after 55 seconds. No fire needed.',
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
const fieldArt=['chest','stockade','loophole','foundation','wattle','doorway','palmroof','torch','leather','cure','porter','bridle','points','shell','plume','glass']
function icon(k){
 if(travelPlans[k]||Build.includes(k)||k==="shelter"||k==="fire")return buildImage(k)
 if(['axe','spear','pick','bow','arrow'].includes(k))return '<img alt="" class="artifact" src="./tool-icons/'+k+variant(k)+'.webp">'
 const i=fieldArt.indexOf(k)
 if(i<0)return basicIcon(k)
 return '<i aria-hidden="true" class="artifact a2" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'
}
const $=s=>document.getElementById(s)
const names={glass:'Obsidian',shell:'Conch',plume:'Flight feathers',pouch:'Your supplies',leather:'Leather',wood:'Wood',stone:'Stone',frond:'Palm fibre',fruit:'Palm fruit',meat:'Raw meat',roast:'Roast',flint:'Flint',hide:'Hide',seed:'Dusk pods',resin:'Dream gum',arrow:'Arrow',dart:'Sleep arrow'}
const acts={chest:'Open chest',shaft:'Pull arrow free · hold and lift',palm:'Cut palm',stone:'Collect stone',wood:'Gather driftwood',fruit:'Pick fruit',water:'Drink fresh water',shelter:'Sleep until dawn',log:'Strip timber & fronds',fire:'Roast meat',carcass:'Dress carcass',vein:'Mine flint'}
const plans={...Object.fromEntries(Object.entries(travelPlans).map(([id,q])=>[id,q.name])),gate:'Corral gate',hurdle:'Pole hurdle',still:'Water collector',drying:'Drying rack',chest:'Storage chest',foundation:'Timber frame',wattle:'Wattle wall',doorway:'Timber door',loophole:'Window wall',stockade:'Log wall',palmroof:'Palm roof',torch:"Hand torch",bridle:'Heavy bridle',cure:'Smoke hide',points:'Flint arrows × 3',porter:'Pack frame',axe:'Stone axe',cup:'Water cup',weave:'Woven vest',bow:'Bentwood bow',arrow:'Hunting arrows × 3',resin:'Dream gum',dart:'Sleep arrows × 3',saddle:'Riding saddle',scute:'Scale coat',spear:'Hunting spear',pick:'Stone pick',fire:'Campfire',shelter:'Palm shelter',fence:'Log palisade',vest:'Hide jerkin',edge:'Flint edge',bandage:'Wound dressing',skin:'Hide waterskin',rig:'Flight harness',deck:'Back platform',awning:'Platform canopy'}
const badges=['M12 21 3 12C-3 4 8 0 12 7 16 0 27 4 21 12Z','M12 2 C20 12 23 21 12 22 1 21 4 12 12 2Z','M3 19Q-1 5 21 3 Q21 23 5 19L16 9Z','M14 1 4 14H11L9 23 20 9H13Z']
const crest='<img class="crest" src="./crown.svg" alt="">'
export function interfaceFor({save,dropGoods,freePlan,livestock,companion,p,S,stored,craft,can,costs,requires,carried,resume,closeBook,restart,respawn,tool,eat,campAt,transferCache}){
 const root=$('shore'),day=()=>Math.floor(S.age/24)+1
 const clock=()=>String(Math.floor(S.age%24)).padStart(2,'0')+' : '+String(Math.floor(S.age*60%60)).padStart(2,'0')
 const visit=new URLSearchParams(location.search).get('run')
 const liftRun=trial==='rex'&&new URLSearchParams(location.search).get('run')==='lift'
 const timberRun=(trial==='rex'||trial==='ride')&&new URLSearchParams(location.search).get('run')==='timber'
 const practice=visit==='soar'
 const touch=()=>document.documentElement.classList.contains('shore-touch')
 function travelUse(k){
  if(k==='spyglass')return touch()?'Hold Glass to check distances and identify wildlife.':'Hold N to check distances and identify wildlife. Scroll to zoom.'
  if(k==='chute')return (touch()?'Tap Chute':'Press P')+' in a fall to slow your descent. The canopy repacks on landing.'
  if(k==='wingsuit'&&practice)return touch()?'Tap Wings to launch from Kite’s Rest. Tap Chute to land.':'Press Space to launch from Kite’s Rest. Press P to land.'
  if(k==='wingsuit')return 'Jump clear of a ledge. '+(touch()?'Tap Wings':'Press Space again')+' to glide. '+(touch()?'Tap Chute':'Press P')+' before landing.'
 }
 const legend='<aside class="keys"><b>WASD</b> Move &nbsp; <b>Shift</b> Run &nbsp; <b>Space</b> Jump &nbsp; <b>C</b> Crouch to read tracks · I companion · 7 torch · 0 unarmed · V view · Z stow or hold for belt · R swap or grip · Q wind up or release mid-stroke · X pass a stone or stick · F kick<br><b>Mouse</b> Move to look<br><b>Hands</b> Tap to punch or hold and swing · G open hands or drop · Wheel changes reach during actions, zooms at rest<br><b>Spear</b> Left Alt thrust · Hold left and sweep · Right to look · Wheel changes reach<br><b>E</b> Use / hold to lift &nbsp; <b>H</b> Eat &nbsp; <b>B</b> Pack &nbsp; <b>M</b> Map · <b>U</b> Mute</aside>'
 function title(){
  root.innerHTML='<div id="dawn"><div id="mark"><h1 id="gameLogo" aria-label="Crown of Teeth"></h1><p>'+(practice?'Space to launch · A / D bank · W dive<br>S flare · P parachute · R retry':visit==='workshop'?'B opens camp plans. Try pieces here without spending supplies. P compares designs.':visit==='dusk'||visit==='moon'?'7 to light or stow your torch · B to build a fire':liftRun?'Hold left to grip · Look up to lift · Release to drop':timberRun?'Walk into a palm with W · J to dismount or ride':trial==='rex'?'Mouse steers the head · Hold to bite · J to dismount or ride':trial==='hunt'?S.tool==='bow'?'Hold left to draw · Release to shoot · Right cancels':'Mouse guides the point · Left Alt thrusts · Hold left and sweep':['spikes','club'].includes(trial)?'Left click for a tail strike':trial==='expedition'?['Water run · M for map','Black Teeth · M for map','First caravan · M for map'][S.run]||'First Shore':trial==='passage'?'W to walk · Shift to sprint · O for side view':trial==='flight'?'Pteranodon · G to mount':trial==='archery'?'Hold left to draw. Release to shoot.':trial==='route'?trip.site:trial==='ride'?'J to dismount · T to work':'The tide left you here. Find water before nightfall.')+'</p><button id="land">'+(practice?'Fly the Divide':stored?'Continue · Day '+day():['rex','hunt','spikes','club'].includes(trial)?'Begin':'Step ashore')+' <span>➝</span></button></div><footer>Single player &nbsp; / &nbsp; '+(practice?'Practice flight · no save':['rex','hunt','spikes','club'].includes(trial)?'Reload to reset':visit==='workshop'||trial==='observe'?'Practice · separate from survival':'Saved in this browser')+'</footer></div>'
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
  put('skydate','DAY '+day()+'    /    '+clock()+'    ·    '+(storm?'RAIN':S.age%24<6||S.age%24>18?Math.cos(S.age*Math.PI/96)<-.92?'FULL MOON':'NIGHT':'CLEAR')+'    /    '+compass+'    /    V VIEW   ·   M MAP'+(S.spyglass?'   ·   HOLD N GLASS':'')+(S.chute?'   ·   P CHUTE IN AIR':'   ·   P COMPARE'))
  if(S.lore&&S.lore.advanced){S.lore.advanced=false;levelUntil=performance.now()+4700}
  if(S.lore&&S.lore.xp!==lastXP){
   lastXP=S.lore.xp;gainUntil=performance.now()+2100
  }
  const showLevel=performance.now()<levelUntil
  if(showLevel){
   const {level}=progress(S)
   const recipe=Object.values(travelPlans).find(q=>q.level===level)
   put('rankUp','Level '+level+'   ·   '+(recipe?'B  Travel   ·   '+recipe.name:'B  Skills'))
  }else put('rankUp',S.lore&&performance.now()<gainUntil?'+'+S.lore.gain+' XP':'')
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
  if(!place&&near?.kind==='water')put('act',(S.skin||S.cup)?'E   Drink    ·    5   Fill vessel':(p.pos.x<-272?'E   Drink glacier water':near.spring?'E   Drink at Fern Spring':'E   Drink from the stream'))
  if(!place&&grazer?.warning>.1)put('act','Horns down   ·   Give it room')
  if(!place&&near?.kind==='basalt')put('act',S.picked[near.id]>Math.floor(S.age/24)?'Worked seam':S.tool==='pick'?'Stone   ·   Raise the pick and strike':'Shore rock   ·   Use a stone pick')
  if(grip&&!place)put('act',grip)
  if(near?.kind==='chest'&&!place)put('act','E  Open chest')
  if(work&&(!grip||near?.kind==='doorway'||work.startsWith('Dismantling')))put('act',near&&near.kind!=='doorway'&&!work.startsWith('Dismantling')?$('act').textContent+'   ·   '+work:work)
  const belt=[['axe','1'],['spear','2'],['pick','3'],['bow','4'],['torch','7'],[S.skin?'skin':'cup','5'],[S.bag.roast?'roast':'fruit','H']]
  const slots=belt.filter(([id,code])=>code==='H'?S.bag[id]:S[id])
  if(!place&&near?.kind==='still')put('act',near.record[6]>=1?'E   Drink    ·    '+Math.floor(near.record[6])+' of 5':'Water collector    ·    Waiting for dawn or rain')
  if(!place&&near?.kind==='drying'){
   const hides=near.record[11]||[]
   const left=Math.ceil((hides[0]-S.age)*HOUR)
   put('act',left<=0?'E   Take leather':(hides.length<3?'E   Stretch a hide    ·    ':'')+hides.length+' of 3 hung'+(left?'    ·    '+left+' s':''))
  }
  const stamp=[place,place&&blueprints[0],place&&S.bag.wood,place&&S.bag.frond,place&&S.built.length,S.tool,S.lit,...['axe','spear','pick','bow','arrow'].map(variant),S.sips,S.sleepAmmo,S.bag.arrow,S.bag.dart,S.bag.fruit,S.bag.roast,...slots.map(s=>s[0])].join('/')
  if(stamp!==lastBelt){
   lastBelt=stamp
   if(place)$('tools').innerHTML=blueprints.map((id,i)=>{
    const count=freePlan(id)?'∞':Math.floor(Math.min(...Object.entries(costs[id]).map(([key,n])=>S.bag[key]/n)))
    return '<div class="gearSlot '+(place===id?'equipped':'')+'" title="'+plans[id]+'" style="opacity:'+(can(id)?1:.46)+'">'+icon(id)+'<b>'+(i+1)+'</b><em>'+count+'</em></div>'
   }).join('')+'<span>1–7 &nbsp; '+(blueprints[0]==='foundation'?'Lodge':'Yard')+' &nbsp; Q &nbsp; Swap</span>'
   else $('tools').innerHTML=(S.tool!=='hands'||S.lit?'<span>0 &nbsp; Unarmed</span>':'')+slots.map(([id,code])=>{
    const count=code==='5'?S.sips+'/'+(waterCapacity(S)):code==='H'?S.bag[id]:id==='bow'?(S.sleepAmmo?'Z '+S.bag.dart:S.bag.arrow):''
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
  const hint=practice&&S.crossings?'Meadow runs · '+(S.landings||0)+(S.bestPass?'    /    Best gate time '+S.bestPass.toFixed(1)+' s':''):practice?(touch()?'Pass both gates · Open Chute':'Fly through both stone gates and land by parachute.'):
   trial==='spikes'?'Stegosaurus · strike behind you':trial==='club'?'Ankylosaurus · strike behind you':
   trial==='hunt'||trial==='archery'?useTool[S.tool]:
   trial==='rex'?(liftRun?'Deinonychus · grip and lift':timberRun&&!S.stumps[0]?'Walk into the palm · W':'Tyrannosaurus'):
   trial==='ride'?'J ride or dismount · T or left click to work':
   trial==='route'&&!S.picked[trip.kind]?trip.site+'   ·   '+trip.clue:
   trial==='flight'?'Pteranodon   ·   G mounts or lands   /   Space climbs':''
  let tracking=''
  if(tracked&&!place&&!hint&&!task&&!trail&&S.water>=32&&S.food>=32){
   if(S[tracked])tracked=null
   else{
    const tally=Object.entries(costs[tracked]).filter(([k,n])=>(S.bag[k]||0)<n)
    tracking=plans[tracked]+'   ·   '+(tally.length?tally.map(([k,n])=>names[k]+' '+(S.bag[k]||0)+'/'+n).join('   ·   '):requires(tracked)||'B   Ready to craft')
   }
  }
  if(!tracking&&S.campPlan&&projects[S.campPlan.id]&&!place){
   const {id,x,z}=S.campPlan
   const tally=survey(id)
   const far=Math.hypot(p.pos.x-x,p.pos.z-z)
   tracking=projects[id].title+'   ·   '+tally.used+'/'+tally.total+'   ·   '+(far>12?'Return to site ('+Math.round(far)+' m)':tally.next?plans[tally.next]+' × '+tally.remaining[tally.next]:'Supplies fitted · B to unpin')
  }
  put('mission',place?'Scroll to adjust range · Hold Shift while building to repeat':task||hint||trail||(S.pouches.length&&S.water>=32&&S.food>=32?bearing(S,p.pos):S.water<32||S.food<32?action:tracking||action))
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
 let tracked=null,scroll=0
 let stacks=false,section=practice?'Travel':visit==='workshop'?'Build':'Tools',choice=practice?'wingsuit':visit==='workshop'?'foundation':'axe',view='kit'
 // A pinned plan is a local materials checklist. It never credits a wall in a
 // different village, and losing a piece adds it back to the tally.
 function survey(id){
  const plan=projects[id],pin=S.campPlan?.id===id?S.campPlan:p.pos
  const remaining={...plan.parts},bill={}
  let used=0
  for(const [k,x,z] of S.built)if(remaining[k]>0&&Math.hypot(pin.x-x,pin.z-z)<12){remaining[k]--;used++}
  for(const [k,q] of Object.entries(remaining)){
   for(const [name,n] of Object.entries(costs[k]))bill[name]=(bill[name]||0)+n*q
  }
  return {remaining,bill,used,next:Object.keys(remaining).find(k=>remaining[k]>0),total:Object.values(plan.parts).reduce((a,b)=>a+b,0)}
 }
 const groups={...categories,Ready:Object.values(categories).flat()}
 const $q=s=>root.querySelector(s)
 function pack(animal){
  plans.points=seals(S)>=2?'Flint arrows × 4':'Flint arrows × 3'
  if(section==='Build'&&animal===false&&projects[S.campPlan?.id])choice=survey(S.campPlan.id).next||choice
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
  const rows=cells.filter(k=>S.bag[k]).map(k=>{
   const n=S.bag[k]
   return '<div class="pocket '+(n?'':'empty')+'" title="'+names[k]+'" data-item="'+k+'">'+icon(k)+(n?'<b>'+n+'</b><small>'+names[k]+'</small>':'')+'</div>'
  }).join('')
  const emptyTip=practice?'Your flight gear is fitted. Practice flights leave your survival pack untouched.':'Collect driftwood, stone and fibre for your first axe. Hold E and lift.'
  const meters=[['Health',p.hp],['Water',S.water],['Food',S.food],['Stamina',p.stamina]]
  const craftView=view==='kit'
  root.innerHTML=`<div id="book" class="fieldRoll"><article class="${craftView?'atBench':'atStore'}">
   <div class="braid"></div>
   <header class="packHead">${crest}<strong>Field pack</strong><span>Day ${day()}<br>${clock()}</span>
   ${rank?'<button id="toSkills">Skills · Lv '+rank.level+(rank.points?' &nbsp; +'+rank.points:'')+'</button>':''}
   ${mount?'<button id="saddlebag">'+(view==='animal'?'Craft':'Companion <kbd>I</kbd>')+'</button>':''}
   ${home?'<button id="stash">Stash</button>':''}<button id="trailBook">Journal</button><button id="return">Close &nbsp; <kbd>B</kbd></button></header>
   <div class="tray">
    <section id="carried"><div class="heading">Supplies <span style="color:${load>limit?'#f29972':'inherit'}">${assisted?'Shared':'Load'} &nbsp; ${load.toFixed(1)} / ${limit} kg</span></div>
     <div class="burden" style="--load:${Math.min(100,load/limit*100)}%"></div>
     <div id="goods">${rows||'<p class="emptyPack">'+emptyTip+'</p>'}</div>
     <div class="heading">Condition<button id="dropMenu">${view==='drop'?'Craft':'Drop items'}</button></div>
     <div id="condition">${meters.map(([l,n],i)=>'<div><svg viewBox="0 0 24 24"><path d="'+badges[i]+'"/></svg><span>'+l+'</span><b>'+Math.ceil(n)+'</b><i style="--v:'+Math.min(100,n)+'%"></i></div>').join('')}</div>
     <div class="heading waist">Belt<button id="eat" ${S.bag.fruit||S.bag.roast?'':'disabled'}>Eat <kbd>H</kbd></button></div>
     <div id="swapbar">${['hands','axe','spear','pick','bow'].map((k,i)=>i&&!S[k]?'':'<button data-arm="'+k+'" title="'+(plans[k]||'Free hands')+'" class="'+(S.tool===k&&!S.lit?'on':'')+'">'+(i?i+icon(k):'0 Unarmed')+'</button>').join('')}</div>
     <div class="loadout"><span>${S.tool==='hands'?'Empty hands':plans[S.tool]} &nbsp; / &nbsp; ${S.scute?'Scale coat':S.vest?'Hide jerkin':S.weave?'Woven vest':'Unarmoured'}</span></div>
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
   board.innerHTML='<div class="heading">Field journal</div><div class="trailBook"><h3>The first shore</h3><p>Crouch with C to read tracks and wind. Stay downwind. Sleep arrows take a moment to work. Hold G, raise food gently, then walk away. Half-fed animals remember for three island hours. After Three Hearths, follow The Long Walk on the map.</p><h3>Building a camp</h3><p>Choose Build, then pin a plan at your feet. It counts pieces within 12 metres. Place each piece yourself. Q changes the row of building parts. Scroll to adjust distance. Hold Shift to repeat a piece and K to salvage it. Keep the centre of a corral gate clear.</p><p>Crouch near footprints to read the species and direction of travel. Rain washes tracks away. Approach down low from behind to keep out of sight. Raw meat can give you away.</p><p>Hold either mouse button and swing a fist. To wield driftwood or a stone, press G, hold a mouse button over it and lift. Swing with the same button. Press G to let go, or E to pack it. Hold E and drag upward to lift driftwood, stones and palm fibre. Lower and let go to drop. Bind an axe, hold left, raise it and chop down. Cut the fallen trunk into thirds. Gather fronds at the crown.</p><p>Eat orange fruit with H. Follow the ground inland to fresh water. Drink with E or fill a cup with 5. Slot 5 drinks away from the stream. Your shelter catches rain. Use L there to drink.</p><p>Hold left to draw your bow and release to shoot. R switches arrows. Cut a carcass with the axe for hide or the pick for more meat. Hungry predators can smell raw meat. Crouch with C and avoid chopping nearby. A raised head means a grazer has noticed you. Give lowered horns room. Flint is in the cave upriver. Purple dusk pods grow by the stream.</p><h3>Build a camp</h3><p>Raise a timber frame from Camp. Aim at its side to snap a second frame onto it. Fit a palm roof for rainwater, sleep and storage. Add woven walls and a doorway in any order. R cycles the open edges. A broken frame brings its roof and attached panels down with it.</p><h3>Beyond the beach</h3><p>Equip a pick for the upriver seam. Beyond Split Ridge to the east, the spires of Black Teeth shelter rich flint. Gather three shards per strike. Lash a flint edge to improve your butchery. In Camp recipes, knap fresh points to pierce armour. Your quiver uses these first.</p><p>Smoke hide at the campfire in Camp recipes. Collect leather after 20 seconds even while meat roasts on the spit. Build a pack frame for longer hauls or a bridle for the biggest mounts. A nearby trained duckbill or sauropod shares 22 kg of your load.</p><h3>Wildlife · '+S.seen.length+' / 30</h3><p>'+S.seen.map(n=>stock.find(b=>b.type===n)?.ref||n).join(' · ')+'</p><p>Face a grazer with fruit. Hold G, raise your hand and wait until it feeds. Walk away to lead it. Sedate hunters before offering roast. G toggles follow, Y releases, J mounts or dismounts. Hunters and sauropods need a saddle and a heavy bridle. Use T or left click to work while riding. A new bond leaves your last partner waiting. Face it and use G to recall it.</p><h3>Controls</h3>'+legend+'<p>Move the mouse to aim a spear. Hold left and swing or press Left Alt to extend. Scroll to adjust reach. Hold right to look around.</p><p>0 empty hands · 1 axe · 2 spear · 3 pick · 4 bow. Place with E, rotate with R, cancel with X.</p><button id="restart">Erase this save</button></div>'
   if(S.ecology===15)board.querySelector('.trailBook').insertAdjacentHTML('beforeend','<h3>From shore to ridge</h3><p>Hunt the small feathered Caudipteryx for meat. Roast it over a fire. A sleeping Deinonychus takes one portion and a plain saddle. For a Tyrannosaurus, carry three portions and a heavy bridle. Gather flint with an Ankylosaurus and smoke hide at the fire to make one.</p><p>A Triceratops can fell trees and strip sleeping pods from brush. Offer two fruit to a guard animal or four to a Brachiosaurus. Keep holding the offering and raise the next portion after each mouthful.</p>')
   const flightHint=touch()?'Tap Wings in midair and steer with the stick. Tap Chute above a clearing.':'Press Space again in midair. Bank with A or D, dive with W and flare with S. Open the parachute with P above a clearing.'
   board.querySelector('.trailBook').insertAdjacentHTML('afterbegin','<h3>The Great Divide</h3><p>Follow the ridge east from Crown Bluff to Kite’s Rest. Scout the two stone gates from the summit. '+travelUse('spyglass')+'</p><p>Open Travel in the pack. Binoculars unlock at level 7, a reusable parachute at 9 and a wingsuit at 10. Stitch the parachute first. Smoke hides at a fire for leather.</p><p>Launch from Kite’s Rest with '+(touch()?'Wings':'Space')+'. Elsewhere, jump clear of a high ledge. '+flightHint+'</p>')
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
   $('trailBook').textContent='Crafting'
   if(practice)$('restart').remove()
   else $('restart').onclick=restart
   return
  }
  board.insertAdjacentHTML('beforeend','<nav id="plans">'+Object.keys(groups).map(n=>'<button data-section="'+n+'" class="'+(n===section?'on':'')+'" '+(n==='Ready'&&!available.length?'disabled':'')+'>'+n+(n==='Ready'?' '+available.length:'')+'</button>').join('')+'</nav><div id="patterns"></div><div id="mat"></div>')
  for(const btn of $('plans').children)btn.onclick=()=>{
   section=btn.dataset.section
   const active=section==='Build'&&projects[S.campPlan?.id]&&survey(S.campPlan.id).next
   choice=active||groups[section].find(ready)||groups[section][0]
   scroll=0;pack()
  }
  if(section==='Travel'){
   const note=document.createElement('aside')
   note.id='divideNote'
   note.innerHTML='<h3>The Great Divide</h3><p>Climb past Crown Bluff to Kite’s Rest. Fly through the High Window and Horn Gate on your way home.</p>'+
    (S.wingsuit?'<p>'+(touch()?'Steer with the stick. Tap Chute well above the trees.':'A / D bank · W dive · S flare<br>Press P well above the trees.')+'</p>':'<p>Smoke hides at a campfire for leather. Stitch a parachute before fitting the wingsuit.</p>')+
    (rank?'<small>Travel recipes unlock as you level up.</small>':'')
   $('patterns').after(note)
  }
  const pinned=section==='Build'&&projects[S.campPlan?.id]&&survey(S.campPlan.id)
  if(section==='Build'){
   const strip=document.createElement('div')
   strip.id='sites'
   strip.innerHTML=Object.entries(projects).map(([id,q])=>'<button data-site="'+id+'" aria-pressed="'+(id===S.campPlan?.id)+'">'+buildImage(id)+'<span>'+(id===S.campPlan?.id?'◆ ':'')+q.title+'</span></button>').join('')
   board.insertBefore(strip,$('patterns'))
   for(const b of strip.children)b.onclick=()=>inspectSite(b.dataset.site)
  }
  if(section==='Ready'&&!available.includes(choice))choice=available[0]
  if(!groups[section].includes(choice))choice=groups[section].find(ready)||groups[section][0]
  for(const [name,keys] of Object.entries(categories))for(const k of keys){
   const btn=document.createElement('button')
   btn.dataset.plan=k;btn.hidden=section==='Ready'?!ready(k):name!==section
   btn.className=(can(k)&&!S[k]?'available ':'')+(S[k]?'made':'')
   const gate=lock(S,k)
   btn.title=plans[k];btn.setAttribute('aria-label',plans[k])
   btn.innerHTML=icon(k)+'<span>'+plans[k]+'</span>'+(S[k]?'<b>✓</b>':gate?'<b>Lv '+gate.level+'</b>':can(k)?'<b>Ready</b>':'')
   if(pinned&&k in pinned.remaining){
    btn.classList.add('inPlan')
    const n=pinned.remaining[k]
    btn.querySelector('b')?.remove()
    btn.insertAdjacentHTML('beforeend','<b>'+(n?'× '+n:'✓')+'</b>')
   }
   btn.onclick=()=>{choice=k;scroll=$('patterns').scrollTop;inspect(k)}

   $('patterns').append(btn)
  }
  function inspectSite(id){
   const plan=projects[id],{used,total,bill,next}=survey(id)
   const active=S.campPlan?.id===id
   for(const b of $('patterns').children)b.classList.remove('selected')
   for(const b of $('sites').children)b.classList.toggle('viewing',b.dataset.site===id)
   for(const c of root.querySelectorAll('[data-item]')){
    c.onpointerdown=c.onkeydown=c.onclick=null
    c.classList.remove('needed');c.removeAttribute('tabindex');delete c.dataset.piece
   }
   const mats=Object.entries(bill).filter(([,n])=>n)
   $('mat').innerHTML='<div class="patternTag">'+(active?'Pinned':'Within 12 m')+' · '+used+' / '+total+' pieces</div><div class="focusArt">'+buildImage(id)+'</div><div class="make"><h3>'+plan.title+'</h3><div class="purpose">'+plan.text+'</div><div class="sockets">'+mats.map(([k,n])=>'<div class="socket enough">'+icon(k)+'<span>'+names[k]+'</span><b>× '+n+'</b></div>').join('')+'</div><div id="tie">'+(next?'Remaining materials':'All pieces present')+' &nbsp; <button id="pinSite">'+(active?'Unpin plan':'Pin plan here')+'</button></div></div>'
   $('pinSite').onclick=()=>{
    S.campPlan=active?null:{id,x:p.pos.x,z:p.pos.z}
    if(!active){tracked=null;choice=next||Object.keys(plan.parts)[0]}
    save();pack()
   }
  }
  function inspect(k){
   for(const b of root.querySelectorAll('[data-site]'))b.classList.remove('viewing')
   for(const btn of $('patterns').children)btn.classList.toggle('selected',btn.dataset.plan===k)
   const ready=can(k)&&!S[k],entries=Object.entries(costs[k]),done=new Set()
   const isTracked=()=>tracked===k
   const missing=entries.filter(([id,n])=>n>S.bag[id]).map(([id,n])=>(n-S.bag[id])+' '+names[id].toLowerCase())
   const tip=S[k]?travelPlans[k]?'Fitted · Ready to use':S.tool===k?'Equipped':'Crafted':ready?'Tap each material or drag it from your pack.':requires(k)||('Need '+missing.join(' · '))
   const fitted=S[k]&&travelPlans[k]
   const purpose=travelUse(k)||(k!=='rig'?role[k]:S.rig?'Fitted to Pteranodon. Carry at most 2 wood to fly.':S.fed?'This saddle fits your Pteranodon as soon as you craft it.':'Pteranodon saddle. Lift a roast to its beak to earn its trust.')
   $('mat').innerHTML='<div class="focusArt">'+icon(k)+'</div><div class="make"><h3>'+plans[k]+'</h3><div class="purpose">'+purpose+'</div><div class="sockets">'+entries.map(([id,n])=>'<div class="socket '+(fitted||S.bag[id]>=n?'enough':'')+'" data-fit="'+id+'">'+icon(id)+'<span>'+names[id]+'</span><b>'+(fitted?'× '+n:S.bag[id]+' / '+n)+'</b></div>').join('')+'</div><div id="tie">'+tip+'</div></div>'
   const detail=$('mat')
   const keeper=document.createElement('button')
   keeper.id='trackPlan'
   const updatePin=()=>{
    keeper.setAttribute('aria-pressed',String(isTracked()))
    keeper.title=isTracked()?'Remove from the trail':'Show missing supplies on the trail'
    keeper.textContent=isTracked()?'Untrack':'Track'
    for(const b of $('patterns').children)b.classList.toggle('tracked',b.dataset.plan===tracked)
   }
   keeper.onclick=()=>{tracked=isTracked()?null:k;updatePin()}
   const top=document.createElement('div')
   top.className='patternTag'
   const gated=lock(S,k)
   top.textContent=S[k]?'Owned':freePlan(k)?'Workshop':gated?travelPlans[k]?'Level '+gated.level:'Skill required':ready?'Ready to craft':'Recipe'
   if(!S[k]&&!freePlan(k))top.append(keeper)
   detail.prepend(top)
   updatePin()
   for(const cell of root.querySelectorAll('[data-item]')){
    // A previous choice must not consume ingredients through a stale handler.
    cell.onpointerdown=cell.onkeydown=cell.onclick=null
    cell.removeAttribute('tabindex');cell.classList.remove('needed');delete cell.dataset.piece
    cell.title=names[cell.dataset.item]
   }
   if(gated&&travelPlans[k]){
    $('tie').textContent='Reach level '+gated.level+' to unlock this recipe.'
    return
   }
   if(k==='wingsuit'&&!S.chute&&!S[k]){
    $('tie').innerHTML='<button id="seeChute">Make a parachute first →</button>'
    $('seeChute').onclick=()=>{section='Travel';choice='chute';pack()}
    return
   }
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
    cell.classList.toggle('needed',!!slot&&ready)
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
     cell.onpointerdown=null;cell.classList.remove('needed');slot.classList.add('set');slot.setAttribute('aria-disabled','true');done.add(id)
     $('tie').textContent=done.size+' of '+entries.length+' fitted'
     if(done.size===entries.length){if(tracked===k)tracked=null;craft(k)}
    }
    fit(cell,slot,connect)
    cell.tabIndex=slot.tabIndex=0
    cell.onkeydown=slot.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();connect()}}
    slot.onclick=connect;slot.classList.add('usable')
    slot.setAttribute('role','button')
    slot.setAttribute('aria-label','Fit '+names[id])
   }
  }
  inspect(choice)
  const list=$('patterns')
  list.scrollTop=scroll
  const selected=list.querySelector('.selected')
  if(selected&&list.clientHeight){
   const b=selected.getBoundingClientRect(),r=list.getBoundingClientRect()
   if(b.top<r.top||b.bottom>r.bottom)list.scrollTop+=b.top-r.top
  }
 }
 function end(){
  if(practice){
   root.innerHTML='<div id="dawn"><div id="mark">'+crest+'<h2>Flight ended</h2><button id="land">Return to Kite’s Rest ➝</button></div></div>'
   $('land').onclick=()=>location.reload()
   return
  }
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
