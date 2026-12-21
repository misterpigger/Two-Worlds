// Rules have no UI or clock dependencies. Only completed actions grant XP.
export const branches=[
 ['Hunting',
  ['archery','Bowcraft',2,'bow arrow','Bentwood bow and arrows. C reveals wind and tracks. Approach from downwind.'],
  ['knapping','Flint working',4,'edge points','Flint edge and three sharp points per batch (four with Black flint).'],
  ['brace','Set spear',6,'','Hold Left Alt to brace a flint spear against a charging animal for up to 45% more force.','dress'],
  ['quarry','Deep draw',9,'','Fully drawn flint arrows hit large game 35% harder through exposed hide.','dress']],
 ['Campcraft',
  ['timber','Joinery',2,'foundation wattle doorway palmroof gate hurdle','Frames, walls, doors, rain roofs and gated corrals.'],
  ['hidework','Hide working',3,'vest cure porter still drying','Hide jerkin, smoking rack, straps, water collector and drying rack.'],
  ['palisade','Strongholds',5,'stockade loophole scute','Stockade, firing slit and scale coat.'],
  ['quarter','Provisioning',8,'','Process an extra unit per regional batch. Dress game with an axe for two more hides.','batch']],
 ['Animal handling',
  ['herbs','Dusk sap',2,'resin dart','Fire a sleep arrow with a bow. Aim for the flank and give the gum time to work.'],
  ['tack','Saddlery',4,'saddle','Fit a saddle to a trained mount. Raise food with G, hold still, then lead it at a walk.'],
  ['bridles','Heavy tack',6,'bridle rig','Heavy bridle and flight harness. Feeding a Pteranodon one roast counts as training.','bond'],
  ['caravan','Caravan',9,'deck awning','Sauropod platform and awning. Full-draw darts deliver 30% more sedative to large animals.','bond']]
]
export const skills=branches.flatMap(([path,...rows])=>rows.map(([id,name,level,list,detail,proof],i)=>({id,name,path,level,detail,proof,prev:rows[i-1]?.[0],recipes:list?list.split(' '):[]})))
export const gates=Object.fromEntries(skills.flatMap(s=>s.recipes.map(k=>[k,s])))
// Travel patterns unlock by level alone. Keep the 12 skill points for
// the three existing branches, including on saves already at the cap.
export const travelPlans={
 spyglass:{name:'Binoculars',level:7},
 chute:{name:'Parachute',level:9},
 wingsuit:{name:'Wingsuit',level:10}
}
const byId=Object.fromEntries(skills.map(s=>[s.id,s]))
const proofText={dress:'Dress a carcass with a pick or axe',batch:'Process a batch at a regional camp',bond:'Train an animal'}
const thresholds=[0,24,60,108,166,232,306,388,478,578,688,808,938]
export function progress(S){
 const {xp,known}=S.lore
 const level=thresholds.filter(v=>xp>=v).length
 return {level,xp,next:thresholds[level],floor:thresholds[level-1],points:Math.max(0,level-1-known.length)}
}
export const learned=(S,id)=>!!S.lore?.known.includes(id)
export function startLore(S,enabled,legacy=false){
 if(!enabled)return
 // Older saves recorded the successful feeding but missed its bond.
 // Restore the qualification without awarding XP on load.
 if(S.lore){
  if(S.fed)S.lore.proof.bond=true
  return
 }
 const l=S.lore={xp:0,known:[],first:{},proof:{},counts:{}}
 if(!legacy)return
 const prior=new Set(S.built.map(r=>r[0]))
 for(const k in gates)if(S[k]||S.cast?.[k]||S.bag[k]||S.built.some(b=>b[5]?.[k])||S.pouches?.some(p=>p.contents[k]))prior.add(k)
 if(S.bag.leather)prior.add('cure')
 if(S.fed||S.friend!=null||Object.keys(S.parked||{}).length)l.proof.bond=true
 if(S.bag.hide||S.bag.meat||S.kills?.length)l.proof.dress=true
 if(Object.keys(S.batches||{}).length)l.proof.batch=true
 for(const k of prior)for(let s=gates[k];s;s=byId[s.prev]){
  if(!l.known.includes(s.id))l.known.push(s.id)
  l.xp=Math.max(l.xp,thresholds[s.level-1])
 }
 l.xp=Math.max(l.xp,thresholds[l.known.length])
}
export function lock(S,k){
 const plan=travelPlans[k]
 if(plan)return S.lore&&S.lore.xp<thresholds[plan.level-1]?plan:null
 const s=gates[k]
 return S.lore&&s&&!learned(S,s.id)?s:null
}
export function needs(S,s){
 if(learned(S,s.id))return 'Learned'
 if(s.prev&&!learned(S,s.prev))return 'Learn '+byId[s.prev].name
 const p=progress(S)
 if(p.level<s.level)return 'Reach level '+s.level
 if(s.proof&&!S.lore.proof[s.proof])return proofText[s.proof]
 return p.points?'':'Earn a point by leveling up'
}
export function learn(S,id){
 const s=byId[id]
 if(!S.lore||!s||needs(S,s))return false
 S.lore.known.push(id)
 return true
}
const awards={hunt:[12,0,0],fell:[16,4,5],gather:[8,2,32],craft:[14,3,12],build:[18,0,0],dress:[36,15,10],bond:[44,0,0],sight:[7,0,0],region:[32,0,0],cook:[16,6,8],batch:[38,8,8],trip:[38,0,0],dawn:[24,0,0],mine:[15,4,10]}
export function award(S,event,subject){
 const l=S.lore
 if(!l||!awards[event])return 0
 if(proofText[event])l.proof[event]=true
 if(l.xp>=thresholds.at(-1)){advanceJourney(S,event,subject);return 0}
 const key=event+'/'+subject,day=Math.floor((S.age-6)/24)
 if(l.day!==day){l.day=day;l.counts={}}
 const [first,again,cap]=awards[event]
 let n=first
 if(l.first[key]){
  if(!again||(l.counts[event]||0)>=cap)return 0
  l.counts[event]=(l.counts[event]||0)+1;n=again
 }
 l.first[key]=true
 const old=progress(S).level
 n=Math.min(n,thresholds.at(-1)-l.xp)
 l.xp+=n
 l.last=event;l.gain=n
 if(progress(S).level>old)l.advanced=true
 return n
}
export const heavyTarget=a=>a.big||a.guard||a.scale>=1.3
export function drawPower(S,a,hit,draw,sleep){
 if(draw<.9||!heavyTarget(a)||hit.zone==='armour')return 1
 return sleep?(learned(S,'caravan')?1.3:1):(learned(S,'quarry')?1.35:1)
}
export function setForce(S,braced,incoming){
 return braced&&S.edge&&learned(S,'brace')?1+.45*Math.min(1,Math.max(0,incoming/5)):1
}

