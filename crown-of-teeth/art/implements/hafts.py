"""Museum tools. Dimensions in millimetres. X out to the bit, Z up.
Use in toolsmith.py after the shape helpers, before building the models.
"""
def _curve(keys,z):
 k=next((k for k in range(len(keys)-1) if z<=keys[k+1][0]),len(keys)-2)
 l,r=keys[k:k+2]; span=r[0]-l[0];t=clamp((z-l[0])/span)
 def rate(i,a):
  u,v=keys[max(i-1,0)],keys[min(i+1,len(keys)-1)]
  return (v[a]-u[a])/(v[0]-u[0])
 return [x+(y-x)*t*t*(3-2*t)+span*t*(1-t)*((1-t)*rate(k,j)-t*rate(k+1,j)) for j,(x,y) in enumerate(zip(l,r)) if j]
def _cuts(keys,div=4):
 return [l[0]+(r[0]-l[0])*i/div for l,r in zip(keys,keys[1:]) for i in range(div)]+[keys[-1][0]]
def _shaft(keys,wood,antler=False):
 # Dressed flats taper into untouched cambium. Off-centre rootstock at the crown.
 global stockShape
 stockShape=keys
 cuts=_cuts(keys,6)
 def fn(t,a):
  z=cuts[round(t*(len(cuts)-1))]; x,w,d=_curve(keys,z)
  rough=.25+clamp(abs(z)/220)*.45+clamp((z-520)/290)*.35
  p=a+.14*sin(z*.013)+.11*sin(z*.007+a)
  bark=.65*sin(11*p+z*.003)+.31*cos(6*p-z*.004)+.37*sin(4*a+z*.008)
  r=1+rough*bark*(.064 if antler else .064)+.016*sin(9*a+z*.064+.6*sin(3*a))
  # Isolated tool marks, bark islands below the crook and hand polish.
  face=clamp(.65*cos(p*3+.4*z/100)+.45*sin(z*.078+3*p)+.33*sin(p*15+.033*z))
  wear=(.85+.08*cos(z*.106+3*p)+.17*exp(-(z/93)**2)-face*.32*rough)+.11*sin(p*3+z*.004)+rough*(bark*.24+.12*cos(15*p))-.21*exp(-((z-840)/60)**2)
  # Strips of bark on the upper shaft, merging into a scraped grip.
  peel=clamp((z-270)/295)*clamp((770-z)/36)*clamp(.24+1.6*cos(4*p+z*.009)+.47*sin(11*p+z*.02))
  if not antler:
   r+=peel*.052
   wear*=1-.52*peel
  end=z<keys[0][0]+2 or z>keys[-1][0]-2
  c='eacf9e' if end else ('79634b' if face>.71 and rough>.56 else wood)
  return ((x+w*power(cos(a),.92)*r)*.001,d*power(sin(a),.94)*r*.001,z*.001),shade(c,wear)
 tube('Carved red deer beam' if antler else 'Sapwood and heartwood',4 if antler else 0,len(cuts)-1,28,fn)
 if not antler:_sheath(keys)
 def bind(z,n,step,tint,lean=0):
  _lash(keys,z,n,step,tint,lean)
 return bind
def _sheath(keys):
 # Scarf the spiral into the wood beneath the little finger. The oak's
 # oval cross-section carries through into the wrapping, with a folded
 # lip on the working side of each turn and compression in the seam.
 low=-114; high=100
 def seat(h,a,extra):
  x,w,d=_curve(keys,h)
  return ((x+(w+extra)*power(cos(a),.92))*.001,(d+extra)*power(sin(a),.94)*.001,h*.001)
 def fn(t,a):
  h=low+t*(high-low)
  lap=(t*12+a/(2*pi)+.052*sin(3*a+9*t)+.034*sin(25*t))%1
  edge=clamp(min(1-lap,lap)*7)
  cap=clamp(48*min(t,1-t))
  extra=cap*(1.44+.68*edge+.37*lap+.23*sin(a*7+t*23))-1.2*(1-cap)
  wear=.49+edge*.51+.20*lap+.10*sin(3*a+5*t)+.085*sin(17*a-51*t)
  tint=['98613a','734227','8c6747','693321'][style]
  return seat(h,a,extra),shade(tint,wear)
 tube('Overlapping palm leather',2,96,20,fn)
 for start in [low+5,high-16]:
  path=[]
  for j in range(65):
   a=pi*j/8
   h=start+j*.17+1.25*sin(a+.45)
   path.append(seat(h,a,2.4+.68*clamp(min(j,64-j)/8)))
  wire('Rolled end whipping',path,.00148,'cea669',3,m=6)
  wire('Lock through last fold',[seat(start+14*t,1.6+.5*t,1.4+4.1*sin(pi*t)) for t in np.linspace(0,1,13)],.00148,'b58552',3,m=6)
