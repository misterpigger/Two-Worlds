"""An editable axial rig for each family. Sample the same actions in the browser.
Blender Z is vertical, -Y is forward. Foot contacts remain world-space IK.
"""
import bpy, json, math
from mathutils import Vector
from math import pi
# Lateral shift, shoulder elevation, pelvic roll, axial yaw, skull pitch,
# tail yaw and load on the thorax at eight parts of a stride.
keys=[
 [-.86,.15,-.57,-.46,.28,.68,-.36],
 [-1,-.24,-1,-.81,.62,.17,-.64],
 [-.38,-1,-.34,-1,.14,-.46,-1],
 [.29,-.31,.27,-.23,-.78,-1,-.33],
 [.86,.16,.57,.46,.28,-.68,-.36],
 [1,-.25,1,.81,.62,-.17,-.64],
 [.37,-.97,.34,1,.14,.46,-1],
 [-.29,-.3,-.27,.23,-.78,1,-.33]]
# Alternate lift and contact. Heavy quadrupeds have low vertical travel.
profiles={'sauropod':(.052,.035,.017,.026,.024,.036,.02),'duckbill':(.044,.036,.032,.046,.031,.065,.033),'horned':(.049,.027,.028,.028,.027,.043,.028),'hunter':(.031,.05,.046,.065,.032,.096,.056),'runner':(.04,.067,.038,.072,.036,.073,.062),'plated':(.046,.032,.026,.042,.022,.046,.022),'armoured':(.042,.023,.029,.041,.015,.044,.021)}
def rig(name,family,path,eye):
 scene=bpy.context.scene;scene.render.fps=24;scene.frame_start=1;scene.frame_end=32
 shell=bpy.data.objects[name+' mantle']
 col=shell.users_collection[0]
 arm=bpy.data.armatures.new(name+' vertebrae')
 obj=bpy.data.objects.new(name+' • gait',arm);col.objects.link(obj)
 obj.location=shell.location;obj.show_in_front=True;arm.display_type='STICK'
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 bpy.ops.object.mode_set(mode='EDIT')
 def add(label,a,b,parent=None):
  bone=arm.edit_bones.new(label);bone.head=a;bone.tail=b
  if parent:bone.parent=arm.edit_bones[parent]
  return bone
 big=family=='sauropod';hz=1.94 if big else 1.19
 add('Load',(0,0,hz-.3),(0,0,hz))
 add('Spine',(0,0,hz),(0,-(.89 if big else .56),hz),'Load')
 joint=(0,-eye[0],eye[1]);add('Throat',arm.edit_bones['Spine'].tail,joint,'Spine')
 add('Head',joint,Vector(joint)+Vector((0,-.37,-.09)),'Throat')
 add('Tail',(0,0,hz),(0,-path[0][0],path[0][1]),'Load')
 for side in [-1,1]:
  x=side*(.46 if big else .235)
  add('Shoulder'+str(side),(x,-.38,hz+.17),(x,-.61,hz-.22),'Spine')
 # Read the actual elbow, carpal and metapodial rings from the cage.
 # Keep the landmarks even if an artist resculpts the thigh.
 limbs={}
 grain=shell.data.attributes['grain'].data
 for front in [False,True]:
  for side in [-1,1]:
   rings=[[] for _ in range(3)]
   for vert in shell.data.vertices:
    signed=grain[vert.index].vector.z
    if (signed<0)!=front or side*vert.co.x<=0:continue
    for level in range(3):
     if abs(abs(signed)-level-1)<.045:rings[level].append(vert.co)
   if not rings[0]:continue
   knee,heel,foot=[sum(row,Vector())/len(row) for row in rings]
   label=('Fore' if front else 'Hind')+('.L' if side>0 else '.R')
   base=knee.copy();base.z+=(.75 if big else .43)
   base.y+=(-.1 if front else .135)
   add(label,base,knee,'Shoulder'+str(side) if front else 'Load')
   add(label+' shank',knee,heel,label)
   add(label+' ankle',heel,foot,label+' shank')
   limbs[front,side]=label
 bpy.ops.object.mode_set(mode='OBJECT')
 for label in limbs.values():
  for suffix in ['',' shank',' ankle']:shell.vertex_groups.new(name=label+suffix)
 for label in ['Spine','Load','Tail','Head','Throat','Shoulder1','Shoulder-1']:
  shell.vertex_groups.new(name=label)
 for vert in shell.data.vertices:
  progress=-vert.co.y
  a=max(0,min(1,-progress/abs(path[0][0])))
  b=max(0,min(1,progress/eye[0]))
  raw=grain[vert.index].vector.z
  transfer=min(1,abs(raw)*2.1)
  if transfer:
   label=limbs[(raw<0,1 if vert.co.x>0 else -1)]
   for offset,suffix in enumerate(['',' shank',' ankle']):
    amount=max(0,1-abs(max(0,min(2,abs(raw)-.62))-offset))
    if amount:shell.vertex_groups[label+suffix].add([vert.index],amount*transfer,'REPLACE')
  for label,w in [('Load',(1-b)*(1-a)),('Tail',a),('Spine',b*(1-b)),('Throat',b*b*(1-b)),('Head',b*b*b)]:
   if w>0:shell.vertex_groups[label].add([vert.index],w*(1-transfer),'REPLACE')
 for part in ('mantle','skull','jaw'):
  model=bpy.data.objects[name+' '+part]
  if part!='mantle':
   model.vertex_groups.new(name='Head').add(list(range(len(model.data.vertices))),1,'REPLACE')
  mod=model.modifiers.new('Axial motion','ARMATURE');mod.object=obj
 pose=obj.pose.bones
 for bone in pose:bone.rotation_mode='XYZ'
 for j in range(-1,10):
  fr=1+j*4;v=[a*b for a,b in zip(keys[j%8],profiles[family])]
  pose['Load'].location=(v[0],v[6],0)
  pose['Spine'].rotation_euler=(0,v[2],v[3])
  pose['Head'].rotation_euler.x=v[4]
  pose['Tail'].rotation_euler.z=v[5]
  for s in [-1,1]:pose['Shoulder'+str(s)].location.y=s*v[1]
  for (front,side),label in limbs.items():
   phase=(j/8+(.5 if side>0 else 0)+(.27 if front else 0))%1
   cycle=phase*math.tau
   stride=.21 if big else .44 if family in ('runner','hunter') else .31
   # Peak flexion just after toe-off, with a longer deceleration
   # ahead of contact. The sampled action drives the live foot solver.
   offset=.18 if big else .32 if family in ('runner','hunter') else .245
   fold=max(0,math.sin(cycle+offset*math.sin(cycle)))**1.34
   angle=(1 if front else -1)*stride*fold
   pose[label].rotation_euler.x=stride*math.cos(cycle)-angle*.51
   pose[label+' shank'].rotation_euler.x=angle*(1.39 if big else 1.71)
   pose[label+' ankle'].rotation_euler.x=-angle+.36*stride*math.sin(cycle*2)
  for bone in pose:
   bone.keyframe_insert('location',frame=fr);bone.keyframe_insert('rotation_euler',frame=fr)
 obj.animation_data.action.name=name+' • walk'
 result=[]
 # Read the Bezier channels directly so we need not deform the entire herd to sample one action.
 curves={(c.data_path,c.array_index):c for c in obj.animation_data.action.fcurves}
 for f in range(1,33):
  arr=[]
  for k,field,i in [('Load','location',0),('Shoulder1','location',1),('Spine','rotation_euler',1),('Spine','rotation_euler',2),('Head','rotation_euler',0),('Tail','rotation_euler',2),('Load','location',1)]:
   arr.append(round(curves[(pose[k].path_from_id(field),i)].evaluate(f),6))
  result.append(arr)
 # The browser retimes the authored swing for the live distance to
 # touchdown. Capture the curve for the hind leg before it re-loads.
 foot=pose['Hind.R']
 def channel(bone,frame):
  return curves[(bone.path_from_id('rotation_euler'),0)].evaluate(frame)
 swing=[]
 for n in range(33):
  time=1+n*.5
  lift=max(0,-channel(pose['Hind.R shank'],time))
  swing.append([lift,channel(foot,time),channel(pose['Hind.R ankle'],time)])
 peak=max(c[0] for c in swing)
 for c in swing:
  c[0]=round(c[0]/peak,5)
  c[1]=round(c[1],5);c[2]=round(c[2],5)
 obj.select_set(False)
 return {'body':result,'swing':swing}
