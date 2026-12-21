"""Bake the First Shore hearth and modular palm huts. Blender 4.x, metres.
Coordinates are X across the front, Y inland and Z vertical. No dependencies.
Run blender -b --factory-startup --python-exit-code 1 --python art/camp.py.
"""
import bpy, math, random, struct
from math import sin, cos, pi, sqrt
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
rng=random.Random(4377)
rr=rng.uniform
T=2*pi
V=Vector
def tint(hexval,k=1):
 return tuple(min(1,k*((v/255+.055)/1.055)**2.4) for v in bytes.fromhex(hexval))
def add(color,w=.15):return tint(color,rr(1-w,1+w))
# One mesh per material, with unique silhouette, grain and baked corner shadows.
materials=[]
for i,label in enumerate(['Split fieldstone','Bark','Fibre','Thatch','Coals','Ash and pitch']):
 mat=bpy.data.materials.new(label);mat.use_nodes=True
 nodes=mat.node_tree.nodes
 bsdf=nodes.get('Principled BSDF')
 attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Ground';attr.location=(-462,154)
 mat.node_tree.links.new(attr.outputs[0],bsdf.inputs['Base Color'])
 bsdf.inputs['Roughness'].default_value=.92
 if i==4:
  mat.node_tree.links.new(attr.outputs[0],bsdf.inputs['Emission Color'])
  bsdf.inputs['Emission Strength'].default_value=1.38
 materials.append(mat)
def start(name):
 global models,data
 data=[([],[],[],[]) for _ in materials]
def tube(m,n,count,sample,wrap=True):
 points,faces,uvs,colours=data[m]
 stride=count+int(wrap)
 for j in range(n):
  for i in range(stride):
   u=i/count if wrap else i/(count-1)
   p,c,v=sample(j,T*u if wrap else u)
   k=len(points);points.append(V(p));colours.append(c);uvs.append((u,v))
   if i*j:faces.append((k-1-stride,k-stride,k,k-1))
def rod(a,b,r,s=None,m=1,t='987055',rings=4,n=7,bend=0,rough=.043,wood=False):
 a,b=V(a),V(b);s=s if s!=None else r*.89
 axis=(b-a).normalized();az=axis.orthogonal().normalized();ay=axis.cross(az);phase=rr(0,T)
 length=(b-a).length;h=rr(.89,1.08)
 def sample(j,q):
  u=max(0,min(1,(j-1)/(rings-1)))
  end=j in (0,rings+1)
  d=(r+(s-r)*u)*(1+rough*(sin(q*3+phase)+.61*sin(q*5+u*5)+.6*cos(q*2-u*4)))*(.008 if end else 1)
  pt=a.lerp(b,u)+az*(bend*sin(u*pi)+cos(q)*d)+ay*(sin(q)*d)
  if wood:
   pt+=axis*(.033*cos(q*4+phase)*d/r)
   heat=sin(pi*u)
   v=rr(.64,.99)*(1.2-.45*heat)
   c='dbad70' if end else t if u<.24 or u>.89 else '564238' if u<.36 or u>.69 else '302a26'
  else:c=t;v=h*(1+rough*2.35*sin(5*q+phase)+.068*cos(j*2.1+q))
  return pt,tint(c,v),length*u/(r*8)
 tube(m,rings+2,n,sample)
def rock(x,y,z,rx,ry,h,mat,color,angle,rings=6,n=10):
 # Rounded rubble with cloven planes, a soil line and smoke on the inward face.
 xx=rr(.63,.94);yy=rr(.52,.94);roll=rr(-.31,.31);w=rr(-.13,.14);offset=rr(0,T)
 def sp(v,c):return math.copysign(abs(v)**c,v)
 def sample(j,q):
  a=pi*(j/rings-.5);k=sp(cos(a),yy)
  d=1+.07*sin(3*q+offset)+.08*cos(4*q+a*3)+.052*sin(7*q+a*7+offset)
  u=sp(cos(q),xx)*k*d;v=sp(sin(q),xx)*k*d
  elev=sp(sin(a),yy)
  elev=min(.9+.13*sin(offset)+v*.076,elev+.097*k*cos(q*6+offset)) +u*roll+v*w
  pos=(x+rx*u*cos(angle)-ry*v*sin(angle),y+rx*u*sin(angle)+ry*v*cos(angle),z+elev*h)
  value=(.8+.22*elev+.22*u+.12*cos(q*7+a*8)) if mat==0 else .96+rr(-.29,.21)
  return pos, tint(color,value),j/rings
 tube(mat,rings+1,n,sample)
