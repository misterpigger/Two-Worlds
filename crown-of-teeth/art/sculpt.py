"""blender -b -t 4 --python art/sculpt.py -- 3
Generate editable subdivision cages with attribute layers for the in-game joints.
Blender is Z up. Game coordinates are X, Z, -Y. No imported game assets.
"""
import bpy,json,sys,re,struct,gzip
from pathlib import Path
from math import *
from mathutils import Vector
out=Path(__file__).resolve().parents[1]/'dist'
sys.path.insert(0,str(Path(__file__).parent))
import rex,herbivores,theropods,defended,silhouettes
sculptors={m:mod.adapt for mod in (herbivores,theropods,defended) for m in mod.MARKS}
assert len(sculptors)==29
stage=int(sys.argv[-1]) if '--' in sys.argv else 3
def read(name):return (out/name).read_text()
def literal(text):
 import ast
 return ast.literal_eval(text)
profiles=literal(read('range.js').split('const stock=')[1].split('.map(')[0])
axial=json.loads(read('fauna.js').split('const axial=')[1].split('\n')[0])
shapes={s:literal(read('fauna.js').split('const '+s+'=')[1].split('\n')[0]) for s in ['long','graze','hunt','walkeri']}
bpy.ops.wm.read_factory_settings(use_empty=True)
def rgb(c):return Vector([((c>>s&255)/255)**2.2 for s in [16,8,0]])
def cl(x):return max(0,min(1,x))
def gauss(x,c,w):return exp(-((x-c)/w)**2)
def ramp(x):return cl(x)**2*(3-2*cl(x))
# P. walkeri / ROM 768. Angled premaxillary edge and domed nasal roof
# follow the skull through the hollow of the crest. Colour is speculative.
def walkeri(name,s,c,w,h,y,z):
 x=w*s
 r=abs(s)
 Y=y+c*h
 if name=='mantle':
  # Narrow dorsal ridge over the neural spines. The tail has a deep,
  # laterally flattened base with paired longitudinal muscle bellies.
  tail=ramp((-z-.72)/.9)
  upper=gauss(c,.55,.31)
  x*=1-.15*upper*tail+.072*gauss(c,-.24,.32)*tail
  Y+=h*(.051*gauss(c,.99,.049)-.047*gauss(c,-.96,.14))
  blade=gauss(z,.78+.275*c,.168)*gauss(c,.01,.58)
  pelvis=gauss(z,-.45-.14*c,.42)*gauss(c,.04,.68)
  hollow=gauss(z,.084-.16*c,.161)*gauss(c,.01,.44)
  ribs=gauss(z,.31,.32)*r**5
  cord=gauss(c,.069+.172*sin(z*6),.17)*gauss(z,1.43,.48)
  fold=sin(63*z+19*c+sin(7*c))*gauss(z,1.44,.34)*gauss(c,-.39,.51)
  x*=1+.132*blade+.08*pelvis-.102*hollow+.016*ribs*sin(29*z+4*c)+.09*cord+.022*fold
  Y-=.041*gauss(z,1.42,.27)*gauss(c,-1,.21)
  # Higher neural spine table above the pelvis, brachial fold and
  # sternum hanging between the narrow load-bearing forelimbs.
  Y+=.122*gauss(z,-.51,1.04)*ramp((c-.16)*1.21)
  Y+=.061*gauss(z,.34,.41)*ramp((c-.12)*1.42)
  Y-=.047*gauss(z,.47,.42)*gauss(c,-.98,.17)
  x*=1+.102*gauss(z,-1.02,.52)*gauss(c,-.37,.28)
  x*=1-.119*gauss(z,.83,.31)*gauss(c,-.46,.46)
  # Enclose the back of the jaw in the gular skin. The ventral
  # surface meets the dentary behind the orbit, not at the eye.
  Y-=.119*gauss(z,1.68,.145)*gauss(c,-.94,.39)
  x*=1+.054*gauss(z,1.68,.11)*gauss(c,-.31,.42)
  Y-=.064*gauss(z,1.24,.18)*ramp(-c)
  # A high transverse section over the antitrochanter contrasts with the
  # softer abdominal line. Tendon sheet taper runs to the end of the tail.
  Y+=.077*gauss(c,.98,.18)*gauss(z,-.3,1.05)
  Y+=.044*gauss(c,-.98,.17)*gauss(z,.112,.52)
  Y+=.142*gauss(c,.93,.28)*gauss(z,1.14,.42)
  Y+=.16*gauss(z,-3.84,1.58)
  x*=1+.152*gauss(z,-1.69,1.23)*gauss(c,-.23,.49)
  x*=1+.101*gauss(z,1.27,.31)*gauss(c,.15,.56)
  # Quiet countershading broken by pigment at the shoulder and
  # around the flanks. Keep the dermal texture visible at a distance.
  flow=.14*sin(3.88*z+c)+.063*sin(12*z+3*c)+.05*cos(6*c+17*z)
  tone=rgb(0x756748)
  col=tone.lerp(rgb(0xbc9b6d),ramp((-.036-c+.31*flow)*1.99))
  col=col.lerp(rgb(0x313932),ramp((c+flow+.19)*1.88))
  col*=1+.09*fold-.34*hollow-.29*gauss(z,.56+c*.23,.064)*gauss(c,.05,.6)
  col*=1+.15*cord-.29*gauss(c,.98,.14)+.13*sin(36*z+14*c)*sin(20*c+9*z)
  col*=1-.31*ramp((c+.33)*2.1)*gauss(sin(z*6.66+flow+c),.78,.41)
  col=col.lerp(rgb(0xd0ac66),.48*gauss(c,.39+flow,.108)*ramp(.68-sin(17*z+sin(z*11))))
 else:
  lower=name=='jaw'
  if z>-.239:
   # Hollow the temporal arch where it enters the steep nasal tube.
   x=w*copysign(r**(.87 if lower else .79),s)
   Y=y+h*copysign(abs(c)**(.47 if lower or c<0 else .89),c)
   # Soft tissues cover most of the battery. Keep a mobile lower bill
   # while enclosing the jaw joint in the back of the cheek.
   if lower:
    x*=.46+.54*ramp((z+.018)/.163)
   else:
    x*=1-.086*gauss(z,-.093,.055)*ramp(-Y*7)
    Y-=.07*ramp((.197-z)/.199)*ramp((-c-.12)/.65)*ramp((z+.208)*18)
    x*=1-.045*gauss(z,.172,.03)*gauss(c,.08,.28)

  # Eye, ear opening, maxillary ridges and the bulge behind the naris.
  orbit=gauss(Y,0,.033)*gauss(z,.001,.038)
  brow=gauss(Y,.035-.17*z,.019)*gauss(z,.007,.08)
  arch=gauss(z,-.064-.34*Y,.021)*gauss(Y,-.039,.089)
  ear=gauss(Y,-.046,.018)*gauss(z,-.123,.013)
  temporal=gauss(Y,.026,.076)*gauss(z,-.108,.039)
  ridge=gauss(Y,-.051-.212*z,.025)*gauss(z,.046,.128)
  cheek=gauss(Y,-.107-.184*z,.055)*gauss(z,.028,.12)
  groove=gauss(Y,-.067-.29*z,.011)*gauss(z,.154,.096)
  pit=gauss(z,.288,.021)*gauss(Y,-.132,.014)
  growth=.5+.5*sin(195*z+38*Y+.96*cos(73*Y))
  stria=sin(113*z+18*Y+sin(Y*49))
  if not lower:
   x*=1+.081*brow+.107*cheek-.106*orbit+.053*arch-.113*temporal-.14*pit+.065*ridge
   x*=1+.023*stria*gauss(z,-.116,.124)-.114*ear-.042*groove
  mottle=sin(z*48+9*Y)*cos(Y*78-7*z)
  col=rgb(0x655841).lerp(rgb(0xc9ac83),ramp((-.118-Y-.201*z)*7))
  col*=1+.1*stria*gauss(z,-.069,.12)+.108*mottle
  col*=1+.33*brow-.69*orbit+.26*arch-.25*temporal-.85*pit-.84*ear-.3*groove
  col=col.lerp(rgb(0x382f24),.83*gauss(Y,.011-.34*z,.036)*gauss(z,-.032,.22))
  col=col.lerp(rgb(0xd4a869),.56*brow+.22*cheek+.47*ridge)
  horn=ramp((z-.312-.066*(Y+.12)+.004*stria)/.04)
  col=col.lerp(rgb(0x40362b)*(.71+.4*growth),horn)
  # A thin dark rim traces the moving jaw's contact surface.
  if lower:
   col*=.83+.056*stria
   col=col.lerp(rgb(0x241d19),ramp((c+.085)*2.55)*ramp((z-.021)*9.4))
   col=col.lerp(rgb(0x877151),.5*ramp((-z-.02)*8))
  else:
   col=col.lerp(rgb(0x2a2119),ramp((-c-.681)*3.9)*ramp((z-.061)*9.4))
   crown=rgb(0xb84d30).lerp(rgb(0xec9e45),.73*gauss(c,.42,.49))
   crown*=.88+.115*mottle+.11*sin(z*39+Y*21)+.16*c
   crown*=1-.32*gauss(c,.059,.19)*ramp((-z-.15)*3)-.14*gauss(c,.81,.132)
   crown=crown.lerp(rgb(0x30291f),ramp((-z-.52)*4))
   col=col.lerp(crown,max(ramp((Y-.044+.58*z)*8)*ramp((.274-z)*4.3),ramp((-z-.083)*6.43)))
   col*=1-.28*gauss(c,-.61,.3)*ramp(-z*3)-.26*gauss(Y,.051,.035)*gauss(z,-.175,.06)
 return x,Y,col

