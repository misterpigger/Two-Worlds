"""Rebuild the folding forelimbs from the site root with Blender 4.3+.
The curves are expressed in local shoulder coordinates. Feather tips lag
the carpus. Tangent frame conventions: x lateral, y dorsal, z rostral."""
import bpy,numpy as np,math,gzip,struct,random
from math import sin,cos,pi,sqrt
from mathutils import Vector
from pathlib import Path
V=Vector
random.seed(2681)
rand=random.random
root=Path(__file__).resolve().parents[2]
dst=root/'dist/play/remiges'
bpy.ops.wm.read_factory_settings(use_empty=True)
def ease(x):
 x=min(1,max(0,x));return (3-2*x)*x*x
def spline(p,k):
 i=int(min(k,len(p)-2));t=k-i
 a,b,c,d=p[max(0,i-1)],p[i],p[i+1],p[min(i+2,len(p)-1)]
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
def loft(data,sub=3,n=14):
 path=[V(k[:3]) for k in data];shape=[V(k[3:]) for k in data]
 for j in range((len(path)-1)*sub+1):
  u=j/sub;pos=spline(path,u);a,b,t,tint=spline(shape,u)
  tangent=(spline(path,min(len(path)-1,u+.03))-spline(path,max(0,u-.03))).normalized()
  lateral=tangent.cross(V([1,0,0])).normalized()
  normal=lateral.cross(tangent)
  for l in range(n+1):
   w=l/n*2*pi;q=pos+normal*(a*cos(w))+lateral*(b*sin(w))
   c=tint*(1+.08*cos(4*w+2*u)+.05*sin(11*u+sin(2*w)))
   add(q,[l/n,j*.031],c,t)
   if l and j:
    k=len(vertices)-1;tri.extend([(k-n-2,k-1,k),(k-n-2,k,k-n-1)])
def add(q,uv,c,t):
 vertices.append([*q,*uv,max(0,c),max(0,t)])
def bake(name):
 ob=bpy.data.meshes.new(name)
 ob.from_pydata([tuple([x,-z,y]) for x,y,z,*_ in vertices],[],tri)
 ob.update()
 obj=bpy.data.objects.new(name,ob);bpy.context.scene.collection.objects.link(obj)
 skin=ob.attributes.new('joint','FLOAT','POINT')
 skin.data.foreach_set('value',np.array(vertices,dtype='f')[:,6].copy())
 layers=ob.uv_layers.new(name='Plume')
 data=np.array(vertices,dtype='f')
 layers.data.foreach_set('uv',data[np.array(tri).reshape(-1),3:5].copy().reshape(-1))
 for f in ob.polygons:f.use_smooth=True
 weights=['pectoral','humerus','ulna','wrist','claw','primary']
 for i,g in enumerate(weights):
  group=obj.vertex_groups.new(name=g)
  for j,pt in enumerate(vertices):
   w=1-abs(pt[6]-i)
   if w>0:group.add([j],w,'REPLACE')
 ob.validate()
 assert len(ob.polygons)==len(tri)
 with gzip.GzipFile(filename=str(dst/(name+'.bin')),mode='wb',mtime=0) as fd:
  fd.write(struct.pack('<II',len(vertices),len(tri)))
  fd.write(np.rint(data*np.array([21000]*3+[16384,16384,8192,4096])).astype('<i2').tobytes())
  fd.write(np.array(tri,dtype='<u2').tobytes())
 print(name,len(vertices),len(tri))
 vertices.clear();tri.clear()
vertices=[];tri=[]
# Distribute bulk on the ventral surface of the brachium and taper the
# scapular end inside the ribcage. One continuous sleeve across the elbow.
loft([(-.096,.125,-.077,.003,.006,0,.62),(-.058,.09,-.033,.068,.094,0,.79),
 (-.002,.036,.012,.102,.12,.034,.98),(.047,-.047,-.006,.095,.105,.35,1.05),
 (.083,-.128,-.074,.074,.081,.91,1.16),(.093,-.207,-.14,.056,.061,1,.96),
 (.098,-.251,-.147,.052,.059,1.38,.79),(.106,-.281,-.116,.057,.063,1.78,.93),
 (.117,-.288,-.039,.054,.062,2,1.09),(.115,-.283,.048,.045,.045,2,.97),
 (.106,-.287,.127,.032,.039,2.4,.84),(.099,-.299,.159,.036,.037,2.86,1),
 (.094,-.335,.187,.041,.046,3,1.13),(.088,-.374,.194,.033,.039,3.3,.99),
 (.086,-.396,.192,.006,.02,3.68,.7)],4,20)