def _stone(label,keys,colour,lip,arc=0,flaked=False,tine=False):
 # A ground celt has two broad faces, narrower cheeks and a convex bit.
 # Tool coordinates in mm. Outer cuts stop before the polished edge.
 global seatShape
 seatShape=keys
 end=keys[-1][0]
 start=keys[0][0]
 cuts=_cuts(keys,9 if flaked else 5)
 rng=random.Random(301+len(keys))
 scars=[]
 if flaked:
  for side in (-1,1):
   for edge in (-1,1):
    x=start+rng.uniform(3,10)
    while x<end:
     reach=rng.uniform(.36,1.11)
     radius=rng.uniform(10,26)
     scars.append((side,x,edge*rng.uniform(.60,.94),radius,reach,rng.uniform(-.65,.65),rng.uniform(.146,.378)))
     x+=radius*rng.uniform(.78,1.26)
   # Shorter step fractures at the arrises, under the weathered rind.
   for i in range(31):
    scars.append((side,rng.uniform(start,end),rng.choice((-1,1))*rng.uniform(.58,.98),rng.uniform(4.5,12),rng.uniform(.13,.41),rng.uniform(-1,1),rng.uniform(.085,.259)))
 def fn(t,a):
  x=cuts[round(t*(len(cuts)-1))];dist=end-x
  z,w,d=_curve(keys,x)
  mask=clamp(dist/13)*clamp((x-start)/19)
  if flaked:a+=.066*sin(.072*x+2*a)*mask
  s=cos(a);u=sin(a)
  band=sin(x*.127+z*.048+2*a)*.5+sin(x*.39+3*a)*.36
  flute=sin(a*14+x*.021)+sin(a*7-x*.016)*.74+cos(23*a+x*.034)*.42
  if tine:
   zz=z+w*power(s,.91)*(1+.033*flute)
   yy=d*power(u,.98)*(1+.043*flute)
   h=(1+.14*band+.18*flute)*(.87+.14*flute+.13*sin(.015*x+4*a))
   border=clamp((t-.54)*3+.1*band)
   xx=x
  else:
   # The two faces are ground independently. The surviving cavities
   # are negative cones cut into the original blank, not raised chips.
   zzN=power(s,.84 if arc else .89)
   hollow=0.
   for side,cx,cz,rx,rz,slope,depth in scars:
    if side*u<=0:continue
    du=(x-cx)/rx
    dv=(zzN-cz)/rz+du*slope
    hollow=max(hollow,(1-du*du-dv*dv)*depth)
   grind=clamp((dist-8)/49) if arc else clamp(dist/22)
   fracture=max(0.,hollow-.23*(1-grind)-(.061 if arc else .034))
   irregular=mask*(1.12*flute+.7*band)
   xx=x-arc*(zzN*zzN)*clamp((x-24)/(end-24))**1.55
   # Shallow, isolated micro-chips. Preserve the centred hit point.
   if arc:
    nick=clamp((cos(zzN*41+2.7*sin(zzN*8))-.88)*9)*clamp(abs(zzN)*7)
    xx-=nick*.88*clamp((8-dist)/7)
   zz=z+w*zzN+irregular*(.51 if flaked else .23)
   # Width across the poll stays substantial until the final grind.
   yy=d*power(u,.76 if arc else .99)
   if not arc:yy*=1-.15*abs(zzN+.06*sin(x*.053))
   yy+=sgn(u)*mask*(abs(u)**.63)*(.165*irregular-fracture*d)
   if flaked:
    yy+=.39*mask*sin(.057*x+1.6*zzN)
    zz-=1.1*mask*fracture*zzN
   border=1-clamp(dist/(31 if arc else 36))
   h=.96+.058*band+.034*flute-.54*fracture
   if dist<3.6:h*=1+.42*clamp((3.6-dist)*.5)
   # Remaining islands of pale cortex on both flint faces, worn
   # away where the edge is ground or the haft socket was dressed.
   if flaked:
    cortex=clamp((sin(.092*x+3*a)+.58*cos(.19*x-5*a)+.28*band-1.11)*4)*grind
    h+=cortex*.85
  if label=='Shore chert hewing bit':
   tide=sin(.095*x+zz*.216+.61*cos(.095*x+.7)+.42*sin(.046*zz+x*.16))
   h*=1.+grind*(.24*tide+.38*clamp((tide-.92)*14)+.13*cos(.84*zz+.42*x))
   h*=1.-.5*clamp((21-dist)/16)*clamp((dist-5)/10)
  if abs(x)<32:h*=.66+.34*clamp((abs(x)-19)/13)
  c=tuple((1-border)*lo+border*hi for lo,hi in zip(shade(colour),shade(lip)))
  return ((xx*.001,yy*.001,zz*.001),tuple(clamp(v*h) for v in c))
 material=4 if tine else 5 if not flaked or not arc else 1
 m=tube(label,material,len(cuts)-1,64 if flaked else 44,fn,True,None if tine else [(x-start)/(end-start) for x in cuts])
 if flaked:
  m.set_sharp_from_angle(angle=.46)
  m['sharpFlint']=True
 if label in ['Polished dolerite','Crowned antler sleeve']:
  # Trace where the stone meets the carved socket. Run a small fillet
  # of birch pitch around that seam, thinning where it leaves the eye.
  rim=[]
  for j in range(65):
   a=pi*j/32
   x=31
   for k in range(5):
    zz,w,d=_curve(keys,x)
    z=zz+w*power(cos(a),.91)
    y=d*power(sin(a),.99)
    cx,rx,ry=_curve(stockShape,z)
    x=cx+rx*max(0,1-abs(y/ry)**2.12)**.48
   rim.append(((x+.3*sin(7*a))*.001,y*.001,z*.001))
  wire('Birch pitch and wood dust',rim,.0026,'43342a',2,m=8)