def tie(x,y,z,r,tilt=.02):
 for k in range(3):
  def ring(j,q):
   a=j*T/10
   b=r+.009*cos(q)
   return (x+b*cos(a),y+b*sin(a),z+.018*k-.009*sin(q)+tilt*sin(a+k*.2)),tint('dca967',1+.24*cos(q)),j*.2
  tube(2,11,4,ring)
def hearth():
 rock(0,0,-.021,.535,.508,.096,5,'49413b',0,6,20)
 for i in range(13):
  a=T*i/13+.019*sin(i*3);d=.485+rr(-.025,.018)
  h=rr(.096,.155)
  rock(d*cos(a),d*sin(a),h*.34,rr(.101,.144),rr(.122,.152),h,0,rng.choice(['ab9f8d','84786b','737476','bdad97','918273']),a)
 for j in range(88):
  a=j*2.39;r=.037*sqrt(j);s=rr(.011,.056)
  rock(r*cos(a),r*sin(a),rr(.066,.099),s,s*.75,s*.75,4 if j%3 else 5,rng.choice(['fb550e','b02004','ff8929','ea3706']) if j%3 else '6b6053',a,3,5)
 # Stagger the supports so the wood is stacked over a low bed of ash.
 for j in range(4):
  angle=.51+j*1.41
  for sign in (-1,1):
   if j==3 and sign<0:continue
   cross=V((cos(angle),sin(angle),rr(-.051,.051)))
   r=.067-j*.007
   c=V((-sin(angle)*sign,cos(angle)*sign,0))*(.15-j*.016)+V((0,0,[.141,.249,.356,.439][j]))
   a=c-cross*(.344-j*.031);b=c+cross*(.342-j*.037)
   rod(a,b,r,r*.865,1,'967151',9,10,rr(-.015,.015),.101,True)
   for i in range(6):
    theta=T*i/6+rr(-.27,.13)
    d=V((-sin(angle)*cos(theta),cos(angle)*cos(theta),sin(theta)))
    cinder=c+d*(r*.907)
    rod(cinder-cross*rr(.06,.17),cinder+cross*rr(.07,.16),rr(.003,.007),.0025,4,rng.choice(['da5108','952106','ff6a0a']),4,4,.006,.12)
 # Smouldering split edges and ashy, exfoliating bark caught on the firewood.
   for i in range(6):
    theta=i*T/6+.64
    d=V((-sin(angle)*cos(theta),cos(angle)*cos(theta),sin(theta)))
    edge=c+d*r*.94
    rod(edge-cross*rr(.12,.23),edge+cross*rr(.092,.188),.012,.006,5,rng.choice(['2f2826','635951','796f60','453d33']),4,5,.008,.23)
 for j in range(11):
  a=j*2.4
  rod((.289*cos(a),.289*sin(a),.102),(-.082*cos(a),-.074*sin(a),rr(.16,.29)),.012,.007,5,'766458',3,5,.02)
def frame():
 for x in (-1.133,1.133):
  for y in (-1.133,1.133):
   # Frapping turns cinch down the paired diagonal braces.
   for j in range(4):
    z=1.927+j*.02
    rod((x-.093,y+.085,z),(x+.093,y+.085,z+.043),.011,.010,2,'a78654',3,5,.009)
    rod((x-.093,y-.085,z),(x+.093,y-.085,z+.043),.011,.010,2,'a78654',3,5,.009)
   tie(x,y,1.89,.093,.017)
   tie(x,y,.155,.091,.012)
   # Flared weathered foot and coir bed prevent soil undermining the sill.
   rod((x,y,-.29),(x,y,.176),.112,.094,1,'664839',5,9,.013,.105)

  for y in (-1.133,1.133):
   rod((x,y,-.55),(x,y,2.27),.083,.067,1,'946f52',8,9,.017)
   tie(x,y,2.01,.087)
   tie(x,y,1.71,.085,.011)
   tie(x,y,.23,.088)
   # Cross lashing over the joint between top rails and uprights.
   for r in (-1,1):
    for k in range(3):
     o=.009*k
     rod((x-.065*r,y+.066,1.99+o),(x+.059*r,y+.078,2.24+o),.009,.008,2,'cdab78',4,4,.008)
     rod((x+.074,y-.095*r,2.04+o),(x+.079,y+.07*r,2.24+o),.009,.009,2,'bfa16f',4,4,.006)
   for side in (-1,1):
    p=(x*.66,y,2.126) if side==1 else (x,y*.66,2.126)
    rod((x,y,1.686),p,.045,.052)
  rod((x,-1.229,2.126),(x,1.229,2.126),.069)
  rod((-1.221,x,2.2),(1.221,x,2.2),.069)
  # Low threshold rails sit at the soil line. Open centres retain real terrain.
  rod((x,-1.16,.012),(x,1.16,.012),.049,.049,1,'84634a')
  rod((-1.16,x,.012),(1.16,x,.012),.049,.049,1,'84634a')
