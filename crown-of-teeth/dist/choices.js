// Device preferences are separate from expedition saves.
const saveKey='shore-review-25'
const tools={axe:3,pick:1,spear:0,bow:1,arrow:0,torch:1,flame:1,stone:0}
const defaults={
 tear:3,blood:2,...tools,stick:0,walk:0,run:0,punch:0,throw:0,chop:0,mine:0,harvest:1,
 ambience:1,'sound-hit':0,'sound-air':2,'sound-lift':3,'sound-spark':1,
 'sound-string':3,'sound-wood':0,'sound-ore':3,
 sand:0,water:0,sky:0,rock:0,grass:0,plants:0,palm:0,bark:0,seed:2,
 wrap:0,pouch:1,fence:3,shelter:0,campfire:0,title:2
}
function read(key){
 try{return JSON.parse(globalThis.localStorage?.getItem(key))||null}catch{return null}
}
const saved=read(saveKey)
const v24=saved||read('shore-review-24')
const v23=v24||read('shore-review-23')
const data=v23||read('shore-review-22')||{}
export const picks=data.picks||{}, ratings=data.ratings||{}, notes=data.notes||{}
export const previous=data.previous||{}
// Archive the exact model a note referred to, including a zero score or an
// unscored note. A 22 save can skip the intermediate release entirely.
function retire(id,slots='0123'){
 for(const i of slots){
  const k=id+i
  if(ratings[k]!=null||notes[k]){
   previous[k]={rating:ratings[k]??null,note:notes[k]||'',...(previous[k]?{earlier:previous[k]}:{})}
  }
  delete ratings[k];delete notes[k]
 }
}
if(!v24){
 if(!v23)for(const id of Object.keys(tools)){
  delete picks[id]
  retire(id,id==='stone'?'0':'0123')
 }
 // Respect explicit preferences unless the person reviewed the family and
 // left it parked on a less favoured take. A tied score favours the preset.
 for(const [id,preset] of Object.entries(defaults)){
  if(picks[id]==null)continue
  let best=preset,reviewed=false
  for(let i=0;i<4;i++){
   if(ratings[id+i]!=null||notes[id+i])reviewed=true
   if((ratings[id+i]??-1)>(ratings[id+best]??-1))best=i
  }
  if(reviewed){
   if(best===preset)delete picks[id]
   else picks[id]=best
  }
 }
 for(const id of ['axe','pick','spear','arrow','bow','chop','mine','water','grass','palm','plants'])retire(id)
 for(const id of ['hit','step','air','wood','ore','jaw','rend','lift','string','craft','spark','voice'])retire('sound-'+id)
 for(const id of ['stick','run','throw','punch','campfire','rock','sky','sand'])retire(id,'0')
 retire('seed','2');retire('harvest','1')
}
export const automatic=['wound','reaction','fall']
export function response(key,mode){return picks[key]??mode}
if(!saved){
 for(const k of [...automatic,'tear','blood'])delete picks[k]
 remember()
}
const listeners=new Map()
export function variant(key){return picks[key]??defaults[key]??0}
export function onVariant(key,fn){
 let set=listeners.get(key)
 if(!set)listeners.set(key,set=new Set())
 set.add(fn)
 return ()=>set.delete(fn)
}
export function remember(){
 try{localStorage.setItem(saveKey,JSON.stringify({picks,ratings,notes,previous}));return true}catch{return false}
}
export function choose(key,i){
 if(!Number.isInteger(i)||i<0||i>3)return
 picks[key]=i
 for(const fn of listeners.get(key)||[])fn(i)
 for(const fn of listeners.get('*')||[])fn(key,i)
 return remember()
}
export function inherit(key){
 delete picks[key]
 for(const fn of listeners.get(key)||[])fn(variant(key))
 return remember()
}
