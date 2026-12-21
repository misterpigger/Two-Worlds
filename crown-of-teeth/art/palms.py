import numpy as np,json,base64
s=json.load(open('dist/fighters.json'))
B=base64.b64decode(s['buffers'][0]['uri'].split(',')[1])
def read(k):
 a=s['accessors'][k];b=s['bufferViews'][a['bufferView']];return np.frombuffer(B,dtype={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[a['componentType']],count=a['count']*{'VEC3':3,'VEC4':4,'VEC2':2,'SCALAR':1,'MAT4':16}[a['type']],offset=b.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
m=s['meshes'][0]['primitives'][0];a=m['attributes']
p=read(a['POSITION']);uv=read(a['TEXCOORD_0']);norm=read(a['NORMAL']);idx=read(m['indices']).reshape(-1,3)
# Blender -b -t 2 -P art/palms.py. The bind mesh keeps its original skin indices.
import bpy, math, mathutils
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True)
ids=np.flatnonzero(abs(p[:,0])>.59)
mapping=np.full(len(p),-1)
mapping[ids]=np.arange(len(ids))
faces=mapping[idx]
faces=faces[(faces>=0).all(axis=1)]
pts=p[ids]*1000
x,y,z=pts.T
x=abs(x)
D=norm[ids]
up=np.maximum(D[:,1],0)
down=np.maximum(-D[:,1],0)
def bell(a,b):
 return np.exp(-((a/b)**2))
def g(cx,cz,rx,rz):
 return bell(x-cx,rx)*bell(z-cz,rz)
def sat(x):return np.clip(x,0,1)
fade=sat((x-650)/65)
# Opponens pad, heel of palm and cupped centre.
thenar=g(780,62,31,20)
heel=g(783,0,35,13)
disp=down*(2.15*thenar+1.6*heel-1.6*g(793,28,30,17))
pads=down*(thenar+heel)
red=0*x
nail=0*x
groove=0*x
# Millimetres in the T pose. Fan the extensors from the wrist to each MCP.
for a,b,c,d,h,w,l in [(840,870,897,927,66,12,1462),(844,883,914,945,36,13,1459),(840,874,903,933,14,11,1451),(833,857,875,898,-5,9,1437)]:
 local=bell(z-h,w)*bell(y-l,19)
 q=sat((x-706)/(a-706))
 line=h*q+(21+.29*(h-21))*(1-q)
 tendon=bell(z-line,4)*bell(x-775,64)
 disp+=up*(1.12*tendon+2.03*g(a-6,h,10,9)-.6*g(a-13,h+w,17,5))
 flex=bell(x-b,5.7)+.77*bell(x-c,4.4)
 crease=local*(bell(x-a-3,3.8)+bell(x-b-2,2.1)+bell(x-c-1,2.2))
 belly=local*(bell(x-(a+b)/2,11)+bell(x-(b+c)/2,8)+bell(x-d+8,7))
 pad=down*belly
 disp+=(up*.9+.32)*local*flex-.79*crease+.93*pad-.57*belly
 red+=local*(.7*flex+bell(x-a,11))*.71
 pads+=pad
 groove+=crease*(.45+.53*down)
 # Camber of the nail and its sidewalls.
 bed=sat((up-.22)*1.5)*np.exp(-((z-h)/(w*.56))**4)*sat((x-(d-19))/4)
 nail+=bed
 disp-=.56*bed
disp+=down*.95*g(833,94,12,8)-.63*g(813,84,5,7)
red+=g(814,82,9,8)*.7
nail+=sat((D[:,1]+D[:,2]*.55-.46)*2)*g(843,102,10,7)
# Radial styloid and wrist.
disp+=1.3*g(727,-1,10,9)+.72*g(728,49,12,8)-.67*down*bell(x-739,3)
disp*=fade
new=pts*.001+D*(disp[:,None]*.001)
def mesh(coords):
 m=bpy.data.meshes.new('Hands')
 m.from_pydata(coords.tolist(),[],faces.tolist())
 m.update()
 data=np.empty(len(ids)*3,'f')
 m.vertices.foreach_get('normal',data)
 return m,data.reshape(-1,3)
_,oldN=mesh(pts*.001)
m,N=mesh(new)
obj=bpy.data.objects.new('Manus | heel, extensor tendons and nail beds',m)
bpy.context.scene.collection.objects.link(obj)
basis=obj.shape_key_add(name='Original')
for i,c in enumerate(pts*.001):basis.data[i].co=c
key=obj.shape_key_add(name='Palm and digit relief',from_mix=False)
for i,c in enumerate(new):key.data[i].co=c
key.value=1
for t in m.polygons:t.use_smooth=True
# Cosine hemisphere contact bake at 2.8 cm. Keep the two sides of UV seams together.
tree=BVHTree.FromPolygons(new.tolist(),faces.tolist(),all_triangles=True)
V=mathutils.Vector
rays=24
dirs=[V((math.sqrt(u)*math.cos(i*2.39996),math.sqrt(u)*math.sin(i*2.39996),math.sqrt(1-u))) for i in range(rays) for u in [(i+.5)/rays]]
ao=[]
for pt,n in zip(new,D):
 q=V(n).to_track_quat('Z','Y')
 orig=V(pt)+V(n)*.00023
 hits=[tree.ray_cast(orig,q@ray,.028)[3] for ray in dirs]
 ao.append(sum(1-d/.028 for d in hits if d)/rays)
mask=np.column_stack((sat(np.array(ao)*1.12+groove*.46),sat(red),sat(pads),sat(nail)))
a=m.color_attributes.new(name='Cavity, circulation, pads, keratin',type='FLOAT_COLOR',domain='POINT')
a.data.foreach_set('color',np.ascontiguousarray(mask,'f').ravel())
bpy.ops.wm.save_as_mainfile(filepath=bpy.path.abspath('//art/hands.blend') if bpy.data.filepath else __import__('os').path.abspath('art/hands.blend'),compress=True)
data=np.zeros((len(ids),9),'<i2')
data[:,0]=ids
data[:,1:4]=np.rint((new-p[ids])*1e6)
data[:,4:7]=np.rint(np.clip(N-oldN,-.99,.99)*32767)
data.view('u1')[:,14:]=np.rint(mask*255)
open('dist/palms.bin','wb').write(data.tobytes())
print('Hands',len(ids), np.max(abs(disp)),np.mean(mask,axis=0))
