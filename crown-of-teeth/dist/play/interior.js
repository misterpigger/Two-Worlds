import * as T from 'three'
const {cos,sin,abs,min,max,hypot}=Math
function ease(x){
 const t=max(0,min(1,x))
 return t*t*(3-2*t)
}
// Two game trails. The shorter one slips around a fallen skeleton, then
// winds uphill into a shelter of rock. The other crosses exposed ground.
export const shelf=x=>-11.45-1.95*ease((-x-22)/5)+1.61*ease((-x-27)/3.4)+.27*sin(x*.93)
export const ascent=z=>-5.3-12.65*ease((z-8)/12)+.43*sin(z*.73)
export function track(x,z){
 const a=abs(z-shelf(x))+max(0,x+5,-31.2-x)
 const b=abs(x-ascent(z))+max(0,8-z,z-26)
 return min(a,b)
}
// A dry scuff for most of the river margins. Keep the low points of the
// crossings under a few centimetres of water so they still refill vessels.
export function ford(x,z){
 if(abs(z+11.7)>3.4&&abs(z-12)>4.4)return 0
 return .36*ease(1-track(x,z)*.39)
}
export function risk(x,z){
 const upland=-x+1.3*sin(z*.37)+.19*max(0,z-10)
 return ease((upland-7)/19)
}
// Hunger and the cover of darkness tempt hunters out of the uplands.
// Fresh injuries and meat scent still draw them through shallower cover.
export function sightDistance(a,p,night,hidden){
 const range=(night?12.4:5.7)+(night?2:3.1)*risk(p.x,p.z)
 return range*hidden*(a.scale>1.5?1.09:1)
}
export function tintBasin(x,z,c,rock,path){
 const crack=.18*sin(x*2.7+z*2.3)+.21*cos(z*1.65-x*2.78)
 const ash=ease((13-hypot(x+34,z+13))/10+crack*.27)
 c.lerp(rock,ash*.87)
 c.lerp(path,ease(1.34-track(x,z)*.89+crack)*.71)
}
// Remnant basalt pipes. Their fractures break the skyline above the far
// bend. Everything below the spires uses the existing collidable buttresses.
export function quarry({items,terrain,materials,fixed,crag,stain,seam}){
 const column=new T.CylinderGeometry(.63,1,1,6,6,false)
 const p=column.attributes.position
 const uv=column.attributes.uv
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),h=p.getY(i)+.5
  const joint=.9+.07*cos(h*15.3)
  p.setXYZ(i,x*joint-.14*h,h*(1+.08*x-.045*z),z*joint+.12*h)
  uv.setXY(i,uv.getX(i)*1.71,uv.getY(i)*3.69)
 }
 column.computeVertexNormals()
 const basalt=materials.rock.clone()
 basalt.color.setHex(0x8c8580)
 basalt.normalScale.setScalar(1.27)
 for(const [x,z,height,rad] of [[-32.57,-10.2,12.4,1.88],[-32.24,-14.84,8.48,1.42],[-33.13,-16.77,6.15,1.5],[-33.79,-7.5,6,1.3]]){
  stain(x,z,rad*2.44)
  for(let n=0;n<10;n++){
   const yaw=n*2.4+x,k=n?.44+.43*sin(yaw*2)**2:1,dist=n?rad*(.44+.38*cos(n*4)**2):0
   const u=x+cos(yaw)*dist,w=z+sin(yaw)*dist
   const r=rad*(n?.25+.17*cos(n*3.1)**2:.61)
   fixed(column,basalt,u,terrain(u,w)-.68,w,r,height*k,r,yaw)
  }
 }
 // The ore face points into the open gully. The approach is clear of the
 // collision volumes of the four pillars and leaves room to swing a pick.
 const x=-31.36,z=-11.98,h=terrain(x,z)
 items.push({kind:'vein',rich:true,x,z,id:'black-teeth'})
 fixed(crag,basalt,x-.49,h+.25,z+.15,.68,1.08,.83,-.3)
 fixed(crag,basalt,x-1.11,h+.18,z-.05,1.06,2.1,1.24,.2)
 const chalk=basalt.clone()
 chalk.color.setHex(0xd0cec1)
 for(let j=0;j<8;j++){
  const k=j/7
  fixed(crag,chalk,x-.072,h+.43+.5*k,z-.34+.87*k,.18,.12+.04*cos(j),.13,j)
 }
 for(let j=0;j<21;j++){
  const k=j/20,d=.092+.109*sin(j*4)**2
  fixed(crag,seam,x+.14+.091*sin(17*k),h+.28+.5*k+.15*sin(j*3),z-.37+.95*k,d,.13+.14*cos(j*4)**2,d,j)
 }
 for(let j=0;j<36;j++){
  const u=x+1.1+j*.21,w=shelf(u)+.97*sin(j*2.4),r=.026+.055*cos(j*.67)**2
  fixed(crag,seam,u,terrain(u,w)-.014,w,r,.8*r,r*1.6,j,false)
 }
}
