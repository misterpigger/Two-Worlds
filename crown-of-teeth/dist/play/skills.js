import {seals,branches,expedition,hearths,skills,learn,learned,progress,needs,hunts,travelPlans} from './lore.js'

export function tree(root,S,save,back,selected){
 const p=progress(S)
 const current=skills.find(s=>s.id===selected)||skills.find(s=>!needs(S,s))||skills.find(s=>!learned(S,s.id))||skills[0]
 const journey=expedition(S)
 const trek=seals(S)>=3
 const finish=S.lore.trail
 const travel=finish?.lit?'Signal lit at Crown Bluff · animal packs +20%':finish?.leg===2?'Reach Crown Bluff and sweep a lit torch over a fire':finish?.leg===1?'Escort your carrier through Split Fang Pass':'Load a tame with 1 leather, 1 dream gum and 1 flint. Start at Cycad Hollow.'
 const circuit=journey?.event==='batch'?['fen','plain','ridge'].map((id,i)=>(hearths(S).includes(id)?'✓ ':'○ ')+['Reedwater','Ochre Downs','Cinder Shelf'][i]).join(' · '):''
 const xp=p.next?p.xp+' / '+p.next+' XP':'Expeditions · '+journey.done
 const fraction=p.next?(p.xp-p.floor)/(p.next-p.floor):1
 const nodes=branches.map(([path])=>'<section><h3>'+path+'</h3>'+skills.filter(s=>s.path===path).map(s=>{
  const known=learned(S,s.id),ready=!needs(S,s)
  return '<button data-skill="'+s.id+'" aria-pressed="'+(s===current)+'" class="'+(known?'known':ready?'possible':'')+'"><i>'+(known?'✓':s.level)+'</i>'+s.name+'</button>'
 }).join('')+'</section>').join('')
 const reason=needs(S,current)
 root.innerHTML=`<div id="book"><article id="paths">
  <header><strong>Skills</strong><div>Level ${p.level} &nbsp; · &nbsp; ${xp}<div class="ink"><i style="width:${fraction*100}%"></i></div></div>
  <b>${p.points} point${p.points===1?'':'s'}</b><button id="toPack">← Field pack</button></header>
  ${trek?`<p class="outing"><strong>The Long Walk${finish?.lit?' ✓':' · M to track'}</strong> &nbsp; ${travel}</p>`:''}
  ${journey&&S.run!==6?`<p class="outing"><strong>${journey.name} · ${journey.step+1}/3</strong> &nbsp; ${circuit||journey.hint}<br>${circuit?'Process one batch in each region, any order · M for routes<br>':''}Reward · ${journey.reward}${S.lore.bonus?' · Double batches saved '+S.lore.bonus:''}</p>`:''}
  <div class="tracks">${nodes}</div>
  <div class="skillDetail"><div><h3>${current.name} &nbsp; · &nbsp; Level ${current.level}</h3>${current.detail}</div>
  <button id="learn" ${reason?'disabled':''}>${reason||'Learn · 1 point'}</button></div>
  <p><strong>Travel recipes</strong> &nbsp; ${Object.entries(travelPlans).map(([k,q])=>q.name+' '+(S[k]?'✓':p.level>=q.level?'unlocked':'at level '+q.level)).join(' · ')}</p>
  <details id="huntMarks"><summary>Hunt marks · ${Object.keys(S.lore.marks||{}).length} / 5  ·  ${hunts.find(h=>!S.lore.marks?.[h[0]])?.[1]||"All hunts completed"}</summary>
  ${hunts.map(([name,hint,,n])=>`<div><b>${name}</b><span>${S.lore.marks?.[name]?"✓ "+S.lore.marks[name]:hint}</span><em>+${n} hide</em></div>`).join("")}</details>
  ${journey?'':'<p>Earn XP by gathering, crafting, building camps, discovering wildlife and dressing game. First discoveries earn more. Skills survive death.</p>'}
 </article></div>`
 root.querySelector('#toPack').onclick=back
 for(const btn of root.querySelectorAll('[data-skill]'))btn.onclick=()=>tree(root,S,save,back,btn.dataset.skill)
 root.querySelector('#learn').onclick=()=>{
  if(!learn(S,current.id))return
  save();tree(root,S,save,back,current.id)
 }
}
