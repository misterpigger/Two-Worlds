// Save time in island hours. Jobs are measured in real seconds.
export const HOUR=60,ROAST=10/HOUR,CURE=20/HOUR
export function alignClock(state){
 const old=state.hourSeconds||23
 if(old===HOUR)return
 for(const fire of state.built)if(fire[0]==='fire'){
  for(const slot of [7,8])if(fire[slot]>state.age)fire[slot]=state.age+(fire[slot]-state.age)*old/HOUR
 }
 state.hourSeconds=HOUR
}