def _thong(label,path,direction,width,depth,dye,material=2):
 # Cut strips flatten under tension. Keep one curling edge to catch the
 # light, with darker, wet grain in the overlapping middle of each lap.
 rails=[]
 for j,p in enumerate(path):
  v=(path[min(len(path)-1,j+1)]-path[max(0,j-1)]).normalized()
  d=direction[j].normalized()
  radial=v.cross(d).normalized()
  rails.append((p,radial.cross(v).normalized(),radial))
 def lay(t,a):
  u=t*(len(path)-1)
  p,axis,out=rails[round(u)]
  x=power(cos(a),.58);y=power(sin(a),.42)
  end=clamp(min(u,len(path)-u)*.5)
  w=.5*width*(.96+.057*sin(u*.45)+.03*cos(1.46*u)+.038*sin(u*1.77))
  z=.5*depth*(y+.17*x+.21*cos(u*.35+x))
  z+=.36*x**4
  surface=p+axis*(x*w*(.76+.24*end))+out*(z*end-.61*(1-end))
  dry=.80+.33*x*x+.16*sin(.121*u+x)+.105*sin(2.32*u-x)+.068*sin(5*a+u)
  return surface*.001,shade(dye,dry)
 tube(label,material,len(path)-1,8,lay)
def _lash(keys,z,n,step,dye,lean):
 # One continuous spiral, the first turn and the last cross each other
 # and tuck through the binding. Use a split hide strip on the upper grip.
 path=[];dirs=[];ticks=23
 height=max(1.35,step*.39)
 for j in range(ticks*n+1):
  t=j/ticks;a=t*2*pi-.43
  fold=clamp(t-n+1)
  tilt=lean*cos(a)+1.4*sin(a+.45)+.62*cos(a*3+j*.012)
  h=z+step*t+tilt+.55*sin(.33*j)+1.06*sin(.076*j)-fold*step*1.5
  x,w,d=_curve(keys,h)
  r=.88+fold*1.1-.45*cos(2*t+.2)
  path.append(Vector((x+(w+r)*power(cos(a),.92),(d+r)*power(sin(a),.94),h)))
  dirs.append(Vector((0,0,1)))
 _thong('Tensioned rawhide',path,dirs,step*1.53,height,dye)
 # A pull on the tail turns the loop inward and locks the winding.
 a=-1.85+style*.33
 def seam(t,dh,extrusion):
  h=z+step*n*t+dh+lean*cos(a)
  x,w,d=_curve(keys,h);ang=a+(t-.4)*.43
  return ((x+(w+extrusion)*cos(ang))*.001,(d+extrusion)*sin(ang)*.001,h*.001)
 if n>=5:
  tie=[seam(t,0,r) for t,r in [(1,.1),(.89,2.4),(.85,3.8),(.65,3.3),(.48,2.2),(.26,.6),(.2,.3)]]
  wire('Tuck under the second lap',tie,.00168,dye,2,m=6)
  x,y,h=tie[2]
  wire('Tuck through',[(x+.004*cos(i*pi/9),y+.00225*sin(i*pi/9),h+.002*sin(i*pi/9)+.00085*cos(i*pi/9)) for i in range(19)],.00166,'a18a69',2)
