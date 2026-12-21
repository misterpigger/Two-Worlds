// The field reel is also available on its own, without loading the game.
export const studies=[
 ['grips','In hand','First-person views of the workshop tools on the shore. Drag the divider to compare releases.','axe'],
 ['details','Knapped tools','Drag across the head to see changes to the edge, lashings and surface. Captured in the game’s inspection view.','axe'],
 ['fall','Collapse','A moving Parasaurolophus loses support. Follow its hips and shoulder to the ground.'],
 ['reaction','Impact response','The same blunt strike lands on a Gallimimus. Watch its first step and how its neck recovers.'],
 ['bite','Rex bite','Compare the free stroke with a grip on a Parasaurolophus. The numbers show health lost at first contact.'],
 ['tear','Tearing','All four tests start with a clamp, backward pull and two head reversals. The number includes the initial bite. Watch when the grip breaks.'],
 ['blood','Blood','The same impact at reduced speed. Compare the direction and spread of the drops.'],
 ['wound','Wounds','Three contacts on the same spot. Look at the outline and how far the tissue opens.'],
 ['foley','Field sounds','Impact, five footstep surfaces, swing, wood, stone, bite, tear, pickup, bowstring, landing, craft, ignition and calls. The samples play without distance filtering.','sound-step']
]
export const isStudy=id=>studies.slice(2,8).some(o=>o[0]===id)
export function playStudy(id){
 const dialog=document.createElement('dialog'),still=id==='wound'
 dialog.id='field-study'
 dialog.style.cssText='max-width:min(96vw,1280px);max-height:96dvh;padding:8px;background:#161912;color:#faf4db;border:1px solid #736247;margin:auto'
 dialog.setAttribute('aria-label','Four-way comparison')
 const url='./fieldwork/24/'+id
 dialog.innerHTML='<header style="display:flex;align-items:center;justify-content:space-between;padding:4px 6px 8px"><strong>'+studies.find(o=>o[0]===id)[1]+'</strong><button style="cursor:pointer;background:#ebd6a5;padding:7px 14px;color:#221c13">Back to ratings</button></header>'+
  (still?'<img alt="Four close views of the same injury" src="'+url+'.jpg">':'<video controls autoplay playsinline muted loop src="'+url+'.mp4"></video>')
 const media=dialog.lastChild
 media.style.cssText='display:block;max-height:78dvh;max-width:92vw;height:auto;width:auto;margin:auto'
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclose=()=>{media.pause?.();dialog.remove()}
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 document.body.append(dialog);dialog.showModal()
}
