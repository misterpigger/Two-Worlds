"""Section refinements for the two biped locomotion groups, including the
pachycephalosaurids. References: Natural History Museum (London) Dino
Directory, species pages. Pigments and soft tissue are interpretive.
"""
from math import sin, cos, exp
from mathutils import Vector

# Shoulder mass, flexor depth, caudofemoral breadth, neck breadth, pigment
# of the dorsal field and countershaded flank. Dimensions use rig metres.
PROFILES={
 'quill': (.87,-.034,.93,.87,0x42322b,0xb05d36),  # Deinonychus
 'mane': (1.14,.042,1.22,1.25,0x30292b,0x74675b), # Utahraptor
 'jaw': (1.17,.071,1.33,1.35,0x283032,0x736047),  # Tyrannosaurus
 'bull': (1.03,.024,1.42,1.19,0x472d28,0x9d5437), # Carnotaurus
 'twin': (.87,-.028,.87,.82,0x3e392c,0x997847),   # Dilophosaurus
 'fisher': (.98,.037,1.06,1.07,0x273b32,0x6a846a),# Baryonyx
 'sail': (1.09,.042,1.11,1.12,0x243333,0x738a81), # Spinosaurus
 'plume': (.71,-.049,.77,.71,0x4c4035,0xa28256),  # Gallimimus
 'wing': (.98,.016,.79,.87,0x413131,0xab6038),    # Caudipteryx
 'scythe': (1.22,.168,1.03,.93,0x444735,0x91866a),# Therizinosaurus
 'dome': (1.07,.037,1.19,1.23,0x4a362c,0x996c4e), # Pachycephalosaurus
 'spurs': (.98,.013,1.11,1.08,0x452a24,0x825644), # Stygimoloch morph
}
MARKS=set(PROFILES)
def g(t,m,w):return exp(-((t-m)/w)**2)
def ramp(t):
 t=max(0,min(1,t));return t*t*(3-2*t)
