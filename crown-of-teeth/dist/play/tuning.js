// Only controls backed by the active WebGL renderer belong here.
const fields=[
 ['Camera & rendering'],
 ['scale','Render scale',55,150,100],['view','Field of view',-12,20,0,'°'],
 ['exposure','Exposure',55,155,100],['color','Saturation',25,150,100],['contrast','Contrast',80,125,100],
 ['Light & air'],
 ['shadow','Shadow resolution',50,150,100],['sun','Sunlight',20,160,100],['moon','Moonlight',0,200,100],
 ['fill','Sky fill',25,165,100],['bounce','Fire bounce',0,175,100],
 ['indirect','Environment reflections',0,190,100],['contact','Contact shadows',0,100,100],
 ['fog','Distance haze',25,180,100],['wind','Foliage wind',0,200,100],['rain','Rain visibility',0,190,100],
 ['Coast & materials'],
 ['waves','Wave height',0,180,100],['foam','Foam',0,175,100],['reflection','Sea reflections',0,150,100],
 ['stone','Rock relief',0,175,100],['skin','Skin relief',0,150,100],
 ['Mix'],['heavy','Heavy footsteps',0,140,100],['rumble','Ground vibration',0,150,globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:70],['sounds','Effects',0,100,100],['body','Body warnings',0,100,100],['amb','Ambience',0,100,100]
]
const key='shore-tuning-25'
let stored={}
try{stored=JSON.parse(globalThis.localStorage?.getItem(key))||{}}catch{}
export const cfg={auto:stored.auto!==false}
for(const [id,,min,max,base] of fields)if(base!=null){
 const x=stored[id]
 cfg[id]=Number.isFinite(x)&&x>=min&&x<=max?x:base
}
function save(){try{localStorage.setItem(key,JSON.stringify(cfg))}catch{}}
export function settings(tray){
 const el=tray.querySelector('#display25')
 const draw=()=>{
  el.innerHTML='<summary>Graphics &amp; sound</summary><div class="tune">'+
  fields.map(([id,label,min,max,base,unit='%'])=>label?
   '<label>'+label+'<output>'+cfg[id]+unit+'</output><input type="range" min="'+min+'" max="'+max+'" value="'+cfg[id]+'" data-unit="'+unit+'" data-opt="'+id+'"></label>':
   '<h4>'+id+'</h4>'+(id==='Camera & rendering'?'<label><input id="auto25" type="checkbox" '+(cfg.auto?'checked':'')+'> Adapt resolution up to scale</label>':'')).join('')+
   '<button type="button">Restore slider defaults</button></div>'
  el.querySelector('button').onclick=()=>{
   for(const [id,,,,base] of fields)if(base!=null)cfg[id]=base
   cfg.auto=true;save();draw()
  }
 }
 draw()
 el.oninput=e=>{
  const a=e.target
  if(a.id==='auto25')cfg.auto=a.checked
  else if(a.dataset.opt){
   cfg[a.dataset.opt]=a.valueAsNumber
   a.parentNode.querySelector('output').textContent=a.value+a.dataset.unit
  }
  save()
 }
}