def walkeri_study():
 # The browser builds the eyelid morph and digit pads on independently
 # moving nodes. Include equivalent articulated meshes in the .blend
 # without duplicating them in the binary flight / quadruped packs.
 shell=bpy.data.objects['Crownback mantle']
 parent=shell.users_collection[0]
 parent.name='Parasaurolophus walkeri'
 rig=bpy.data.objects['Crownback • gait']
 def detail(name,bone):
  nonlocal vs,cs,fs
  data=bpy.data.meshes.new(name)
  data.from_pydata(vs,[],fs);data.update()
  paint=data.color_attributes.new(name='hide',type='FLOAT_COLOR',domain='POINT')
  for i,val in enumerate(cs):paint.data[i].color=(*val,1)
  data.materials.append(bpy.data.materials['Integument'])
  for poly in data.polygons:poly.use_smooth=True
  obj=bpy.data.objects.new(name,data);parent.objects.link(obj)
  obj.location=shell.location
  obj.vertex_groups.new(name=bone).add(list(range(len(vs))),1,'REPLACE')
  mod=obj.modifiers.new('Follow '+bone,'ARMATURE');mod.object=rig
  vs=[];cs=[];fs=[]
 def patch(steps,n,sample,flip=False):
  for i in range(steps+1):
   for j in range(n):
    x,y,z,col=sample(i/steps,2*pi*j/n)
    if i:
     k=len(vs);l=k+1 if j<n-1 else k-n+1
     quad=(k-n,l-n,l,k)
     fs.append(quad[::-1] if flip else quad)
    vs.append((x,-z,y));cs.append(col)
 vs=[];cs=[];fs=[]
 for sg in (-1,1):
  def eye(x,y,z,col):return (sg*x*1.075,2.063+y*1.075,1.845+z*1.075,col)
  def iris(r,a):
   col=rgb(0x070603 if r<.47 else 0x795125 if r<.73 else 0x291e16)
   col*=(1+.27*sin(21*a)+.31*cos(9*a))*(1-.48*sin(a))
   col=col.lerp(rgb(0xb8d7e9),cl(1-5*hypot(r*cos(a)-.32,r*sin(a)-.29)))
   return eye(.146-.011*r*r,.018*.92*r*sin(a),.023*.92*r*cos(a),col)
  def lid(u,a):
   cp,sp=cos(a),sin(a)
   x=.144+.0026*sin(12*u)-.032*u*u-.005*cp*u
   col=rgb(0x221c16).lerp(rgb(0x7d6038),cl(u*3.4)).lerp(rgb(0x3e3122),u*u)
   col*=.82+.22*cos(14*u+sp)+.123*sin(13*a)
   return eye(x-.004*cp*cp,.0151*sp*(1+u*2.9)-.0018*cp,.0211*cp*(1+u*2.41),col)
  def nasal(u,a):
   dy,dz=.0128*sin(a)*u,.026*cos(a)*u
   col=rgb(0x14100b).lerp(rgb(0x6a5638),cl((u-.56)*2.5))
   return eye(.08+.007*sin(pi*u)**2+.12*dz-.012*u**5,-.132+dy-.47*dz,.288+dz,col)
  for fn,steps in [(iris,11),(lid,9),(nasal,6)]:patch(steps,32,fn,sg<0)
  detail('Orbit and naris '+('L' if sg>0 else 'R'),'Head')
  for fore in (False,True):
   bone=('Fore' if fore else 'Hind')+('.L' if sg>0 else '.R')+' ankle'
   w=.078 if fore else .119
   def pad(x,y,z,rx,ry,rz,yaw=0,nail=False):
    col=rgb(0x251f19 if nail else 0x62503e)
    def toe(u,a):
     theta=(u-.5)*pi
     dx=rx*cos(theta)*cos(a);dz=rz*cos(theta)*sin(a)
     return (sg*(.292 if fore else .337)+x+dx*cos(yaw)+dz*sin(yaw),max(.002,y+ry*sin(theta)),(.98 if fore else -.556)+z-dx*sin(yaw)+dz*cos(yaw),col*(.76+.35*u))
    patch(10,18,toe,True)
   pad(0,.084,.013,w,.113,w*1.04)
   pad(0,.061,.041,w*1.03,.067,w*1.21)
   for j in (-1,0,1):
    length=.105 if fore else .172 if j else .222
    pad(j*w*.58,.052,length*.68,w*.454,.054,length*.62,j*.27)
    pad(j*w*.78,.04,length*1.12,w*.345,.035,length*.28,j*.27,True)
   detail('Manus '+bone if fore else 'Pes '+bone,bone)
 for obj in bpy.context.selected_objects:obj.select_set(False)
 bpy.context.view_layer.objects.active=shell;shell.select_set(True)
 bpy.context.scene.frame_set(1)
 for screen in bpy.data.screens:
  if screen!=bpy.context.screen:continue
  for area in screen.areas:
   if area.type=='VIEW_3D':
    view=area.spaces.active
    view.overlay.show_overlays=False
    view.shading.color_type='VERTEX'
    view.region_3d.view_location=shell.location+Vector((0,1.18,1.25))
    view.region_3d.view_distance=6.9
    view.region_3d.view_rotation=Vector((-1,.19,-.094)).to_track_quat('-Z','Y')