def hurdle(lo,hi):
 length=hi-lo
 count=7 if length>1 else 3
 for j in range(count):
  x=lo+(hi-lo)*j/(count-1)
  rod((x,0,-.295),(x+.012*sin(8*j),0,2.113),.031,.024,1,'ac8554',6,6,.007)
 # Springy split strips wrap in alternate directions around the stakes.
 h=-.173
 for j in range(60):
  size=rr(.041,.059)
  h+=size
  if h>2.112:break
  phase=pi*(j%2)
  col=rng.choice(['ab8553','be995c','94733d','b49358','c29854','af8752','8c774d'])
  # Banded courses of bark side out, with a plait at the toe and head.
  if j in (8,12,35,39):col='6c4930'
  elif 8<j<12 or 35<j<39:col='c5965e' if j%2==0 else 'dfbb7e'
  elif j<7:col=rng.choice(['54422e','6b4d34','79634b'])
  def weave(k,q):
   u=k/((count-1)*2)
   # A flattened fibre cross-section with dents and frays in the silhouette.
   a=math.copysign(abs(sin(q))**.45,sin(q))
   d=a*(size*.51+.001*sin(3*j+4*k))
   return (lo-.021+u*(length+.042),.038*cos(u*pi*(count-1)+phase)+cos(q)*.009,h+d+.006*sin(5*u+.61*j)+.008*sin(12*u+2)),tint(col,.74+.16*cos(q*2)+.11*sin(k)),u*length
  tube(2,(count-1)*2+1,4,weave)
 for i in range(count):
  x=lo+(hi-lo)*i/(count-1)
  for side in (-1,1):
   for j in range(2):
    a=x-.013+.023*j
    rod((a,side*.047,-.13),(a,side*.047,2.1),.012,.011,2,'856239',5,5,.008)
 # Woven herringbone at the ends arrests unravelling.
 for side in (-1,1):
  for j in range(count):
   x=lo+(hi-lo)*j/(count-1)
   for z in (.315,1.72):
    for k in (-1,1):
     rod((x-.051*k,.063*side,z-.066),(x+.051*k,.063*side,z+.064),.011,.01,2,'6a492d',3,5,.004)
 for h in (.18,1.884):
  rod((lo-.02,.053,h),(hi+.02,.053,h),.024,.021,1,'ae845b')
def gateway():
 for s in (-1,1):
  x=.601*s
  rod((x,0,-.28),(x,0,2.15),.066,.062,1,'b68d5e',5,9)
  tie(x,0,1.928,.066)
  tie(x,0,.17,.078)
  for side in (-1,1):
   for j in range(4):
    for k in (-1,1):
     rod((x-.094*k,side*.074,1.943+j*.016),(x+.094*k,side*.074,2.095+j*.016),.009,.008,2,'cbaa70',3,5,.014)
  if s<0:hurdle(-1.045,-.66)
  else:hurdle(.66,1.045)
 rod((-.81,0,2.038),(.858,0,2.038),.068,.068)
