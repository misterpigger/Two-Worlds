"""Crown of Teeth Pteranodon longiceps. Blender 4.3 --background --python art/longiceps.py
Profile references: YPM 2594 orbit and YPM 2473 crest, AMNH quadrupedal
launch exhibit. See Commons files Pteranodon_longiceps_skulls.jpg,
Pteranodon_AMNH.jpg, Pteranodon_longiceps_launch.jpg and Quad_launch.jpg. Pigment and soft tissue are artistic reconstructions.
"""
import bpy, math, gzip, struct, random
from math import *
from mathutils import Vector,noise
from pathlib import Path
out=Path(__file__).resolve().parents[2]/'dist/play'/'animals'
bpy.ops.wm.read_factory_settings(use_empty=True)
m=bpy.data.materials.new('Coastal winter coat');m.use_nodes=True
col=m.node_tree.nodes.new('ShaderNodeVertexColor');col.layer_name='Pigment'
m.node_tree.links.new(col.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
buf=bytearray()
ink=Vector((.018,.013,.012));rust=Vector((.63,.163,.036));cream=Vector((.88,.715,.46))
slate=Vector((.093,.082,.062));umber=Vector((.133,.075,.047))
def clamp(t):return min(1,max(0,t))
def fog(t):return exp(-t*t)
def sCurve(t):
 t=clamp(t);return t*t*(3-2*t)
def xyz(p):return (p.x,-p.z,p.y)
# The elbow retracts while the palm and rear foot remain braced. The next
# intermediate extends the humerus before the long wing finger swings out.
def bent(name,p,q):
 h=sCurve((.058-p.y)/.43)
 push=Vector((.015*h,.11*h,-.022*h))
 if name=='Digit IV':push=Vector((.012,.11,-.022))
 if name=='Flight skin' and q.x>1.56:push=Vector((.012,.11,-.022))
 return p+push
def vault(name,p,q):
 if name=='Leg':return p.lerp(q,.88)
 # Distal fourth digit temporarily trails the elbow and rises above the back.
 u=sCurve((q.x-.16)/1.44)
 j=sCurve((q.x-1.6)/1.98)
 return Vector((p.x*.22+q.x*.78-.095*j,
                p.y*.49+q.y*.51+.353*u+.152*j,
                p.z*.32+q.z*.68-.289*j))
def write(name,V,F,C,unfold=None,center=(0,0,0)):
 g=bpy.data.meshes.new(name);g.from_pydata([xyz(x) for x in V],[],F);g.update()
 o=bpy.data.objects.new(name,g);bpy.context.scene.collection.objects.link(o)
 for poly in g.polygons:poly.use_smooth=True
 o.location=xyz(Vector(center));g.materials.append(m)
 ca=g.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 for d,c in zip(ca.data,C):d.color=(*c,1)
 if unfold:
  o.shape_key_add(name="Perched")
  load=[bent(name,p,q) for p,q in zip(V,unfold)]
  vaulting=[vault(name,p,q) for p,q in zip(V,unfold)]
  for label,positions in (("Preload",load),("Vault",vaulting),("Soaring",unfold)):
   key=o.shape_key_add(name=label)
   for d,p in zip(key.data,positions):d.co=xyz(p)
   key.value=0
  # The same action as the in-game unmounted transition, at 60 fps.
  for frame,phase in ((1,"Perched"),(10,"Preload"),(17,"Perched"),(27,"Vault"),(40,"Soaring")):
   for label in ("Preload","Vault","Soaring"):
    k=o.data.shape_keys.key_blocks[label];k.value=float(label==phase)
    k.keyframe_insert(data_path="value",frame=frame)
 g.calc_loop_triangles()
 buf.extend(struct.pack('<24s3I',name.encode(),len(V),len(g.loop_triangles)*3,3 if unfold else 0))
 for j,p in enumerate(V):
  buf.extend(struct.pack('<3h3B',*[round(x*7800) for x in p],*[round(255*sqrt(clamp(x))) for x in C[j]]))
  if unfold:
   for pose in (unfold,load,vaulting):buf.extend(struct.pack('<3h',*[round(x*7800) for x in pose[j]]))
 for tri in g.loop_triangles:buf.extend(struct.pack('<3H',*tri.vertices))
 return o
def cubic(P,t):
 i=min(len(P)-2,int(t));u=t-i
 a,b,c,d=[Vector(P[min(len(P)-1,max(0,j))]) for j in [i-1,i,i+1,i+2]]
 return b+.5*u*((c-a)+u*(2*a-5*b+4*c-d+u*(3*b-3*c+d-a)))
def loft(name,path,sample,center=(0,0,0),n=44,K=6):
 V=[];F=[];C=[]
 N=(len(path)-1)*K
 for i in range(N+1):
  z,y,w,h=cubic(path,i/K)
  for j in range(n):
   a=tau*j/n
   p,col=sample(z,y,w,h,cos(a),sin(a),a)
   V.append(p);C.append(col)
   a=i*n+j;b=i*n+(j+1)%n
   if i:F.append((a-n,a,b,b-n))
 F.append(tuple(range(n)));F.append(tuple(reversed(range(len(V)-n,len(V)))))
 if name=='Thorax':
  rng=random.Random(13793)
  # Small fibre clumps trailing down the neck and behind the shoulders.
  # Build into the original mesh so every fibre moves with respiration.
  for i in range(5100):
   u=rng.uniform(1,N-2)
   z,y,w,h=cubic(path,u/K)
   if z<-.57 or z>.801:continue
   ang=rng.uniform(0,tau)
   f=cos(ang);a=sin(ang)
   if z>.53 and f<-.43:continue
   p,col=sample(z,y,w,h,f,a,ang)
   low=sample(*cubic(path,(u-.32)/K),f,a,ang)[0]
   side=sample(z,y,w,h,cos(ang+.019),sin(ang+.019),ang+.019)[0]
   n=(side-p).cross(low-p).normalized()
   if n.dot(Vector((a,f,0)))<0:n=-n
   direction=(low-p).normalized()
   width=(side-p).normalized()
   k=len(V)
   L=rng.uniform(.012,.049)*(.67+.33*fog((z-.37)/.35))
   tip=p+direction*L+n*L*rng.uniform(.18,.48)+width*rng.uniform(-.005,.005)
   root=p-n*.0024
   V.extend([root+width*.003,root-width*.003,tip])
   shade=rng.uniform(.69,1.22)
   C.extend([col*.77*shade,col*.85*shade,col*shade*1.22])
   F.append((k,k+1,k+2))
 return write(name,V,F,C,center=center)
# YPM 2594 orbit, palate and temporal roof, swept YPM 2473 crest.
# Build upper bill and dentary off one curved occlusion surface. The two
# edges have the same station and tangent through the entire bite.
def palate(z):
 return -.104-.092*z+.119*z*z+.009*fog((z+.065)/.119)
def skull(z,y,w,h,f,s,a):
 x=w*s
 rostrum=sCurve((z+.104)/.19)
 v=y+h*f
 v+=(palate(z)-(y-h))*(1-f)*.5*rostrum
 # Converge to a point as both edges meet at the distal premaxilla.
 cap=sCurve((z-.57)*2.8)
 v+=(palate(z)-(y-h))*(1+f)*.5*cap
 # The bony upper edge tapers more gradually at the base.
 v+=.009*fog((z-.26)/.147)*(1+f)*.5
 # The maxilla has a narrow keel along the dorsal midline and a broad
 # ventral shelf. Flatten the occlusal edge as it meets the mandible.
 bill=sCurve((z-.024)/.207)
 x*=1-.22*bill*f
 v-=h*bill*(1-f*f)*.224
 rr=hypot((z-.003)/.047,(v-.001+.09*z)/.034)
 basin=exp(-((z-.155)/.084)**2-((v+.012)/.035)**2)
 rim=fog((rr-1.11)/.211)
 x*=1-.203*fog(rr)+.096*rim-.18*basin
 # Inset elliptical bony and fleshy naris in the preorbital fossa.
 pore=hypot((z-.167)/.026,(v+.005+.13*(z-.167))/.006)
 x+=.003*sin(a)*fog((pore-1.4)/.57)-.007*sin(a)*fog(pore)
 c=Vector((.075,.068,.054)).lerp(Vector((.206,.201,.166)),sCurve(f+.19))
 c=c.lerp(Vector((.018,.027,.029)),.93*fog((v+.088*z+.005)/.052))
 c=c.lerp(Vector((.64,.52,.33)),.78*fog((v+.21*z-.055-.006*cos(29*z))/.013)*fog((z+.012)/.148))
 c=c.lerp(ink,.4*rim+.44*basin)
 # Sparse flowlines run along the bony crest. No circumferential bands.
 if z<-.028:
  field=sCurve((-z-.028)*7.5)
  streak=(.55+.25*sin(23*f-2*z+1.4*sin(11*f))+.12*cos(44*f+8*z)+.08*cos(61*f-z*11))
  cc=Vector((.091,.028,.022)).lerp(Vector((.597,.146,.039)),clamp(.24+.53*streak+.26*f))
  cc=cc.lerp(Vector((.846,.589,.262)),.73*fog((f-.84)/.13))
  cc=cc.lerp(Vector((.028,.028,.023)),sCurve((-z-.54+.082*f)*10)*.94)
  cc*=1-.29*fog((f+.71)/.21)-.09*fog((f-.12*sin(z*9))/.055)
  c=c.lerp(cc,field*sCurve((v-.008)*13.4))
  x*=1+.04*field*streak
  # Thin, swept bony blade rather than a bent conical horn.
  sweep=sCurve((-z-.05)/.21)
  v+=sweep*(-.038*fog((z+.29)/.19)+.087*sCurve((-z-.25)/.72))
  x*=1-.28*sweep
  stripe=f+.053*sin(12*z)+.045*sin(3*a+8*z)
  rust=Vector((.47,.097,.025)).lerp(Vector((.73,.312,.067)),clamp(.39+.28*sin(7*stripe+4*z)+.14*sin(z*18+2*a)))
  rust=rust.lerp(Vector((.032,.044,.04)),sCurve((-z+.093*stripe-.49)*9.4))
  rust=rust.lerp(cream,.57*fog((stripe-.82)/.12))
  rust*=1-.28*fog((stripe+.32+sin(11*z)*.13)/.13)-.24*fog((stripe+.75)/.12)
  c=c.lerp(rust,sweep*.92)
  z*=1+.058*sweep
 # Horn sheath with fine longitudinal striae, thin tomium and a dark tip.
 sheath=Vector((.242,.119,.052)).lerp(Vector((.607,.384,.157)),sCurve(f+.21))
 sheath=sheath.lerp(Vector((.064,.052,.044)),.86*sCurve((z-.58)*3.9))
 sheath=sheath.lerp(Vector((.739,.541,.313)),.62*fog((f+.63)/.14))
 sheath*=1-.86*sCurve((-f-.76)*4.37)
 sheath*=.984+.052*sin(47*f+3*z)+.031*sin(71*f+6*z)+.026*sin(110*f-21*z)
 c=c.lerp(sheath,sCurve((z-.167+.048*f)*8))
 c=c.lerp(ink,.99*sCurve((1.45-pore)*2.65))
 c=c.lerp(Vector((.454,.302,.13)),.58*fog((rr-1.08)/.127)*sCurve(13*(v+.013)))
 c=c.lerp(Vector((.021,.025,.022)),.78*fog((v-.008+.153*z)/.025)*fog((z-.079)/.059))
 c*=.98+.04*sin(191*z+13*a)+.026*sin(314*v+15*a)
 grain=noise.noise_vector(Vector((x*56,v*73,z*26)))[0]
 c*=1+grain*.32
 c=c.lerp(ink,.52*fog((v-.018+.153*z)/.034)*fog((z-.018)/.127))
 c=c.lerp(Vector((.78,.683,.471)),.67*fog((v-.043+.216*z+.005*sin(39*z))/.008)*fog((z-.077)/.136))
 c=c.lerp(Vector((.028,.033,.031)),.84*sCurve((z-.654+.011*grain)*6.7))
 c=c.lerp(Vector((.707,.453,.218)),.53*fog((f+.71)/.124)*sCurve((z-.16)*9)*sCurve((.84-z)*6))
 if z>.194:
  q=sCurve((z-.194)/.367)
  x*=1-.107*q
  v-=q*max(0,v-palate(z))*.088
 return Vector((x,v,z)),c
def jaw(z,y,w,h,f,s,a):
 p=palate(z)
 v=p-(1-f)*h*(.8-.2*f)+.001
 col=Vector((.297,.214,.137)).lerp(Vector((.071,.058,.047)),sCurve((z-.49)*3.28))
 col=col.lerp(Vector((.626,.49,.332)),.34*fog((f-.28)/.31))
 col*=.98-.87*sCurve((f-.6)*2.59)+.043*sin(23*f+7*z)
 col=col.lerp(ink,.85*sCurve((z-.65)*6.7)).lerp(ink,.58*sCurve((.145-z)*9))
 v-=.008*fog((z-.082)/.145)*(1-f)
 return Vector((w*s*(1+.18*f)*(1-.105*sCurve((z-.194)/.367)),v,z)),col
def chest(z,y,w,h,f,s,a):
 # Paired keel muscles and the soft skin under the mandible.
 keel=fog((z-.117)/.236)
 throat=fog((z-.846)/.244)
 fold=.0023*sin(31*a+z*13)*throat*sCurve((-f+.24)*2)
 curve=fog((f+.465)/.157)*keel*.041+fold
 # Paired pectoral bellies, central keel and insertion at shoulder.
 x=(w+curve+.018*keel*fog((f+.12)/.51)+.009*fog((z-.225)/.13)*fog(f/.35))*s
 y+=.016*keel*fog((f+.74)/.17)-.023*keel*fog(s/.25)*sCurve(-f)
 c=Vector((.067,.105,.114)).lerp(ink,sCurve((f-.124)*1.12))
 c=c.lerp(Vector((.824,.756,.621)),.86*sCurve((-f+.17*sin(z*8)+.055*sin(z*25)+.028*cos(21*a))*2.35))
 c=c.lerp(cream,.53*fog((f-.42-.29*sin(z*9))/.072)*sCurve((z-.29)*4))
 c=c.lerp(rust,sCurve((z-.65)*4.35)*.52*sCurve((-f+.35)*1.85))
 c*=.93+.103*cos(a*31.7+z*28)+.125*cos(z*83+11*a)+.073*sin(88*z-33*f)
 wisp=(.0035*sin(45*z+22*a)+.0031*cos(z*78+a*35))*(1-.83*throat)
 # Broader pectoral volume, compressed bare throat and tapering nape
 nape=sCurve((z-.42)/.24);gular=sCurve((z-.72)/.18)
 x*=1+.144*keel-.085*nape
 y+=.011*(1-f)*gular
 x*=1-.08*gular
 q=(f+.34-.18*sin(12*z+.7*a)+.14*sin(23*z+a))
 c=Vector((.07,.108,.122)).lerp(Vector((.63,.546,.426)),sCurve(-q*3.2))
 c=c.lerp(ink,.74*sCurve((f-.016)*1.6))
 c=c.lerp(cream,.58*fog((f-.18+.32*sin(4*z+1.32))/.12)*sCurve((z-.24)*2.8))
 c=c.lerp(Vector((.168,.069,.043)),.88*gular)
 c*=.93+.49*noise.noise_vector(Vector((x*32,y*14,z*11)))[0]+.087*sin(41*a+16*z)
 return Vector((x+s*wisp,y+(h+wisp+fold)*f,z)),c
anchor=(0,.635,.805)
loft('Longiceps',[(-.725,.36,.001,.002),(-.694,.362,.004,.010),(-.61,.358,.011,.026),(-.52,.336,.016,.047),(-.403,.303,.02,.068),(-.274,.245,.031,.083),(-.187,.176,.052,.099),(-.132,.109,.077,.135),(-.095,.055,.092,.146),(-.047,.031,.103,.123),(0,.018,.104,.119),(.045,.004,.1,.116),(.083,-.012,.09,.102),(.112,-.024,.079,.089),(.156,-.035,.069,.081),(.2,-.045,.064,.071),(.261,-.052,.057,.066),(.335,-.057,.05,.061),(.47,-.065,.042,.051),(.608,-.069,.033,.039),(.734,-.064,.023,.027),(.846,-.052,.015,.017),(.941,-.035,.008,.01),(1.035,-.007,.001,.001)],skull,anchor,n=68,K=8)
loft('Mandible',[(-.072,0,.033,.009),(-.021,0,.059,.019),(.04,0,.071,.025),(.111,0,.069,.03),(.194,0,.058,.035),(.253,0,.054,.037),(.334,0,.048,.035),(.472,0,.04,.027),(.611,0,.032,.02),(.737,0,.023,.015),(.846,0,.014,.01),(.941,0,.006,.005),(.981,0,.001,.001)],jaw,anchor,n=40,K=7)
loft('Thorax',[(-.662,.046,.004,.006),(-.59,.036,.076,.084),(-.49,.012,.158,.147),(-.344,.007,.191,.187),(-.119,-.031,.207,.238),(.066,-.047,.232,.293),(.232,-.014,.246,.314),(.326,.031,.216,.271),(.40,.134,.174,.226),(.483,.285,.136,.211),(.564,.428,.114,.211),(.661,.529,.116,.195),(.746,.564,.111,.169),(.811,.551,.096,.163),(.887,.48,.073,.105),(.941,.465,.064,.083),(1.02,.454,.042,.054),(1.078,.46,.023,.023),(1.112,.466,.002,.003)],chest,n=76,K=8)
# Wing path through shoulder, elbow, carpus and the elongate fourth finger.
# One skin across the whole span. The trailing edge pleats on landing.
def wing_path(fly,t):
 P=[(.159,.06,.265),(.366,.081,.164),(.574,.066,.132),(.845,.122,.248),(1.151,.15,.346),(1.58,.108,.358),(2.14,.073,.254),(2.85,.034,.021),(3.36,.002,-.224),(3.61,-.028,-.414)] if fly else [(.159,.06,.265),(.265,.152,.068),(.331,.198,-.178),(.362,-.032,.021),(.399,-.25,.214),(.439,-.523,.515),(.449,-.044,.151),(.436,.447,-.314),(.381,.768,-.748),(.351,.943,-1.041)]
 return cubic(P,t)
def wing():
 V=[];F=[];C=[];U=[]
 span=211;chord=54
 for fly in [False,True]:
  for i in range(span+1):
   t=i/span*9;start=wing_path(fly,t)
   back=cubic([(.118,-.098,-.475),(.318,-.098,-.784),(.53,-.115,-.702),(.819,-.074,-.629),(1.105,-.059,-.553),(1.533,-.039,-.512),(2.081,-.044,-.444),(2.788,-.041,-.468),(3.308,-.032,-.514),(3.61,-.028,-.414)] if fly else [(.156,-.087,-.45),(.239,-.054,-.481),(.289,-.023,-.444),(.305,-.087,-.301),(.286,-.213,-.406),(.328,-.384,-.137),(.365,-.198,-.244),(.349,.276,-.506),(.355,.701,-.792),(.351,.943,-1.041)],t)
   for j in range(chord+1):
    w=j/chord
    p=start.lerp(back,w)
    if fly:
     # Taut inner arm, cambered hand wing, fine corrugations towards
     # the free edge. Blend both ends exactly into the same spars.
     camber=(.078+.029*cos(t*.54)+.009*sin(t*4.2)) * (1.19-.45*w)
     p.y+=sin(w*pi)*sCurve(8.99-t)*(camber+.0028*sin(t*38+3*w)*w)
     p.z+=w*w*sCurve(t-.7)*sCurve(8.7-t)*(.014*sin(3.43*t)+.004*sin(19*t))
    elif t<8:
     p.x+=.013*sin(pi*w*9+t*2.7)*sin(w*pi)
     p.y+=.041*sin(pi*w)*sin(t*pi/4)
    if fly:U.append(p);continue
    V.append(p)
    # Slate mantle. A pale bar follows the wing finger, fading into the vane.
    c=Vector((.138,.102,.069)).lerp(Vector((.57,.164,.049)),.78*sCurve((t-3.3)*.51))
    c=c.lerp(ink,.81*sCurve((w-.65+.15*cos(t*2.7))*3.6))
    c=c.lerp(ink,.61*sCurve((t-7.18+.41*w)*1.85))
    # Vessels divide down the chord. Darken towards the wrist and
    # warm the thin distal membrane between the reinforcing fibres.
    branch=t+.16*w*w+.012*sin(13*w+2*t)
    vein=fog(sin(6.52*branch+.66*cos(t*2.7))/.155)
    secondary=fog(sin(18.6*branch+2*w*sin(t*21))/.18)
    c*=1-(.34*vein+.17*secondary)*sCurve(w*4)
    c=c.lerp(Vector((.38,.118,.049)),.16*sin(pi*w))
    c*=.93+.055*cos(12*t-7*w)+.045*sin(t*27+w*4)
    c=c.lerp(cream,.49*fog((w-.155)/.16)*sCurve(1.7*(t-4.79)))
    c=c.lerp(ink,.72*sCurve((t-7.92+w*.38)*2.72))
    c=c.lerp(cream,.33*fog((t-6.24+.42*w)/.312))
    c=c.lerp(cream,.29*fog((t-7.28+.28*w)/.171))
    c*=.93+.087*sin(116*t-1.6*w)+.072*cos(83*t+w)
    c*=1-.37*sCurve((t-4)*1.3)*fog(sin(29*w+2.7*t)/.48)
    c*=1-.66*sCurve((w-.83)*5)
    # Charcoal primaries, vascular chestnut secondary field and pale carpals.
    radial=sin(t*16+w*9+1.5*sin(7*t+2*w))*.028
    c=c.lerp(Vector((.028,.039,.043)),.86*sCurve((t-6.88+.53*w+radial)*1.76))
    c=c.lerp(cream,.56*fog((t-6.73+.67*w+.08*sin(w*9))/.18))
    c=c.lerp(Vector((.038,.052,.059)),.68*sCurve((4.8-t-w*.29)*1.3))
    c*=1+.26*noise.noise_vector(Vector((t*3,w*14,9)))[0]
    C.append(c)
    if i and j:
     k=len(V)-1
     F.append((k-chord-2,k-1,k,k-chord-1))
 write('Flight skin',V,F,C,U)
def spar(name,P,Q,N=20,K=9):
 V=[];U=[];C=[];F=[]
 for fly,path in enumerate((P,Q)):
  data=U if fly else V
  for i in range((len(path)-1)*K+1):
   u=i/K
   p=cubic(path,u);r=p[3]
   q=cubic(path,max(0,u-.012))
   d=cubic(path,min(len(path)-1,u+.012))
   axis=(d.xyz-q.xyz).normalized()
   side=axis.cross(Vector((.18,.85,-.54)) if fly else Vector((.94,.09,-.02))).normalized()
   up=axis.cross(side).normalized()
   for j in range(N):
    a=j*tau/N
    bulk=1
    if name=='Brachium':bulk=1+.184*fog((u-.92)/.69)-.142*fog((u-1.66)/.38)+.119*fog((u-2.19)/.34)
    if name=='Leg':bulk+=.24*fog((u-1.39)/.68)
    pos=p.xyz+side*r*bulk*sin(a)+up*r*bulk*.91*cos(a)
    data.append(pos)
    if fly:continue
    c=umber.lerp(ink,.55).lerp(cream,clamp(.097+.067*sin(a*8+u)+.057*sin(46*u)))
    if name=='Digit IV':c=c.lerp(cream,.59*sCurve(u*.46)).lerp(ink,sCurve((u-3.3)*2.1)*.77)
    elif name=='Leg':c*=1-.58*sCurve((u-2)*.75)
    else:c=c.lerp(Vector((.048,.063,.071)),.72*sCurve((3.72-u)*.86))
    c*=.88+.23*sin(27*u+sin(a*4))+.11*sin(58*u+2*a)
    C.append(c)
    if i:
     k=N*i+j;b=N*i+(j+1)%N
     F.append((k-N,b-N,b,k))
 F.extend([tuple(range(N)),tuple(reversed(range(len(V)-N,len(V))))])
 write(name,V,F,C,U)
wing()
spar('Brachium',[(.146,.045,.268,.086),(.265,.152,.068,.103),(.331,.198,-.178,.066),(.362,-.032,.021,.051),(.399,-.25,.214,.045),(.423,-.42,.412,.035),(.439,-.53,.515,.045)],[(.146,.045,.268,.086),(.366,.081,.164,.088),(.574,.066,.132,.056),(.845,.122,.248,.051),(1.151,.15,.346,.045),(1.402,.12,.362,.035),(1.58,.108,.358,.045)])
spar('Digit IV',[(*wing_path(False,5+i),r) for i,r in enumerate([.045,.032,.018,.011,.003])],[(*wing_path(True,5+i),r) for i,r in enumerate([.045,.032,.018,.011,.003])])
spar('Leg',[(.103,-.042,-.244,.087),(.164,-.094,-.268,.079),(.242,-.206,-.281,.058),(.247,-.278,-.38,.053),(.271,-.464,-.579,.031),(.285,-.59,-.578,.026)],[(.103,-.042,-.244,.087),(.164,-.058,-.359,.079),(.242,-.064,-.457,.058),(.281,-.086,-.576,.047),(.298,-.092,-.696,.029),(.314,-.1,-.815,.025)])
# Mirror a reference wing in Blender. Engine instances the same mesh pair.
for name in ("Flight skin","Brachium","Digit IV","Leg"):
 bpy.data.objects[name].modifiers.new(name="Opposite side",type="MIRROR")
bpy.context.scene.render.fps=60
bpy.context.scene.frame_start=1;bpy.context.scene.frame_end=40
# The runtime instances matching eye surfaces and claw pads. Keep them on
# this Blender source too so the saved asset can be inspected on its own.
def oval(label,p,r,c):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,location=xyz(Vector(p)))
 obj=bpy.context.object;obj.name=label
 obj.scale=(r[0],r[2],r[1])
 obj.data.materials.append(m)
 ca=obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 for point in ca.data:point.color=(*c,1)
 for poly in obj.data.polygons:poly.use_smooth=True
 return obj
