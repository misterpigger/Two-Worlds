// Fixed step in SI units. The suit can exchange altitude for speed or
// flare by spending it. Nothing here steers to the arches or adds thrust.
const {sin,cos,hypot,min,max,atan2,exp}=Math
const clamp=(v,l,h)=>max(l,min(h,v))
const lag=(a,b,k,dt)=>a+(b-a)*(1-exp(-k*dt))
export function sail(){
 const a={mode:'ground',yaw:0,pitch:0,speed:0,bank:0,forward:0,rise:0,distance:0,time:0,flare:0,opening:0,steer:0,trim:0}
 function deploy(mode,yaw,along,vy){
  if(a.mode==='ground'){
   a.time=a.distance=a.bank=a.steer=a.trim=a.flare=0
   a.yaw=yaw
   a.forward=max(0,along);a.rise=vy;a.pitch=atan2(vy,max(5,a.forward))
   a.speed=hypot(a.rise,a.forward)
  }
  a.mode=mode;a.opening=0
 }
 function move(dx,dy){
  a.steer=clamp(a.steer-dx*.006,-1,1)
  a.trim=clamp(a.trim+dy*.004,-1,1)
 }
 function advance(keys,h){
  a.time+=h
  const sail=a.mode==='chute',dive=a.mode==='free'
  a.opening=min(1,a.opening+h*(sail?1.38:2.9))
  const turn=clamp(a.steer+(+!!keys.KeyA)-(+!!keys.KeyD),-1,1)
  const tuck=clamp(a.trim+(+!!keys.KeyW)-(+!!keys.KeyS),-1,1)
  a.steer*=exp(-h*2.7);a.trim*=exp(-h*1.95)
  a.bank=lag(a.bank,turn*(sail?.39:dive?.51:1.04),sail?3.4:5,h)
  a.flare=lag(a.flare,max(0,-tuck),4,h)
  const roll=Math.tan(a.bank)
  if(sail){
   const load=a.opening*a.opening
   a.forward=lag(a.forward,5.5+tuck*2.8,2.4*load,h)
   a.rise=lag(a.rise-9.81*h*(1-load),-3.85-.92*tuck-1.6*roll*roll,3.8*load,h)
   a.yaw+=roll*2.34*load*h
  }else if(dive){
   a.forward=lag(a.forward,0,.098,h)
   a.rise=max(-54,a.rise-9.81*h)
   a.yaw+=h*roll*.16
  }else{
   // Rotate the velocity towards the trim angle with lift. Low
   // dynamic pressure limits pull-out rate, especially after takeoff.
   let gamma=atan2(a.rise,a.forward)
   const speed=hypot(a.forward,a.rise),q=clamp((speed-4)/16,0,1)
   const goal=-.284-max(0,tuck)*.72+a.flare*.64-(1-q)*.67-.095*roll*roll-.48*a.flare*(1-q)
   const response=(goal-gamma)*1.95
   const lift=clamp(9.81*cos(gamma)+response*speed,0,min(26,speed*speed*.061+1.6))*a.opening
   const drag=.00212*speed*speed*(1-.46*max(0,tuck)+.38*a.flare)+.0059*lift*lift+2.6*a.flare*(1-q)
   const dv=min(speed,drag*h)
   gamma+=lift*cos(a.bank)*h/max(1,speed)
   a.yaw+=sin(a.bank)*lift*h/max(7,a.forward)
   a.forward=max(0,(speed-dv)*cos(gamma))
   a.rise=(speed-dv)*sin(gamma)-9.81*h
  }
  a.speed=hypot(a.forward,a.rise)
  a.pitch=lag(a.pitch,sail?0:clamp(atan2(a.rise,max(1,a.forward)),-1.27,.44),6,h)
  a.distance+=a.forward*h
  return {x:a.forward*sin(a.yaw)*h,z:a.forward*cos(a.yaw)*h,y:a.rise*h}
 }
 return {a,deploy,move,advance,stop(){a.mode='ground';a.speed=a.bank=a.flare=0}}
}
