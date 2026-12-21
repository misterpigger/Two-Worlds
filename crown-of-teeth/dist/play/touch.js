// Feed the survival controller the same relative motion and held keys as desktop.
// The left thumb can walk independently through a draw, a lift or a swing.
export function mountTouch({canvas,S,read}){
 const html=document.documentElement
 function start(){
  if(html.classList.contains('shore-touch'))return
  html.classList.add('shore-touch')
  const style=document.createElement('link')
  style.rel='stylesheet';style.href=new URL('./touch.css',import.meta.url)
  document.head.append(style)
  const shore=document.getElementById('shore'),surface=document.createElement('div')
  surface.id='touchDeck'
  surface.innerHTML=`
   <div id="stick"><i></i><span>Move</span></div>
   <div id="touchNav"><button data-bind="KeyV">View</button><button data-bind="KeyM">Map</button><button data-bind="KeyB">Pack</button><button data-bind="more" aria-label="More controls">•••</button></div>
   <div id="touchMore" hidden>
    <button data-bind="KeyP">Compare</button><button data-bind="KeyI">Orders / pack</button><button data-bind="KeyU">Sound</button>
    <button data-bind="Digit7">Torch</button><button data-bind="KeyL">Rainwater</button><button data-bind="KeyF">Kick</button>
    <button data-bind="KeyY">Release tame</button>
   </div>
   <div id="touchActions">
    <button data-bind="KeyN">Glass</button><button data-bind="Chute">Chute</button>
    <button data-bind="KeyK">Hold salvage</button>
    <button data-bind="KeyJ">Ride</button>
    <button data-bind="KeyT">Task</button>
    <button data-bind="KeyG">Offer ↑</button>
    <button data-bind="KeyR">Arrows</button>
    <button data-bind="KeyQ">Swap</button>
    <button data-bind="KeyX">Stow</button>
    <button data-bind="KeyC">Crouch</button>
    <button data-bind="Space">Jump</button>
    <button data-bind="KeyE">Lift ↑</button>
    <button id="touchStrike" data-bind="attack">Swing</button>
   </div>`
  const more=surface.querySelector('#touchMore'),stick=surface.querySelector('#stick')
  const buttons=Object.fromEntries(Array.from(surface.querySelectorAll('button'),b=>[b.dataset.bind,b]))
  const pointers=new Map(),moving=new Set()
  const key=(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:code==='Chute'?'KeyP':code,bubbles:true,cancelable:true}))
  const mouse=(action,x=0,y=0)=>canvas.dispatchEvent(new MouseEvent(action,{button:0,buttons:action==='mouseup'?0:1,bubbles:true,cancelable:true,movementX:x,movementY:y}))
  function motion(code,active){
   if(active===moving.has(code))return
   if(active)moving.add(code);else moving.delete(code)
   key(code,active)
  }
  function steer(dx,dy){
   const radius=stick.clientWidth*.44,d=Math.hypot(dx,dy)
   const f=Math.min(1,radius/(d||1)),q=Math.max(6,d*.38)
   stick.firstElementChild.style.transform='translate('+dx*f+'px,'+dy*f+'px)'
   motion('KeyW',dy < -q);motion('KeyS',dy>q);motion('KeyA',dx < -q);motion('KeyD',dx>q)
   motion('ShiftLeft',d>radius*1.1)
   stick.lastElementChild.textContent=moving.has('ShiftLeft')?'Run':'Move'
  }
  function finish(id){
   const t=pointers.get(id);if(!t)return
   pointers.delete(id)
   if(t.bind==='KeyP'&&!surface.isConnected)return
   if(t.bind==='KeyP'){
    more.hidden=true
    key('KeyP',true);key('KeyP',false)
   }else if(t.gear){
    if(t.dial)key('Dial',false)
    else{key(t.bind,true);key(t.bind,false)}
   }else if(t.bind==='move'){
    steer(0,0);stick.style.left=stick.style.top='';stick.classList.remove('moving')
   }else if(t.bind==='attack')mouse('mouseup')
   else if(t.bind!=='look')key(t.bind,false)
   t.button?.classList.remove('held')
  }
  function clear(){
   for(const id of pointers.keys())finish(id)
   more.hidden=true
  }
  function begin(e){
   if(!surface.isConnected||e.pointerType==='mouse'&&e.target===canvas)return
   const gear=e.target.closest('.gearSlot'),button=e.target.closest('#touchDeck button')
   if(!gear&&!button&&e.target!==canvas)return
   const x=e.clientX,y=e.clientY
   let bind=button?.dataset.bind
   if(gear){
    const code=gear.querySelector('b')?.textContent.trim()
    if(!code||!/^([0-7]|H)$/.test(code))return
    bind=/\d/.test(code)?'Digit'+code:'Key'+code
   }
   if(bind==='attack'&&S.tool==='spear'&&!read().riding&&!read().air)bind='AltLeft'
   if(!bind)bind=x<innerWidth*.41&&y>innerHeight*.32?'move':'look'
   e.preventDefault();e.stopPropagation()
   if(bind==='more'){more.hidden=!more.hidden;return}
   // Do not hide a menu button before the touch has finished. Hiding
   // it during pointerdown can redirect the tap into the look surface.
   if(bind!=='KeyP')more.hidden=true
   if([...pointers.values()].some(t=>t.bind===bind))return
   const t={bind,x,y,ox:x,oy:y,gear:gear&&bind.startsWith('Digit'),button,mx:0,my:0}
   pointers.set(e.pointerId,t)
   e.target.setPointerCapture(e.pointerId)
   button?.classList.add('held')
   if(t.gear||bind==='KeyP')return
   if(bind==='move'){
    stick.style.left=x+'px';stick.style.top=y+'px';stick.classList.add('moving')
   }else if(bind==='attack')mouse('mousedown')
   else if(bind!=='look')key(bind,true)
  }
  function drag(e){
   const t=pointers.get(e.pointerId)
   if(!t)return
   e.preventDefault()
   const x=e.clientX,y=e.clientY
   if(t.gear){
    if(!t.dial&&Math.hypot(x-t.x,y-t.y)<12)return
    if(!t.dial){t.dial=true;key('Dial',true)}
    mouse('mousemove',Math.trunc((x-t.x)*2.5),Math.trunc((y-t.y)*2.5));t.x=x;t.y=y;return
   }
   if(t.bind==='move')return steer(x-t.ox,y-t.oy)
   if(t.bind==='KeyI'){mouse('mousemove',Math.round((x-t.x)*1.6),Math.round((y-t.y)*1.6));t.x=x;t.y=y;return}
   if(!['look','attack','KeyE','KeyG','KeyR','AltLeft'].includes(t.bind))return
   // Preserve sub-pixel deltas for slow corrections over a full draw.
   const pulling=t.bind==='KeyR'||t.bind==='KeyE'||t.bind==='KeyG'||t.bind==='attack'&&S.tool!=='bow'
   const scale=pulling?2.45:Math.min(3.5,Math.max(1.38,1540/innerWidth))*(S.tool==='bow'&&buttons.attack.classList.contains('held')?.48:1)
   t.mx+=(x-t.x)*scale;t.my+=(y-t.y)*scale;t.x=x;t.y=y
   const dx=Math.trunc(t.mx),dy=Math.trunc(t.my)
   t.mx-=dx;t.my-=dy
   if(dx||dy)mouse('mousemove',dx,dy)
  }
  function show(code,visible,text){
   const el=buttons[code]
   if(el.hidden===!!visible)el.hidden=!visible
   if(text&&el.textContent!==text)el.textContent=text
  }
  function sync(){
   if(!surface.isConnected)return
   const {demo,gliding,high,air,riding,place,part,companion,near,carrying,feeding,wing,grazer}=read()
   const foot=!air&&!gliding&&!riding&&!place,armed=S.tool!=='hands'||S.lit
   show('KeyN',foot&&S.spyglass)
   show('Chute',S.chute&&(gliding||high&&foot))
   show('KeyK',foot&&part);show('KeyB',!air&&!riding&&!place)
   show('KeyV',true)
   show('KeyI',!place&&(companion||air||wing&&S.fed));show('KeyU',!riding&&!air);show('KeyM',!place&&!air)
   show('Digit7',foot&&S.torch);show('KeyL',foot&&near?.kind==='shelter')
   show('KeyY',foot&&companion)
   show('KeyF',foot)
   show('KeyQ',place||foot&&(armed||carrying),place?'Parts':carrying||S.tool!=='bow'?'Throw':'Swap')
   show('KeyX',place||foot&&(armed||S.lastTool||carrying),place?'Cancel':carrying?'Pass':armed?'Stow':'Equip')
   const extra=foot&&!armed&&(carrying||["stone","wood"].includes(near?.kind))?(carrying?"Drop":"Grip"):riding&&(riding.big?'Browse':riding.def.family==='horned'?'Strip':riding.def.family==='duckbill'?'Watch':'')
   show('KeyR',place!=='palmroof'&&(!!extra||place||foot&&S.tool==='bow'),['doorway','wattle','loophole','stockade'].includes(place)?'Next edge':extra||place?extra||'Rotate':S.sleepAmmo?'Sleep':'Arrow')
   show('KeyJ',riding||foot&&companion?.seat,riding?'Get off':'Ride')
   show('KeyT',foot&&companion)
   show('KeyG',air||foot&&(wing||grazer||feeding),air?'Land':wing&&S.fed?S.rig?'Mount':'Craft':!wing&&companion&&grazer===companion?S.follow?'Wait':'Follow':'Feed ↑')
   show('KeyE',!air&&!riding,carrying?'Pack':place?'Build':near?.kind==='doorway'?(near.record[9]===0?'Open':'Close'):['shelter','chest','water','fire','drying','still'].includes(near?.kind)?'Use':'Lift ↑')
   show('Space',!riding&&!place,air?'Climb':gliding||high&&S.wingsuit?'Wings':'Jump')
   show('KeyC',!riding,place?'Range':air?'Dive':'Crouch')
   show('attack',!place,air?'Dive strike':riding?.weapon==='crush'?'Bite':riding?.big?'Sweep':riding?'Strike':({bow:'Draw',axe:'Chop',spear:'Thrust',pick:'Strike'})[S.tool]||(carrying?'Strike':S.lit?'Swing':'Punch'))
   if(gliding){
    for(const code of ['KeyB','KeyV','KeyE','KeyC','KeyI','attack'])show(code,false)
   }
   if(demo)show('KeyR',true,'Retry')
   buttons.attack.dataset.bind='attack'
  }
  function translate(el){
   if(el.textContent.startsWith('Tap to punch')){el.dataset.mobile='Slide Grip up to wield · Swipe Punch to strike';return}
   if(el.textContent.startsWith('Hold left and sweep')){el.dataset.mobile='Swipe Strike · Pack or drop';return}
   if(el.textContent.startsWith('Mouse guides head')){el.dataset.mobile='Swipe to aim · Tap Bite or hold and pull';return}
   if(el.textContent.startsWith('Spear ·')){el.dataset.mobile='Slide to aim · Hold Thrust to extend';return}
   let text=el.textContent.replace('Scroll to adjust range · Hold Shift while building to repeat','Range moves the preview closer or farther').replace('Hold K to dismantle','Hold salvage').replace(/\s*\/\s*([NV] VIEW.*|P RATE)/,'')
   text=text.replace('Right click  ','').replace('J  Dismount','Get off')
   if(text.startsWith('Wing '))text=text.split('·')[0]
   if(text.startsWith('W  Ride'))text='Use the stick to ride · Strike to attack'
   text=text.replace('G mounts or lands   /   Space climbs','Mount to fly').replace('Hold left to draw   ·   Release to shoot   ·   R switches arrows','Hold Draw and slide to aim. Release to shoot.')
    .replace(/Hold (left|E) and lift ↑/,'Slide Lift upward').replace(/Hold G and lift/,'Slide Feed up with').replace(/Hold G/,'Hold Feed').replace('with the mouse','').replace('Hold left · lift and cut down','Swipe Chop up then down').replace('G   Mount','Mount').replace(/\b[BEGJQRTVXY] +/g,'').replace(/\b1 +Equip/,'Tap').replace('Left click','Tap')
   el.dataset.mobile=text
  }
  const phrases=new MutationObserver(records=>{for(const r of records)translate(r.target)})
  function adapt(){
   const hud=shore.querySelector('#skydate')
   if(!hud){
    clear()
    const lead=shore.querySelector('#mark h1 + p')
    if(lead)lead.textContent=read().demo?'Tap Wings to launch. Steer with the stick. Tap Chute to land.':'Left thumb to move. Swipe to look.'
    return
   }
   if(!surface.isConnected){
    phrases.disconnect()
    for(const el of shore.querySelectorAll('#act,#skydate,#mission,#updates')){
     phrases.observe(el,{childList:true})
     translate(el)
    }
    shore.appendChild(surface);sync()
   }
  }
  new MutationObserver(adapt).observe(shore,{childList:true})
  adapt()
  setInterval(sync,135)
  window.addEventListener('pointerdown',begin,{capture:true,passive:false})
  window.addEventListener('pointermove',drag,{capture:true,passive:false})
  for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,e=>finish(e.pointerId),true)
  window.addEventListener('blur',clear,true)
  window.addEventListener('orientationchange',clear)
 }
 if(matchMedia('(pointer:coarse)').matches||new URLSearchParams(location.search).has('touch'))start()
 else window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')start()},true)
}
