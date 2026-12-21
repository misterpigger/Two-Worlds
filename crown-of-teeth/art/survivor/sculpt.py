import os,sys,struct
sys.path.insert(0,os.path.abspath('../../art/survivor'))
import bpy,mathutils
from math import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from check import *
def G(x,u,w):return exp(-((x-u)/w)**2)
def S(f):f=min(1,max(0,f));return f*f*(3-2*f)
bpy.ops.wm.read_factory_settings(use_empty=True)
me=bpy.data.meshes.new("Shore");obj=bpy.data.objects.new("Survivor",me);bpy.context.scene.collection.objects.link(obj)
new=[];mask=[]
attrNormal=attr(1)
for i,(x,y,z) in enumerate(p):
 a=abs(x);u=1 if x>0 else -1
 eye=G(a,.033,.022)*G(y,1.665,.017)
 face=S((z-.085)/.039)
 # Infraorbital, orbital arch, zygomatic and masseter planes
 cheek=G(a,.049,.022)*G(y,1.625,.021)
 brow=G(a,.027,.027)*G(y,1.673,.014)
 jaw=G(a,.05,.024)*G(y,1.587,.027)
 ridge=G(a,.004,.006)*G(y,1.638,.022)
 sx=u*face*(.003*cheek+.002*jaw-.0025*G(y,1.599,.015)*G(a,.051,.014))
 sz=face*(.0037*cheek+.004*brow-.0005*eye+.002*jaw-.0026*G(a,.04,.019)*G(y,1.603,.018)+.001*ridge)
 # Deltoid, triceps, brachioradialis, thenar pad and metacarpal ridges.
 q=G(y,1.44,.084)
 d=G(a,.192,.07)*q*.005+G(a,.327,.072)*q*.004+G(a,.534,.06)*q*.003
 d+=G(a,.777,.039)*G(z,.044,.031)*G(y,1.422,.018)*.002
 for k in range(4):
  d+=G(a,.805,.059)*G(y,1.463,.02)*G(z,.006+k*.017-.1*(a-.78),.004)*.0015
 # Spine channel, serratus, lower pectoral fold, collarbone and scapula
 back=S((.0-z)/.055);front=S((z-.078)/.034)
 sz+=back*(.004*G(a,0,.014)*G(y,1.305,.214)-.004*G(a,.09,.063)*G(y,1.367,.07)-.003*G(a,.034,.021)*G(y,1.19,.084))
 chest=G(a,.08,.07)*G(y,1.356,.06)
 sz+=front*(.006*chest-.003*G(a,.086,.07)*G(y,1.293,.015)+.003*G(y,1.437+.06*a,.012)*G(a,.085,.078))
 sx+=u*.003*G(a,.14,.036)*G(y,1.326,.083)
 d+=.003*G(y,.57,.122)*G(a,.112,.063)
 # Force continuity on split UVs with original smooth vertex normals.
 new.append(Vector((x+sx,y,z+sz))+Vector(attrNormal[i])*d)
 mask.append((eye*face,cheek*face))
faces=attr(9).reshape(-1,3).tolist()
me.from_pydata(new,[],faces);me.update()
bvh=BVHTree.FromPolygons(new,faces,all_triangles=True)
attrC=me.color_attributes.new(name="Skin exposure",type='FLOAT_COLOR',domain='POINT')
with open('survivor/exposure.bin','wb') as fh:
 for i,(v,c) in enumerate(zip(me.vertices,attrC.data)):
  normal=Vector(attrNormal[i]).normalized();origin=v.co+normal*.00045
  tangent=normal.orthogonal().normalized();bitangent=normal.cross(tangent)
  d=0
  for k in range(36):
   r=sqrt((k+.5)/36);a=k*2.39996323
   ray=normal*sqrt(1-r*r)+tangent*(r*cos(a))+bitangent*(r*sin(a))
   hit=bvh.ray_cast(origin,ray,.085)
   if hit[0]!=None:d+=(1-hit[3]/.085)**2
  ao=max(.24,1-d/36)
  c.color=(ao,*mask[i],1)
  fh.write(struct.pack('<hhhBB',*[int(u*1000000) for u in (v.co-Vector(p[i]))],round(ao*255),round(255*mask[i][0])))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('../../art/survivor/Survivor.blend'),compress=True)