def surface_relief(model, part):
 # Convert the refined surface to editable quads for secondary sculpting.
 # Attributes and topology stay aligned with the runtime deformation loops.
 bpy.context.view_layer.objects.active=model
 bpy.ops.object.modifier_apply(modifier='Skin smoothing')
 data=model.data
 grain=data.attributes['grain'].data
 colors=data.color_attributes['hide'].data
 offsets=[]
 for p in data.vertices:
  x,neg,y=p.co
  z=-neg
  u=grain[p.index].vector.z
  col=Vector(colors[p.index].color[:3])
  relief=0
  if part=='mantle':
   central=1-ramp(abs(u)*2)
   # Broken contour bands. Match the flank to the shadowed back of
   # the animal. Ash flecks along one edge break up the large patches.
   t=(y-1.389-.27*gauss(z,1.7,.3)-.14*gauss(z,-1.55,1.1))
   v=6.28*z+1.04*sin(3.13*z+2.6*t)+.64*sin(7*t+2*z)+.46*cos(14*t+7*z)+.24*sin(19*z+4*t)
   w=sin(v)+.23*sin(2.23*v+11*t)+.18*sin(22*t+5*z)
   dorsal=ramp((t+.43+.24*abs(u))*2.36)*ramp((3.72+z)*1.8)
   col=col.lerp(rgb(0x242a24),.69*dorsal*ramp((w-.13)*2.3))
   col=col.lerp(rgb(0xa56937),.59*dorsal*gauss(w,-.71,.32)*gauss(t,.26,.45))
   sun=gauss(t,.34+.09*sin(z*9),.068)*ramp(.42+cos(v))
   sun*=ramp((1.53-z)*4.1)*ramp((z+3.46)*1.8)
   col=col.lerp(rgb(0xd3ac68),.61*sun)
   # Cervical folds wrap around the ventral surface and open out under
   # the jaw, flowing into shallow trailing wrinkles at the shoulder.
   neck=gauss(z,1.451,.318)*gauss(y,1.46,.304)*central
   P=48*z+27*y+1.14*sin(z*18-y*11)+1.2*sin(20*abs(x))
   pleat=(.41+.59*sin(P))**4
   col*=1-.58*neck*pleat
   # Blend a darker nape into the back of the head, taper beneath the
   # moving ear opening and form a series of small ventral folds.
   atlas=ramp((z-1.42)*3.58)
   col=col.lerp(rgb(0x443425),.83*atlas)
   col*=1+.19*sin(46*z+25*y)*gauss(z,1.58,.15)
   relief-=.017*atlas*ramp((y-1.67)*2.8)
   relief+=neck*(.012*sin(P-.75)-.012*pleat)
   light=gauss(y,1.19+.995*(z-1.17),.058)*gauss(z,1.47,.38)
   col=col.lerp(rgb(0xcc823e),.7*light)
   # The low segmented vertebral edge belongs to the skin, no
   # protruding separate spines. Creases continue onto the tail.
   ridge=gauss(x,0,.048)*ramp((y-1.7)*3.26)*ramp((1.52-z)*4)
   crest=sin(43*z+.58*cos(10*z))
   relief+=ridge*(.019+.017*crest)
   col=col.lerp(rgb(0xa37146),(.48+.22*crest)*ridge)
   # Soft pad over the lateral condyles, lateral thigh muscle splitting
   # down toward the front of the knee, and folds at the back of the hock.
   lateral=ramp((abs(x)-.29)*5.2)
   stifle=gauss(z,-.368+.25*(1.17-y),.056)*gauss(y,1.31,.405)*lateral
   thigh=gauss(z,-.73+.16*(1.17-y),.102)*gauss(y,1.32,.49)*lateral
   poly=gauss(z,-.271+.14*(1.03-y),.105)*gauss(y,1.22,.263)*lateral
   relief+=.041*thigh-.039*stifle+.031*poly
   col*=1-.43*stifle+.17*poly+.22*thigh
   crease=sin(56*y+7.13*z+sin(28*z))
   leg=ramp((abs(u)-.28)*1.67)
   relief+=leg*crease*.0058
   col*=1+.21*leg*crease
   tail=gauss(z,-2.61,.914)*gauss(y,1.55+.124*(z+2),.068)
   relief-=tail*.017
   col*=1-.39*tail
  else:
   if part=='skull':
    # Paired elongated nasal tracts flow into the crest. Inset the
    # temporal area and form the deep lower cheek around the orbit.
    col=col.lerp(rgb(0x4e3b2b),.63*ramp((-z-.022)/.111)*ramp((.071-y)/.118))
    arch=ramp((.223-z)*4.4)*ramp((y-.042)*9)
    ridge=gauss(y,.173-.47*(z+.19)**2-.092*gauss(z,-.81,.198),.013)
    relief+=arch*(.006*ridge+.0023*sin(78*y+9*z))
    col*=1-.54*ridge*arch
    ring=gauss(z,-.693,.028)+gauss(z,-.773,.021)
    col=col.lerp(rgb(0x9b622f),.52*ring)
    mask=gauss(y,.008-.196*z,.039)*gauss(z,-.067,.201)
    col=col.lerp(rgb(0x221f1c),.79*mask)
    stripe=gauss(y,-.054-.19*z,.015)*gauss(z,.032,.144)
    col=col.lerp(rgb(0xe1b774),.77*stripe)
    ridge=gauss(y,-.085-.209*z,.019)*gauss(z,.038,.157)
    relief+=.0081*ridge
    col*=1-.51*ridge
    # Sculpt the masseter fold. Keep the mobile jaw behind it.
    fold=gauss(z,.072-.36*(y+.107),.018)*gauss(y,-.139,.067)
    relief-=.007*fold
    col*=1-.46*fold
   keratin=ramp((z-.33)*36)
   relief+=keratin*.00176*sin(279*z+58*y+sin(48*y))
   col*=1+.194*keratin*cos(279*z+58*y+sin(48*y))
   if part=='jaw':col*=.67
  offsets.append(p.normal.copy()*relief)
  colors[p.index].color=(*col,1)
 for p,shift in zip(data.vertices,offsets):p.co+=shift
 data.update()