for i in [-1,0,1]:
 a=.086+.007*i;z=.192+.029*i
 loft([(a,-.353,z,.012,.011,3,.8),(a,-.38,z,.017,.016,3.32,1),(a,-.419,z+i*.008,.013,.012,3.81,1.1),(a-.014,-.447,z+i*.017+.002,.014,.013,4,.83),(a-.023,-.458,z+i*.021,.009,.009,4,.55)],2,9)
bake('brachium')
for name,long in [('talons',.109),('sickles',.36),('spurs',.059)]:
 for i in [-1,0,1]:
  a=.075+.007*i;z=.195+.047*i;span=long*(1-.13*abs(i))
  loft([(a,-.431,z,.007,.009,4,.48),(a-.006,-.449,z,.012+long*.013,.014+.021*long,4,.69),(a-.018,-.449-.28*span,z+.016,.011,.014,4,1.29),(a-.029,-.449-.63*span,z+.013,.008,.01,4,1.14),(a-.053,-.449-.94*span,z-.048*span/.135,.001,.001,4,.48)],3,9)
 bake(name)
# Vane topology: camber, slightly asymmetric leading edge, gentle lift and
# twist down the rachis. Fine barbs and the broken trailing edge live in UV.
for name,size in [('remex',1.),('fan',.785),('short',.46)]:
 for row,n in enumerate([12,10,13,14,13,12,10,12,11,10,9,14,13,14]):
  for j in range(n):
   u=(j+.08*rand())/(n-1);taper=sin(min(1,u)*pi)
   if row<2:
    # manus and ulna remiges. Primary tips form a graduated, folded fan.
    if row==0:
     base=V([.111+.017*u,-.32-.072*u,.142+.045*u])
     tail=V([.11-.014*u,-.243-.202*u+.053*u**4,-.967+.513*u**1.5])*size
     chord=.044+.019*taper;w=3;shade=.77
    else:
     base=V([.126+.019*taper,-.273-.016*u,-.133+.27*u])
     tail=V([.079,-.099-.112*u,-.292-.47*u])*size
     chord=.055;w=2+.66*ease((u-.6)*2.5);shade=.71
   elif row<6:
    a=row-2
    base=V([.15+.018*a+.01*taper,-.27+.013*a+.017*sin(4*u),-.13+.30*u])
    tail=V([.074,-.074-.204*u-.068*a/3,-.39-.197*u])*size*(1-.145*a)
    chord=.04;w=1.86+.84*ease((u-.6)*2.5);shade=.88+.1*a
   elif row>=11:
    # Downy axillaries and the top two tracts straddling the scapula.
    a=row-11
    base=V([.086+.113*u+.015*a,.075-.259*u+.025*a,.109-.134*u+.028*a])
    tail=V([.076+.014*u,-.047-.11*u,-.178-.053*u])*(.66+.48*rand())
    chord=.019+.011*rand();w=.047+.947*ease(u);shade=.74+.32*rand()
   else:
    # Scapular, marginal and lesser coverts. Roots are fixed to the
    # ribcage, tips follow a fraction of humeral rotation.
    a=row-6
    base=V([.055+.112*u+.007*a,.119-.296*u-.015*a,.054-.15*u+.018*a])
    tail=V([.075+.031*u,-.092-.08*u,-.226-.083*u])*(1-.11*a)*(.85+.15*size)
    chord=.029+.012*rand();w=.06+.98*ease(u);shade=.86+.34*u
   tail*=(.949+.097*rand() if row<2 else .849+.279*rand())
   if row>=2:
    base.y+=.023*(rand()-.5);base.z+=.027*(rand()-.5)
    tail.y+=.04*(rand()-.5)
   base.x+=.008*rand();shade*=.71+.46*rand()
   offset=rand()*.04
   normal=V([0,-tail.z,tail.y]).normalized()
   if row<2:normal*=-1
   t=rand()
   for k in range(10):
    f=k/9
    for m in range(5):
     side=(m-2)*.5
     pos=base+tail*f+normal*(chord*side*(1-.39*ease((f-.72)/.28)))
     pos.x+=sin(f*pi)*.022+(.003-.009*side*side)+.013*side*f*t
     pos.y+=f*(1-f)*.071
     pos.z+=.022*f*f*side
     col=shade*(.65+.285*f+.18*sin(pi*f))*(1-.12*abs(side))
     joint=w
     if row==0:joint=3+2*ease((f-.25)/.65)
     elif row>=6:joint=w+(1-w)*f*.47
     add(pos,[(m*.25+((j+row*3)%4))*.25,f],col,joint)
     if k and m:
      l=len(vertices)-1;tri.extend([(l-6,l-1,l),(l-6,l,l-5)])
 bake(name)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_name('Remiges.blend')),compress=True)
