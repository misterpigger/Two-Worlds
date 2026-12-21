"""Blender background authoring of the sea arch. The aperture is open geometry."""
import bpy,math,random,struct
from math import sin,cos,pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(920)
out=[]
def stack(x,y,r,z,shear,n):
 verts=[];faces=[]
 phi=rng.uniform(-.45,.45)
 corners=[(2*pi*j/n+phi,rng.uniform(.91,1.1)) for j in range(n)]
 for k,(height,w) in enumerate([(-.32,1.5),(.27,1.08),(.44,.93),(.51,.89),(.53,.98),(.8,.87),(.985,.73),(1,.68)]):
  for j,(a,b) in enumerate(corners):
   # Tide undercut, joints on the column flanks, and a common inclined cap.
   d=r*w*b*rng.uniform(.92,1.08)
   u=x+d*cos(a)+height*shear
   v=y+d*sin(a)
   h=height*z-.171*u+.046*v+rng.uniform(-.011,.011)
   verts.append((u,v,h))
   if k:
    l=(k-1)*n
    faces.append((l+j,l+(j+1)%n,l+n+(j+1)%n,l+n+j))
 faces.append(tuple(reversed(range(n))))
 faces.append(tuple(range(len(verts)-n,len(verts))))
 mesh=bpy.data.meshes.new('Eroded basalt')
 mesh.from_pydata(verts,[],faces);mesh.update()
 ob=bpy.data.objects.new('Jointed basalt',mesh);bpy.context.scene.collection.objects.link(ob)
 out.append(ob)
stack(-.09,.025,.71,.936,.026,17)
stack(-.45,-.04,.205,1.123,.013,8)
for j in range(18):
 a=j*2*pi/18
 stack(.62*cos(a),.48*sin(a),rng.uniform(.155,.302),rng.uniform(.55,1.06),-.064,7)
for j in range(13):
 side=(-1)**j
 stack(side*rng.uniform(.72,1.31),rng.uniform(-.38,.36),rng.uniform(.19,.32),rng.uniform(.26,.64),-.06,7)
# Cut a tide arch with battered edges through the west face.
verts=[];faces=[];n=13
for i in range(5):
 for j in range(n):
  a=j*pi*2/n
  verts.append((.138+.078*sin(a)+.328*cos(a)*rng.uniform(.87,1.17),i*.75-1.5,.249+.424*sin(a)*rng.uniform(.935,1.04)))
  if i:
   l=(i-1)*n;faces.append((l+j,l+j+n,l+n+(j+1)%n,l+(j+1)%n))
faces.append(tuple(range(n)));faces.append(tuple(reversed(range(len(verts)-n,len(verts)))))
mesh=bpy.data.meshes.new('Wave erosion')
mesh.from_pydata(verts,[],faces);mesh.update()
cut=bpy.data.objects.new('Wave erosion',mesh);bpy.context.scene.collection.objects.link(cut)
for o in out:
 if any(abs(v.co.x)<.695 for v in o.data.vertices):
  m=o.modifiers.new('Surf','BOOLEAN')
  m.operation='DIFFERENCE';m.object=cut;m.solver='EXACT'
cut.hide_render=True
bpy.context.view_layer.update()
points=[];index=[]
for o in out:
 deps=bpy.context.evaluated_depsgraph_get()
 mesh=o.evaluated_get(deps).data
 mesh.calc_loop_triangles()
 index.extend(i+len(points) for face in mesh.loop_triangles for i in face.vertices)
 points.extend((v.co.x,v.co.z,-v.co.y) for v in mesh.vertices)
cut.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/sea-stack.blend').absolute()),compress=True)
print(len(points),len(index)//3)
with open('dist/grove/stack.bin','wb') as f:
 f.write(struct.pack('<I',len(points)))
 for p in points:f.write(struct.pack('<3f',*p))
 f.write(struct.pack('<%dH'%len(index),*index))