def roof():
 # Hipped faces meet neighbours at a shared eave without crossing ridges.
 for j in range(4):
  a=j*pi*.5
  def pt(x,y,h):return (x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),h)
  rod(pt(1.134,1.134,2.217),(0,0,3.012),.058,.046,1,'986947')
  rod(pt(0,1.136,2.217),(0,0,3.012),.05,.037,1,'af815b')
  for row in range(7):
   d=1.19-.165*row
   h=3.14-.681*d
   rod(pt(-d,d,h-.101),pt(d,d,h-.101),.029,.026,1,'ad804e',3,6)
   count=round(22*d)
   dr=max(.024,d-.34)
   for m in range(count):
    u=-1+2*m/count
    # Fold in each leaf bundle. Top strata overlap the exposed course below.
    color=rng.choice(['a1814b','7a7542','81743f','ba9966','b99359','94874a','a7935b','a79857'])
    length=rr(.052,.15)
    def blades(l,t):
     along=l/2;r=dr+(d-dr)*along
     x=(u+(t*2.47-.23)/count)*r
     y=r+length*along**3+.014*cos(t*5+m)
     z=3.088+row*.014-.681*r-.136*along**4+.017*sin(t*pi)+.018*sin(t*7+row+m)
     return pt(x,y,z),tint(color,.49+.47*along+.26*sin(t*pi)),along
    tube(3,3,4,blades,False)
    # Ragged narrow ends, with exposed edges lifted by the wind.
    if row<3 or m%2:
     q=(u+.77/count)
     v=rr(.03,.092)
     def straw(k,t):
      f=k*.5;r=d-.098+(.174+v)*f
      return pt((q+(t-.5)*.81/count)*r,r+.014*sin(m*3),3.124+row*.014-.681*r-.087*f**3+.006*cos(t*6)),tint(color,.68+.53*f+.22*sin(t*pi)),f
     tube(3,3,3,straw,False)
    # Fringed, naturally split fronds, drooping beyond the lowest course.
    for strand in range(3 if row<2 else 1):
     hue=rng.choice(['ceb07a','917248','a68655','cda46b','847448'])
     center=u+(strand*.62+rr(.04,.44))/count
     span=rr(.118,.27) if row==0 else rr(.07,.17)
     hang=rr(.086,.202) if row==0 else rr(.048,.105)
     lean=rr(-.04,.04)
     def strips(k,t):
      f=k*.5; r=d-.116+span*f
      return pt((center+(t-.5)*.51/count)*r+lean*f,d-.116+span*f,3.124+row*.014-.681*r-hang*f*f+.012*sin(t*pi)),tint(hue,.56+.42*f+.1*sin(t*pi)),f
     tube(3,3,3,strips,False)
  # Hip rolls close each junction with a bound bundle along the ridge.
  for k in range(5):
   col=rng.choice(['8e713f','99865a','8e7c48','a98345'])
   q=rr(-.053,.053)
   rod(pt(1.229+q,1.229-q,2.268+rr(-.064,.021)),pt(.06+q,.06-q,3.126),.034,.029,3,col,6,6,.023)

 rock(0,0,3.126,.21,.21,.157,3,'b79554',0,4,10)
 tie(0,0,3.246,.143,.016)
 for j in range(12):
  a=j*T/12
  rod((.083*cos(a),.083*sin(a),3.12),(.119*cos(a),.119*sin(a),3.29+rr(0,.085)),.021,.011,2,'d9b372',3,5)
# Beyond 18 m keep the roofline, door clearance and cast-shadow silhouette.
def distant_frame():
 for x in (-1.133,1.133):
  for y in (-1.133,1.133):
   rod((x,y,-.55),(x,y,2.27),.083,.067,1,'946f52',2,6)
   rod((x,y,1.686),(x*.66,y,2.126),.045,.052,1,'976848',2,4)
   rod((x,y,1.686),(x,y*.66,2.126),.045,.052,1,'966844',2,4)
  rod((x,-1.229,2.126),(x,1.229,2.126),.069,None,1,'986f52',2,6)
  rod((-1.221,x,2.2),(1.221,x,2.2),.069,None,1,'976c51',2,6)
def distant_wall(lo,hi):
 for j in range(14):
  h=-.087+j*.16
  col=rng.choice(['ab8553','be995c','94733d','b49358','c29854','af8752','8c774d'])
  def panel(k,q):
   u=k/4
   return (lo+(hi-lo)*u,.054*cos(q),h+.094*sin(q)),tint(col,.72+.145*sin(k*2)),u*3
  tube(2,5,4,panel)
 for x in (lo,hi):rod((x,0,-.22),(x,0,2.13),.04,.04,1,'9b784b',2,5)
