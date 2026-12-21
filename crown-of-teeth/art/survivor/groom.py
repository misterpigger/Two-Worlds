"""Reproject a combed groom on the fitted skull. Blender background Python.
From dist/play run blender -b -t 2 -Y --python-exit-code 1 -P ../../art/survivor/groom.py
"""
from pathlib import Path
import bpy,math,sys,random,struct,os
from math import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np
sys.path.insert(0,str(Path(__file__).parent))
from check import attr
bpy.ops.wm.read_factory_settings(use_empty=True)
rand=random.Random(93853)
R=rand.random
U=rand.uniform
v=attr(0);ix=attr(9).reshape(-1,3)
mesh=BVHTree.FromPolygons(v.tolist(),ix.tolist(),all_triangles=True)
V=lambda *p:Vector(p)
origin=V(0,1.682,.038)
Y=V(0,1,0)
def ss(x):
 x=min(1.,max(0.,x))
 return x*x*(3-2*x)
def roots(a):
 # Men's temporal recess and peaks, sideburn, ear clearance, nape.
 vals=[(0,.29),(.17,.335),(.34,.32),(.62,.4),(.73,.35),(.91,.13),(1.02,-.025),(1.10,-.225),(1.19,-.045),(1.55,.14),(1.82,.095),(2.18,-.21),(2.68,-.35),(pi,-.41)]
 f=abs((a+pi)%(2*pi)-pi)
 for (lo,l),(hi,h) in zip(vals,vals[1:]):
  if f<=hi:return l+(h-l)*ss((f-lo)/(hi-lo))+.015*sin(14*a+.5)+.011*cos(19*a+.6)
 return -.4
def unit(a,t):
 return V(sin(a)*cos(t),sin(t),cos(a)*cos(t))
def skull(d,push):
 # Ray starts inside, thus avoiding projection onto projecting ear cartilage.
 direction=V(.075*d.x,.104*d.y,.109*d.z)
 p,n,i,dist=mesh.ray_cast(origin,direction,.23)
 if not p:raise ValueError(d)
 normal=(V(1.38*d.x,d.y,.97*d.z).normalized()*.78+n*.22).normalized()
 return p+normal*push,normal
pts=[];nrm=[];uv=[];rgb=[];loose=[];faces=[]
def vertex(P,N,u,v,tone,sway):
 i=len(pts)
 pts.append(tuple(P));nrm.append(tuple(N));uv.append((u,v))
 rgb.append((tone,tone,tone));loose.append(sway)
 return i
def strip(k,w):
 faces.extend(((k-w-1,k-w,k),(k-w-1,k,k-1)))
# Undercoat projected over cranium. Keep the hairline behind finer growth.
for i in range(81):
 a=2*pi*i/80
 for j in range(16):
  t=roots(a)+.081
  d=unit(a,t+(pi/2-t)*j/15)
  p,n=skull(d,.001 if j==0 else .005)
  if j>0 and abs(d.x)>.78 and -.4<d.z<.4:
   # Smooth the shallow groove directly above the ear.
   p+=n*.006*ss((abs(d.x)-.78)*7.)
  k=vertex(p,n,.994,.48,.235+.05*sin(25*a),0)
  if i and j:strip(k,16)
def strand(a,el,sparse=False,bank=False):
 d=unit(a,el)
 front=ss((d.z-.08)*1.8)
 nape=ss((-d.z-.16)*1.7)
 vertexLift=ss((d.y-.37)*1.8)
 # Long locks climb the brow and lay toward the ear and back of the head.
 delta=V(-.35+.3*sin(6*d.x+.5),-.64+.56*front,-1)
 if front>0:
  delta.y+=1.02*front
  delta.x+=front*(.34 if d.x>.64 else -.22)
 if abs(d.x)>.72:
  delta.y-=ss((.47-d.y)*2.)*.67
 if nape>.05:delta.y-=1.1*nape
 if abs(d.x)>.78 and d.y<.35 and d.z>-.3:
  delta.y=.16+.18*front
  delta.z=-1.24
 if bank:
  delta=V(.75*(1 if d.x>0 else -1),.72,-.74)
 if sparse:delta.x+=U(-.39,.37);delta.y+=U(-.33,.27)
 delta=(delta-d*d.dot(delta)).normalized()
 lateral=delta.cross(d).normalized()
 curl=U(-.205,.18);wave=U(-.058,.064)
 phase=U(-pi,pi)
 length=(.54+vertexLift*.21+.22*front)*U(.74,1.21)
 if abs(d.x)>.69 and d.y<.33:length*=.57
 if d.y<-.135:length*=.67
 if bank:length=U(.58,.93)
 if sparse:length*=U(.62,1.4)
 width=U(.0061,.0113)*(1+vertexLift*.32)
 if sparse:width*=.67
 lift=U(.005,.016)+.012*vertexLift+.012*front
 if bank:lift=U(.018,.031)
 if sparse:lift*=.73 if el<roots(a) else 1.24
 tone=U(.56,1.15)*(1.08 if bank else 1)
 color=rand.randrange(3)
 if sparse:color=3
 steps=7 if not sparse else 5
 cols=3 if not sparse else 2
 for j in range(steps+1):
  u=j/steps
  fall=u*u*(.008+.017*nape+.018*bank)
  theta=u*length
  nd=(d*cos(theta)+delta*sin(theta)+lateral*(curl*u*u+wave*sin(u*5+phase)*sin(pi*u))).normalized()
  profile=sin(pi*u*.91)**.74
  push=-.002+.008*ss(u*3.8)+lift*profile
  push+=sin(7*u+phase)*.003*profile
  p,n=skull(nd,push)
  drop=.003*u*u if nd.y>.54 else fall
  p.y-=drop
  rim=ss((abs(nd.x)-.77)*7.)*ss((nd.z+.43)*5.)*ss((.43-nd.z)*6.)
  p.y+=rim*max(0.,1.673+.006*profile-p.y)
  axis=(lateral-n*lateral.dot(n)).normalized()
  span=width*(.205+.75*sin(pi*u)-.055*u)
  for col in range(cols):
   h=col/(cols-1)
   q=2*h-1
   pos=p+span*q*axis-n*(.0017*q*q*profile)
   normal=(n+axis*(q*.18)+delta*(.068*sin(8*u+phase))).normalized()
   shade=tone*(.38+.56*ss(u*3.6)+.14*profile-.069*q*q)
   k=vertex(pos,normal,(color+h)*.241,1-u,shade,.17*u*u*(.69 if sparse else 1))
   if j and col:strip(k,cols)
