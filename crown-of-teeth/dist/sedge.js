// Ribbon fan cutouts carry only the fine grasses. The larger fronds
// remain individual 3D geometry. Preserve the original shore seed.
import * as T from 'three'
export function sedge(rand){
 const c=document.createElement('canvas')
 c.width=512;c.height=256
 const g=c.getContext('2d')
 for(let i=0;i<142;i++){
  const base=256+(rand()-.5)*295,lean=(base-256)*.5+(rand()-.5)*128
  const x=base+lean,h=(96+140*rand())*(1-.37*Math.abs(lean)/145)
  const y=264-h,arch=rand()*h*.35,w=1.84+3.92*rand()
  const hue=53+rand()*22,b=29+19*rand()
  const pigment=g.createLinearGradient(0,264,0,y)
  pigment.addColorStop(0,'#1d2911')
  pigment.addColorStop(.58,'hsl('+hue+',51%,'+b*.73+'%)')
  pigment.addColorStop(1,'hsl('+(hue-8)+',54%,'+(b+12)+'%)')
  g.fillStyle=pigment
  g.beginPath();g.moveTo(base,264)
  g.quadraticCurveTo(base+.24*lean,y-arch,x,y+arch)
  g.quadraticCurveTo(base+w+.23*lean,y-arch+w*.84,base+w,264)
  g.fill()
  // Fold on the lit face of each blade. A few tillers bear a nodding
  // panicle with alternating flat spikelets above the leaf tips.
  if(i%3===0){
   g.strokeStyle='rgba(236,225,129,.29)';g.lineWidth=.92
   g.beginPath();g.moveTo(base+1,254);g.quadraticCurveTo(base+.24*lean+1,y-arch,x,y+arch);g.stroke()
  }
 }
 for(const [x,h,d] of [[145,32,-32],[254,14,48],[289,57,79]]){
  g.strokeStyle='#b59154';g.lineWidth=1.46
  g.beginPath();g.moveTo(x,264);g.quadraticCurveTo(x+d*.52,h-15,x+d,h+11);g.stroke()
  for(let i=0;i<9;i++){
   const t=i*.036,side=i%2?-1:1
   const tx=x+d*(1-t),ty=264*t*t+2*(h-15)*t*(1-t)+(h+11)*(1-t)**2
   g.fillStyle=i%2?'#e1ba76':'#b18c52'
   g.beginPath();g.ellipse(tx+side*2,ty+1,2.4,5+i*.35,-side*.61,0,Math.PI*2);g.fill()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const geo=new T.BufferGeometry(),xyz=[],uv=[],tri=[],norm=[]
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3,s=Math.sin(a),z=Math.cos(a)
  for(const t of [-.5,0,.5])for(const h of [0,1]){
   const w=.094+.17*h-t*t*.46,k=xyz.length/3
   xyz.push(t*z+w*s,h*.401,t*s-w*z)
   uv.push(t+.5,h);norm.push(.23*s,.973,-.23*z)
   if(t>-.5&&h)tri.push(k-3,k-1,k,k-3,k,k-2)
  }
 }
 for(const [key,p,n] of [['position',xyz,3],['uv',uv,2],['normal',norm,3]])geo.setAttribute(key,new T.Float32BufferAttribute(p,n))
 geo.setIndex(tri)
 return {map,geo}
}

// Additional combs are generated only on demand. They use independent
// noise, preserving the original field positions in existing worlds.
export function grassAtlas(style){
 let seed=8583023+style*731
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const c=document.createElement('canvas')
 c.width=640;c.height=320
 const g=c.getContext('2d'),oat=style===1,spear=style===2
 const count=oat?67:spear?78:253
 for(let i=0;i<count;i++){
  const t=rand(),base=90+440*t
  const spread=(t-.5)*(spear?105:140)
  const lean=(oat?91:spear?5:0)+spread+(rand()-.5)*(spear?141:77)
  const tip=base+lean,h=(spear?131:oat?142:134)+rand()*(oat?110:175)
  const y=320-h,roll=(spear?.09:.26)*rand()*h
  const width=(spear?6:oat?2.1:3.2)+rand()*(spear?8:4)
  const light=29+12*rand()+12*(1-2*Math.abs(t-.5))
  const hue=(spear?92:oat?44:73)+rand()*13
  const grad=g.createLinearGradient(0,320,0,y)
  grad.addColorStop(0,'#1d2616')
  grad.addColorStop(.52,'hsl('+hue+',41%,'+(light*.66)+'%)')
  grad.addColorStop(1,'hsl('+(hue-14)+',53%,'+(light+19)+'%)')
  g.fillStyle=grad
  g.beginPath();g.moveTo(base,322)
  g.quadraticCurveTo(base+lean*.28,y-roll,tip,y+roll)
  g.quadraticCurveTo(base+width+lean*.31,y-roll+width*.91,base+width,322);g.fill()
  if(oat&&i%3===0){
   g.save();g.translate(tip,y+roll);g.rotate(.26+rand()*.5)
   g.strokeStyle='#b9a556';g.lineWidth=1.6
   g.beginPath();g.moveTo(0,4);g.lineTo(0,-54);g.stroke()
   for(let j=0;j<8;j++){
    const sign=j%2?1:-1
    g.fillStyle=j%3?'#d8b262':'#ffe6a0'
    g.beginPath();g.ellipse(3*sign,-j*6-7,1.93,8.52,.38*sign,0,Math.PI*2);g.fill()
   }
   g.restore()
  }
  if(spear){
   g.strokeStyle='#e7ecca6b';g.lineWidth=1.4
   g.beginPath();g.moveTo(base+width*.5,322);g.quadraticCurveTo(base+lean*.31+width*.38,y-roll+width*.34,tip,y+roll);g.stroke()
  }
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
