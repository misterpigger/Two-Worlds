"""Bake a two-view tree and simplify ground plants with Blender 4.3.
Run from the project root with blender -b -t 4 --python art/grove.py -- SOURCE
where SOURCE holds Poly Haven's 1k glTF and texture files. See CREDITS.md.
"""
import bpy as B, numpy as np, json,math,sys
from mathutils import Vector
from pathlib import Path
src=Path(sys.argv[-1]).resolve()
out=Path('dist/grove').resolve()
B.ops.wm.read_factory_settings(use_empty=True)
scene=B.context.scene
def read(n,part=0,material=0):
 a=json.loads((src/(n+'.gltf')).read_text())
 data=(src/(n+'.bin')).read_bytes()
 p=a['meshes'][part]['primitives'][material]
 def use(i,width):
  acc=a['accessors'][i];v=a['bufferViews'][acc['bufferView']]
  return np.frombuffer(data,{5126:'<f',5125:'<I',5123:'<H',5121:'B'}[acc['componentType']],count=acc['count']*width,offset=v.get('byteOffset',0)+acc.get('byteOffset',0)).reshape(-1,width)
 points=use(p['attributes']['POSITION'],3)[:,[0,2,1]].copy()
 points[:,1]*=-1
 indices=use(p['indices'],1).ravel()
 uv=use(p['attributes']['TEXCOORD_0'],2)[indices].copy()
 uv[:,1]=1-uv[:,1]
 if material==2:uv*=np.array([15.,3.4])
 g=B.data.meshes.new(n)
 g.vertices.add(len(points));g.vertices.foreach_set('co',points.ravel())
 g.loops.add(len(indices));g.loops.foreach_set('vertex_index',indices.astype('i'))
 g.polygons.add(len(indices)//3);g.polygons.foreach_set('loop_start',np.arange(0,len(indices),3,dtype='i'))
 g.update(calc_edges=True);g.uv_layers.new().data.foreach_set('uv',uv.ravel())
 o=B.data.objects.new(n,g);scene.collection.objects.link(o)
 return o
def export(n,part,limit,name):
 o=read(n,part)
 if len(o.data.polygons)>limit:
  B.context.view_layer.objects.active=o
  B.ops.object.editmode_toggle();B.ops.mesh.select_all(action='SELECT');B.ops.mesh.remove_doubles(threshold=.00002);B.ops.object.editmode_toggle()
  mod=o.modifiers.new('LOD','DECIMATE');mod.ratio=limit/len(o.data.polygons)
  B.ops.object.modifier_apply(modifier=mod.name)
 g=o.data
 verts=[];ix=[];mapping={}
 for i,l in enumerate(g.loops):
  p=g.vertices[l.vertex_index].co
  uv=g.uv_layers.active.data[i].uv
  rec=tuple(round(u,5) for u in (p.x,p.z,-p.y,uv.x,uv.y))
  if rec not in mapping:mapping[rec]=len(mapping);verts.extend(rec)
  ix.append(mapping[rec])
 models[name]=[verts,ix]
 print(name,len(ix)//3,flush=True)
 B.data.objects.remove(o,do_unlink=True)
models={}
for s in [('fern_02',2,206,'fern'),('fern_02',0,370,'brake'),('grass_medium_01',0,98,'tuft'),('grass_medium_01',3,91,'straw'),('shrub_03',0,286,'bush'),('rock_07',0,310,'stone')]:export(*s)
(out/'models.json').write_text(json.dumps(models,separators=(',',':')))
for i,label in enumerate(['Diffuse','leaves_diff','branches_diff']):
 o=read('island_tree_02',0,i)
 m=B.data.materials.new(label);m.use_nodes=True;o.data.materials.append(m)
 tree=m.node_tree;nodes=tree.nodes
 def tex(label):
  t=nodes.new('ShaderNodeTexImage');t.image=B.data.images.load(str(src/('island_tree_02_'+label+'.jpg')))
  return t.outputs[0]
 sh=nodes.get('Principled BSDF');tree.links.new(tex(label),sh.inputs[0])
 if i==1:tree.links.new(tex('leaves_alpha'),sh.inputs['Alpha'])
scene.world=B.data.worlds.new('Sky');scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=1.42
B.ops.object.light_add(type='SUN',rotation=(.52,-.48,-.61));B.context.object.data.energy=2.7;B.context.object.data.angle=.24
B.ops.object.camera_add();cam=scene.camera=B.context.object
cam.data.type='ORTHO';cam.data.ortho_scale=5
scene.render.engine='CYCLES';scene.cycles.use_denoising=False;scene.cycles.samples=8;scene.cycles.max_bounces=2;scene.cycles.transparent_max_bounces=12
scene.render.film_transparent=True;scene.render.resolution_x=1024;scene.render.resolution_y=768
scene.render.resolution_percentage=100;scene.render.image_settings.file_format='PNG'
for i,d in enumerate(((0,-10,1.6),(10,0,1))):
 center=Vector((0,-.79,1.65));cam.location=center+Vector(d)
 cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=str(src/('tree%d.png'%i));B.ops.render.render(write_still=True)