def _cradle(x,z,dx,dz,breadth,tint,angle=0):
 # The butt bears on a recessed shoulder. A strip, folded back over the
 # poll, loops down to the cheek of the stock and is secured at the throat.
 for index in range(-1,2):
  path=[];dirs=[]
  for j in range(97):
   a=2*pi*j/96
   h=cos(a)
   u=power(h,.74)
   y=power(sin(a),.81)
   hgt=z+dz*u+.65*sin(4*a+index)
   cross=x+index*breadth*.79+angle*h+.62*sin(3*a+index)
   path.append(Vector((cross,dx*y,hgt)))
   dirs.append(Vector((1,0,0)))
  _thong('Folded willow' if style==1 else 'Groove binding',path,dirs,breadth,2.1,tint if index else '96765b',0 if style==1 else 2)
def _fork(x,z,thick,rise,stock,tint):
 # Two split cheeks embrace the head. Front and back surfaces are
 # slightly different, preserving the natural crook of the stem.
 for side in (-1,1):
  keys=[
   (z-71,x,6,6,6),(z-45,x+1,11,12,7),
   (z-25,x+3,thick*.68,15,7),(z-8,x+4,thick-1,15,6.6),
   (z+8,x+2,thick,14,6.1),(z+rise-8,x-1,thick*.82,12,5),
   (z+rise-3,x+1,thick*.66,10,4),(z+rise,x+4,thick*.49,.5,.5)]
  heights=_cuts(keys,3)
  def sliver(t,a):
   k=heights[round(t*(len(heights)-1))]
   u,y,w,d=_curve(keys,k)
   pos=(u+w*power(cos(a),.75)+1.4*sin(k*.07),side*y+d*power(sin(a),.6),k+1.6*sin(a*3+k*.054))
   return tuple(v*.001 for v in pos),shade('e1c192' if t>.879 else stock,.89+.12*sin(7*a+k*.024)+.09*cos(11*a))
  tube('Split oak cheek',0,len(heights)-1,16,sliver)
 # Broad rawhide, drawn across the cheeks under tension. Both passes
 # pass above the stone and return to opposing sides at the throat.
 for sign in (-1,1):
  for j in (-1,0,1):
   rail=[];axis=[]
   for i in range(65):
    a=2*pi*i/64
    # Over the head the strips lie against the coat of the bit. Under
    # the throat they turn around the haft, rather than hanging in air.
    limb=cos(a);s=sin(a)
    cz=z-8+(rise+9)*power(limb,.91)+.54*cos(3*a)+.3*j
    cx=x+2+j*4.95+sign*limb*11+.49*sin(a*3+j)
    h,r,d=_curve(seatShape,cx)
    top=clamp((limb-.48)/.44)
    cz+=top*(h+r-(z+rise)+.55)
    center=thick+6.04+1.14*sign+.41*sin(j*2.7+a*2)
    cy=power(s,.89)*center
    bottom=clamp((-limb-.19)*1.76)
    cz+=bottom*(j*4.58+sign*1.4-1.6)
    sx,sw,sd=_curve(stockShape,cz)
    cx+=bottom*(sx+sign*(sw+.77)*limb-cx)
    cy+=bottom*((sd+1.26)*s-cy)
    rail.append(Vector((cx,cy,cz)))
    axis.append(Vector((1-bottom,0,bottom*sign)))
   _thong('Diagonal sinew strap',rail,axis,6.35,2.9,tint if sign>0 else '815a43')
