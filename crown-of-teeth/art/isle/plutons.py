# Blender world axes exported as Y-up. Clip bulging prism intersections
# with inclined joint planes, then chip exposed edges at two wavelengths.
import bpy, bmesh, json, os, math
from mathutils import Vector,noise
from math import *
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
def n(p):return noise.noise_vector(p, noise_basis='PERLIN_ORIGINAL')[0]
def sculpt(i):
 b=bmesh.new()
 bmesh.ops.create_icosphere(b,subdivisions=3 if not i else 4,radius=1)
 for v in b.verts:
  x,y,z=v.co
  u=Vector((copysign(abs(x)**.72,x),copysign(abs(y)**.73,y),copysign(abs(z)**.63,z)))
  x,y,z=u
  # Scarp, slab base and four natural joint planes.
  joint=max((x+.38*y+.41*z)/1.07,(-x-.17*y+.33*z)/1.06,(-.31*x+y+.34*z)/1.01,(.42*x-y+.18*z)/1.08,(z+.21*x-.15*y)/.949)
  u/=max(1.,joint*.989)
  x,y,z=u
  bed=z*3.1+.36*x-.21*y+.14*n(u*2.7)
  fracture=abs(bed-round(bed))
  weather=(.053 if i else .034)*exp(-((fracture/.12)**2))+.021*n(12*u)
  u*=1+.117*n(u*2.3)+.043*n(u*5.)-weather
  u.x+=.107*u.z
  u.y-=.036*u.z
  u.z+=.027*n(u*7)+.031*sin(4*bed)
  if i>1:
   # Three weathering regimes under separate orientations of the joint set.
   # Form dipping cleavage across the roof and a pair of receding shoulders.
   a,bb0,c=v.co
   t=Vector((copysign(abs(a)**.69,a),copysign(abs(bb0)**.63,bb0),copysign(abs(c)**.61,c)))
   aa,bb,cc=[(.21,-.19,.25),(-.42,.09,.38),(.034,.12,.17)][i-2]
   x,y,z=t
   t/=max(1.,(z+aa*x+bb*y)/.88,(-x+.18*y+cc*z)/.86,(x-cc*y-.12*z)/.92,(y-aa*x+.24*z)/.91,(-y+.32*x-.11*z)/.89)
   x,y,z=t
   plane=(z+x*.25-.16*y)*2.46+.041*n(4*t)
   fissure=exp(-((plane-round(plane))/.08)**2)
   sheet=exp(-((x+.22*y+z*.051-.18)/.12)**2)
   slab=.038*sin(plane*6.28+.5)+.057*n(5*t)+.024*n(11*t)
   if i==2:
    # Shingle: thin wedges projecting on a single exposed face.
    t.x+=.22*z-.13*max(0.,z-.42)
    t.z-=.19*sheet+.07*max(0.,-x)*fissure+.14*y
    t.y+=.14*z+.08*slab
   elif i==3:
    # Crags: two angular teeth separated by a weathered trough.
    t.z-=.26*sheet+.18*max(0.,x)+.057*y
    t.x+=.18*max(0.,z)-.055*y
    t.y+=.19*min(0.,z)
   else:
    # Squat scarp with exposed stair steppers.
    t.z-=.27*max(0.,min(1.,(y+.08)*7))+.14*max(0.,-x-.24)
    t.x+=.073*z
    t.y-=.13*z
   t*=1.05+slab-.061*fissure+.08*n(t*1.77)
   u=t
  v.co=u
 b.normal_update()
 name=['Jointed shoreline boulder','Volcanic breccia','Tectonic shingle','Cleft crag','Stair step scarp'][i]
 g=bpy.data.meshes.new(name);b.to_mesh(g);b.free()
 o=bpy.data.objects.new(name,g);bpy.context.scene.collection.objects.link(o);o.location.x=3*i
 out=[]
 for p in g.polygons:
  for k in p.vertices:
   v=g.vertices[k];x,y,z=v.co;u,w,t=p.normal.lerp(v.normal,.56 if i else .68).normalized()
   out.extend([round(j,5) for j in (x,z,-y,u,t,-w,(x-y*.46+1)*1.21,(z+.34*y)*1.08)])
 return out
with open('grove/coastline.js','w') as f:
 f.write('// Coastal rocks from the Blender joint and erosion study. Y up, unit scale.\nexport const blocks=[')
 for i in range(5): f.write(json.dumps(sculpt(i),separators=(',',':'))+',\n')
 f.write(']\n')
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('../../art/isle/coastline.blend'),compress=True)
