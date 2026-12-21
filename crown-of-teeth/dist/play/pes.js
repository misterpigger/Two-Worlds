import * as T from 'three'

// Cross sections through heel pad, digits and keratin, in body metres.
// Keep one indexed surface per foot for the existing injury and LOD solvers.
export function footShape(def,front,sg,toe,dark){
 const {mark,family}=def
 const big=family==='sauropod',bill=family==='duckbill'

 const manus=front&&bill
 const w=toe*(manus?.89:1)
 const height=big?.237:manus?.144:.169
 const pos=[],ix=[],uv=[],rgb=[]
 const base=new T.Color(dark).lerp(new T.Color(0x70604a),.39)
 const nail=new T.Color(0x392d21),wear=new T.Color(0x917455)
 // Each ring is given as a centre, width and depth. Cross sections lie
 // horizontally for the heel, vertically for the digits. Rows on the
 // same toe have a shared seam so their normals join at the back.
 function loft(rows,n,heel=false,keratin=false){
  const first=pos.length/3
  for(let i=0;i<rows.length;i++){
   const [x,y,z,rx,ry,shade]=rows[i],u=i/(rows.length-1)
   const ink=keratin?nail.clone().lerp(wear,.59*u*u):base
   for(let j=0;j<n;j++){
    const angle=Math.PI*2*j/n,c=Math.cos(angle),s=Math.sin(angle)
    const X=x+rx*c,Y=heel?y:y+s*ry,Z=heel?z-ry*s:z
    const light=shade*(.91+.058*Math.cos(angle*5+i)+.046*Math.sin(angle*7+i*.26))*(.63+.37*Math.min(1,Math.max(0,Y/.043)))
    pos.push(X,Math.max(.001,Y),Z)
    uv.push((X+.47*Z)*2.1,(Y-.33*Z)*2.1)
    rgb.push(ink.r*light,ink.g*light,ink.b*light)
    if(i){
     const a=first+(i-1)*n+j,b=first+(i-1)*n+(j+1)%n
     ix.push(a,b,b+n,a,b+n,a+n)
    }
   }
  }
  const last=pos.length/3-n
  for(let j=1;j<n-1;j++)ix.push(first,first+j+1,first+j,last,last+j,last+j+1)
 }
 const heel=big?1.04:.94
 loft([[.003,.72,.08,heel*.83,.61],[.014,.96,.04,heel,.79],[.05,1,.08,heel*1.12,1.04],[.073,.97,.07,heel*1.04,1.21],[height*.61,.86,.021,heel*.86,.95],[height*.72,.74,-.034,heel*.77,.83],[height*.84,.71,-.049,heel*.73,1.16],[height,.59,-.083,heel*.63,.83]].map(([y,r,d,r2,t])=>[0,y,d*w,r*w,r2*w,t]),16,true)
 const zScale=big?1.15:manus?1.34:bill?1.63:1.35
 const digits=big?5:front&&!bill?5:family==='horned'||family==='armoured'?4:3
 for(let j=0;j<digits;j++){
  const t=(2*j-digits+1)/(digits-1),outside=Math.abs(t)
  const spread=manus?.07:big?.1:.22
  const length=w*zScale*(1-outside*(big?.36:.19))
  const pad=w*(digits===5?.235:digits===4?.279:.354)*(1-.14*outside)
  const h=big?.064:manus?.038:.052
  const row=(u,r,y,tone)=>[sg*w*t*((digits>3?.682:.527)+u*spread),h*y,length*u,pad*r,h*r*.91,tone]
  loft([row(.17,1.01,1.16,.83),row(.39,1.19,1.13,1.26),row(.55,1.01,1.03,.96),row(.61,.91,.92,.72),row(.7,1.0,1.02,1.22),row(.82,.93,.96,1.08),row(.86,.87,.91,.83),row(.93,.89,.89,1.16),row(1,.65,.76,.68)],9)
  if(big&&(front||j>2))continue
  if(digits>=4&&j>=3)continue
  loft([row(.82,.86,.76,.98),row(.99,.88,.72,1.21),row(1.108,.73,.57,.98),row(1.18,.48,.39,1.12)],9,false,true)
 }
 if(mark==='thumb'&&front)loft([[0,.1,.041,.045,.053,.87],[-sg*.051,.142,.08,.046,.048,1.12],[-sg*.111,.204,.128,.029,.03,1],[-sg*.141,.242,.151,.009,.012,.91],[-sg*.154,.262,.158,.001,.002,.96]],10,false,true)
 const g=new T.BufferGeometry()
 for(const [name,arr,k] of [['position',pos,3],['uv',uv,2],['color',rgb,3]])g.setAttribute(name,new T.Float32BufferAttribute(arr,k))
 g.setIndex(ix)
 g.computeVertexNormals()
 return g
}