for sg in (-1,1):
 for label,x,y,z,w,h,b,color in [
  ('Orbital skin',.092,.001,.004,.014,.024,.028,ink),
  ('Iris',.104,.001,.004,.005,.015,.016,(.27,.14,.037)),
  ('Pupil',.108,.002,.007,.003,.0105,.0105,ink),
  ('Eyelight',.111,.009,.013,.0025,.004,.004,cream),
  ('Brow',.09,.023,.002,.016,.009,.038,ink),
  ('Lower lid',.09,-.02,.002,.012,.006,.03,ink),
  ('Naris',.051,-.005,.167,.003,.004,.021,ink)]:
  oval(label,(sg*x,y+.635,z+.805),(w,h,b),color)
 for hind in (True,False):
  parked=Vector((.285,-.589,-.578) if hind else (.439,-.533,.515))
  spread=Vector((.314,-.1,-.815) if hind else (1.58,.108,.358))
  half=parked.lerp(spread,.88) if hind else Vector((1.329,.148,.408))
  flex=parked+Vector((.015,.11,-.022))
  for j in range(4 if hind else 3):
   toe=j-(1.5 if hind else 1)
   o=oval(('Toe ' if hind else 'Finger ')+str(j+1),(0,0,0),(.012,.012,.085 if hind else .058),ink)
   for frame,p,r in ((1,parked,0),(10,flex,0),(17,parked,0),(27,half,.72),(40,spread,1)):
    point=p+Vector((toe*(.018 if hind else .049),-.014 if hind else -.045,.071 if hind else .032))
    point.x*=sg;o.location=xyz(point)
    o.rotation_euler=(r*(2.73 if hind else -1.21),0,sg*toe*(.18 if hind else 1.24))
    o.keyframe_insert(data_path='location',frame=frame);o.keyframe_insert(data_path='rotation_euler',frame=frame)
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   view=area.spaces.active
   view.shading.color_type='VERTEX'
   view.overlay.show_overlays=False
   view.region_3d.view_distance=5.1
   view.region_3d.view_location=(0,-.17,.23)
bpy.context.scene.frame_set(1)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out/'longiceps.blend'),compress=True)
(out/'longiceps.bin').write_bytes(gzip.compress(buf,compresslevel=8,mtime=0))
