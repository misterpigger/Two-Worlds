"""Generate transparent thumbnails of the actual field meshes, for the live selector.
blender -t 2 -b art/toolsmith.blend -P art/toolsmith_icons.py
"""
from pathlib import Path
import bpy
from mathutils import Vector, Matrix
from math import pi
dst=Path(__file__).resolve().parents[2]/'dist/play/tool-icons'
dst.mkdir(parents=True,exist_ok=True)
C=bpy.context
s=C.scene;s.render.engine='CYCLES';s.cycles.samples=8;s.cycles.use_denoising=False
s.render.resolution_x=s.render.resolution_y=236;s.render.resolution_percentage=100
s.render.film_transparent=True
s.render.image_settings.file_format='WEBP';s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=93
s.world=bpy.data.worlds.new('World');s.world.color=(.20,.214,.24)
def point(o):
 o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for x,y,z,p in [(-.68,-1,1.52,61),(1.2,.7,1.,110),(1.04,-.42,-.45,17)]:
 bpy.ops.object.light_add(type='AREA',location=(x,y,z));o=C.object
 o.data.energy=p;o.data.size=1.2;point(o)
bpy.ops.object.camera_add(location=(0,-5,0));cam=C.object;s.camera=cam;cam.data.type='ORTHO'
point(cam)
def icon(style,key,x,z,yaw,roll,incline,size):
 allparts=[str(style)+'-'+k for k in (['limb','grip','Reflected bow limb'] if key=='bow' else [key])]
 rot=Matrix.Rotation(roll,4,'Y')@Matrix.Rotation(incline,4,'X')@Matrix.Rotation(yaw,4,'Z')
 q=rot@Matrix.Translation((-x,-.169 if key=='bow' else 0,-z))
 for group in groups:
  group.hide_render=group.name not in allparts
  if not group.hide_render:
   for ob in group.objects:
    reflection=-1 if 'Reflected' in group.name and 'String under' not in ob.name else 1
    ob.matrix_world=q@Matrix.Diagonal((1,1,reflection,1))
 cam.data.ortho_scale=size
 s.render.filepath=str(dst/(key+str(style)+'.webp'))
 bpy.ops.render.render(write_still=True)
groups=[g for g in bpy.data.collections if g.name[0].isdigit()]
for i in range(4):
 icon(i,'axe',.029,.838,.32,.50,.10,.313 if i==3 else .293)
 icon(i,'pick',.035,.817,.16,.28,.09,.404)
 icon(i,'spear',0,1.743,.32,.74,.19,.218)
 icon(i,'arrow',0,.851,-.34,.66,.11,.094)
 icon(i,'bow',0,0,-1.34,.81,.00,1.26)