def _burr(x,z,w,d):
 # Pearled burr at the root of the antler, irregular rather than lathed.
 for i in range(2):
  path=[]
  for j in range(49):
   a=j*pi/24
   r=1+.062*sin(a*11+i)+.04*sin(8*a-i)
   path.append(((x+4*i+1.6*cos(a*3))*.001,d*sin(a)*r*.001,(z+w*cos(a)*r)*.001))
  wire('Antler coronet',path,.0038,'d8ba91' if i else 'a68b69',4,m=7)
def _stock(crook):
 # The butt flare starts below the lower hand, 220 mm from the main
 # grip. Keep both grip centres on the rig before the natural bow starts.
 return [(-285,crook*.27-4,1,1),(-282,crook*.26-4,19,15),(-272,crook*.21-3,22,17),(-250,crook*.09,19,15),(-220,0,18,14.7),(-94,crook*.056,17,14),(0,0,18,15),(115,-crook*.14,17,14),(291,-crook*.71,16,13),(492,-crook,17,14),(637,-crook*.61,18,14)]
def axe():
 if style==0:
  b=_shaft(_stock(16)+[(730,-4,20,15),(791,3,28,21),(837,8,35,28),(881,9,37,29),(911,10,34,25),(927,11,26,21),(933,12,16,15),(935,13,1,1)],'d2a16e')
  _stone('Polished dolerite',[(-5,872,2,2),(31,874,27,19),(58,875,33,22),(82,874,38,21),(108,872,43,15),(124,871,45,7),(131,871,45,2.04),(134,871,44,.12)],'6c746e','9a9f95',13)
  b(789,5,3.8,'8a6843',-3);b(810,3,2.3,'c4a676',-3)
 elif style==1:
  b=_shaft(_stock(-17)+[(730,6,19,15),(792,3,22,17),(830,1,21,19),(848,1,16,12),(852,1,.4,.4)],'997044')
  _stone('Pecked three quarter groove',[(-77,869,1,1),(-74,870,20,14),(-67,870,29,24),(-41,870,34,27),(-25,870,32,24),(-15,870,26,18),(9,870,26,18),(28,871,33,24),(49,871,36,26),(94,871,39,19),(123,871,37,8),(134,871,35,.1)],'706d64','9b9990',9)
  _cradle(-2,867,20,31,9,'9b714e',-3)
  b(767,11,4.7,'b09868',-4);b(819,4,3.2,'715137',-4)
 elif style==2:
  b=_shaft(_stock(33)+[(721,-20,22,17),(764,-23,27,21),(805,-23,32,25),(840,-19,35,28),(880,-15,33,29),(910,-11,28,25),(919,-10,20,17),(922,-9,1,1)],'b57643')
  _stone('Crowned antler sleeve',[(-64,866,1,1),(-61,866,23,20),(-47,867,26,21),(-20,870,29,24),(23,873,32,29),(43,874,34,30),(48,874,33,29),(50,874,1,1)],'ae8356','e1c699',tine=True)
  _burr(38,874,34,30)
  _stone('Small blond flint insert',[(28,874,1,1),(48,874,24,17),(76,872,29,18),(104,870,32,13),(123,871,33,6),(134,871,31,.1)],'9a8065','d6c6a9',8,True)
  b(765,7,3.3,'e5c595',5);b(789,3,4,'845537',5)
 else:
  # Dark banded chert in a split sapling. The lower heel flares past
  # the throat, with a steep convex grind around the original contact.
  b=_shaft(_stock(35)+[(727,-4,20,16),(776,1,22,18),(813,-4,24,19),(842,-11,19,12),(868,-12,7,6),(872,-12,.2,.2)],'b67942')
  _stone('Shore chert hewing bit',[(-76,867,.2,.2),(-73,867,14,9),(-66,866,20,14),(-41,862,25,17),(-18,866,31,20),(5,870,32,21),(32,876,33,23),(55,877,36,22),(80,876,40,20),(102,874,45,16),(117,873,47,10),(126,872,48,5),(131,871,49,1.35),(134,871,49,.12)], '343e41','899892',11,True)
  _fork(-10,866,20,32,'955429','cd9a54')
  b(749,7,5.1,'512c1c',3)
  b(792,6,3.8,'b78a54',-4)
  b(721,3,2.7,'a33e1d',4)
  # Braided lower keeper and a witness mark for choking up the grip.
  b(-267,4,4.3,'66341e',-5)
  b(162,5,4.8,'643419',5)
  b(188,3,2.9,'c4a06b',5)
  b(201,2,2.8,'a23f20',5)
