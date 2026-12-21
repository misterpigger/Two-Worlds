"""Reopen the actual packed game meshes in Blender. Run from the site root with blender -b -Y -P art/spino/assemble.py."""
import bpy,gzip,struct
from pathlib import Path
import numpy as np
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parents[2]
def place(p):return (float(p[0]),-float(p[2]),float(p[1]))
for name in ['body','skull','jaw']:
 data=gzip.decompress((root/'dist/play/spino'/(name+'.bin')).read_bytes())
 v,f=struct.unpack_from('<II',data)
 pos=np.frombuffer(data,'<i2',count=v*3,offset=8).reshape(v,3)/6000
 rgb=(np.frombuffer(data,'u1',count=v*3,offset=8+6*v).reshape(v,3)/255)**2
 faces=np.frombuffer(data,'<u2',count=f*3,offset=8+10*v).reshape(f,3)
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata([place(p) for p in pos],[],faces.tolist())
 mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob)
 if name!='body':ob.location=place([0,1.968,2.77])
 colors=mesh.color_attributes.new(name='Dermis',type='FLOAT_COLOR',domain='POINT')
 colors.data.foreach_set("color",np.column_stack((rgb,np.ones(v))).astype('f').reshape(-1))
 mat=bpy.data.materials.new(name+'_pigment');mat.use_nodes=True
 attr=mat.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='Dermis';attr.location=(-340,180)
 mat.node_tree.links.new(attr.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 ob.data.materials.append(mat)
 for p in mesh.polygons:p.use_smooth=True
for area in bpy.context.screen.areas:
 if area.type=='VIEW_3D':area.spaces.active.shading.color_type='VERTEX'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_name('Spinosaurus.blend')),compress=True)
