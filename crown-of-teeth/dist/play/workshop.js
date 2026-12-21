const sheets=[
 ['wood','stone','frond','fruit','meat','roast','flint','hide','seed','resin','arrow','dart','axe','cup','bow','saddle'],
 ['spear','pick','skin','edge','fire','shelter','fence','bandage','weave','vest','scute','rig','deck','awning','pouch','fossil']
]
export function icon(id){
 const sheet=sheets[0].includes(id)?0:1,i=sheets[sheet].indexOf(id)
 return '<i aria-hidden="true" class="artifact a'+sheet+'" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'
}
export const categories={Tools:['axe','cup','spear','pick','bow','arrow','resin','dart','edge','skin'],Camp:['fire','shelter','fence','bandage'],Armour:['weave','vest','scute'],Animals:['saddle','rig','deck','awning']}
export function fit(btn,slot,completed){
 btn.onpointerdown=e=>{
  if(e.button!==0||btn.disabled)return
  e.preventDefault()
  btn.setPointerCapture(e.pointerId)
  // Keep the real slot inside the scrollable supplies grid for pointer
  // capture. Only its illustration floats over the working area.
  const roll=btn.closest('article'),art=btn.querySelector('.artifact')
  const ghost=art.cloneNode(true),{width,height}=art.getBoundingClientRect()
  ghost.setAttribute('aria-hidden','true')
  Object.assign(ghost.style,{position:'absolute',top:'0',left:'0',zIndex:'9',pointerEvents:'none',width:width+'px',height:height+'px'})
  roll.append(ghost)
  const move=e=>{
   const r=roll.getBoundingClientRect()
   ghost.style.transform='translate('+(e.clientX-r.left-width/2)+'px,'+(e.clientY-r.top-height/2)+'px)'
  }
  move(e)
  const startX=e.clientX,startY=e.clientY
  const over=e=>{const b=slot.getBoundingClientRect();return e.clientX>=b.left-7&&e.clientX<=b.right+7&&e.clientY>=b.top-7&&e.clientY<=b.bottom+7}
  btn.onpointermove=e=>{
   move(e)
   slot.classList.toggle('ready',over(e))
  }
  btn.classList.add('held')
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{
   btn.onpointermove=btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=null
   ghost.remove();btn.classList.remove('held');slot.classList.remove('ready')
   if(e.type==='pointerup'&&(over(e)||Math.hypot(e.clientX-startX,e.clientY-startY)<5))completed()
  }
 }
}