def rgb(i):return Vector([((i>>s&255)/255)**2.2 for s in (16,8,0)])
PALETTE={k:(rgb(a),rgb(b)) for k,(*_,a,b) in PROFILES.items()}
cream=rgb(0xdac6a0);ink=rgb(0x291e1a);rufous=rgb(0xab5028)
def adapt(mark,name,x,Y,z,col,side,c):
 back,flank=PALETTE[mark]
 if name=='mantle':
  shoulder,deep,base,neck,_,_=PROFILES[mark]
  hip=g(z,-.72,.69);trunk=g(z,.26,.52);chest=g(z,.63,.24)
  throat=g(z,1,.26)*ramp((1.3-z)*8)
  dorsal=ramp(c+.04);ventral=ramp(-c+.06)
  x*=1+(shoulder-1)*trunk+(base-1)*hip+(neck-1)*throat
  Y-=deep*trunk*ventral
  # The caudofemoralis fills the underside of the proximal tail. Keep the
  # sacral contact patch fixed, so the existing articulated thigh still fits.
  Y-=g(z,-.95,.49)*ventral*(base-.81)*.22
  x*=1+.068*g(c,-.44,.28)*hip-.067*g(c,.2,.26)*g(z,-.16,.19)
  if mark=='jaw':
   # Cervical folds compress across the throat. Recess one side of the
   # scapular ridge and carry the extensor into the proximal tail.
   arc=z-.156*c+.074*sin(c*4)
   x*=1+.064*g(arc,.72,.07)-.063*g(arc,.61,.087)
   Y-=.047*g(z,.85,.23)*ventral
   x*=1+.029*cos(49*arc+side)*g(z,1.057,.267)
  if mark=='sail':
   # Narrow, continuous neural spine sail. The distal paddle and the trunk
   # stay within the same skin, so its trailing edge inherits the tail lag.
   span=ramp((z+1.23)*1.79)*ramp((.89-z)*2.1)
   spine=ramp((c-.59)*2.45)
   blade=span*spine
   x*=1-.76*ramp((c-.54)*2.38)*span
   Y+=blade*(.752+.125*g(z,-.38,.29)-.115*g(z,.07,.19))
   paddle=ramp((-z-.58)*1.52)*ramp((z+3.18)*1.76)
   Y+=paddle*(.216*c+.074*dorsal)
   x*=1-.39*paddle
   col=col.lerp(rufous,.71*blade)
  elif mark in ('quill','mane'):
   Y+=.041*g(z,.71,.46)*dorsal
   Y-=.09*ramp((-z-.77)*.95)
  elif mark=='scythe':
   x*=1+.23*g(z,.06,.47)*g(c,-.43,.57)
   Y+=.077*g(z,.72,.26)*dorsal
  elif mark=='plume':
   # Flatten the chest into the rise of the long cervical column.
   Y-=.076*chest*dorsal
   x*=1-.17*throat
  elif mark=='bull':
   x*=1+.201*g(z,-1.21,.57)*g(c,-.24,.68)
  elif mark=='wing':
   x*=1+.114*g(z,.26,.33)
  # Variable width transverse bars on the tail give way to a mantle
  # matching the curve of the ribs. Disrupt the edge behind the shoulder.
  u=c-.23+.12*sin(5*z+neck*4)+.053*sin(14*z-1.6*c)
  bar=.5+.5*cos(z*(9+shoulder*2)+c*2.7+.8*sin(5*z-1.8*c))
  edge=ramp((u+.32*bar)*2.98)
  sideTone=flank.lerp(back,edge)
  sideTone=sideTone.lerp(cream,.77*ramp((-c-.23+.17*bar)*1.62))
  sideTone*=1-.55*bar*ramp((-z-.59)*1.32)
  if mark in ('quill','plume','wing','mane'):
   sideTone=sideTone.lerp(cream,.51*g(u,-.19,.137)*ramp((bar+.08)*1.24))
  if mark=='sail':
   sideTone=sideTone.lerp(rufous,.86*blade)
   sideTone*=1-.58*blade*(.5+.5*cos(19*z+4*c))
  if mark=='jaw':
   mask=ramp(1.7*(c+.08+.24*sin(4*z+2*c)+.095*cos(17*z+2*c)))
   bar=g(c,.23+.16*sin(z*9+2*c),.39)*ramp(.071+cos(z*13+1.63*c+sin(7*z)))
   sideTone=flank.lerp(back,mask)
   bar+=.37*g(c,.59,.22)*ramp(.44+sin(z*16+c*2))
   sideTone*=max(.15,1-.87*bar)
   fleck=g(c,.16+.15*sin(z*9+2*c)+.05*cos(z*26),.072)*ramp(.41+sin(z*16+c*6))
   sideTone=sideTone.lerp(rgb(0xb78a58),.57*fleck)
   sideTone=sideTone.lerp(rgb(0xceb185),.7*ramp((-c-.23+.11*sin(8*z))*1.81))
   col=col.lerp(sideTone,.96)
  else:col=col.lerp(sideTone,.66)
  col*=1+.12*cos(16*z+3*c)*g(z,.18,.42)*g(c,.24,.46)
  return x,Y,z,col

 lower=name=='jaw'
 # Keep the existing orbital and narial sockets and both dental surfaces.
 free=ramp(abs(z)*14)*(1-g(z,.369,.042)*g(Y,-.039,.061))
 roof=0 if lower else ramp((c+.33)*.79)
 chin=ramp((-.32-c)*1.55) if lower else 0
 snout=ramp((z-.031)*8)
 end=ramp((.488-z)*27)
 cheek=g(z,-.092,.086)
 Y+=.011*cheek*roof
 if mark in ('fisher','sail'):
  # Anterior rosette, constricted jaw, nasal bridge and a common sinusoidal
  # bite line. The jaw bends through exactly the same arc as the maxilla.
  grip=g(z,.419,.042);waist=g(z,.272,.084)
  x*=1+free*(.34*grip-.235*waist)
  Y+=snout*end*(.023*g(z,.329,.048)-.015*grip)*(.94 if lower else 1)
  Y+=roof*end*((.073 if mark=='sail' else .032)*g(z,.169,.069)-.033*waist)
  col=col.lerp(cream,.31*grip*free)
 elif mark in ('bull','jaw'):
  if mark=='jaw':
   brow=g(z,.021,.049)*g(Y,.078,.045)
   fossa=g(z,.166,.078)*g(Y,-.039,.061)
   x*=1-.117*fossa+.076*brow
   Y+=.018*brow+.011*g(z,-.138,.061)*roof
   # Mass of the adductor at the mandibular angle. The ventral border
   # rises towards the symphysis. Leave the line of occlusion unchanged.
   Y-=chin*(.062*g(z,-.082,.132)+.017*g(z,.214,.132))
   if lower:
    x*=1+.102*g(z,-.058,.114)
   else:
    # Paired lacrimal ridges sweeping down onto the bridge.
    crest=g(z,.043,.037)*g(c,.67,.29)
    Y+=.041*crest+.018*g(z,.219,.119)*roof
    x*=1+.074*crest+.082*g(z,-.088,.047)*g(Y,-.068,.081)
    col*=1-.51*g(z,.15,.06)*g(Y,-.014,.047)+.43*crest
    col=col.lerp(rufous,.59*g(z,.017,.087)*g(Y,.091,.032))
   col=col.lerp(back,.29).lerp(rgb(0x996c3c),.76*brow)
   seam=g(Y,-.039-.15*z,.021)*g(z,-.062,.236)
   col*=1-.56*seam-.25*g(Y,-.14,.014)
   if not lower:
    col=col.lerp(rgb(0xaa8e68),.47*g(Y,.069-.23*z,.022)*g(z,.158,.121))
    # Orbit and dorsal rim are part of the continuous facial mesh.
    shelf=g(z,-.009,.073)*g(Y,.049-.154*z,.023)
    x*=1+.082*g(z,.046,.023)*g(Y,.037,.036)+.136*shelf
    shadow=g(z,.012,.092)*g(Y,.016-.155*z,.023)
    col*=1-.76*shadow+.36*shelf
    cheekfold=g(z,-.072+.25*Y,.021)*g(Y,-.039,.094)
    x*=1-.061*cheekfold
    col*=1-.43*cheekfold
   col*=1-.47*fossa-.32*g(Y,-.145,.019)+.13*sin(91*z+side*2)*g(Y,-.116,.053)
   col*=1-.61*g(Y,-.032+.5*z,.028)*g(z,-.014,.11)
   if lower:col=col.lerp(cream,.56*chin)
   return x,Y,z,col
  stout=mark=='jaw'
  x*=1+free*((.257 if stout else -.111)*cheek+(.155 if stout else -.124)*snout)
  Y+=end*roof*((.063 if stout else .094)*g(z,.243,.215)+.022*cheek)
  Y-=end*chin*(.032 if stout else .019)*g(z,.19,.162)
  x*=1+.078*free*g(Y,-.102,.041)*g(z,.124,.057)
 elif mark=='twin':
  x*=1-free*.112*g(z,.238,.15)
  Y+=end*(.017*g(z,.34,.044)+roof*.041*g(z,.169,.157))
 elif mark in ('quill','mane'):
  stocky=mark=='mane'
  x*=1+free*((.13 if stocky else -.135)*g(z,.241,.15)+.085*cheek)
  Y+=end*(roof*(.025 if stocky else -.024)*g(z,.284,.15)-chin*(.024 if stocky else -.012)*snout)
 else:
  width,height,hook={'plume':(.27,-.054,.003),'wing':(.093,.016,.026),
    'scythe':(-.076,-.023,.033),'dome':(.171,.036,.014),'spurs':(.128,.012,.018)}[mark]
  x*=1+free*(width*g(z,.407,.073)-.128*g(z,.204,.068))
  Y+=roof*height*g(z,.234,.18)*end-hook*ramp((z-.388)*11)
  if mark=='plume':Y+=.018*chin*snout*end
  col=col.lerp(ink,.52*ramp((z-.273)*9))
 if not lower:
  col=col.lerp(back,.48*roof)
  col=col.lerp(cream,.39*g(Y,.053-.22*z,.019)*g(z,.083,.167))
  col*=1-.29*g(Y,-.039-.15*z,.031)*g(z,-.024,.159)
 return x,Y,z,col
