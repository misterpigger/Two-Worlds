"""Braced wooden hunting bows. Loaded by toolsmith.py before asset export.
Limb coordinates are z, deflection, half-width and half-depth in mm.
The bowstring and both hand sockets belong to the runtime rig.
"""
def bow():
 global profile
 # Rounded heartwood belly, parallel flat limbs, horn/sinew working
 # recurves, and a wide inner limb with a stiff outer lever.
 parts=[
  [(0,0,13.4,15),(60,0,14.4,16),(115,3,14.9,14),(235,17,14.1,12),(381,52,12.2,10.8),(523,101,10.1,9.3),(631,146,7.9,7.5),(685,168,6.6,6.9)],
  # Keep the honey-coloured broad back of the locust stave and round
  # its belly like the selfbow. Leave more wood in the working fades.
  [(0,0,13.3,15),(50,-.8,14,16),(88,-3,14.7,14.3),(117,-4,18.5,12.4),(159,-2,23.1,10.6),(241,7,21.6,9.7),(345,25,17.5,9),(427,47,15.2,8.2),(540,88,11.9,7.7),(630,134,9.4,6.9),(685,165,7.4,6.6)],
  [(0,0,13.2,16),(62,-3,14,16),(119,-8,17,11),(204,-5,18.2,9.6),(309,15,17,8.6),(419,56,16,7.4),(518,115,13,7.4),(565,146,10,9),(595,159,8,10.8),(643,170,6.4,9.4),(685,176,6.4,8)],
  [(0,0,14.4,16),(59,0,14.5,16),(94,1,16,11),(137,1,24.8,9),(214,7,24,8),(369,35,20,7.6),(441,61,17,7.3),(490,83,10,8.4),(535,105,8.5,8.5),(685,168,6.9,6.6)]
 ][style]
 # Horn hooks sweep forward, while the self-nocks end in a short,
 # bevelled cap of wood above the string groove.
 parts.extend([(699,174,6.8,6.7),(705,175.3,7.05,6.95),(709,178,5.1,5.4),(711,178,5.3,5.3)])
 parts.extend([
  [(715,178,7,7),(721,178,6.6,6),(732,174,4.7,5.5),(740,167,2.4,3.8),(744,162,.15,.15)],
  [(715,178,7.3,6.9),(721,180,7.1,6.5),(729,182,6.1,5.1),(733,182,4.7,3.1),(735,182,.15,.15)],
  [(715,177,7.4,6.8),(721,176,7.1,6.5),(736,169,4.3,5.3),(743,164,1.8,2.7),(745,161,.15,.15)],
  [(715,178,7.3,6.6),(720,179,6.4,6.2),(726,180,5.5,4.8),(729,180,3.6,3),(730,180,.15,.15)]
 ][style])
 profile=[[a*.001 for a in b] for b in parts]
 back,heart,edge,horn,leather,twine=[
  ('f5dfb2','bb673a','d28348','41382f','794634','dcb277'),
  ('e4c489','8b522c','b17844','503729','845038','deb57b'),
  ('d4b68c','4a3931','a35930','754329','9d5832','e9c58f'),
  ('eed69b','d59d57','e6c087','b4814b','583a2b','bea67b')
 ][style]
 def section(z,a,delta=0):
  y,w,d=profileAt(abs(z))
  # A stave follows the growth ring. Material is taken off the
  # belly, leaving a broad, shallow convex crown on the back.
  x,b=cos(a),sin(a);q=clamp((abs(z)-.067)/.052)*clamp((.699-abs(z))/.06)
  exponent=1-q*[.065,.14 if b>0 else .30,.25,.375][style]
  flat=1-q*([.37,.195,.22,.21][style] if b<0 else 0)
  knot=exp(-((abs(z)-.268)/.041)**2)*cos(2*a+.41)*.05
  # The back follows the fibres around a pin knot.
  lump=exp(-((z-.189)/.026)**2)*exp(-((cos(a)+.41)/.26)**2)*max(0,b)
  ripple=1+q*(knot+.014*sin(6*a+z*13)+.01*cos(3*a+z*27)+.081*lump+
              .018*sin(a*2+z*13.7)+.006*sin(11*a+z*22))
  # A few millimetres of string follow on a seasoned stave.
  y+=q*(.00185*sin(z*16+1.24*style)+.00092*sin(z*42))
  sweep=.0026*exp(-((z-.334)/.062)**2)-.0036*exp(-((z-.252)/.044)**2) if style==1 else 0
  warp=sweep+q*(.00085*sin(z*18)+.00125*sin(z*7+1.6)+.0016*exp(-((z-.27)/.03)**2))
  # The tree ring need not be parallel to the back along the entire limb.
  x=(w*ripple+delta)*power(x,exponent)
  b=(d*ripple*flat+delta)*power(b,exponent if b>0 else exponent-.13*q)
  twist=q*(.055*sin(z*14+style)+.027*sin(z*32))
  return warp+x*cos(twist)-b*sin(twist),y+x*sin(twist)+b*cos(twist),z
 # Sample the small radius at the string grooves separately. A uniform
 # 9 mm grid would swallow the entire cut.
 fixed={round(p[0],5) for p in profile}
 fixed.update([.651,.652,.708,.712,.713])
 if style!=2:fixed.update(round(.189+i*.003,5) for i in range(-5,6))
 levels=sorted(fixed|{i*.014 for i in range(1,50) if min(abs(i*.014-z) for z in fixed)>.004})
 def stave(z,a):
  b=sin(a)
  # The boundary of sapwood and heartwood meanders around the knot.
  ring=b+.114*sin(z*14)+.064*cos(a*3+9*z)+.045*sin(z*56+a)
  c=back if ring<-.45 else heart if ring>.26 else edge
  if z>.651 and style in (0,2):c=horn
  elif z>.723:
   c=edge if z>.731 or style==3 else horn
   if style==1 and b<-.4:c=back
  wear=1+.09*sin(5*a+2*sin(z*11))+.065*cos(a*8+z*8)+.045*sin(a*11+z*5)
  # Pin knot exposed under the cambium on the flatbow.
  if style==1:
   radius=(((z-.276)/.037)**2+((a-5.22)/.28)**2)**.5
   wear*=1+(.25*cos(20*radius)-.4)*exp(-radius*radius)
  spot=((z-.189)/.014)**2+((a-1.9635)/.232)**2
  if style!=2:
   wear*=1+exp(-spot)*(.27*cos(7*spot**.5)-.39)
   if spot<.29:c='603719'
   if -.55<ring<-.34:wear*=1.33
  # Burnish the fades and darken the shoulders with palm oil.
  wear*=1-.34*exp(-((z-.074)/.018)**2)+.18*exp(-((z-.1)/.024)**2)*max(0,-cos(a))
  if z<.092:wear*=.74+.26*clamp((z-.066)/.026)
  # Dark resin over the short end grain, picked out by a thin scraped
  # edge on the oblique cut. No extra faces to overdraw.
  if z>.717 and style in (1,3):
   wear*=1+.09*sin(7*a)-.42*exp(-((z-.727)/.004)**2)
  if .707<z<.713:wear*=.51
  # The grip stays in the hand as the arms flex up to 9.74 degrees.
  # Carve the inner tenon to stay inside the socket at either extreme.
  x,y,h=section(z,a)
  tenon=clamp((.15-z)/.082)
  tenon=tenon*tenon*(3-2*tenon)
  y-=tenon*min(.076,z)*(.081+.058*b)
  if z>.717 and style in (1,3):
   # Slightly canted cut left by dressing the ends.
   h+=.33*x*clamp((z-.717)/.013)
  return (x,y,h),shade(c,wear)
 # Keep the grain at a constant length scale through the denser nock
 # and knot loops, steering fibres around the knot in the belly.
 count=28 if style==1 else 20
 verts=[];faces=[]
 for i,z in enumerate(levels):
  for j in range(count+1):
   a=2*pi*j/count
   pos,colour=stave(z,a)
   da=a-1.9635
   warp=.044*da*exp(-((z-.189)/.025)**2-(da/.44)**2)
   u=j/count+warp+.0028*sin(3*a+z*23)*sin(a)**2
   verts.append((pos,colour,(u,z/levels[-1])))
   if i and j:
    n=len(verts)-1
    faces.append((n-count-2,n-count-1,n,n-1))
 build('Tillering · '+['Yew','Locust','Sinew','Hazel'][style],0,verts,faces)
 # Raised sinew bed and a narrow glue seam. The overlaid horn on
 # yew terminates at a diagonal scarf rather than a painted ring.
 if style in (0,2):
  def veneer(t,a):
   b=(a/pi-1)
   z=(.143+t*(.492-.027*b*b)) if style==2 else .627+.036*b*b+t*(.076-.036*b*b)
   p=section(z,-pi/2+b*(1.13 if style==2 else 1.66),(.00145 if style==2 else .0019)*(1-b**8)*clamp(t*16)*clamp((1-t)*16)-.00012)
   return p,shade(('deb986' if style==2 else horn),.91+.14*cos(b*15+t*3)+.09*sin(22*b))
  tube('Sinew cushion' if style==2 else 'Horn overlay',3 if style==2 else 0,38 if style==2 else 11,12,veneer)
 def turn(z,n,pitch,r,c,kind=3):
  pts=[]
  for j in range(16*n+1):
   a=pi*j/8
   h=z+pitch*j/16+.00036*sin(a+.45)+.001*cos(a+.83)
   pts.append(section(h,a,r*.36))
  wire('Whipped sinew',pts,r,c,kind=kind,m=5)
 turn(.105,7,.00244,.00138,twine)
 turn(.123,3,.00214,.00116,'673c24')
 if style==0:turn(.644,6,.00162,.0009,twine)
 if style==1:
  # Narrow rawhide reinforcement against splitting just below the nock.
  turn(.667,7,.00191,.00109,'af7547')
  wire('Locking tuck',[section(.666+t*.015,1.9-.83*t,.00045+.00153*sin(pi*t)**.5) for t in np.linspace(0,1,13)],.00093,twine)
 if style==2:
  turn(.573,7,.00216,.00131,twine)
  turn(.133,7,.00219,.00125,'6b3f24')
 if style==3:turn(.459,6,.00194,.00113,'8f6633')
 # The braced string touches the belly at y=184 mm. Cut the side
 # grooves under the lip, then double the knot back onto the serving.
 wire('Flemish eye',[section(.71+.00095*cos(a),a,.00085) for a in np.linspace(pi/2,2.5*pi,26)],.00136,'e6c692',m=6)
 wire('Spliced eye return',[section(.71-.0034*sin(t*pi/2),1.02+.55*t,.00126) for t in np.linspace(0,1,7)],.00119,'c7a375')
 # The splice ends right at the nock, before the free string starts
 # changing angle during the draw.
 wire('Eye splice',[(.00144*sin(i*pi/4),.184+.00144*cos(i*pi/4),.7101-i*.000158) for i in range(25)],.00076,'c7a375',m=4)
 model('grip',1.64)
 # A fitted palm swell. The seam follows one side of
 # the hand instead of running under the fingertips or the arrow pass.
 lower,upper=[(-.072,.061),(-.079,.066),(-.063,.073),(-.068,.060)][style]
 def seam(t):
  return (2.03 if style==1 else 1.42)+.16*sin(t*4.8+.9)+.092*t
 def grip(z,a,add=0):
  t=(z-lower)/(upper-lower)
  crest=exp(-((t-.155)/.16)**2)*.00128+exp(-((t-.911)/.083)**2)*.00158
  r=.00232+crest+add+.0003*sin(4*a+5*t)-.00053*exp(-((t-.63)/.15)**2)
  if style!=3:
   # Hide draws tight along the seam, wrinkling around the flares.
   fold=.00031*sin(46*t+2*sin(2*a+t*7))+.00016*sin(68*t+4*sin(3*a+t*3))
   r+=fold*(.4+abs(t-.56))-.00069*exp(-((a-seam(t))/.17)**2)
  return section(z,a,r)
 def bound(t,a):
  z=lower+t*(upper-lower)
  lip=clamp(t*42)*clamp((1-t)*42)
  hue=1-.33*(1-lip)+.09*sin(a*6+t*3)+.052*sin(11*a+t*3.1)
  if style==3:hue+=.13*cos(3*a+t*8)
  else:
   # Abrasion on the upper edge and a darker polished thumb pad.
   hue*=1+.17*exp(-((t-.97)/.045)**2)-.24*exp(-((t-.65)/.25)**2)
   hue*=1-.26*exp(-((a-2.84-.38*t)/.72)**2)-.54*exp(-((a-seam(t))/.16)**2)
   hue*=.95+.13*sin(15*t+sin(2*a)+.46*cos(7*a))
  return grip(z,a,-.003*(1-lip)),shade(leather if style!=3 else '9b5b2e',hue)
 tube('Palm leather' if style!=3 else 'Exposed hazel grip',2 if style!=3 else 0,40 if style!=3 else 18,24,bound)
 for end in (upper,lower):
  def cap(t,a):
   x,y,z=grip(end,a,-.0029)
   cy=profileAt(abs(end))[0]
   return (x*t,cy+(y-cy)*t,z),shade(heart,.73+.14*cos(17*t))
  tube('Endgrain',0,3,24,cap,end==upper)
 if style!=3:
  # A turned edge, a dark groove, then separate stitches punched through
  # the two lips. Stagger the spacing and let both tails return under the cuff.
  def on_seam(z,offset,delta):
   return grip(z,seam((z-lower)/(upper-lower))+offset,delta)
  for side in (-1,1):
   wire('Raised welt',[on_seam(z,side*.112,.00015) for z in np.linspace(lower+.004,upper-.004,28)],.00102,leather,2)
  def hole(i):
   return lower+.01+(upper-lower-.02)*i/14+.00054*sin(2.74*i)
  for i in range(14):
   z=hole(i)
   for sign in ([1,-1] if style==1 else [(-1)**i] if style==2 else [1]):
    path=[]
    for k in range(5):
     t=k/4
     length=hole(i+1)-z if style==2 else .0061+.00074*sin(i*1.71)
     h=z+t*length+(.00056*sign if style==1 else 0)
     offset=sign*(t-.5)*(.541+.022*cos(4.1*i))
     # The second pass rides over the first in the centre.
     dz=.0018*clamp(7*t)*clamp(7*(1-t))-.00078
     dz+=(.00143 if style==1 and sign<0 else .0003)*sin(pi*t)**2
     path.append(on_seam(h,offset,dz))
    wire('Crossed buckskin lace' if style==1 else 'Waxed linen stitch',path,.00096 if style==1 else .00076, 'e4be8b' if style==1 else twine,flat=.78,m=5)
 else:
  # Narrow rawhide thong on the heel of an exposed wood grip.
  for start in (lower+.003,upper-.022):
   def thong(i):
    a=i*pi/8
    return grip(start+.0026*i/16+.00071*cos(a+.23)+.00031*sin(3*a),a,
                .00066-.00168*max(0,1-min(i,112-i)/4))
   wire('Rawhide thong',[thong(i) for i in range(113)],.00142,leather,2)
   wire('Hairpin tuck',[grip(start+.019*t,1.43+.4*t,.0002+.00268*clamp(t*10)*clamp((1-t)*10))
                       for t in np.linspace(0,1,14)],.00136,'88512e',2,flat=.78)
  return
 for end,z in enumerate((lower+.0026,upper-.0086)):
  shade_end=[leather,'ccaa80',twine,leather][style]
  def bind(j):
   a=pi*j/10+1.01+end*.47
   h=z+j*.00208/20+.00083*sin(a+.2)+.00039*sin(2*a+.41*end)
   # Tuck the first and last half turns under the whipping.
   return grip(h,a,.00054-.00166*max(0,1-min(j,60-j)/6))
  wire('Bound end',[bind(j) for j in range(61)],.00116,shade_end)
  if style==1:
   # Cross the working end through the last turn. Dark leather at the
   # fold where it bears against the lighter sleeve.
   for n in (0,1):
    tuck=[]
    for t in np.linspace(0,1,9):
     a=2.28+.47*end+.127*n-.53*t
     tuck.append(grip(z+.0078*t-.0014+.00039*n,a,-.00094+.00343*sin(pi*t)**.65))
    wire('Back splice',tuck,.00108,shade_end,flat=.87)
