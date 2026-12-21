"""FMNH PR 2081 side-view landmarks scaled into rig space.
No transferred surface geometry. Soft tissue, colour and posture are interpretations.
"""
from math import sin,cos,exp,copysign
from mathutils import Vector
def g(x,c,w):return exp(-((x-c)/w)**2)
def ramp(t):
 t=min(1,max(0,t));return t*t*(3-2*t)
def rgb(i):return Vector([((i>>s&255)/255)**2.2 for s in (16,8,0)])
coal,olive,sand,sienna,slate,cream=map(rgb,(0x201e1c,0x736047,0xb39a75,0x8c4936,0x373d36,0xd4b992))
# z, spine, sternum/abdomen, radius. Sacrum 0. Eye 1.736. Separate contour
# above and below the rib basket. Caudofemoralis fills proximal tail.
sections=[
(-3.48,.76,.748,.005),(-3.28,.884,.826,.027),(-3.04,1.012,.91,.044),
(-2.61,1.19,1.038,.077),(-2.15,1.272,1.07,.091),(-1.61,1.344,1.014,.146),
(-1.13,1.461,.932,.192),(-.78,1.565,.91,.229),(-.47,1.668,.858,.262),
(-.22,1.734,.755,.314),(-.04,1.747,.714,.353),(.23,1.706,.702,.407),
(.51,1.659,.711,.458),(.758,1.606,.786,.413),(.954,1.57,.907,.353),
(1.09,1.578,.948,.298),(1.205,1.632,1.011,.292),(1.348,1.722,1.127,.245),
(1.462,1.757,1.169,.245),(1.555,1.752,1.236,.221),(1.619,1.73,1.31,.183),
(1.68,1.672,1.378,.141),(1.739,1.552,1.499,.031)]
rings=[[z,(a+b)/2,w,(a-b)/2] for z,a,b,w in sections]
# Longitudinal skull stations. Temporal expansion tapers forward of the eye,
# meeting the premaxillary arch. Lip line shared by both movable surfaces.
head=[
(-.267,.001,-.059,.024,.004),(-.228,.071,-.142,.085,.118),
(-.181,.119,-.162,.154,.181),(-.111,.131,-.139,.207,.215),
(-.044,.117,-.131,.157,.194),(0,.111,-.141,.135,.17),
(.053,.102,-.17,.102,.134),(.125,.098,-.161,.103,.119),
(.191,.083,-.169,.118,.112),(.248,.078,-.162,.125,.11),
(.306,.067,-.151,.124,.111),(.365,.059,-.158,.114,.124),
(.414,.049,-.17,.108,.117),(.451,.025,-.177,.086,.107),
(.481,-.019,-.18,.071,.084),(.495,-.163,-.193,.011,.029),(.497,-.188,-.191,.002,.001)]
def shape(part,z,y,w,h,s,c):
 x=w*s
 if part=='mantle':
  a=z-.122*c+.047*sin(c*5)
  f=g(z,1.195,.35)
  ridge=g(a,.78,.067)-.73*g(a,.641,.082)
  crease=cos(57*a+5*c+sin(28*z+4*c))*f
  loin=g(z,-.72,.47)*g(c,-.31,.29)
  x*=1+.103*ridge+.097*loin+.035*crease-.067*g(a,.331,.077)
  x*=1+.072*g(c,-.37,.38)*g(z,.41,.42)+.026*cos(33*a+3*c)*g(z,.49,.25)
  y+=c*h+.025*g(c,.99,.094)+.022*crease*g(c,-.84,.26)
  # Countershade, broken flank mask, ochre reticulation and tail bars.
  u=c+.102*sin(a*8+3*s)+.079*sin(26*a+3*c)
  wave=cos(10*a+2*c+sin(8*a))+sin(19*a-c+sin(c*6))*.47
  m=ramp((u+.21*wave+.15)*2.71)
  col=olive.lerp(slate,m).lerp(cream,.85*ramp((-u-.205)*1.71))
  col=col.lerp(sand,.68*g(u,.055,.098)*ramp(.44+wave))
  col*=1+.23*ridge+.146*crease-.41*ramp((wave+.12)*1.2)*ramp((c+.46)*2.6)
  col*=1-.28*ramp((-z-.66)*.98)*cos(14*z+1.6*c)
  col*=1+.19*g(c,.93,.12)-.22*g(c,-.98,.12)
  # Distinct large-scale saddle pattern and compression at the throat.
  band=ramp(.42+cos(z*11-2.4*c+.53*sin(9*c+z*4)+.26*sin(20*z)))
  scallop=ramp((c+.13+.21*sin(7*z-3*c)+.11*sin(z*21+4*c))*4.3)
  col=col.lerp(coal,.75*band*scallop)
  col=col.lerp(sienna,.49*scallop*(1-band)*g(c,.422,.32))
  col=col.lerp(cream,.37*g(c,.087+.19*sin(8*z)-.15*sin(z*21),.074)*band)
  line=sin(74*a+12*sin(2*z)+5*c)*g(z,1.211,.222)*g(c,-.37,.64)
  x*=1+.04*line+.091*g(z,1.284,.235)*g(c,-.39,.38)
  # Folds along the throat and pebbled dorsal ridge. Break up both
  # edges of the pigment bands so they follow the stretched skin.
  welt=g(c,1,.031)*(.6+.4*cos(47*z+sin(25*z)))
  y+=.029*welt
  x*=1+.024*cos(58*a+8*c)*g(z,.988,.36)+.022*g(c,.33,.2)*cos(34*a+2*c)
  col*=1+.18*line+.31*welt
  livery=sin(14*a-3*c+1.6*sin(c*8+z*2)+.55*cos(35*z+3*s))
  col=col.lerp(coal,.75*ramp(livery*2+.2)*ramp(1.09*c+.63))
  col=col.lerp(sienna,.67*g(livery,-.39,.38)*g(u,.05,.31))
  col=col.lerp(cream,.32*g(livery,-.83,.16)*g(u,-.19,.24))
  # Scapular blade against the ribcage, serratus and anterior cervical mass.
  scap=g(z,.756-.31*c,.114)*g(c,.015,.54)
  serratus=g(z,.59,.32)*g(c,-.43,.34)
  tendon=g(c,-.49+.44*(z-1.11),.112)*g(z,1.27,.39)
  folds=sin(59*z+13*c+2*sin(4*c+z))*g(z,1.315,.286)*g(c,-.47,.45)
  x*=1+.102*scap+.023*serratus*cos(30*z+5*c)+.085*tendon+.018*folds
  y-=.053*g(z,1.293,.33)*g(c,-.965,.11)
  col=col.lerp(olive,.23).lerp(slate,.27*ramp(1.1*c+.2))
  col*=1+.16*scap+.09*tendon+.18*folds
  col=col.lerp(sienna,.61*g(z,1.275,.381)*g(c,-.683,.29))
  # Swept cervical extensors and the groove along the nape, continuous
  # over the occiput. Keep the centre line free of the paired bands.
  nape=g(z,1.246,.422)
  funiculus=g(abs(s),.415,.264)*ramp(c*2)
  y+=nape*(.049*funiculus-.031*g(c,1,.053))
  x*=1+nape*(.115*g(c,.47,.23)-.053*g(c,.17,.176))
  col*=1+nape*(.26*funiculus-.33*g(c,1,.069))
  # Ease the skull insertion into paired neck muscles. Keep the
  # highest point on the nape, taper both bellies into the skull.
  cuff=g(z,1.492,.193)
  x*=1+cuff*(.077*g(c,.2,.34)+.046*g(c,-.61,.29))
  y+=.029*cuff*g(c,.82,.22)-.024*g(z,1.118,.23)*g(c,.98,.12)
  # A single dorsal mantle with irregular dark rays into the flanks.
  ray=sin(9.4*z+2.7*c+1.18*sin(5*c+3*z)+.27*sin(23*z-6*c))
  edge=.17+.31*ray+.057*sin(41*z+8*c)
  col=col.lerp(slate,.38*ramp((c+.09)*1.84))
  col=col.lerp(coal,.64*ramp(6*(c-edge))*ramp(.67-ray*.42))
  col=col.lerp(cream,.34*ramp((-c-.26)*2))
  col=col.lerp(sienna,.44*g(c,edge-.09,.147)*g(z,1.23,.54))
  col=col.lerp(sand,.22*g(c,-.012,.35)*g(z,1.47,.45))
  col=col.lerp(sienna,.65*g(c,-.58,.38)*g(z,1.341,.49))
  return x,y,z,col
 jaw=part=='jaw'
 x=w*copysign(abs(s)**(.67 if jaw else .74),s)
 y+=h*copysign(abs(c)**(.45 if jaw or c<0 else .76),c)
 if jaw:
  x*=1+.089*g(z,-.104,.064)-.077*g(z,.168,.061)
  col=olive.lerp(sand,ramp((.36-c)*1.4)*.79)
  col*=1-.8*ramp((c-.39)*2.3)-.44*g(z,-.091,.046)
  col*=1-.3*g(c,-.52,.094)*g(z,.03,.24)+.18*g(c,-.82,.14)
  col=col.lerp(cream,.49*g(c,-.25,.67)*g(z,.28,.21))
  col*=1-.39*g(y,-.169,.018)
  # Irregular labial margin over the dentary and a continuous darker chin.
  lip=g(c,.37,.31)*g(z,.29,.21)
  x*=1+.04*lip*cos(148*z+3*c)-.093*g(z,-.102,.071)*g(c,-.48,.37)
  col=col.lerp(sienna,.32*g(z,.025,.146)).lerp(coal,.23*lip)
  col*=.83+.18*g(c,-.3,.57)+.082*lip*cos(130*z)
  # Mandibular ramus, ventral flare and raised labial margin.
  x*=1+.123*g(z,-.032,.104)*g(c,-.34,.57)+.051*g(c,.49,.42)
  lip=g(c,.57,.45)*ramp((z+.064)*11)
  col=col.lerp(coal,.69*lip).lerp(sienna,.42*g(z,-.014,.116))
  col*=1+.17*sin(z*94+5*c)*g(c,-.62,.35)
  return x,y,z,col
 # Sculpt the eye socket, jugal and brow and narrow the nasal passage.
 orbit=g(z,.003,.05)*g(y,0,.039)
 shelf=g(z,-.014,.071)*g(y,.047-.18*z,.025)
 hollow=g(z,.176,.085)*g(y,-.066,.061)
 bar=g(z,.069+.21*y,.024)*g(y,-.066,.121)
 nose=g(z,.37,.036)*g(y,-.064,.024)
 cheek=g(z,-.072,.081)*g(y,-.097,.045)
 seam=g(z,-.094+.24*y,.019)*g(y,-.046,.078)
 ear=g(z,-.157,.016)*g(y,-.044,.022)
 x*=1-.175*orbit+.182*shelf-.187*hollow+.147*bar+.097*cheek-.079*seam-.126*ear-.17*nose
 x*=1+.026*g(z,.324,.19)*sin(101*z+11*y)*g(y,-.109,.054)
 y+=.029*g(z,.041,.039)*g(c,.73,.31)+.009*g(z,.293,.123)*g(c,.93,.19)
 col=olive.lerp(slate,ramp(c+.42)).lerp(sienna,.83*g(z,.026,.162)*g(y,.092,.06))
 col=col.lerp(sand,.63*cheek+.16*bar)
 col*=1-.77*orbit+.24*shelf-.33*hollow+.26*bar-.43*seam-.85*ear-.91*nose
 col*=1-.76*ramp((-c-.78)*5)+.095*cos(104*z+17*y)
 col*=1-.82*g(y,-.019-.19*z,.035)*g(z,-.054,.153)
 col=col.lerp(sand,.54*g(y,-.074-.33*z,.02)*g(z,-.043,.113))
 col*=1-.57*g(y,-.037,.074)*g(z,.172,.074)
 # Rugose nasals, postorbital boss, deep jaw adductor and maxillary ridge.
 boss=g(z,-.016,.055)*g(y,.067,.053)
 nasal=g(z,.28,.196)*g(c,.9,.16)
 flute=cos(137*z+.69*sin(173*z)+4*c)
 x*=1+.205*boss+.052*flute*nasal+.086*g(z,.389,.072)*g(y,-.075,.07)
 y+=.036*boss+.014*nasal*(.52+.48*flute)
 col=col.lerp(sienna,.55*boss+.14*nasal)
 col=col.lerp(coal,.71*g(y,-.008-.13*z,.032)*g(z,-.028,.116))
 col=col.lerp(cream,.43*g(y,-.118-.077*z,.015)*g(z,.27,.25))
 col*=1-.53*ear-.86*nose-.22*flute*nasal-.32*g(y,-.044,.03)*g(z,.196,.1)
 # Maxilla, suborbital flange and keratin bead along the margin.
 rim=g(y,-.129-.055*z,.017)*ramp((z+.041)*11)
 fosse=g(z,.219,.098)*g(y,-.041,.048)
 x*=1+.058*rim-.113*fosse+.068*g(y,-.086,.034)*g(z,.282,.152)
 y+=.016*g(z,.389,.072)*g(c,.8,.44)
 col=col.lerp(olive,.12).lerp(coal,.56*rim)
 col*=1-.32*fosse+.29*bar-.62*orbit-.81*nose
 col=col.lerp(sand,.43*g(y,-.104-.052*z,.009)*g(z,.232,.202))
 # Paired supraorbital ridges sweep back into the arch, with a
 # recessed temporal fossa behind the eye and a paler subocular bar.
 horn=g(z,.021,.054)*g(y,.099,.042)*g(abs(s),.69,.314)
 fossa=g(z,-.103,.046)*g(y,.029,.052)
 # The temporal arch broadens at the back. A shallow ridge runs
 # between the nasals and terminates above the nostril.
 post=g(z,-.142,.078)*g(y,.078,.073)
 canal=g(z,.26,.159)*g(abs(s),.46,.17)*ramp(c*2.)
 x*=1+.066*post+.032*canal
 y+=.012*post+.011*canal+.027*horn-.012*g(z,.16,.098)*g(c,.98,.183)
 col=col.lerp(slate,.3*canal)
 col=col.lerp(sienna,.53*post)
 col*=1-.36*g(y,-.132,.033)*g(z,.375,.104)
 x*=1+.105*horn-.087*fossa+.076*g(z,-.12,.068)*g(y,-.067,.053)
 col=col.lerp(sand,.47*horn).lerp(coal,.48*fossa)
 col=col.lerp(sienna,.68*g(z,-.011,.089)*g(y,.055,.033))
 col=col.lerp(cream,.32*g(z,-.023,.053)*g(y,-.041+.35*z,.016))
 if z<-.06:
  col=col.lerp(slate,ramp((-z-.06)*6)*ramp((y+.14)*7))

 return x,y,z,col
