"""Install the opt-in Spinosaurus study on a copy of the experiment's fauna.js."""
from pathlib import Path
import sys
p=Path(sys.argv[1])
s=p.read_text()
if 'from \'./spino.js\'' in s:sys.exit(0)
s="import {marsh} from './spino.js'\n"+s
def rep(old,new):
 global s
 assert s.count(old)==1,(old,s.count(old))
 s=s.replace(old,new)
rep("const para=mark==='pipe',rex=mark==='jaw'","const sail=mark==='sail',para=mark==='pipe',rex=mark==='jaw'")
for part,label in [('body','mantle'),('jaw','jaw'),('skull','skull')]:
 q="sculpt(type+' "+label+"')"
 rep(q,"(sail?marsh.part('"+part+"'):"+q+")")
rep('const face=group(body,0,eye[1],eye[2]),jaw=group(face)', '''if(sail)eye.splice(0,3,.123,1.968,2.77)
 const face=group(body,0,eye[1],eye[2]),jaw=group(face)''')
rep('const k=para?1.075','const k=sail?1:para?1.075')
rep('jaw.scale.z=muzzle.scale.z=k*snout','jaw.scale.z=muzzle.scale.z=sail?1:k*snout')
rep('const eyes=details(muzzle,skin,def)','const eyes=sail?marsh.details(muzzle,jaw,coat):details(muzzle,skin,def)')
rep('if(rex)hip.set','if(sail)hip.set(sg*(front?.244:.235),front?1.146:1.18,front?1.397:-.04)\n  if(rex)hip.set')
rep('if(grace)theropod(rig)','if(sail)marsh.fit(rig,coat,ground);else if(grace)theropod(rig)')
rep('const mouth=para?', 'const mouth=sail?v(0,-.116,.855):para?')
rep('baseNeck=big?1.12','baseNeck=sail?1.68:big?1.12')
rep('const bendNeck=rex?', 'const bendNeck=sail?marsh.cervical(original,face):rex?')
rep('physique(a,{shell,muzzle,jaw,spines,eyes})','physique(a,{shell,muzzle,jaw,spines,eyes})\n if(sail){a.heart.set(0,1.133,1.096);a.stride=.898}')
rep('a.detail=d=>{', 'a.detail=d=>{\n  if(sail)return')
rep('if(rex)rig.web?.(jaw.rotation.x)','if(rex)rig.web?.(jaw.rotation.x)\n  if(sail)rig.pose(a,dt,t)')
rep('if(rex)rig.web(a.jaw.rotation.x)','if(rex)rig.web(a.jaw.rotation.x)\n   if(sail)rig.pose(a,dt,t)')
rep('+(para||rex?(lagTip-tip)', '+(para||rex||sail?(lagTip-tip)')
p.write_text(s)
