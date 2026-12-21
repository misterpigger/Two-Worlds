// The route is optional. Reaching a location alone, flying over it or
// opening a map never consumes supplies or increments a checkpoint.
import {seals} from './lore.js'
import {reaches} from './frontier.js'

export const walkRoute=6
const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const runner=(a)=>a.tag+'-'+a.def.ref
const ration={leather:1,resin:1,flint:1}
const words={leather:'leather',resin:'dream gum',flint:'flint'}
const complete='The Long Walk · Crown Bluff lit · animal packs +20%'
const parcel=(S,a)=>S.trained?.[runner(a)]?.bag
const lack=bag=>Object.keys(ration).filter(k=>!(bag?.[k]>=ration[k]))
const site=(d,title)=>({title,x:d.x,z:d.z})
const inReach=(p,a)=>gap(p,a.root.position)<(a.big?15:11)&&Math.abs((p.y??0)-(a.root.position.y??0))<(a.big?7:4.7)
const eligible=a=>a?.root?.visible&&a.hp>0&&!a.sleep
const same=(trail,a)=>trail?.animal===runner(a)
const around=(a,p,d,r)=>gap(a.root.position,d)<=r&&gap(p,d)<=r+3&&inReach(p,a)
const hearth=(S,p)=>S.built.filter(b=>b[0]==='fire'&&gap(reaches[2],{x:b[1],z:b[2]})<=13).sort((a,b)=>Math.hypot(p.x-a[1],p.z-a[2])-Math.hypot(p.x-b[1],p.z-b[2]))[0]
export function longWalk(S,p,herd){
 const trail=S.lore?.trail
 if(trail?.lit)return {title:complete,done:true}
 if(seals(S)<3)return {title:'First earn Night hunter, Black flint and Three hearths at level 13'}
 const a=herd[S.friend]
 if(!eligible(a))return {title:'Train a land companion · offer food with G and lead it away'}
 if(!inReach(p.pos,a))return site(a.root.position,'Return to your '+a.def.ref)
 const missing=lack(parcel(S,a))
 if(missing.length)return {title:'I · Load your '+a.def.ref+' with '+missing.map(k=>'1 '+words[k]).join(', ')}
 if(!same(trail,a))return site(reaches[0],(trail?.leg?'New carrier · restart':'Begin')+' at Cycad Hollow')
 if(trail.leg<2)return site(reaches[1],'Escort your '+a.def.ref+' through Split Fang Pass')
 const b=hearth(S,p.pos)
 if(!b)return site(reaches[2],gap(p.pos,reaches[2])<12?'Build a fire within 13 m of Crown Bluff':'Carry the load to Crown Bluff')
 const at=(title)=>({title,x:b[1],z:b[2]})
 if(!around(a,p.pos,reaches[2],16))return at('Bring your '+a.def.ref+' to the bluff fire')
 if(Math.hypot(p.pos.x-b[1],p.pos.z-b[2])>2.3)return at('Approach the signal fire on foot')
 if(!S.torch)return {title:'Bind a torch · 1 wood and 2 palm fibre'}
 return {title:S.lit&&S.tool==='hands'?'Hold left · lower flame onto fire to spend pack supplies':'Dismount and light your torch · 7'}
}

// Kept independent of the renderer so a later server can validate the
// crossing. Inputs are the current actor, the observed flame and the hearth.
export function stepWalk(S,p,a,tip,dt,state){
 if(S.run!==walkRoute||seals(S)<3||!a||a.id!==S.friend||S.lore.trail?.lit||!eligible(a)||p.hp<=0||p.ragdoll||!inReach(p.pos,a)||lack(parcel(S,a)).length){
  state.heat=0;state.held=0;return
 }
 const l=S.lore,trail=l.trail,leg=same(trail,a)?trail.leg:0
 const d=reaches[leg],id=runner(a)
 if(leg<2){
  if(!around(a,p.pos,d,leg?10:12)||state.animal!==id){state.held=0;state.animal=id;return}
  state.held=(state.held||0)+dt
  if(state.held<.38)return
  state.held=0
  l.trail={animal:id,leg:leg+1}
  return leg?'Pass crossed · Signal at Crown Bluff with fire and torch':'Cycad Hollow · The pack is ready for Split Fang Pass'
 }
 if(!tip||!S.lit||!around(a,p.pos,d,16)){state.heat=0;return}
 const b=hearth(S,p.pos)
 const at=b&&Math.hypot(b[1]-p.pos.x,b[2]-p.pos.z)<2.3&&Math.hypot(b[1]-tip.x,b[2]-tip.z)<.86
 // Require the real torch head in the hearth column, low enough to touch
 // the tinder. A high torch held idle behind the survivor won't light it.
 const close=at&&tip.y>=tip.floor-.05&&tip.y<=tip.floor+1.49
 state.heat=close?(state.heat||0)+dt:0
 if(state.heat<.085)return
 const bag=parcel(S,a)
 for(const k in ration)bag[k]-=ration[k]
 l.trail={animal:id,leg:3,lit:true,fire:[b[1],b[2]],age:S.age}
 S.finished=(S.finished||0)|(1<<walkRoute)
 return complete
}