for i in range(387):
 a=i*pi*(3-sqrt(5))
 el=asin(U(sin(roots(a)),1.))
 strand(a,el)
for i in range(106):
 a=2*pi*i/106
 strand(a,roots(a)+U(-.038,.023))
for i in range(23):
 a=U(-.64,.71)
 strand(a,roots(a)+U(-.01,.087),bank=True)
for i in range(107):
 a=U(-pi,pi)
 strand(a,roots(a)+U(-.046,.28),True)
# Hand-set, wavy breaks over the temples.
for s in (-1,1):
 for i in range(18):
  a=s*U(.79,1.3)
  strand(a,roots(a)+U(-.058,.096),True)
# The leading thin shafts bridge the dark internal volume to bare skin.
for i in range(285):
 a=U(-1.36,1.36)
 strand(a,roots(a)+U(-.107,.023),True)
# Split the light with bundles of loose whiskers where cheek stubble, the
# lip and the denser beard meet. Follow the actual planes of the upper lip.
def whiskers(s,x,y,dx,dy,push,spread,tone,sparse):
 color=3 if sparse else rand.randrange(3)
 off=U(-.0014,.0014)
 for j in range(5):
  t=j/4;w=sin(pi*t)
  X=x+t*dx+off*w
  H=y-dy*t
  p,n,_,_=mesh.ray_cast(V(s*X,H,.222),V(0,0,-1),.18)
  if p is None:raise ValueError((s,X,H))
  z=p.z+push*(.32+.51*w+.74*t)
  N=V(s*X*10,-t*.47,1.).normalized()
  for k in range(2):
   a=(2*k-1)*spread*(.64+.46*w-.36*t)
   P=V(s*(X+a),H+.07*a,z-12*X*a)
   idx=vertex(P,N,(color+k)*.241,1-t,tone*(.49+.42*w+.18*t),0.)
   if j and k:strip(idx,2)
for s in [-1,1]:
 for j in range(64):
  x=U(.0001,.0225)
  y=1.6065+.0045*sin(x*119)+U(-.0022,.0014)
  whiskers(s,x,y,U(.005,.011),(.009+.009*(x/.023)**2)*U(.85,1.3),U(.0024,.0042),U(.0017,.0031),U(.61,.96),j>27)
 for j in range(69):
  x=U(.0001,.027)
  y=1.58-.008*sin(x*132)+U(-.0044,.0018)
  whiskers(s,x,y,U(-.006,.005),U(.008,.028),U(.004,.008),U(.0018,.0031),U(.39,.73),True)
 for j in range(54):
  x=U(.029,.052)
  y=1.572+.019*ss((x-.031)*48)+U(-.004,.003)
  whiskers(s,x,y,U(-.007,.001),U(.009,.021),U(.003,.0056),U(.0014,.0024),U(.41,.66),True)
print(len(pts),len(faces))
assert len(pts)<65536
dest=Path('survivor/groom.bin')
with dest.open('wb') as f:
 f.write(struct.pack('<II',len(pts),len(faces)*3))
 for p,n,tex,tone,w in zip(pts,nrm,uv,rgb,loose):
  f.write(struct.pack('<hhhbbbHHBBx',int(p[0]*100000),int((p[1]-1.68)*100000),int(p[2]*100000),*[int(t*127) for t in n],*[int(t*65535) for t in tex],round(tone[0]*155),round(255*w)))
 f.write(np.asarray(faces,np.uint16).tobytes())
print('saved',dest)
m=bpy.data.meshes.new('Breakwater locks')
m.from_pydata([(x,-z,y) for x,y,z in pts],[],faces)
o=bpy.data.objects.new(m.name,m);bpy.context.collection.objects.link(o)
layer=m.uv_layers.new()
for l in m.loops:layer.data[l.index].uv=uv[l.vertex_index]
for p in m.polygons:p.use_smooth=True
skull=bpy.data.meshes.new('Scalp reference')
skull.from_pydata([(x,-z,y) for x,y,z in v.tolist()],[],ix.tolist())
bpy.context.collection.objects.link(bpy.data.objects.new(skull.name,skull))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).parent/'Groom.blend'),compress=True)
