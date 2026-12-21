"""Generate Crown of Teeth's hand and pack tools in metres.
blender -t 3 -b --factory-startup --python art/toolsmith.py
Grip coordinates = x edge, y transverse, z axis. Export rotates to Three's Y up.
"""
from pathlib import Path
import struct, random
import bpy
import numpy as np
from PIL import Image
from math import cos,sin,pi,exp
from mathutils import Vector

root=Path(__file__).resolve().parents[1]
dst=root.parent/'dist/play'
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(3017)
rnd=np.random.default_rng(815)
bpy.context.preferences.filepaths.save_version=0
def clamp(x): return max(0,min(1,x))
W=512
def tex(name):
 return np.array(Image.open(dst/'assets/tex'/(name+'_d.jpg')).convert('L').resize((W,W)),float)
def noise(x,y):
 return np.array(Image.fromarray(rnd.standard_normal((y,x)).astype('float32')).resize((W,W),Image.Resampling.BICUBIC))
v,u=np.mgrid[0:1:512j,0:1:512j]
# Poly Haven scans. Take long slivers of the timber parallel to the stave.
# Vary the width of the fibres, colour of the latewood and the polish.
def scan(path,crop=None):
 a=Image.open(path).convert('L')
 if crop:a=a.crop(crop)
 a=np.array(a.resize((W,W),Image.Resampling.LANCZOS),float)
 return (a-a.mean())/max(1,a.std())
ash=scan(root/'implements/scans/ash_veneer.jpg',(0,293,1024,572)).T
rift=scan(root/'implements/scans/rough_wood.jpg',(316,11,549,1008))
stone=scan(dst/'strand/rock_face_03_Diffuse.webp')
hide=tex('leather')
warp=(noise(4,3)*.008+noise(17,4)*.002+u)*W
def follow(a):
 b=np.floor(warp).astype(int)
 col=np.arange(W)[:,None]
 return a[col,b%W]*(1-(warp-b))+a[col,(b+1)%W]*(warp-b)
# Cut timber left in the direction of growth. Unflattened pores darken
# the earlywood. Long worn fibres in the grip catch narrow reflections.
vessels=follow(noise(346,33)+.45*noise(404,151))
pores=np.clip((-vessels-1.11)*1.6,0,1)
wood=201+follow(ash*20+rift*15)+noise(32,5)*4+vessels*5-19*pores
hide=193+(hide-hide.mean())*2.35+noise(9,8)*12+noise(38,28)*6+noise(426,386)*7
# Flint shows the sediment it replaced. Waxy fractured interior with
# isolated remnants of lighter weathered rind, iron staining and fossil
# inclusions. No reference photograph is baked into the surface.
powder=noise(502,497)
stoneBed=noise(7,5)+noise(16,16)*.44+noise(37,34)*.21+noise(112,91)*.08
micro=noise(248,225)
vein=stoneBed+.063*micro+.054*powder
rind=np.clip((vein-1.14)*6,0,1)
border=np.exp(-np.square((vein-1.08)*11))
iron=np.clip((-vein-.88)*2.1,0,1)
burr=noise(376,161)
grind=np.clip((u-.71)*6,0,1)
quartz=np.clip((micro+.65*powder-.9*stoneBed-2.37)*3,0,1)
spot=np.clip((.65*micro+powder+.67*stone-2.11)*2.5,0,1)
scratch=grind*(noise(91,461)*3.9-11*np.clip(-burr-1.12,0,1))
blade=188+stone*14+stoneBed*12+micro*4+powder*5+scratch
blade+=rind*46+border*17+quartz*61+spot*50
# The strips tension the haft lengthwise. Between them are depressions
# in the hide and twisted, loose bast fibres.
strand=noise(250,18)
cord=202+strand*25+noise(440,171)*11+noise(32,9)*6
# Antler ridges and blood-vessel channels run down the tine. Render the
# pitted burr and the pale worn point separately from stone and timber.
beam=follow(noise(52,6)+.32*noise(139,13))
furrows=np.clip((-beam-1.42)*2.5,0,1)
pearl=np.clip((noise(74,76)+beam*.35-1)*3,0,1)
knob=pearl*np.clip((.46-v)*3,0,1)
weather=1-np.clip((v-.68)*4,0,1)
antler=206+(beam*14-furrows*32+knob*15+noise(24,16)*7)*(.3+.7*weather)+powder*5
# Subangular pale grains in a dark groundmass. Pecking breaks the
# surface over the poll, while the near edge is both smoother and darker.
feldspar=np.clip((noise(141,136)+.37*powder-1.39)*2,0,1)
pitting=np.clip((-powder+.31*stone-1.23)*1.6,0,1)*(1-grind)
dolerite=191+stone*11+stoneBed*11+powder*8+feldspar*41-pitting*34-7*grind
def tile(a,drift):
 return np.stack((a+drift,a,a-drift*1.6),axis=2)