// Field dressing, not proximity to an AI kill, earns a mark. Hunts may
// finish out of order. A single carcass pays only its own tier.
export const hunts=[
 ['First hide','Dress a Caudipteryx or Gallimimus near shore.', ['Caudipteryx','Gallimimus'],1],
 ['River hunter','Dress a Deinonychus or Dilophosaurus.', ['Deinonychus','Dilophosaurus'],2],
 ['Thick hide','Dress a Triceratops, Stegosaurus or Ankylosaurus.', ['Triceratops','Stegosaurus','Ankylosaurus'],3],
 ['Great jaws','Dress a Baryonyx or Carnotaurus in the eastern reaches.', ['Baryonyx','Carnotaurus'],4],
 ['Crown of teeth','Dress the Tyrannosaurus above Black Teeth.', ['Tyrannosaurus'],5]
]
export function dress(S,ref){
 award(S,'dress',ref)
 if(!S.lore)return 0
 const row=hunts.find(h=>h[2].includes(ref))
 if(!row)return 0
 const marks=S.lore.marks??={}
 if(marks[row[0]])return 0
 marks[row[0]]=ref
 const bonus=row[3]
 S.bag.hide+=bonus
 award(S,'hunt',row[0])
 return bonus
}

// Only actions completed after the cap count. Each leg requires a new
// event, even when a single animal earns both a mark and dressing XP.
const journeys=[
 ['Night hunter','Pack capacity +3 kg',
  ['gather','seed','Gather dusk pods by fresh water'],
  ['craft','resin','Brew dream gum with fruit and two pods'],
  ['craft','dart','Bind the gum to three arrows']],
 ['Black flint','One extra flint arrow per craft',
  ['mine',null,'Strike flint from a dark seam'],
  ['craft','points','Make flint arrows'],
  ['dress',['Baryonyx','Carnotaurus','Tyrannosaurus','Deinonychus','Dilophosaurus'],'Dress a predator or collect smoked leather']],
 ['Three hearths','One extra item per workshop batch',
  ['batch','fen','Process pods and fruit at Reedwater'],
  ['batch','plain','Smoke hides at Ochre Downs'],
  ['batch','ridge','Fletch arrows at Cinder Shelf']]
]
export const seals=S=>S.lore?.finished||0
// Older saves only recorded the ordered step. Preserve earned hearths.
export function hearths(S){
 if(!S.lore||seals(S)%3!==2)return []
 return S.lore.hearths||['fen','plain','ridge'].slice(0,S.lore.leg||0)
}
export function expedition(S){
 if(!S.lore||S.lore.xp<thresholds.at(-1))return
 const done=seals(S),index=done%journeys.length,step=S.lore.leg||0
 const [name,perk,...legs]=journeys[index]
 const remaining=index===2?legs.filter(([,id])=>!hearths(S).includes(id)):legs
 const [event,subject,hint]=index===2?remaining[0]:legs[step]
 return {name,step,event,subject,hint,done,reward:done<3?perk:'Next workshop batch doubles its base yield'}
}
function advanceJourney(S,event,subject){
 const j=expedition(S)
 if(j.event==='batch'){
  const seen=hearths(S)
  if(event!=='batch'||!['fen','plain','ridge'].includes(subject)||seen.includes(subject))return
  S.lore.hearths=[...seen,subject]
 }else{
  const smoked=j.event==='dress'&&event==='cook'&&subject==='hide'
  const matches=Array.isArray(j.subject)?j.subject.includes(subject):j.subject===null||j.subject===subject
  if(!smoked&&(event!==j.event||!matches))return
 }
 S.lore.leg=(j.step+1)%3
 if(!S.lore.leg){
  delete S.lore.hearths
  S.lore.finished=j.done+1
  if(j.done>=3)S.lore.bonus=(S.lore.bonus||0)+1
 }
}
