{
const key=(code,down=true)=>dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code})),tap=code=>{key(code);key(code,false)}
const info=()=>({pos:pos.toArray().map(x=>+x.toFixed(2)),yaw:+p.yaw.toFixed(2),age:S.age.toFixed(3),food:S.food|0,water:S.water|0,hp:p.hp|0,bag:Object.values(bag),near:near?.kind,msg,book,dead,valid,place})
function step(n){for(let i=0;i<n&&!book&&!dead;i++){motion(1/60);if(!Number.isFinite(pos.x+p.hp+S.age))throw Error('nan')};return info()}
function turn(a){canvas.dispatchEvent(new MouseEvent('mousemove',{buttons:2,movementX:Math.round((p.yaw-a)/.0027),bubbles:true}))}
function walk(x,z,stop=.09){
 let i=0,closest=999,d=dist(pos,{x,z}),n=0;key('KeyW')
 while(d>stop&&i++<1500&&!book&&!dead){
  const a=yawTo(pos,{x,z});turn(lerpAngle(p.yaw,a,.26));step(1);d=dist(pos,{x,z});if(d+.002<closest){n=0;closest=d}else if(n++>55)break
 }
 key('KeyW',false);step(34);return info()
}
function mouse(name,dx=0,dy=0,button=0){canvas.dispatchEvent(new MouseEvent(name,{button,buttons:button===2?2:1,movementX:dx,movementY:dy,bubbles:true}))}
function take(){
 if(place||!['tool','shaft','pouch','stone','fruit','wood','log','frond','flint','glass','shell','plume'].includes(near?.kind)){tap('KeyE');for(let i=0;i<120&&hands.busy;i++)step(1);return}
 key('KeyE');for(let i=0;i<12;i++){mouse('mousemove',0,-16);step(2)}step(12);key('KeyE',false);step(2);for(let i=0;i<165&&hands.busy;i++)step(1)
}
function hit(){
 if(S.tool==='spear'){key('AltLeft');step(23);key('AltLeft',false);return step(22)}
 mouse('mousedown')
 {for(let i=0;i<6;i++){mouse('mousemove',12,-22);step(2)}step(6);for(let i=0;i<7;i++){mouse('mousemove',-18,32);step(1)}step(15)}
 mouse('mouseup');return step(22)
}
function make(k){tap('KeyB');const el=document.querySelector('[data-plan='+k+']');if(!el||el.disabled)throw Error('cannot craft '+k+JSON.stringify(info()));el.click()
for(let btn of document.querySelectorAll('[data-piece]')){
 const slot=document.querySelector('[data-fit='+btn.dataset.piece+']'),r=slot.getBoundingClientRect()
 btn.setPointerCapture=()=>{}
 for(let type of ['pointerdown','pointermove','pointerup'])btn.dispatchEvent(new PointerEvent(type,{button:0,clientX:r.left+r.width/2,clientY:r.top+r.height/2}))
}
if(book)tap('KeyB');step(3);return info()}
function shot(){render();return renderer.domElement.toDataURL('image/jpeg',.92)}
function trained(id,x,z){
 pos.y=terrain(pos.x,pos.z)
 const a=herd[id];a.root.position.set(x,terrain(x,z),z);bond(a)
}
window.D={render,save,injury,trace,fists,hands,teeth,wings,terrain,tracks,bow,social,trained,take,key,yard,built,camera,scene,mouse,turn,info,tap,hit,walk,step,shot,make,items,S,p,herd,trees,coast,renderer,near:()=>near?.kind}
return
}