def distant_gate():
 distant_wall(-1.06,-.61);distant_wall(.61,1.06)
 rod((-.81,0,2.038),(.858,0,2.038),.068,.068,1,'936645',2,5)
def distant_roof():
 for j in range(4):
  a=j*pi*.5
  def pt(x,y,h):return (x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),h)
  rod(pt(1.134,1.134,2.217),(0,0,3.012),.058,.046,1,'986947',2,5)
  for m in range(15):
   color=rng.choice(['a1814b','7a7542','81743f','ba9966','b99359','94874a','a7935b','a79857'])
   def flap(k,t):
    y=.04+k*.612
    return pt(y*(-1+(m+t*1.17-.09)/7.5),y+.018*sin(m*3+k),3.14-.718*y+.024*sin(t*pi)),tint(color,.89+.18*sin(t*pi)),k/2
   tube(3,3,3,flap,False)
 rock(0,0,3.16,.19,.19,.176,3,'b79554',0,3,7)
datafile=bytearray()
shapes=[('Stone circle',hearth),('Frame',frame),('Wattle',lambda:hurdle(-1.048,1.048)),('Doorway',gateway),('Thatch',roof)]
shapes+=[('Frame LOD',distant_frame),('Wattle LOD',lambda:distant_wall(-1.05,1.05)),('Doorway LOD',distant_gate),('Thatch LOD',distant_roof)]
for id,(name,fn) in enumerate(shapes):
 start(name);fn()
 collection=bpy.data.collections.new(name);bpy.context.scene.collection.children.link(collection)
 assembled=[];triangles=[];objects=[]
 for kind,(pts,faces,uv,colors) in enumerate(data):
  if not pts:continue
  m=bpy.data.meshes.new(name+' • '+materials[kind].name)
  m.from_pydata(pts,[],faces);m.update()
  paint=m.color_attributes.new(name='Ground',domain='POINT',type='FLOAT_COLOR')
  tex=m.uv_layers.new(name='Twine')
  for i,l in enumerate(m.loops):tex.data[i].uv=uv[l.vertex_index]
  for face in m.polygons:face.use_smooth=kind!=4
  m.materials.append(materials[kind]);m.calc_loop_triangles()
  obj=bpy.data.objects.new(m.name,m);collection.objects.link(obj)
  obj.location.x=(id if id<5 else id-4)*3.1
  if id>=5:obj.location.y=3.45
  base=len(assembled);assembled.extend(pts)
  triangles.extend(tuple(i+base for i in t.vertices) for t in m.loop_triangles)
  objects.append((m,kind,paint,uv,colors))
 tree=BVHTree.FromPolygons(assembled,triangles,all_triangles=True)
 up=V((0,0,1))
 datafile.extend(struct.pack('<B',len(objects)))
 for m,kind,paint,uv,colors in objects:
  datafile.extend(struct.pack('<BHH',kind,len(m.vertices),len(m.loop_triangles)))
  for v,c,tex in zip(m.vertices,colors,uv):
   n=v.normal.normalized()
   if n.length<.5:n=up
   # Some intentionally two-sided thatch and weave surfaces have little
   # clearance. Keep a little diffuse fill under the overlapping leaves.
   occ=0
   if kind!=4:
    rot=up.rotation_difference(n)
    for k in range(7):
     a=k*2.3999;r=sqrt((k+.5)/7)
     _,_,_,hit=tree.ray_cast(v.co+n*.001,rot@V((cos(a)*r,sin(a)*r,sqrt(1-r*r))),.174)
     if hit!=None:occ+=1-hit/.174
   cv=[max(.0,min(1,u*max(.33,1-occ*.1))) for u in c]
   paint.data[v.index].color=(*cv,1)
   x,y,z=v.co
   datafile.extend(struct.pack('<3h3b3B2h',*(round(u*8000)for u in (x,z,-y)),*(round(127*u)for u in (n.x,n.z,-n.y)),*(round(255*sqrt(u)) for u in cv),*(round(u*1024)for u in tex)))
  for tri in m.loop_triangles:datafile.extend(struct.pack('<3H',*tri.vertices))
 print(name,len(assembled),len(triangles),len(datafile))
binary=root.parent/'dist/play'/'camp-forms.bin'
cache=binary.with_suffix('.tmp')
cache.write_bytes(datafile);cache.replace(binary)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'settlement'/'camp.blend'),compress=True)