def sheet(wood,stone,hide,cord,horn,basalt):
 return np.vstack((np.hstack((wood,stone,horn)),np.hstack((hide,cord,basalt))))
# Diagonal fracture swells and brittle chalk seams follow the bedding.
fracture=u*3.1-v*1.6+stoneBed*.19+powder*.006
line=fracture-np.rint(fracture)
leaf=np.exp(-(line/.026)**2)*np.clip(vein+.8,0,1)
blade+=leaf*41-12*iron+np.sin(fracture*17.4)*4
dolerite+=leaf*26-11*iron
# Helical ply and finer fibrils twist in opposite directions.
twist=11*u-29*v+noise(4,6)*.32
ply=np.maximum(0,(np.cos(twist*2*np.pi)-.4))**.45
cord+=11-42*ply+noise(512,424)*7
albedo=sheet(tile(wood,(195-wood)*.117),tile(blade,iron*14+rind*7+vein*-2-1.4),
             tile(hide,(188-hide)*.16),tile(cord,(182-cord)*.11),
             tile(antler,(198-antler)*.088),tile(dolerite,feldspar*5-2))
Image.fromarray(np.uint8(np.clip(albedo,14,255))).save(dst/'toolgrain.jpg',quality=93,optimize=True)
atlas=bpy.data.images.load(str(dst/'toolgrain.jpg'));atlas.pack()
# One non-colour map shared by Cycles and the runtime. Red/green carry
# tangent-space normal X/Y, blue carries linear perceptual roughness.
# Diffuse stains are independent of relief. Polish changes the lobe
# across the bit, with localized pits in the remaining cortex.
def relief(height,rough,scale):
 dy,dx=np.gradient(height)
 ny=dy*scale[1]
 nx=-dx*scale[0]
 f=.5/np.sqrt(1+nx*nx+ny*ny)
 return np.stack((.5+nx*f,.5+ny*f,np.clip(rough,.24,.92)),axis=2)
stoneHeight=.049*leaf+.031*stone+.038*micro+.021*powder+.092*rind+.071*spot+.042*quartz
normals=sheet(
 relief(.0047*(wood-190)-.064*pores,.59+.075*pores-.0028*(wood-190),(1.6,.33)),
 relief(stoneHeight*(1-.59*grind)+.004*scratch,
        .357+.24*rind+.051*micro+.067*spot-.135*grind,(1.27,1.3)),
 relief(.0047*(hide-180)+.047*powder,.68-.0024*(hide-180)+.035*micro,(1.42,.84)),
 relief(.005*(cord-187)+.068*strand,.803+.058*strand,(1.68,.51)),
 relief((.11*beam-.14*furrows+.23*knob)*weather+.022*powder,
        .57+.074*furrows+.035*micro-.17*(1-weather),(1.54,.81)),
 relief((stone*.052+.036*feldspar+.05*powder-.131*pitting)*(1-.69*grind),
        .52+.17*pitting+.057*micro-.204*grind,(1.17,1.22)))
# Preserve chroma resolution so diagonal ridges survive JPEG encoding.
Image.fromarray(np.uint8(np.clip(normals*255+.5,0,255))).save(dst/'toolrelief.jpg',quality=83,subsampling=0,optimize=True)
map2=bpy.data.images.load(str(dst/'toolrelief.jpg'));map2.colorspace_settings.name='Non-Color';map2.pack()
def srgb(a):
 return pow((a/255+.055)/1.055,2.4)
