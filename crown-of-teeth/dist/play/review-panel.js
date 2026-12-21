import {settings} from './tuning.js'
import {isStudy,playStudy} from './studies.js'
import {previewSound} from './foley.js'
import {subjects,workshop,title} from './trials22.js'
import {automatic,previous,picks,ratings,notes,variant,choose,inherit,remember} from './choices.js'

const letters='ABCD'
const current=k=>k.startsWith('hide-')?picks[k]??variant('skin'):variant(k)
export const adjustAim=()=>[.63,.84,1,1.22,1.54][picks.aim??2]||1
const $=s=>document.getElementById(s)
export function reviewPanel({active,unlock,back,show,save,lab,detail}){
 const tray=document.createElement('aside')
 tray.id='field-review'
 tray.hidden=true
 tray.setAttribute('aria-label','In-game comparison')
 document.body.append(tray)
 let item=subjects.find(o=>['#inspect-'+o.id,'#compare-'+o.id].includes(location.hash))||subjects.find(o=>o.id===(lab?'axe':'sand'))
 let timer
 const setTitle=()=>{document.title=title()+' · First Shore';document.getElementById('shore').style.setProperty('--gold',['#f3cc84','#99e1c7','#f7eed6','#ffa580'][variant('pigment')])}
 function close(){
  detail.change(null)
  tray.hidden=true
  back()
  badge()
 }
 function toggle(){
  if(!tray.hidden)return close()
  if(!active())return
  unlock()
  tray.hidden=false
  draw()
 }
 function select(id){
  item=subjects.find(o=>o.id===id)||item
  show(item.id)
  draw()
  tray.scrollTop=0
 }
 const rated=o=>o.options.filter((_,i)=>ratings[o.id+i]!=null).length
 function badge(){
  const button=$('review-tab')
  if(!button)return
  button.textContent=item.title+'  ·  '+(automatic.includes(item.id)&&picks[item.id]==null?'Auto':letters[current(item.id)])+'     [  ]'
  clearTimeout(timer)
  timer=setTimeout(()=>{if(button.isConnected)button.textContent='P   Compare'},3300)
 }
 function pick(i){
  if(!choose(item.id,i)&&!tray.hidden)$('status22').textContent='Storage blocked. Export before leaving.'
  if(item.id==='pigment')setTitle()
  if(item.id.startsWith('sound-'))previewSound(item.id)
  show(item.id)
  if(tray.hidden)badge()
  else refresh()
 }
 function refresh(){
  const i=current(item.id),val=ratings[item.id+i]
  tray.querySelectorAll('[data-take]').forEach((b,k)=>{
   const score=ratings[item.id+k]
   b.setAttribute('aria-pressed',String(i===k))
   b.lastChild.textContent=score==null?'–':score+'/10'
  })
  $('marks22').querySelectorAll('button').forEach((b,k)=>b.setAttribute('aria-pressed',String(k===val)))
  const last=previous[item.id+i]
  $('prior23').hidden=!last
  $('prior23').textContent=last?['Earlier version',last.rating==null?'':last.rating+'/10',last.note].filter(Boolean).join(' · '):''
  $('note22').value=notes[item.id+i]||''
  $('progress22').textContent=subjects.reduce((n,o)=>n+rated(o),0)+' / '+subjects.length*4+' scored'
  $('label22').textContent='Rate '+letters[i]+' · '+item.options[i]
  $('clear22').hidden=val==null
  const auto=automatic.includes(item.id),active=auto&&picks[item.id]==null
  $('inherit22').hidden=!auto&&(!item.id.startsWith('hide-')||picks[item.id]==null)
  $('inherit22').textContent=auto?(active?'Automatic · matched to the hit':'Use automatic responses'):'Use herd default'
  $('inherit22').disabled=active
  if(active){
   tray.querySelectorAll('[data-take]').forEach(b=>b.setAttribute('aria-pressed','false'))
   $('label22').textContent='Select A–D to rate a single version'
  }
  for(const el of tray.querySelectorAll('#marks22 button,#note22,#clear22'))el.disabled=active
  $('topic22').selectedOptions[0].textContent=caption(item)
 }
 const caption=o=>o.title+(rated(o)?'   ·   '+rated(o)+'/4':'')
 function draw(){
  const section=item.section,id=item.id,slot=subjects.indexOf(item)
  const groups=[...new Set(subjects.map(o=>o.section))]
  const icons=['axe','pick','spear','arrow','bow'].includes(item.id)
  if(detail.active)detail.change(icons?item.id:null)
  const here=location.search.slice(1)
  const test=item.test&&'test='+item.test!==here?item.test:''
  const link=(target,text)=>'<a href="./index.html?test='+target+'#compare-'+id+'">'+text+'</a>'
  tray.innerHTML=`
   <header><span id="progress22"></span><button id="flip22" aria-label="Move the panel to the other side">Move</button><button id="leave22">Play &nbsp; P</button></header>
   <details id="display25"></details>
   <div class="selects">
    <select aria-label="Category" id="group22">${groups.map(g=>'<option '+(g===section?'selected':'')+'>'+g+'</option>').join('')}</select>
    <div><button id="prev22" aria-label="Previous subject">‹</button><select id="topic22" aria-label="Subject">${subjects.filter(o=>o.section===section).map(o=>'<option value="'+o.id+'" '+(o===item?'selected':'')+'>'+caption(o)+'</option>').join('')}</select><button id="next22" aria-label="Next subject">›</button></div>
   </div>
   <div class="takes ${icons?'models':''}">${item.options.map((s,i)=>'<button data-take="'+i+'"><b>'+letters[i]+'</b>'+(icons?'<img alt="" src="./tool-icons/'+id+i+'.webp">':'')+'<span>'+s+'</span><small></small></button>').join('')}</div>
   ${icons?'<div class="examine-row"><button id="examine22">Inspect</button><button id="scale22" hidden>Full length</button><small id="spin22" hidden>Drag to rotate</small></div>':''}
   <button id="inherit22">Use herd default</button>
   <div class="score22"><label id="label22" for="note22"></label><button id="clear22">Clear rating</button></div>
   <div id="marks22">${Array.from({length:11},(_,i)=>'<button>'+i+'</button>').join('')}</div>
   <input id="note22" maxlength="400" placeholder="What works or feels off?" autocomplete="off">
   ${isStudy(id)?'<button id="review24">Compare all four '+(id==='wound'?'close up':'in motion')+'</button>':''}
   <p id="prior23" hidden></p>
   <p>${item.description||'Compare all four in the same light. Press P to play, then [ or ] to switch on the move.'}</p>
   <nav>${test?link(test,test===workshop?'Try with full kit':'Open encounter'):''}
   ${here!=='test=shore&ecology=15'?link('shore&ecology=15','Survival'):''}
   <button id="unrated22">Next unrated</button></nav>
   <nav><a href="./fieldwork/33/index.html" target="_blank" rel="noopener">Title designs</a> <a href="./fieldwork/26/index.html" target="_blank" rel="noopener">Camp guide and comparisons</a></nav>
   <details><summary>Controls &amp; ratings</summary>
   <p>P opens or closes this panel. During play use [ and ] to switch versions. 0 frees both hands. Q throws a held object. Z stows or opens the belt. R swaps tools, grips loose items or changes arrow type. B opens the pack. I opens cargo or hold for orders. Shift + P opens the archive.</p>
   <label>Look sensitivity <input id="gain22" type="range" min="0" max="4" value="${picks.aim??2}"></label>
   <p>Choices, scores and notes stay in this browser. Export them to share your feedback.</p>
   <button id="export22">Export ratings</button> <button id="reset22">Reset choices</button>
   </details>
   <small id="status22">${lab?'Workshop · Disposable supplies':'Selections saved on this device'}</small>`
  if(icons){
   const sync=()=>{
    $('examine22').textContent=detail.active?'In game':'Inspect in 3D'
    $('scale22').hidden=$('spin22').hidden=!detail.active
    $('scale22').textContent='Full length'
   }
   $('examine22').onclick=()=>{detail.change(detail.active?null:id);sync()}
   $('scale22').onclick=()=>{$('scale22').textContent=detail.scale()?'Close up':'Full length'}
   sync()
  }
  settings(tray)
  if(isStudy(id))$('review24').onclick=()=>playStudy(id)
  $('leave22').onclick=close
  $('flip22').onclick=()=>tray.classList.toggle('east')
  $('group22').onchange=e=>select(subjects.find(o=>o.section===e.target.value).id)
  $('topic22').onchange=e=>select(e.target.value)
  $('prev22').onclick=()=>select(subjects[(slot-1+subjects.length)%subjects.length].id)
  $('next22').onclick=()=>select(subjects[(slot+1)%subjects.length].id)
  $('unrated22').onclick=()=>{
   for(let j=1;j<=subjects.length*4;j++){
    const n=(slot*4+current(id)+j)%(subjects.length*4),o=subjects[Math.floor(n/4)]
    if(ratings[o.id+n%4]==null){select(o.id);pick(n%4);return}
   }
   $('status22').textContent='All versions rated'
  }
  $('inherit22').onclick=()=>{inherit(id);refresh()}
  $('clear22').onclick=()=>{delete ratings[id+current(id)];remember();refresh()}
  $('export22').onclick=()=>{
   const out=subjects.map(o=>({build:25,subject:o.title,selected:o.options[current(o.id)],versions:o.options.map((name,i)=>({name,previous:previous[o.id+i],rating:ratings[o.id+i]??null,note:notes[o.id+i]||''}))}))
   const url=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:'application/json'}))
   const a=document.createElement('a');a.href=url;a.download='shore-ratings.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
  }
  $('reset22').onclick=()=>{
   for(const o of subjects)if(picks[o.id]!=null)inherit(o.id)
   delete picks.aim;remember();setTitle();show(id);draw()
  }
  $('gain22').oninput=e=>{picks.aim=+e.target.value;remember()}
  $('note22').oninput=e=>{notes[id+current(id)]=e.target.value;remember()}
  tray.querySelectorAll('[data-take]').forEach((b,i)=>b.onclick=()=>pick(i))
  $('marks22').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{ratings[id+current(id)]=i;remember();refresh()})
  for(const a of tray.querySelectorAll('a'))a.onclick=save
  refresh()
 }
 function handle(e){
  if(document.querySelector('dialog[open]'))return true
  const key=e.code,opened=!tray.hidden
  if(e.type==='keydown'){
   if(opened&&e.target?.id==='note22'&&!['Escape','Enter'].includes(key))return true
   if((key==='KeyP'&&!e.shiftKey&&(opened||active()))||opened&&key==='Escape'){
    if(!e.repeat){e.preventDefault();toggle()}
    return true
   }
   if((opened||active())&&['BracketLeft','BracketRight'].includes(key)){
    if(!e.repeat)pick((current(item.id)+(key==='BracketRight'?1:3))%4)
    return true
   }
  }
  return opened
 }
 function attach(){
  const button=document.createElement('button')
  button.id='review-tab';button.textContent='P   Compare';button.onclick=toggle
  $('shore').append(button)
 }
 setTitle()
 return {toggle,handle,attach,get east(){return tray.classList.contains('east')},get topic(){return item.id},get opened(){return !tray.hidden},initial(){
  if(location.hash.startsWith('#compare-')||location.hash.startsWith('#inspect-')||lab&&location.hash!=='#build'){
   toggle()
   show(item.id)
   if(location.hash.startsWith('#inspect-'))$('examine22')?.click()
  }
 }}
}
