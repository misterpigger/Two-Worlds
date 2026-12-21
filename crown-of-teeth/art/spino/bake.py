"""Blender 4.3+. Reduce the signed-field mantle and cranial envelopes, packing the
muscle binding and hide pigments with each vertex for the game's CPU tissue solver.
blender -t 3 -b -noaudio -P bake.py -- PATH_TO_FIELDS PATH_TO_PUBLIC_SPINO"""
import bpy
import numpy as np
from pathlib import Path
import gzip,sys,struct
bpy.ops.wm.read_factory_settings(use_empty=True)
src,dst=map(Path,sys.argv[-2:])
for name,budget in zip(('body','skull','jaw'),(38000,17000,8900)):
 if not (src/(name+'.npz')).exists():continue
 data=np.load(src/(name+'.npz'));v,f=data['v'],data['t']
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(v[:,:3].tolist(),[],f.tolist())
 mesh.update()
 colors=mesh.color_attributes.new(name='Dermis',type='FLOAT_COLOR',domain='POINT')
 colors.data.foreach_set("color",v[:,3:].copy().reshape(-1))
 ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob)
 bpy.context.view_layer.objects.active=ob
 ob.select_set(True)
 tool=ob.modifiers.new('Preserve profile','DECIMATE');tool.ratio=min(1.,budget/len(f));tool.use_collapse_triangulate=True
 bpy.ops.object.modifier_apply(modifier=tool.name)
 mesh=ob.data
 mesh.calc_loop_triangles()
 count=len(mesh.vertices);nt=len(mesh.loop_triangles)
 assert count<65535
 p=np.empty((count,3),'f');c=np.empty((count,4),'f');i=np.empty((nt,3),np.int32)
 mesh.vertices.foreach_get("co",p.reshape(-1))
 mesh.color_attributes['Dermis'].data.foreach_get('color',c.reshape(-1))
 mesh.loop_triangles.foreach_get("vertices",i.reshape(-1))
 # Important: marching_cubes produces inward face winding in our Blender build.
 test=p[i]
 volume=np.sum(np.cross(test[:,1]-test[:,0],test[:,2]-test[:,0])*test[:,0])/6.
 if volume<0:i=i[:,::-1]
 print(name,count,nt,volume,p.min(0),p.max(0),c.max(0),flush=True)
 with gzip.GzipFile(filename=str(dst/(name+'.bin')),mode='wb',mtime=0) as out:
  out.write(struct.pack('<II',count,nt))
  out.write(np.rint(p*6000).astype('<i2').tobytes())
  out.write(np.rint(np.clip(c[:,:3],0,1)**.5*255).astype('B').tobytes())
  out.write(np.rint(np.clip(c[:,3],0,3)*85).astype('B').tobytes())
  out.write(i.astype('<u2').tobytes())