def shade(color,k=1):
 return tuple(clamp(k*srgb(c)) for c in bytes.fromhex(color))
mats=[]
for name,r in [('Heartwood',.69),('Flaked stone',.52),('Deer skin',.69),('Bast',.86),('Antler',.56),('Pecked stone',.62)]:
 m=bpy.data.materials.new(name);m.use_nodes=True
 n=m.node_tree.nodes;link=m.node_tree.links.new
 color=n.new('ShaderNodeVertexColor');color.layer_name='pigment';color.location=(-702,180)
 grain=n.new('ShaderNodeTexImage');grain.image=atlas;grain.location=(-720,0)
 mix=n.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.location=(-310,190)
 link(grain.outputs[0],mix.inputs[1]);link(color.outputs[0],mix.inputs[2])
 bsdf=n.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=r;link(mix.outputs[0],bsdf.inputs['Base Color'])
 relief=n.new('ShaderNodeTexImage');relief.image=map2;relief.location=(-725,-316)
 unpack=n.new('ShaderNodeSeparateColor');unpack.location=(-404,-333)
 link(relief.outputs[0],unpack.inputs[0]);link(unpack.outputs[2],bsdf.inputs['Roughness'])
 xyz=n.new('ShaderNodeCombineColor');xyz.location=(-209,-361);xyz.inputs[2].default_value=1
 link(unpack.outputs[0],xyz.inputs[0]);link(unpack.outputs[1],xyz.inputs[1])
 normal=n.new('ShaderNodeNormalMap');normal.location=(-35,-198)
 link(xyz.outputs[0],normal.inputs['Color']);link(normal.outputs[0],bsdf.inputs['Normal'])
 mats.append(m)
models={}
def model(name,x):
 name=f"{style}-{name}"
 x+=style*2.52
 global current
 current=bpy.data.collections.new(name)
 bpy.context.scene.collection.children.link(current)
 current['offset']=x;models[name]=current
def build(name,kind,vertices,faces,smooth=True):
 m=bpy.data.meshes.new(name)
 m.from_pydata([p[0] for p in vertices],[],faces);m.update()
 tint=m.color_attributes.new(name='pigment',domain='POINT',type='FLOAT_COLOR')
 for i,(_,c,uv) in enumerate(vertices):tint.data[i].color=(*c,1)
 tex=m.uv_layers.new(name='Grain')
 panel=[(0,1),(1,1),(0,0),(1,0),(2,1),(2,0)][kind]
 for i,l in enumerate(m.loops):
  s,t=vertices[l.vertex_index][2]
  tex.data[i].uv=((panel[0]+.012+.976*s)/3,(panel[1]+.012+.976*t)/2)
 for face in m.polygons:face.use_smooth=smooth
 m.materials.append(mats[kind]);o=bpy.data.objects.new(name,m);current.objects.link(o);o.location.x=current['offset']
 return m
