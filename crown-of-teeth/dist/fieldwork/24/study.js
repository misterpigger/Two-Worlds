import {studies} from '../../studies.js'
const el=id=>document.getElementById(id)
const shelf=el('topics'),screen=el('screen'),edits=el('edits')
shelf.innerHTML=studies.map(([id,name])=>'<a href="#'+id+'">'+name+'</a>').join('')
function rate(id){el('rate').href='../../index.html?test=shore&ecology=15&run=workshop#compare-'+id}
function options(pairs,select,init){
 edits.replaceChildren()
 const buttons=pairs.map(([value,name])=>{
  const b=document.createElement('button')
  b.textContent=name
  b.onclick=()=>{
   for(const a of buttons)a.setAttribute('aria-pressed',String(a===b))
   select(value)
  }
  edits.append(b)
  return b
 })
 buttons[init].click()
}
function show(){
 const [id,name,desc,topic=id]=studies.find(([id])=>'#'+id===location.hash)||studies[0]
 for(const a of shelf.children)a.toggleAttribute('aria-current',a.hash==='#'+id)
 el('subject').textContent=name;el('desc').textContent=desc;rate(topic)
 screen.firstChild?.pause?.();edits.replaceChildren()
 if(id==='grips'||id==='details'){
  screen.innerHTML='<div class="split"><img alt="Previous release"><img alt="Current release"><b>23</b><b>24</b><input aria-label="Reveal previous release" type="range" min="0" max="100" value="44"></div>'
  const slider=screen.querySelector('input'),[old,now]=screen.querySelectorAll('img')
  slider.oninput=()=>slider.parentNode.style.setProperty('--at',slider.value+'%')
  const zoom=id==='details'
  slider.parentNode.classList.toggle('zoom',zoom)
  options(zoom?[['axe3','Split oak'],['pick1','Flint borer'],['spear0','Willow leaf'],['arrow0','Triangular flint'],['bow1','Flatbow']]:[['axe2','Axe'],['pick','Pick'],['spear','Spear'],['bow2','Bow'],['notch','Cut'],['ground','Looking down'],['day','Shore'],['storm','Rain'],['dusk','Dusk']],val=>{
   old.src='23-'+val+'.webp';now.src='24-'+val+'.webp'
   rate(({notch:'chop',ground:'sand',day:'water',dusk:'sky',storm:'sky'})[val]||val.replace(/[0-3]$/,''))
  },0)
 }else if(id==='foley'){
  screen.innerHTML='<audio controls src="foley.mp3"></audio>'
 }else if(id==='wound'){
  screen.innerHTML='<img alt="Torn hide, split fibres, tooth tracks and ragged rim" src="wound.jpg">'
 }else{
  screen.innerHTML='<video controls playsinline loop muted autoplay src="'+id+'.mp4"></video>'
  const v=screen.firstChild
  options([[.25,'¼ speed'],[.5,'½ speed'],[1,'Original clip']],n=>v.playbackRate=n,2)
 }
}
window.addEventListener('hashchange',show);show()
