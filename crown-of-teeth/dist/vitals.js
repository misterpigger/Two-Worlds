// Separate entry and recovery thresholds keep a regenerating bar from
// repeatedly firing the same cue. Health and stamina are live fighter values.
export function monitor(){
 let hp,beat=0,air=0,dry=0,ache=0,last=-1,levels=[0,0,0,0],hit=0
 function level(i,n,low,urgent,reset){
  return n<=urgent||levels[i]===2&&n<reset?2:n<=low||levels[i]&&n<low+5?1:0
 }
 return function update(now,health,water,food,stamina,sound){
  const old=levels,loss=(hp??health)-health
  hp=health
  levels=[level(0,health,50,24,30),level(1,water,25,8,13),level(2,food,20,5,10),level(3,stamina,34,10,19)]
  const [hurt,thirst,hunger,fatigue]=levels
  const strain=Math.max(0,1-stamina/40),risk=Math.max(0,1-health/50)
  if(loss>1.5){
   hit=now+.44
   if(now>=ache){sound('pain',Math.min(1,.32+loss/25));ache=now+1.4;air=now+.73}
  }
  if(hurt&&now>=beat){
   last=now;beat=now+1.08-risk*.46-strain*.092
   sound('heart',.21+.79*risk)
  }
  if(fatigue||hurt===2){
   if(now>=air){
    const effort=Math.max(strain,hurt===2?.48:0)
    air=now+1.96-.96*effort
    sound('breath',.19+effort*.81)
   }
  }else air=0
  if(thirst&&(!old[1]||thirst>old[1]))dry=now+.42
  if(thirst&&now>=dry&&now>=ache){
   sound('throat',thirst===2?.94:.67)
   dry=now+(thirst===2?13:24)
  }
  const elapsed=now-last
  const pulse=Math.max(0,1-elapsed*4,.62-Math.abs(elapsed-.245)*6)
  return {levels,red:hurt?Math.min(.93,risk*(.58+.31*pulse)+(hurt===2?.16:0)):0,hit:Math.max(0,hit-now)}
 }
}