def tube(name,kind,n,m,fn,reverse=False,grainAxis=None):
 pts=[];faces=[]
 for i in range(n+1):
  for j in range(m+1):
   t=i/n;u=j/m
   p,col=fn(t,u*2*pi)
   pts.append((p,col,(u,t) if grainAxis is None else (grainAxis[i],u)))
   if i and j:
    a=i*(m+1)+j
    q=(a-m-2,a-m-1,a,a-1)
    faces.append(q[::-1] if reverse else q)
 # The socket, shoulder and nocks have more loops than the long middle
 # of the stave. Parameterize by distance so the knots retain their scale.
 if kind==0 and n>2:
  path=[Vector(pts[i*(m+1)][0]) for i in range(n+1)]
  dist=[0.]
  for a,b in zip(path,path[1:]):dist.append(dist[-1]+(b-a).length)
  if dist[-1]>.11:
   # A single pass along a two-metre spear leaves centimetres of
   # blurred timber under the hand. Turn at a mesh ring so mirrored
   # grain stays continuous and the tangent frame never folds in a quad.
   repeats=max(1,round(dist[-1]/.468))
   ends=[min(range(n+1),key=lambda j:abs(dist[j]-dist[-1]*q/repeats)) for q in range(repeats+1)]
   vline=[0.]
   for band,(l,r) in enumerate(zip(ends,ends[1:])):
    for i in range(l+1,r+1):
     f=(dist[i]-dist[l])/max(1e-8,dist[r]-dist[l])
     vline.append(1-f if band%2 else f)
   pts=[(p,c,(uv[0],vline[i//(m+1)])) for i,(p,c,uv) in enumerate(pts)]
 return build(name,kind,pts,faces)
def loft(name,kind,rings,m=16):
 def at(t,a):
  x,y,z,w,d,c=rings[round(t*(len(rings)-1))]
  return ((x+w*cos(a),y+d*sin(a),z),shade(c,.92+.09*sin(3*a+t*7)))
 tube(name,kind,len(rings)-1,m,at)
def wire(name,pts,r,col,kind=3,flat=1,m=5):
 pts=list(map(Vector,pts));frames=[];prev=None
 for i,p in enumerate(pts):
  along=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
  if prev is None:prev=Vector((0,0,1)) if abs(along.z)<.82 else Vector((1,0,0))
  v=along.cross(prev).normalized();u=v.cross(along).normalized();prev=u
  frames.append((p,u,v))
 def sample(t,a):
  p,u,v=frames[round(t*(len(pts)-1))]
  h=.85+.16*cos(a*2+len(pts)*t*2.7)+.09*sin(t*24)
  return (p+r*(u*cos(a)*flat+v*sin(a)),shade(col,h))
 tube(name,kind,len(pts)-1,m,sample)
def wrap(z,n,w,d,pitch,r,col='e9c58d',cx=0,cy=0,tilt=0,kind=3):
 path=[]
 for j in range(n*14+1):
  a=j*pi/7
  path.append((cx+w*cos(a),cy+d*sin(a),z+pitch*j/14+tilt*cos(a)+.0012*sin(a+.45)))
 wire('Waxed lashing',path,r,col,kind)
# The four families share actual game contacts. Each gets a different
# haft, poll and edge section. Values are measured from the dominant palm.
def pigment(*p):return p[style]
def sgn(v):return 1 if v>=0 else -1
def power(v,n):return sgn(v)*abs(v)**n
def profileAt(z):
 i=next((i for i in range(len(profile)-1) if z<=profile[i+1][0]),len(profile)-2)
 l=profile[i];r=profile[i+1];t=clamp((z-l[0])/(r[0]-l[0]))
 def slope(i,k):
  a,b=profile[max(0,i-1)],profile[min(i+1,len(profile)-1)]
  return (b[k]-a[k])/(b[0]-a[0])
 return [l[k]*(1-t*t*(3-2*t))+r[k]*(t*t*(3-2*t))+(r[0]-l[0])*t*(1-t)*((1-t)*slope(i,k)-t*slope(i+1,k)) for k in (1,2,3)]

# Load the workshops into separate scopes. Each uses the same unit, UV,
# packed buffer and vertex colour conventions as the live equipment.
def workshop(script):
 scope=globals() if script=="staves.py" else dict(globals())
 path=root/'implements'/script
 exec(compile(path.read_text(),str(path),'exec'),scope)
 return scope
hafts=workshop('hafts.py')
points=workshop('points.py')
staves=workshop('staves.py')
for style,(woodtone,hideTone,lip,gold,accent) in enumerate([
 ('efbd7c','784022','ac6237','e7be89','5f3827'),
 ('864124','342228','62312a','dcc49e','ce462a'),
 ('b87a4e','7b5b39','d0b386','f4dbb8','483328'),
 ('c49043','553220','df923e','ffcb74','306f73')
]):
 for scope in (hafts,points,staves):
  scope.update(style=style,woodtone=woodtone,hideTone=hideTone,lip=lip,gold=gold,accent=accent)
 model('axe',0);hafts['axe']()
 model('pick',.63);hafts['pick']()
 model('spear',1.16);points['spear']()
 model('limb',1.64);staves['bow']()
 model('arrow',1.94);points['arrow']()
# Share smooth vertices but preserve distinct normals at flaked ridges.
# Bake occlusion around the haft, under the bindings and between flakes
# once in Blender. No scene-space occlusion pass is needed at runtime.
from mathutils.bvhtree import BVHTree
def weather(collection):
 verts=[];polys=[]
 for o in collection.objects:
  m=o.data
  n=len(verts)
  verts.extend(v.co for v in m.vertices)
  polys.extend(tuple(n+i for i in p.vertices) for p in m.polygons)
 bvh=BVHTree.FromPolygons(verts,polys)
 samples=[]
 for i in range(13):
  a=i*2.399963;t=(i+.5)/13
  samples.append(Vector((cos(a)*t**.5,sin(a)*t**.5,(1-t)**.5)))
 up=Vector((0,0,1))
 span=.008 if collection.name.endswith('arrow') else .028
 for o in collection.objects:
  m=o.data
  for i,vert in enumerate(m.vertices):
   n=vert.normal
   if n.length<.5:continue
   start=vert.co+n*.00016
   q=up.rotation_difference(n)
   shadeSum=0
   for s in samples:
    _,_,_,dist=bvh.ray_cast(start,q@s,span)
    if dist!=None:shadeSum+=1-dist/span
   k=max(.42,1-.94*shadeSum/len(samples))
   pigment=m.color_attributes['pigment'].data[i]
   r,g,b,_=pigment.color
   avg=(r+g+b)/3
   pigment.color=(k*(.84*r+.16*avg),k*(.88*g+.12*avg),k*(.91*b+.09*avg),1)
data=bytearray()
for name,collection in models.items():
 weather(collection)
 records={};indices=[]
 for obj in collection.objects:
  m=obj.data;m.calc_loop_triangles()
  corners=m.corner_normals if m.get('sharpFlint') else None
  for tri in m.loop_triangles:
   if tri.area<1e-12:continue
   # Two different tips may collapse into one after fixed-point export.
   # Reject triangles with no area at the precision the player sees.
   xyz=[tuple(round(a*16000) for a in m.vertices[i].co) for i in tri.vertices]
   x,y,z=xyz
   u=[b-a for a,b in zip(x,y)];v=[b-a for a,b in zip(x,z)]
   if all(u[k]*v[k-1]==v[k]*u[k-1] for k in range(3)):continue
   for l in tri.loops:
    i=m.loops[l].vertex_index
    vert=m.vertices[i];x,y,z=vert.co;nx,ny,nz=corners[l].vector if corners is not None else vert.normal if m.polygons[tri.polygon_index].use_smooth else tri.normal
    if nx*nx+ny*ny+nz*nz<.99:nx,ny,nz=tri.normal
    col=m.color_attributes['pigment'].data[i].color[:3]
    uv=m.uv_layers[0].data[l].uv

    assert nx*nx+ny*ny+nz*nz>.99,(x,y,z,name,obj.name,i)
    assert max(map(abs,(x,y,z)))<2.047, (x,y,z,name,obj.name,i)
    key=struct.pack('<3h3b3B2H',*(round(i*16000) for i in (x,z,-y)),*(round(i*127) for i in (nx,nz,-ny)),*(round(i*255) for i in col),*(round(i*65535) for i in uv))
    indices.append(records.setdefault(key,len(records)))
 assert len(records)<65536,name
 print(name,len(records),'vertices',len(indices)//3,'triangles')
 data.extend(struct.pack('<II',len(records),len(indices)))
 data.extend(b''.join(records));data.extend(struct.pack('<%dH'%len(indices),*indices))
(dst/'toolforms.bin').write_bytes(data)
# Assembled rest pose in the .blend matches the mirrored game rig.
for style in range(4):
 model('Reflected bow limb',1.64)
 for ob in models[f'{style}-limb'].objects:
  copy=ob.copy();copy.scale.z=-1;current.objects.link(copy)
 wire('String under tension',[(0,.184,-.71),(0,.184,.71)],.0017,'d8bb84')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'implements'/'toolsmith.blend'),compress=True)
