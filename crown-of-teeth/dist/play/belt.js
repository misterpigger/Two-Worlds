import {icon} from './workshop.js'
const tools=['hands','axe','spear','pick','bow']
const labels=['Free hands','Axe','Spear','Pick','Bow']
export function equipment(S,equip){
 let root,x=0,y=0,index=0
 function select(i){
  if(!root)return
  index=i
  root.querySelector('strong').textContent=labels[i]
  for(const [j,o] of [...root.children].slice(1).entries())o.classList.toggle('on',j===i)
 }
 function open(){
  x=y=0
  root=document.createElement('div')
  root.id='beltDial'
  root.innerHTML='<strong></strong>'+tools.map((k,i)=>'<div class="'+(i&&!S[k]?'absent':'')+'">'+(i?icon(k):'0')+'</div>').join('')
  document.getElementById('shore').appendChild(root)
  select(tools.indexOf(S.tool))
 }
 function move(dx,dy){
  x+=dx;y+=dy
  const d=Math.hypot(x,y)
  if(d>89){x*=89/d;y*=89/d}
  select(d<17?0:Math.abs(x)>Math.abs(y)?(x>0?2:4):y<0?1:3)
 }
 function close(use=false){
  if(!root)return
  root.remove();root=null
  if(use)equip(tools[index])
 }
 return {get active(){return !!root},open,move,close}
}

// Same relative motion as the tool wheel, even while the cursor is locked.
// Return to centre to cancel. A short press still opens the pack.
export function orders(read,notify,pack){
 const choices=['Come','Guard','Aggressive','Wait','Passive','Cargo']
 const hints=['Follow me','Defend nearby','Hunt nearby','Stay here','Avoid fights','Open packs']
 const marks=['M5 18L12 11 19 18M5 11L12 4 19 11','M12 2L21 6Q21 17 12 22Q3 17 3 6Z','M4 20L20 4M4 4L20 20M3 15L9 21M15 21L21 15','M8 4V20M16 4V20','M4 20L16 8M7 17Q1 4 21 3Q20 21 7 17Z','M5 8Q5 3 12 3T19 8L21 20H3ZM5 9H19M10 9V13H14V9']
 let root,timer,x,y,index,held=false
 function show(){
  if(!held||root)return
  root=document.createElement('div')
  root.id='commands'
  const state=read()
  root.innerHTML='<strong></strong>'+choices.map((name,i)=>{
   const a=Math.PI*i/3
   return '<div style="left:'+(50+35*Math.sin(a))+'%;top:'+(50-35*Math.cos(a))+'%" class="'+(name===state?.pack.stance?'stance':'')+'"><svg viewBox="0 0 24 24"><path d="'+marks[i]+'"/></svg>'+name+'</div>'
  }).join('')
  document.getElementById('shore').append(root);select()
 }
 function select(){
  index=Math.hypot(x,y)<18?-1:(Math.round(Math.atan2(x,-y)*3/Math.PI)+6)%6
  root.firstChild.textContent=index<0?read()?.name||'Cancel':hints[index]
  choices.forEach((s,i)=>root.children[i+1].classList.toggle('on',index===i))
 }
 return {
  get held(){return held},
  start(){if(held)return;held=true;x=y=0;index=-1;timer=setTimeout(show,170)},
  move(dx,dy){
   x+=dx;y+=dy
   const d=Math.hypot(x,y)
   if(d>93){x*=93/d;y*=93/d}
   if(d>17)show()
   if(root)select()
  },
  end(commit){
   if(!held)return
   clearTimeout(timer);held=false
   const open=!root||index===5
   root?.remove();root=null
   if(!commit)return
   if(open)return pack()
   const a=read()
   if(!a||index<0||a.bird)return
   a.command(choices[index]);notify(a.name+' · '+hints[index])
  }
 }
}
