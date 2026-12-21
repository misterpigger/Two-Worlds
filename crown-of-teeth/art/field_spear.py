"""blender -b --python art/field_spear.py
Build a full-scale split ash stave, chipped chert point and bast binding.
Export Blender's evaluated triangles in grip space with per-corner colour."""
import bpy, math, random, struct
from math import sin,cos,pi,exp
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'dist'/'animals'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(1442)
mat=bpy.data.materials.new('Chert, bark and bast')
mat.use_nodes=True
attr=mat.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='pigment'
mat.node_tree.links.new(attr.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
def build(label,v,f,c,smooth=True):
 m=bpy.data.meshes.new(label);m.from_pydata(v,[],f);m.update()
 tint=m.color_attributes.new(name='pigment',domain='POINT',type='FLOAT_COLOR')
 for i,val in enumerate(c):tint.data[i].color=(*val,1)
 for face in m.polygons:face.use_smooth=smooth
 m.materials.append(mat);o=bpy.data.objects.new(label,m);bpy.context.collection.objects.link(o)
def lathe(name,n,m,sample):
 verts=[];c=[];tri=[]
 for i in range(n+1):
  for j in range(m):
   p,col=sample(i/n,2*pi*j/m);verts.append(p);c.append(col)
   a=i*m+j;b=i*m+(j+1)%m
   if i:tri.append((a-m,b-m,b,a))
 build(name,verts,tri,c)
def shaft(t,a):
 z=-.236+t*1.881;h=exp(-((z-1.602)/.111)**2)
 r=.019-.005*t+.009*h+.002*sin(6*t)+.00084*sin(7*a+4*t)
 r*=max(.02,min(1,t*100,(1-t)*90))
 u=.81+.18*cos(9*a+3*z)+.15*sin(23*a+5*sin(z*2.7))+.13*cos(z*12+4*a)-.28*h
 return (r*cos(a)+.0023*sin(6*t),r*sin(a),z),(.39*u,.187*u,.066*u)
lathe('Ash with split socket',65,23,shaft)
# The edge is shared between faces. Interrupted flake scars run toward
# alternating ridges and thin out toward the tip.
rows=[(1.539,.008),(1.607,.022),(1.63,.045),(1.659,.049),(1.705,.042),(1.79,.019),(1.84,.00065)]
def width(z):
 for (a,l),(b,r) in zip(rows,rows[1:]):
  if z<=b:return l+(r-l)*(z-a)/(b-a)
 return .00065
v=[];c=[];f=[];edge={}
for side in [-1,1]:
 prev=[]
 for i in range(37):
  z=1.539+.301*i/36
  row=[]
  for j,u in enumerate([-1,-.9,-.54,-.22,.04,.48,.87,1]):
   if j in (0,7) and (i,j) in edge:row.append(edge[i,j]);continue
   w=width(z)
   b=.46*sin(i*1.72+3*u+side)+.47*rng.random()
   x=w*(u+.10*b)
   d=min(.0114,w*.47)*(1-abs(u)**1.17)*(.84+.18*b)
   h=sin(i*1.605+u*2)*.0023+.004*u*(-1 if side<0 else 1)
   tone=.58+.41*b+.28*abs(u)+.47*(abs(u)>.81)
   if j==0 or j==7:edge[i,j]=len(v);tone*=1.53
   row.append(len(v));v.append((x,side*d,z+h*sin(i*pi/36)));c.append((.113*tone,.126*tone,.135*tone))
   if i==0:continue
  if prev:
   for j in range(7):
    a,b,d,e=prev[j],prev[j+1],row[j+1],row[j]
    f.extend([(a,d,b),(a,e,d)] if side==1 else [(a,b,d),(a,d,e)])
  prev=row
build('Bifacial river chert',v,f,c,False)
def bind(z,turns,r,pitch,skew,shade,radius):
 def twist(t,a):
  u=t*turns*pi*2
  q=r+radius*cos(a)+.00038*cos(3*a+u*12)
  vs=z+pitch*t+skew*sin(u+.37)+radius*sin(a)
  l=shade*(.69+.15*cos(3*a+u*10)+.11*sin(t*31)+.17*rng.random())
  return (q*cos(u),q*sin(u)*(.67 if z>1.57 else 1),vs),(.53*l,.307*l,.131*l)
 lathe('Twisted fibre',turns*17,5,twist)
bind(1.507,11,.023,.072,.002,.67,.0037)
bind(1.578,5,.029,.03,.002,1.04,.0034)
for s in [-1,1]:bind(1.607,3,.036,.014,.028*s,1.04,.003)
for z in [-.135,.425]:bind(z,15,.022,.099,.003,.42,.00343)
bind(-.21,4,.02,.025,.002,.72,.0033)
data=bytearray()
for obj in bpy.context.scene.objects:
 m=obj.data;m.calc_loop_triangles()
 for tri in m.loop_triangles:
  for i in tri.vertices:
   vert=m.vertices[i];x,y,z=vert.co;nx,ny,nz=vert.normal if m.polygons[tri.polygon_index].use_smooth else tri.normal
   data.extend(struct.pack('<9f',x,z,-y,nx,nz,-ny,*m.color_attributes['pigment'].data[i].color[:3]))
(out/'bast.bin').write_bytes(data)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'FieldSpear.blend'),compress=True)