def loft(name,path,n=20,factor=3):
 verts=[];colors=[];uv=[];faces=[]
 length=0
 for i in range(len(path)-1):
  p0,p1,p2,p3=[Vector(path[max(0,min(len(path)-1,j))]) for j in [i-1,i,i+1,i+2]]
  for l in range(factor+(i==len(path)-2)):
   u=l/factor
   z,y,w,h=(p1*2+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)*.5
   if i+l:length+=hypot(z-lastZ,y-lastY)
   lastZ,lastY=z,y
   for j in range(n+1):
    a=2*pi*j/n
    # seam rides the ventral line
    s,c=sin(a),-cos(a)
    x=s*max(.001,w);Y=y+c*max(.001,h)
    if mark=='pipe': x,Y,col=walkeri(name,s,c,w,h,y,z)
    elif name=='mantle':
     T=z/(2.14 if big else 1)
     flank=abs(s)**4
     # Dorsal ligament, shoulder and thigh attachment, sunken flank, throat folds.
     if stage>1:
      r=.13*gauss(T,.6,.21)+.16*gauss(T,-.37,.27)-.105*gauss(T,.15,.25)
      r+=.024*sin(T*29+c*3)*gauss(T,.25,.32)
      r+=.035*sin(length*33+2*c)*gauss(T,1.22,.44)
      x*=1+flank*r+.045*gauss(c,-.56,.28)
      Y+=h*(.064*gauss(c,1,.092)-.084*gauss(c,-1,.19)*gauss(T,1.1,.36))
     f=T*(9.2 if big else 12.4)+2.35*c+sin(4*T+id)+.56*sin(13*c+5*T)
     field=.45*sin(f)+.29*sin(1.7*f-.8*c)+.22*cos(3*f+6*c)
     ground=rgb(color)*1.47
     col=ground.lerp(rgb(0xe4c598 if not big else 0xcac1a3),.85*ramp((-c-.15+.11*field)/.76))
     if stage>1:
      col*=1-.53*ramp((c+.48)/.54)*ramp((field+.36)*1.9)
      col*=1-.26*gauss(c,1,.13)
      col=col.lerp(rgb(0xce9457 if not big else 0x9ca886),(.18+.21*pred)*gauss(c,.38+.13*sin(T*6),.142))
     if stage>=3:
      # taper into the tail and reinforce weight-bearing girdles
      x*=1+.083*gauss(T,-.3,.48)+.09*gauss(T,.66,.23)
      Y+=h*(.12*gauss(T,-.3,.54)*c-.09*gauss(T,.46,.39)*max(-c,0))
      rim=gauss(c,.21+.18*sin(5*T+id),.058)
      col=col.lerp(rgb(0xe4c790),.43*rim*ramp(1.1*sin(17*T)))
      col*=1+.105*sin(47*T+12*c)*sin(21*c+3*T)
      # Broken transverse bars over the spine fading into the flank
      band=sin(14*T+id+1.9*sin(2.8*c+T*3)+.58*sin(c*12+T*4))
      col*=1-.75*ramp(.36+band)*ramp((c+.43)*1.8)
      col=col.lerp(rgb(0xf1c37f),.65*gauss(band,-.76,.18)*ramp((c+.2)*2))
      saddle=gauss(T,-.064,.91)*gauss(c,.38,.58)
      fleck=cos(39*T+sin(c*8)+id*3)*sin(22*c+7*T)
      col=col.lerp(rgb(0xbb8146 if not big else 0xaba374),.62*ramp((fleck-.21)*2.4)*saddle)
      if family=='horned':
       col*=1-.46*ramp(c+.45)
       x*=1+.035*gauss(T,1.1,.38)*cos(43*T-3*c)
      Y+=.018*h*cos(26*T+5*c)*gauss(c,.74,.28)
      # Pigment follows the rib cage and softens over the flexors.
      back=ramp((c+.52)*1.83)
      col*=1-.34*back*ramp(.5+.77*sin(T*11+3*Y+1.16*sin(9*Y)))
      col*=1-.24*gauss(c,-.86,.35)
      if big or family=='duckbill':
       channel=gauss(c,.16+.084*sin(2.6*z)+.039*cos(13*z),.145)
       col=col.lerp(rgb(0xb7915e if big else 0xcba469),.52*channel)
      # Separate the iliac crest, tail base and thoracic arch. The
      # belly falls below the ribs and tucks up ahead of the hind leg.
      pelvis=gauss(T,-.32,.37)
      ribs=gauss(T,.33,.41)
      rump=gauss(T,-.89,.51)
      x*=1+(.115*rump+.073*ribs-.067*gauss(T,-.018,.14))*flank
      Y+=h*(.049*pelvis*gauss(c,.86,.27)-.094*ribs*gauss(c,-.84,.37))
      if family=='duckbill':
       Y+=h*.051*gauss(c,1,.23)*gauss(T,-.42,1.04)
       x*=1+.17*gauss(T,-1.06,.53)
       col=col.lerp(rgb(0x403025),.72*gauss(c,.8,.25))
      if big:
       x*=1+.11*gauss(T,1.19,.25)*gauss(c,-.35,.49)
       col=col.lerp(rgb(0xc9a469),.31*gauss(c,.28+.15*sin(T*6),.21))
      if grace:col*=1-.42*ramp(sin(13*T+1.8*c))*back
      # Fold at the scapular rim, vertical creases on the lower neck.
      trap=gauss(T,.39+.24*c,.107)*gauss(c,.24,.52)
      pectoral=gauss(T,.7+.21*c,.158)*gauss(c,-.17,.62)
      cord=gauss(c,-.17+.14*sin(T*3),.16)*gauss(T,1.32,.51)
      x*=1-.089*trap+.093*pectoral+.094*cord
      col*=1-.4*trap+.12*cord
      Y-=h*gauss(c,-1,.078)*gauss(T,1.28,.44)*(.19+.051*cos(41*T))
      if big or family=='duckbill':
       # Countershading and a broken row of ocelli following the spine.
       lane=c-.42-.14*sin(3*T)-.087*cos(8*T)
       spine=ramp((lane+.14)*4)
       dots=gauss(lane,0,.155)*ramp(1.27*cos(14*T+sin(9*T)+1.4*c))
       col*=1-.36*spine
       col=col.lerp(rgb(0xd1a662 if big else 0xe6b562),.91*dots)
       col=col.lerp(rgb(0xa48259 if big else 0x95582a),.64*gauss(c,.86,.2)*ramp(cos(8*T)+.27))
       col*=1-.47*gauss(c,-.54,.123)*gauss(T,.03,1.18)

      # A continuous sacral ridge, epaxial muscle and countershaded flank.
      # Keep the dorsal silhouette independent from limb attachment bulges.
      if family=='duckbill':
       Y+=ramp((c+.12)*1.12)*(.129*gauss(z,.62,.48)-.122*gauss(z,-.18,.39)+.106*gauss(z,-1.16,.85))
       x*=1-.104*gauss(z,-.17,.54)+.13*gauss(z,.84,.32)
      if big:
       x*=1+.105*gauss(z,2.1,.6)*gauss(c,-.12,.64)
       Y+=.115*gauss(z,-1.7,1.22)*ramp(c+.1)
      if pred:
       Y+=.09*gauss(z,.41,.42)*ramp(c+.06)-.049*gauss(z,.51,.36)*gauss(c,-1,.27)
      # Intercostal depressions follow the rib angle. Do not ring the tail.
      angle=T+.118*c-.064*c*c
      thorax=gauss(T,.19,.48)*gauss(c,.04,.51)
      shoulder=gauss(angle,.72,.24)*gauss(c,-.02,.58)
      hollow=gauss(angle,-.02,.135)*gauss(c,.1,.4)
      cords=gauss(c,.024+.12*cos(T*3),.12)*gauss(T,1.26,.49)
      x*=1+thorax*.022*sin(26*angle)+.062*cords+.044*shoulder-.034*hollow
      # Preserve the animal's base colour. Use a dark scalloped mantle
      # above a narrow ochre lateral stripe and a lighter ventral field.
      edge=c-.26-.105*sin(4*T+id)-.032*sin(15*T+id)
      bar=.5+.5*cos(T*(8 if big else 9.4)+id+.93*sin(4*c+2*T)+.5*sin(11*c+T))
      saddle=ramp(2.6*(edge+.51*bar))
      tone=rgb(color)*1.52
      tone=tone.lerp(rgb(0xdac392 if not big else 0xc3b694),.72*ramp((-c-.23+.13*bar)*1.74))
      tone*=1-.79*saddle-.21*gauss(c,1,.26)
      tone=tone.lerp(rgb(0xbc7c3e if not big else 0x9b865d),.63*gauss(edge,.18,.25)*ramp((bar-.46)*2))
      tone=tone.lerp(rgb(0xdab878),.64*gauss(edge,-.192,.113)*ramp(1.05-bar))
      col=col.lerp(tone,.89 if big or family=='duckbill' else .46)
      col*=1-.37*hollow-.29*trap+.16*cords+.13*thorax*sin(26*angle)
    else:
     lower=name=='jaw'
     # Broad tooth-bearing surfaces, inset orbit, temporal fenestra,
     # malar shelf, nasal passage and keratin along the beak.
     x=w*copysign(abs(s)**(.82 if pred else .7),s)
     Y=y+h*copysign(abs(c)**(.36 if lower or c<0 else .86),c)
     col=rgb(color)*1.39
     if not lower:
      orbit=gauss(z,0,.052)*gauss(Y,0,.039)
      cheek=gauss(z,-.048,.081)*gauss(Y,-.111,.055)
      brow=gauss(z,-.005,.084)*gauss(Y,.047,.031)
      hollow=gauss(z,.148,.075)*gauss(Y,-.039,.05)
      x*=1-.136*orbit+.149*cheek+.111*brow-.15*hollow
      if family=='horned':x*=1+.142*gauss(z,-.084,.07)*gauss(Y,-.161,.073)
      col*=1+.44*brow-.71*orbit-.26*hollow
      col*=1-.42*gauss(Y,-.02-.29*z,.04)*gauss(z,-.021,.156)
      col=col.lerp(rgb(0xe1b468),.44*brow+.29*cheek)
      nz,ny=(.267,-.137) if family=='horned' else (.264,-.094) if family=='duckbill' else (.307,-.155) if big else (.248,-.018) if low else (.369,-.039)
      hole=gauss(z,nz,.041)*gauss(Y,ny,.019)
      x*=1-.21*hole
      col*=1-.93*hole
     else:
      col=col.lerp(rgb(0xaf9977),.33*cl(-c+.21))
      col*=1-.72*ramp((c-.56)*3)
     keratin=ramp((z-(.276 if family=='horned' else .315))/.083)
     col=col.lerp(rgb(0x2b2925),keratin*(.06 if pred else .94))
     # The scales above the mouth continue into the commissure, then fold
     # against the cheek. Restrict the lip to the bite surface.
     lip=gauss(c,1 if lower else -1,.19 if lower else .087)*ramp((z+.105)/.164)
     fold=cos(118*z+18*Y+2*sin(36*Y))*gauss(z,-.116,.109)
     x*=1+.039*fold+.028*lip
     col*=.99+.12*fold+.09*sin(52*z+31*Y)+.1*cos(70*Y-11*z)
     col=col.lerp(rgb(0x1c110e),lip*.72)
     if not lower:
      # The orbital mask grades forward onto the nasal bridge.
      stripe=gauss(Y,-.017-.26*z-.22*z*z,.024)*gauss(z,-.049,.202)
      highlight=gauss(Y,.056-.12*z-.55*z*z,.018)*gauss(z,.06,.145)
      col=col.lerp(rgb(0x271b17),stripe*.61)
      col=col.lerp(rgb(0xc0a068),highlight*.49)
      x*=1+.032*sin(37*Y+82*z)*gauss(z,.13,.12)*gauss(Y,.01,.078)
      if pred:
       x*=1+.088*gauss(z,.244,.154)*gauss(Y,-.109,.044)
       Y+=.012*gauss(z,.032,.04)*gauss(c,.68,.3)
      temporal=gauss(z,-.105,.056)*gauss(Y,.025,.052)
      ridge=gauss(Y,-.069-.16*z,.018)*gauss(z,.085,.14)
      x*=1-.09*temporal+.078*ridge
      col*=1-.33*temporal+.15*ridge
      if family=='duckbill':
       # Broad keratin cutting plate over a distinct tooth battery.
       x*=1-.117*gauss(z,.238,.068)+.081*gauss(z,.412,.048)
       col=col.lerp(rgb(0x392c1b),.44*gauss(Y,-.057-.3*z,.047))
       x*=1+.115*gauss(z,.399,.081)
       Y-=.019*gauss(z,.344,.086)*gauss(c,.6,.5)
      if big:
       Y+=.035*gauss(z,.161,.088)*ramp(c)
       x*=1+.068*gauss(z,.368,.078)
       col*=1-.33*gauss(z,.274,.07)*gauss(c,.48,.35)
     # Temporal arch, gular transition and the layered labial margin.
     t=ramp((z+.14)*7)
     if not lower:
      shelf=gauss(Y,-.068-.31*z,.019)*gauss(z,.03,.127)
      x*=1+.072*shelf-.055*gauss(Y,-.076,.042)*gauss(z,.166,.049)
      col*=1+.33*shelf-.53*t*gauss(c,-.87,.15)
      col=col.lerp(rgb(0xd3b076),.4*gauss(Y,.035-.28*z,.017)*gauss(z,.02,.22))
      if big:
       Y-=.041*gauss(z,.106,.102)*ramp(c+.18)
       Y+=.042*gauss(z,.295,.088)*ramp(c+.18)
      if family=='duckbill':
       Y+=.028*gauss(z,.277,.137)*ramp(c+.16)
       x*=1+.077*gauss(z,-.052,.046)*gauss(Y,-.101,.062)
      # Pitted maxillary band, postorbital bar, ear and folded throat.
      groove=gauss(Y,-.097-.32*z,.011)*gauss(z,.126,.19)
      seam=gauss(z,-.081-.29*Y,.023)*gauss(Y,-.048,.088)
      ear=gauss(z,-.127,.016)*gauss(Y,-.051,.023)
      canal=gauss(z,-.127,.028)*gauss(Y,-.051,.033)
      x*=1+.065*seam-.071*groove-.114*ear+.036*canal
      col*=1+.39*seam-.44*groove-.91*ear+.12*canal
      socket=gauss(Y,-.019,.051)*gauss(z,.007,.08)
      col*=1-.5*socket
      if big:
       x*=1-.076*gauss(z,.151,.059)*gauss(Y,.057,.058)
       col=col.lerp(rgb(0x28251f),.31*ramp((z-.335)*10))
      if pred:
       Y+=.018*gauss(z,.374,.121)*ramp(c+.42)
       x*=1+.08*gauss(z,.323,.124)
     else:
      x*=1-.078*gauss(z,.13,.06)
      col*=1-.54*t*gauss(c,.68,.23)
    Z=z
    if mark=='jaw':x,Y,Z,col=rex.shape(name,z,y,w,h,s,c)
    elif mark in sculptors:x,Y,Z,col=sculptors[mark](mark,name,x,Y,z,col,s,c)
    if name=='mantle' and mark!="jaw" and mark in silhouettes.fit:x,Y,Z=silhouettes.shape(mark,x,Y,Z,c,s)
    verts.append((x,-Z,Y));colors.append((*col,1))
    uv.append((j/n*((3.5 if big else 1.84) if name=='mantle' else .59),length*(1.12 if big else 1.68)))
    k=len(verts)-1
    if k>n and j:faces.append((k-n-2,k-n-1,k,k-1))
 weights=[0.0]*len(verts)
 if name=='mantle' and type not in ('Shorewing','Skimmer'):
  # Replace two flank patches per girdle with continuous skin loops.
  # Signed influence selects the elbow or stifle in the game rig.
  rows=len(verts)//(n+1)
  for fore in ([False] if grace else [False,True]):
   hz=(1.19 if big else .68 if low else .74) if fore else -.88 if big else -.04 if grace else -.439 if low else -.295
   hx=(.525 if big else .172 if grace else .297 if low else .281)*width
   hy=(1.94 if big else 1.06 if grace else 1.16 if fore else 1.26 if low else 1.3)-short
   if mark=='pipe':
    hz=.89 if fore else -.528
    hx=.246 if fore else .291
    hy=1.177 if fore else 1.503
   if mark=='jaw':hx=.219;hy=1.338
   w=(.282 if big else .152 if grace else .197)*sqrt(width)*((.77 if family=='duckbill' else .96) if fore else 1.1)
   center=min(range(rows),key=lambda j:abs(verts[j*(n+1)][1]+hz))
   ky=hy-(hy-(.39 if big else .29))*.49
   kz=hz+(-.11 if fore else .21 if grace else .092)
   for side in (-1,1):
    radius=5 if mark=='jaw' else 3 if mark=='pipe' and not fore else 2
    a,b=center-radius,center+radius
    cap=round(n*.416)
    l,r=(1,cap) if side>0 else (n-cap,n-1)
    faces=[f for f in faces if not (a<=f[0]//(n+1)<b and l<=f[0]%(n+1)<r)]
    rim=([a*(n+1)+j for j in range(l,r)]+[i*(n+1)+r for i in range(a,b)]+
         [b*(n+1)+j for j in range(r,l,-1)]+[i*(n+1)+l for i in range(b,a,-1)])
    prev=rim
    for u,radius,influence,blend in [(.08,1.1,.04,.32),(.26,1.25,.13,.69),(.46,1.19,.33,.94),(.65,1.02,.57,1),(.81,.83,.8,1),(1,.73,1,1),
          (1.22,.72,1.22,1),(1.45,.67,1.45,1),(1.77,.51,1.77,1),(1.97,.5,1.97,1),
          (2.16,.46,2.16,1),(2.65,.365,2.65,1),(2.91,.413,2.91,1),(3,.33,3,1)]:
     row=[]
     for j,k in enumerate(rim):
      phi=atan2((k//(n+1)-center)/(b-center),side*(k%(n+1)-(r+l)*.5)/4)
      dx,dz=cos(phi),sin(phi)
      outer=max(0,dx)
      rw=w*radius*(1+.12*outer*sin(pi*u))
      thigh,shin=silhouettes.fit[mark][-2:]
      rw*=thigh+(shin-thigh)*ramp((u-.74)*1.32)
      if mark=='jaw':rw*=1+.158*gauss(u,1.34,.23)-.136*gauss(u,2.4,.29)
      # The protractor runs down the front of the thigh, the calf behind it.
      rw*=1+.134*gauss(u,.47,.26)*max(0,dz)+.069*gauss(u,.87,.27)*cos(phi*2+.23)
      # The thigh bulges above the knee. The split between extensor
      # and flexor masses curves toward the outer edge of the knee.
      tendon=gauss(dz,.36-.39*u,.174)*outer*gauss(u,.59,.43)
      rw*=1-.128*tendon+.086*outer*gauss(u,.38,.21)
      if grace:
       rw*=1+.21*gauss(u,.45,.32)*outer
      if family=='duckbill' and not fore:
       rw*=1+.14*gauss(u,.61,.41)
      if mark=='pipe':
       # Taper the wrist and define a strong caudofemoral bulge
       # that terminates just above the knee.
       rw*=.735 if fore else 1+.22*gauss(u,.52,.33)
       rw*=1-.17*gauss(u,.89,.26) if fore else 1-.105*gauss(u,.88,.26)
       rw*=1+.13*gauss(u,.46,.31)*gauss(dz,-.78,.44)-.16*gauss(dz,.2,.19)*outer
       rw*=1-.12*outer*gauss(u,.51,.28)
      if mark=='jaw':rw*=1-.086*outer+.062*gauss(u,.45,.24)
      x=side*(hx+.025*u+rw*dx)
      floorY=hy+.13*outer-.21*max(0,-dx)
      y=ky+(floorY-ky)*(1-u)+.21*outer*w*(1-u)
      # Round the outer edge across the scapula and blend into the ribs.
      x+=side*w*.26*(1-u)*dz**2
      z=hz+(kz-hz)*u+rw*dz*(1+(.26 if fore else .51)*(1-u))
      if mark=='jaw':
       y+=.115*outer*(1-u)
       z+=.084*dz*(1-u)-.072*gauss(u,.38,.27)*max(0,-dz)
      if u>1:
       # The same skin continues over the hock, narrowing on the flexor side.
       f=cl(u-1);g=cl(u-2)
       rw=w*(max(.69 if big else .6,radius) if big or low else radius)*(1+.15*gauss(u,1.35,.26)*max(0,-dz)+.058*gauss(u,1.94,.22)*cos(4*phi))
       x=side*(hx+.025+f*((.093 if big else .046)-.025)+rw*dx)
       # Distinct heel prominence, extensor tendons and the paired
       # condyles at the distal joint. Keep plantar surfaces broad.
       if mark=='jaw':rw*=1+.149*gauss(u,1.31,.24)-.029*gauss(u,2.4,.31)
       rw*=1+.13*gauss(u,1.95,.18)*cos(2*phi)-.1*gauss(u,2.4,.31)
       if mark=='pipe':
        rw*=1-.23*gauss(u,1.58,.44)+.135*gauss(u,2.52,.4)+.09*gauss(u,2.16,.19)
        if fore:rw*=.76+.195*ramp(u-1.6)
       x=side*(hx+.025+f*((.093 if big else .046)-.025)+rw*dx)
       fy=.105;ay=fy+(.31 if big else .209)
       fz=hz+((.16 if low else .09) if fore else -.13 if low else -.028)
       az=fz+(.024 if fore else -.082 if big or low else -.145)
       z=kz+f*(az-kz)+g*(fz-az)+rw*dz*(1+.18*sin(pi*f))
       z-=.044*gauss(u,1.98,.19)*max(0,-dz)
       y=ky+f*(ay-ky)+g*(fy-ay)
      # Narrow wrists, enlarged calf bellies and a paired tendon below the hock.
      groove=gauss(u,2.44,.45)*gauss(dz,-.37,.17)*outer
      mass=gauss(u,1.32,.29)*gauss(dz,-.46,.63)
      limb=1+.128*mass-.084*groove-.072*gauss(u,2.49,.22)
      if fore and family=='duckbill':limb*=.91
      if not fore and family=='duckbill':limb*=1+.155*gauss(u,1.1,.42)
      x+=side*rw*dx*(limb-1)
      z+=rw*dz*(limb-1)
      row.append(len(verts))
      verts.append(tuple(Vector(verts[k]).lerp(Vector((x,-z,y)),blend)))
      col=Vector(colors[k][:3]).lerp(rgb(color)*(1.04+.56*outer+.19*cos(3*phi+u*5)+.2*sin(12*u+2*phi)),blend*.94)
      col*=1-.42*ramp(u-1)
      col*=1-.33*tendon+.21*gauss(u,.59,.32)*gauss(dz,-.45,.28)*outer
      col=col.lerp(rgb(0xa88b62),.32*gauss(u,1.85,.19)*outer)
      col*=1-.19*gauss(u,1.27,.51)*cos(12*u+3*phi)
      col*=1-.31*gauss(u,.62,.55)*max(0,-dx)
      col*=1-.24*gauss(u,2.6,.6)*ramp(sin(32*u+3*dz))
      col*=1-.29*groove+.17*mass-.23*gauss(u,.24,.14)*gauss(dz,-.77,.27)
      if mark=='pipe':
       base=rgb(0x73684c)*(1+.17*sin(8*u+.9*dz)+.16*outer-.24*tendon)
       base*=1-.23*gauss(u,.42,.31)*gauss(dz,.069,.29)-.46*gauss(u,.5,.5)*gauss(dz,-.79,.15)
       base=base.lerp(rgb(0x988057),.39*outer*gauss(u,.55,.3)*gauss(dz,.65,.36))
       base=base.lerp(rgb(0x463930),ramp((u-.59)*.72))
       base*=1-.33*gauss(u,1.15,.41)*gauss(dz,-.36,.3)+.19*gauss(u,1.47,.36)*outer
       col=Vector(colors[k][:3]).lerp(base,blend*ramp((u+.06)*1.29))
      if mark=='jaw':
       pigment=rex.olive.lerp(rex.slate,ramp(u-.84)*.87)
       pigment*=1-.42*gauss(u,.45+.25*dz,.106)-.45*gauss(u,.18-.26*dz,.09)-.37*tendon+.16*mass-.34*groove+.17*cos(3*phi+u*4)-.19*cos(11*u+4*dz)
       col=Vector(colors[k][:3]).lerp(pigment,blend)
      colors.append((*col,1))
      uv.append((uv[k][0]+side*u*w*1.72,uv[k][1]+dz*min(1,u)*w))
      weights.append((-1 if fore else 1)*influence)
     for j in range(len(rim)):faces.append((prev[j-1],prev[j],row[j],row[j-1]))
     prev=row
    faces.append(tuple(prev))
  # Relax the attachment band in the cage, keeping the knee end bound.
  from collections import defaultdict
  neighbours=defaultdict(set)
  for face in faces:
   for j,k in enumerate(face):
    neighbours[k].add(face[j-1]);neighbours[face[j-1]].add(k)
  zone={i for i,w in enumerate(weights) if abs(w)>.001 and abs(w)<.82}
  zone.update(j for i in list(zone) for j in neighbours[i] if not weights[j])
  for step in range(5):
   for field in (verts,colors):
    old=field[:]
    for i in zone:
     ns=neighbours[i]
     field[i]=tuple(a*.43+.57*sum(old[j][k] for j in ns)/len(ns) for k,a in enumerate(old[i]))
 data=bpy.data.meshes.new(type+' '+name)
 data.from_pydata(verts,[],faces);data.update()
 attr=data.color_attributes.new(name='hide',type='FLOAT_COLOR',domain='POINT')
 tex=data.attributes.new('grain','FLOAT_VECTOR','POINT')
 for i,val in enumerate(colors):
  data.color_attributes['hide'].data[i].color=val
  x,z,y=verts[i]
  # Local projection onto the flank avoids the radial pinch at the shoulder.
  tex.data[i].vector=(.82*z+.19*x,.82*y+.28*abs(x),weights[i]) if name=='mantle' else (z*.96+x*.27,y*.96+abs(x)*.58,0)
 # Keep the painted colour layer visible in Blender material preview.
 paint=bpy.data.materials.get("Integument")
 if not paint:
  paint=bpy.data.materials.new("Integument");paint.use_nodes=True
  tree=paint.node_tree;vcol=tree.nodes.new('ShaderNodeVertexColor');vcol.layer_name='hide'
  vcol.location=(-390,300)
  shader=tree.nodes.get('Principled BSDF')
  coord=tree.nodes.new('ShaderNodeTexCoord');coord.location=(-1360,-70)
  node=tree.nodes.new('ShaderNodeTexImage');node.projection='BOX';node.projection_blend=.28
  node.image=bpy.data.images.load(str(out/'animals/dermis.webp'));node.image.pack()
  node.image.colorspace_settings.name='Non-Color';node.location=(-1110,-70)
  # Packed relief preview in object space for the editable cages.
  split=tree.nodes.new('ShaderNodeSeparateColor');split.location=(-740,-100)
  mix=tree.nodes.new('ShaderNodeMixRGB');mix.blend_type='MULTIPLY';mix.inputs[0].default_value=.65;mix.location=(-180,340)
  bump=tree.nodes.new('ShaderNodeBump');bump.inputs['Distance'].default_value=.003;bump.inputs['Strength'].default_value=.34;bump.location=(-220,-160)
  for a,b in [(coord.outputs['Object'],node.inputs['Vector']),(node.outputs['Color'],split.inputs[0]),(split.outputs[2],mix.inputs[2]),(vcol.outputs['Color'],mix.inputs[1]),(mix.outputs[0],shader.inputs['Base Color']),(split.outputs[2],bump.inputs['Height']),(bump.outputs[0],shader.inputs['Normal'])]:
   tree.links.new(a,b)
 data.materials.append(paint)
 obj=bpy.data.objects.new(data.name,data);collection.objects.link(obj)
 obj.location=(id%5*7,id//5*16,0)
 if name!='mantle':
  obj.location+=Vector((0,-eyeZ,eyeY))
  obj.scale=(khead,khead*snout,khead)

 for poly in data.polygons:poly.use_smooth=True
 mod=obj.modifiers.new('Skin smoothing','SUBSURF');mod.levels=1
 if mark=='pipe':surface_relief(obj,name)
 if mark=='jaw' and name!='mantle':obj.rotation_euler.x=.209
 return obj
studies={}
for id,(type,family,mark,size,color,width,rise,snout,ref) in enumerate(profiles):
 collection=bpy.data.collections.new(type+' • '+ref)
 bpy.context.scene.collection.children.link(collection)
 big=family=='sauropod';pred=family=='hunter';grace=pred or family=='runner';low=not (big or grace or family=='duckbill')
 short=.34 if family=='armoured' else .18 if low else 0
 eyeZ=4.1 if big else 1.34 if grace else 1.81
 eyeY=(5.48 if big else 1.58 if grace else 1.79)+rise
 khead=1.54 if big else 1.166 if mark=='jaw' else .94 if pred else .74 if grace else 1.45 if family=='horned' else 1.24 if low else 1.08
 if mark=='jaw':eyeY=1.505;eyeZ=1.736;khead=1.202
 rings=[]
 for z,y,w,h in shapes['long' if big else 'hunt' if grace else 'graze']:
  neck=cl((z-(1.12 if big else .59))/(2.98 if big else .75 if grace else 1.22))
  if z>eyeZ:break
  rings.append([z*(1+(.28 if mark=='whip' else -.23 if low else 0)*cl(-z/1.8)),y+rise*neck-short*(1-neck),w*(1+(width-1)*(1-.69*neck)),h*(1+(width-1)*.43)])
 if low:
  for i in range(len(rings)):
   z,y,w,h=rings[i]
   if family=='horned':
    rings[i]=[z,y-.083*gauss(z,-.3,.57)+.08*gauss(z,.78,.42),w*(1+.17*gauss(z,.76,.35)),h*(1-.16*gauss(z,-.18,.58)+.19*gauss(z,.74,.43))]
   if family=='armoured':
    rings[i]=[z,y+.06*gauss(z,.7,.5),w*1.08,h*.87]
 if not big:
  # More gradual tail taper with a mobile distal length.
  rings[0][0]*=1.09
  rings[0][1]+=.14 if grace else .025
  rings[1][2]*=.84
  rings[1][3]*=.87
 if family=='horned':
  for i,(z,y,w,h) in enumerate(rings):
   rings[i]=[z,y+.107*gauss(z,-.34,.73)-.157*gauss(z,1.47,.45),w*(1+.19*gauss(z,1.2,.48)),h*(1+.29*gauss(z,1.32,.43))]
 if family=='duckbill':
  for i,(z,y,w,h) in enumerate(rings):
   rings[i]=[z*(1+.37*cl(-z*.68)),y+.016*gauss(z,-.46,.65)+.066*gauss(z,.75,.66),w*.97,h+.015*gauss(z,-.31,.56)]
 if big:
  # Raised scapula, inclined vertebral line, narrower hips and pendant belly.
  for i,(z,y,w,h) in enumerate(rings):
   lift=gauss(z,1.18,.99)
   rings[i]=[z,y+.33*lift-.11*gauss(z,-1,.95),w*(1-.117*gauss(z,-1,.81)),h+.113*lift-.104*gauss(z,-.77,.78)]
 if grace:
  for i,(z,y,w,h) in enumerate(rings):
   rings[i]=[z*(1+.24*cl(-z)),y+.17*gauss(z,-1.18,1.1),w*(1+.12*gauss(z,.56,.31)),h]
 if family=='horned':
  for i,(z,y,w,h) in enumerate(rings):
   rings[i]=[z,y+.053*gauss(z,-.29,.7)-.045*gauss(z,.83,.42),w*(1+.073*gauss(z,-.06,.84)),h+.064*gauss(z,-.16,.62)]
 if big:
  eyeZ,eyeY,khead,rings=axial[mark]
 if mark=='pipe':
  rings=[p[:] for p in shapes['walkeri']]
  eyeZ=1.845;eyeY=2.063;khead=1.075
 # Tuck the atlas under the temporal region rather than extending
 # the neck past the eye. The gular fold stays behind the moving jaw.
 for i,(z,y,w,h) in enumerate(rings):
  d=(eyeZ-z)/khead
  blend=ramp((.36-d)/.265)
  rings[i]=[z,y*(1-blend)+(eyeY-.053*khead)*blend,
    w*(1-blend)+.118*khead*blend,h*(1-blend)+.139*khead*blend]
 rings.append([eyeZ-.024*khead,eyeY-.04*khead,.09*khead,.092*khead])
 rings.append([eyeZ+.019*khead,eyeY-.051*khead,.002,.003])
 # Preserve the volume of the nuchal muscles behind the temporal arch.
 # Section spacing and cross section are independent of the head's breadth.
 if mark=='jaw':
  rings=rex.rings
 elif grace:
  for i,(z,y,w,h) in enumerate(rings):
   t=gauss(z,1.075,.228)
   rings[i]=[z,y-.04*t,w*(1+.17*t),h*(1+.34*t)]
 studies.setdefault(family,(type,rings,(eyeZ,eyeY)))
 loft('mantle',rings,30 if mark=='jaw' else 22,10 if mark=='comb' else 4 if mark=='jaw' else 4)
 # Each station describes snout distance, cranial roof, bite line,
 # jaw depth and transverse breadth. Both lips follow the same arc.
 if family=='horned':
  stations=[(-.29,.02,-.09,.04,.028),(-.205,.135,-.19,.056,.153),(-.102,.168,-.235,.074,.211),(0,.136,-.213,.091,.204),(.073,.086,-.196,.089,.172),(.166,.024,-.19,.081,.134),(.255,-.042,-.221,.085,.123),(.315,-.101,-.241,.089,.113),(.368,-.14,-.268,.062,.084),(.397,-.187,-.285,.038,.064),(.423,-.245,-.323,.012,.038),(.412,-.345,-.346,.002,.002)]
 elif mark=='pipe':
  # The crest is lofted as part of the skull, including its downturned
  # distal end. Facial depth follows the continuous dental battery.
  stations=[(-.247,.245,.097,.009,.052),(-.193,.238,.05,.013,.087),(-.147,.228,-.092,.029,.11),(-.1,.211,-.157,.05,.13),(-.051,.192,-.166,.061,.14),(0,.171,-.166,.065,.141),(.054,.146,-.165,.062,.123),(.113,.111,-.16,.06,.105),(.167,.073,-.161,.057,.086),(.227,.018,-.169,.05,.079),(.274,-.043,-.19,.043,.081),(.31,-.095,-.212,.032,.093),(.339,-.133,-.231,.028,.112),(.372,-.176,-.241,.023,.121),(.392,-.201,-.244,.018,.102),(.41,-.224,-.244,.011,.061),(.419,-.241,-.245,.001,.001)]
 elif family=='duckbill':
  stations=[(-.256,.002,-.056,.02,.024),(-.18,.128,-.163,.093,.116),(-.064,.138,-.192,.077,.172),(0,.117,-.185,.076,.169),(.074,.08,-.169,.068,.149),(.164,.017,-.161,.071,.113),(.26,-.043,-.161,.059,.097),(.346,-.113,-.187,.049,.107),(.414,-.146,-.194,.035,.138),(.466,-.179,-.213,.021,.106),(.483,-.213,-.214,.004,.002)]
 elif big:
  stations=[(-.219,.009,-.016,.021,.01),(-.143,.113,-.163,.045,.146),(-.039,.144,-.19,.089,.171),(.018,.162,-.186,.092,.163),(.092,.184,-.188,.081,.145),(.157,.122,-.216,.08,.137),(.237,-.007,-.247,.062,.121),(.322,-.071,-.26,.062,.137),(.39,-.112,-.256,.067,.145),(.429,-.155,-.264,.054,.11),(.448,-.215,-.269,.012,.073),(.454,-.254,-.263,.002,.002)]
 elif low:
  stations=[(-.257,.06,-.123,.031,.064),(-.142,.134,-.173,.069,.239),(-.037,.111,-.156,.067,.213),(0,.094,-.142,.063,.201),(.12,.062,-.152,.048,.166),(.215,.044,-.164,.057,.133),(.297,.002,-.174,.049,.153),(.363,-.065,-.173,.041,.149),(.418,-.136,-.191,.023,.081),(.426,-.192,-.196,.002,.003)]
 else:
  stations=[(-.237,.006,-.072,.021,.022),(-.152,.144,-.152,.071,.162),(-.056,.147,-.157,.083,.181),(0,.124,-.139,.076,.164),(.061,.103,-.124,.071,.135),(.133,.084,-.118,.064,.106),(.236,.052,-.137,.068,.09),(.331,.04,-.132,.061,.082),(.4,.012,-.127,.068,.089),(.455,-.012,-.147,.06,.062),(.483,-.065,-.156,.021,.033),(.488,-.136,-.151,.002,.002)]
 if mark=='jaw':
  stations=rex.head
 if mark=='pipe':
  crown=[[-.919,.108,.002,.002],[-.91,.121,.027,.028],[-.895,.132,.037,.041],[-.868,.153,.042,.053],[-.826,.184,.044,.055],[-.765,.219,.041,.052],[-.692,.246,.04,.05],[-.595,.263,.043,.051],[-.493,.252,.045,.054],[-.374,.226,.049,.058],[-.294,.197,.05,.063]]
 else:crown=[]
 loft('skull',crown+[[z,(top+lip)/2,w,(top-lip)/2] for z,top,lip,depth,w in stations],38 if mark=='jaw' else 28,4)
 if mark=='pipe':
  loft('jaw',[[-.154,-.118,.009,.011]]+[[z,lip-depth*.315,w*(.918 if z>.29 else .884),depth*.654] for z,top,lip,depth,w in stations[3:-1]]+[[.414,-.242,.003,.003]],24,4)
 elif mark=='jaw':
  loft('jaw',[[z,lip-depth*.36,w*.916,depth*.593] for z,top,lip,depth,w in stations[:-2]]+[[.485,-.201,.008,.01]],24,3)
 else:loft('jaw',[[z,(lip-depth*.236),w*(.835 if z>.074 else .911),depth*.68] for z,top,lip,depth,w in stations[:-1]]+[[stations[-2][0]+.006,stations[-2][2]-.004,.003,.003]],22,3)
# The wing is a tensioned sheet. Albula and distal phalanx controls
# in the engine pivot on the shared wrist edge.
mark=''
for type in ['Shorewing','Skimmer']:
 collection=bpy.data.collections.new(type)
 bpy.context.scene.collection.children.link(collection)
 big=False;pred=True;color=0x9e5e37 if type=='Shorewing' else 0x437171
 eyeY=.55;eyeZ=.96;khead=1;snout=1;id=30+(type=='Skimmer')
 if type=='Shorewing':
  sys.path.insert(0,str(Path(__file__).parent))
  from pterosaur import build
  build(collection,Vector((id%5*7,id//5*16-.96,.55)),color)
  loft('mantle',[[-.75,.026,.008,.01],[-.56,.018,.117,.127],[-.21,-.019,.211,.242],[.16,-.024,.251,.278],[.35,.098,.203,.196],[.53,.237,.128,.148],[.67,.411,.105,.115],[.836,.538,.097,.096],[.94,.552,.081,.069],[.994,.55,.013,.024]],22,4)
 else:
  loft('mantle',[[-.96,.06,.008,.01],[-.65,.01,.16,.135],[-.14,-.018,.295,.316],[.28,0,.313,.32],[.56,.116,.216,.239],[.73,.34,.127,.158],[.9,.55,.146,.164],[1.09,.564,.138,.143],[1.24,.534,.03,.046],[1.26,.51,.002,.003]],16,3)
 for name in ['upper','wingtip']:
  points=[];uv=[];pigments=[];faces=[]
  for i in range(25):
   t=i/24
   if name=='upper':
    x=t*1.45;y=.08*t
    front=max(-.26*t*1.91,.18-(1-t)*.92)
    back=-.95+.41*t+.105*sin(pi*t)
   else:
    x=2.83*t;y=-.17*t
    front=min(-.21*t*1.72,-.92+(1-t)*1.69)
    back=-.72-.2*t+.064*sin(t*pi)
   for j in range(10):
    v=j/9
    z=front+(back-front)*v
    arch=(.116*sin(pi*v)+.019*sin(39*t+v*5)*v)*sin(pi*t)
    points.append((x,-z,y+arch))
    uv.append((x,z,0))
    c=rgb(color).lerp(rgb(0xe6b778),.74*v)
    c*=.79+.092*sin(47*t+v*6)+.059*cos(68*t+v*7)
    c*=1-.68*ramp((v-.74)*4.4)-.23*gauss(v,.22,.115)
    if name=='wingtip':c*=1-.8*ramp((t-.53)*2.7)
    pigments.append((*c,1))
    k=len(points)-1
    if i and j:faces.append((k-11,k-1,k,k-10))
  data=bpy.data.meshes.new(type+' '+name)
  data.from_pydata(points,[],faces);data.update()
  data.color_attributes.new(name='hide',type='FLOAT_COLOR',domain='POINT')
  tex=data.attributes.new('grain','FLOAT_VECTOR','POINT')
  for i,val in enumerate(pigments):
   data.color_attributes['hide'].data[i].color=val;tex.data[i].vector=uv[i]
  data.materials.append(bpy.data.materials["Integument"])
  obj=bpy.data.objects.new(data.name,data);collection.objects.link(obj)
  ext=name=='wingtip'
  obj.location=(id%5*7+.18+ext*1.45,id//5*16-.26-ext*.18,.08+ext*.08)

bpy.context.view_layer.update()
deps=bpy.context.evaluated_depsgraph_get()
data=bytearray()
for obj in bpy.context.scene.objects:
 ev=obj.evaluated_get(deps)
 geo=ev.data;geo.calc_loop_triangles()
 data.extend(struct.pack('<32sII',obj.name.encode(),len(geo.vertices),len(geo.loop_triangles)*3))
 uv=geo.attributes['grain'].data;col=geo.color_attributes['hide'].data
 for i,p in enumerate(geo.vertices):
  x,z,y=p.co
  # Fixed-point precision is 0.49 mm or finer for positions. Overflow
  # rejects the asset during the build instead of wrapping in the viewer.
  values=(x,y,-z,*uv[i].vector[:2],*col[i].color[:3],uv[i].vector[2])
  scale=(8192,4096,2048,2048,2048,8192,8192,8192,8192)
  data.extend(struct.pack('<9h',*(round(v*k) for v,k in zip(values,scale))))
 for t in geo.loop_triangles:data.extend(struct.pack('<3H',*t.vertices))
with gzip.open(out/'animals/coast.bin','wb',compresslevel=5) as f:f.write(data)
if stage==3:
 sys.path.insert(0,str(Path(__file__).parent))
 from cadence import rig
 actions={f:rig(name,f,path,eye) for f,(name,path,eye) in studies.items()}
 cycles=out/'animals/cycles.json'
 payload=json.dumps(actions,separators=(',',':'))
 if not cycles.exists() or cycles.read_text()!=payload:cycles.write_text(payload)
 walkeri_study()
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'animals/Brinewild.blend'),compress=True)