def pick():
 if style==0:
  b=_shaft(_stock(24)+[(704,-21,19,17),(759,-26,21,17),(811,-24,24,21),(846,-19,27,22),(863,-18,18,16),(866,-16,1,1)],'d2ae81',True)
  _stone('Brow tine',[(-58,862,1,1),(-56,862,28,21),(-39,862,32,28),(-10,859,30,27),(24,857,24,23),(59,854,21,19),(96,847,19,17),(139,830,15,14),(176,802,10,9),(197,781,5,4),(201,776,.1,.1)],'c39764','ebd7b4',tine=True)
  _burr(-48,862,32,28)
  b(651,6,3,'c1936d',5)
 elif style==1:
  b=_shaft(_stock(-13)+[(734,1,18,14),(770,-3,19,15),(811,-7,22,17),(831,-7,18,12),(837,-7,1,1)],'845c3e')
  _stone('Retouched basalt pick',[(-77,858,.13,.13),(-74,858,21,12),(-61,855,26,19),(-45,857,29,25),(-20,856,30,23),(9,852,30,23),(47,847,29,25),(90,835,25,20),(123,822,21,16),(171,797,13,10),(196,779,4,3.8),(201,776,.1,.1)],'44403b','b4a596',flaked=True)
  _fork(-7,854,23,31,'95623a','b99772')
  b(758,8,4.2,'ad8965',-4); b(787,8,3.5,'866146',3)
 elif style==2:
  b=_shaft(_stock(-30)+[(713,8,19,16),(759,0,22,17),(812,-6,23,19),(854,-8,18,15),(858,-8,1,1)],'9c6745')
  _stone('Curved antler mattock',[(-124,819,1,1),(-119,821,14,11),(-90,830,17,14),(-41,841,24,19),(-13,845,27,25),(24,849,28,24),(62,852,25,23),(98,850,22,19),(124,841,18,16),(157,824,14,13),(185,798,10,9),(197,781,6,5),(201,776,.1,.1)],'ad8059','f0dfc0',tine=True)
  _stone('Polished sawn tine',[(-90,835,1,1),(-66,841,17,13),(-51,854,14,13),(-41,867,12,10),(-39,872,1,1)],'bc9063','ecd6b6',tine=True)
  _cradle(-6,842,26,33,9,'c4a682',-9)
  b(753,9,4.6,'77523a',-3);b(796,4,3,'c79e70',-3)
 else:
  b=_shaft(_stock(14)+[(715,-1,18,15),(776,9,23,18),(805,11,26,21),(830,10,19,17),(834,9,1,1)],'cf975e')
  _stone('Pecked greenstone pick',[(-91,854,1,1),(-86,854,28,26),(-78,855,35,31),(-40,855,39,34),(-18,855,34,29),(-6,855,28,24),(18,855,28,23),(41,850,33,28),(73,842,30,26),(124,823,24,20),(164,803,16,15),(196,780,7,7),(201,776,.1,.1)],'686964','96958d')
  _cradle(4,847,26,41,11,'805638',-4)
  b(763,8,4.7,'ceb180',-5);b(799,2,4.3,'805234',-5)
