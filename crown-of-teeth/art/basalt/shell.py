import os,bpy as b,numpy as np
from mathutils.bvhtree import BVHTree
from mathutils import Vector
o=b.data.objects['Trunk'];b.context.view_layer.objects.active=o
b.ops.object.select_all(action='DESELECT');o.select_set(True)
m=o.data;tree=BVHTree.FromObject(o,b.context.evaluated_depsgraph_get())
w=[0.]*len(m.vertices)
for l in m.loops:w[l.vertex_index]=m.uv_layers.active.data[l.index].uv.x
rgb=m.color_attributes['pigment'].data
rgba=np.empty(len(rgb)*4,'f');rgb.foreach_get('color',rgba);rgba=rgba.reshape(-1,4)
d=np.load('shell.npz')
q=b.data.meshes.new('BasaltShell')
q.from_pydata(d['v'].tolist(),[],d['f'].tolist());q.materials.append(m.materials[0]);o.data=q
for kind,c in [('SMOOTH',3),('DECIMATE',min(1,28300/len(q.vertices)))]:
 mod=o.modifiers.new('Refit',kind)
 if kind=='SMOOTH':mod.iterations=c;mod.factor=.62
 else:mod.ratio=c
 b.ops.object.modifier_apply(modifier=mod.name)
q=o.data
print('mesh',len(q.vertices))
uv=q.uv_layers.new() if not q.uv_layers else q.uv_layers.active
paint=q.color_attributes.get('pigment') or q.color_attributes.new('pigment','FLOAT_COLOR','POINT')
mw=[]
for v in q.vertices:
 p,n,i,dist=tree.find_nearest(v.co)
 face=m.polygons[i]
 ids=list(face.vertices)
 a,b1,c=[m.vertices[j].co for j in ids[:3]]
 # Inverse-distance projection in the original cage.
 vals=[1/(1e-8+(p-m.vertices[j].co).length_squared) for j in ids];total=sum(vals)
 mw.append(sum(w[j]*r for j,r in zip(ids,vals))/total)
 paint.data[v.index].color=sum((rgba[j]*r for j,r in zip(ids,vals)))/total
for l in q.loops:uv.data[l.index].uv=(mw[l.vertex_index],0)
for f in q.polygons:f.use_smooth=True
print(len(m.vertices),len(q.vertices),len(q.materials),max(w),max(mw))
b.ops.export_scene.gltf(filepath=os.path.abspath('Basalt.glb'),export_format='GLB',export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_all_vertex_colors=False)
