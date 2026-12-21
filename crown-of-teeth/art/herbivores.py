"""Rest-shape refinements for four sauropods and four ornithopods.

The longitudinal coordinates and cage rim indices are shared with the
browser's world-space contact solver. Retain the orbit, lip line, naris
and girdle centres. Preserve skinning through the tall neural spine fields.
Pigment, soft tissue thickness and the membranes are reconstructions.
"""
from math import exp, sin, cos, sqrt
from mathutils import Vector

SAUROPODS = {'high', 'whip', 'deep', 'comb'}
MARKS = SAUROPODS | {'bill', 'thumb', 'fin', 'helmet'}

def color(n):
 return Vector([((n>>s&255)/255.)**2.2 for s in (16,8,0)])

def gauss(n,m,s):
 return exp(-((n-m)/s)**2)

def smooth(t):
 t=max(0.,min(1.,t))
 return t*t*(3.-2.*t)

# Deepest mantle, flank, ventral field, broken growth bar.
palette={
 'high':(0x303838,0x596c66,0xb7af8e,0xc1894b),
 'whip':(0x303c33,0x6a764f,0xbcb388,0xcca15a),
 'deep':(0x372f29,0x81624c,0xc9a374,0xb2875a),
 'comb':(0x343b3c,0x566b6c,0xb6b191,0xb85b37),
 'bill':(0x36372b,0x6b794c,0xc1ac80,0xdda755),
 'thumb':(0x242f2b,0x616d51,0xa69878,0xb49754),
 'fin':(0x3f302c,0x926443,0xd7b785,0xc0733f),
 'helmet':(0x44332b,0x876b42,0xd1bb93,0xd6562b),
}
palette={k:tuple(color(c) for c in colors) for k,colors in palette.items()}

def adapt(mark,name,x,Y,z,col,side,c):
 if mark not in MARKS:return x,Y,z,col
 big=mark in SAUROPODS
 charcoal,field,belly,rust=palette[mark]
 if name!='mantle':
  lower=name=='jaw'
  # The two plates of the rhamphotheca share the same width changes.
  # Taper before the cheek, then flare at the cutting edge.
  tip=smooth((z-(.334 if big else .303))/.088)
  palate=smooth((z-.06)/.134)
  width={'high':.034,'whip':-.15,'deep':-.074,'comb':-.103,
         'helmet':-.128,'bill':.174,'thumb':-.265,'fin':-.084}[mark]
  x*=1+tip*width
  if not big:
   # Close the rear jaw joint. Keep the exposed cutting edge in front
   # independent from the cheek during an opening or sideways grind.
   cover=smooth((.173-z)/.179)*smooth((z+.213)/.094)
   if lower:
    x*=1-.44*cover
   else:
    Y-=.066*cover*smooth((-c-.18)/.59)
    x*=1-.067*gauss(z,.151,.043)*gauss(Y,-.064,.051)
  if not lower:
   roof=smooth((c-.36)/.64)
   if mark=='high':
    # Brachiosaurid's high, arched nasal region above a deep muzzle.
    Y+=roof*(.116*gauss(z,.105,.111)+.061*gauss(z,.278,.102))
    x*=1+.105*gauss(z,.139,.076)*roof
   elif big:
    # Diplodocoid skulls have a low, elongated facial region. Draw down
    # the nasal bulge without displacing the eyes or moving the nares.
    Y-=roof*gauss(z,.098,.101)*(.129 if mark=='whip' else .103)
    x*=1-.119*palate*gauss(Y,-.035,.068)
    if mark=='deep':
     x*=1+.122*gauss(z,-.084,.055)*gauss(Y,-.125,.057)
   elif mark=='helmet':
    # Corythosaurus casuarius. A thin laterally compressed casque grows
    # out of the nasals and premaxilla, sweeping back above the ear.
    arch=max(0.,1-((z+.043)/.235)**2)
    height=.367*(arch**.7)*smooth((c-.46)/.54)
    Y+=height
    x*=1-.415*smooth((Y-.137)*6.8)
    z-=.146*height
    band=gauss(Y,.238+.094*cos(7.5*z),.036)
    crown=rust.lerp(color(0xeeae53),.72*band)
    crown*=.84+.13*sin(42*z+11*Y)-.38*smooth((Y-.38)/.08)
    col=col.lerp(crown,smooth((Y-.066)/.124))
   elif mark=='bill':
    # E. regalis: low soft comb above the polar end of the skull.
    lift=smooth((c-.64)/.36)*gauss(z,-.068,.102)
    Y+=.097*lift
    col=col.lerp(rust,.84*lift)
    Y+=.037*roof*gauss(z,.189,.118)
   elif mark=='thumb':
    # Iguanodon bernissartensis: deep vaulted face and a short, sharply
    # demarcated premaxillary cropping edge rather than a spatulate bill.
    Y+=roof*(.101*gauss(z,.169,.112)+.046*gauss(z,.285,.101))
    x*=1+.1*gauss(z,.134,.043)*gauss(Y,-.091,.066)
   elif mark=='fin':
    # Ouranosaurus bears paired low nasal bosses on a flat skull table.
    Y+=.047*roof*gauss(z,.166,.11)+.052*gauss(c,.892,.088)*gauss(z,.101,.046)
   # Postorbital and maxillary folds, rim pigment and ocular stripe.
   mask=gauss(Y,.009-.21*z,.035)*gauss(z,-.029,.146)
   ridge=gauss(Y,-.047-.153*z,.017)*gauss(z,.034,.122)
   col=col.lerp(charcoal,.73*mask).lerp(belly,.48*ridge)
   col*=1-.28*gauss(Y,-.078-.167*z,.012)*gauss(z,.037,.13)
   col*=1-.48*gauss(Y,-.045,.019)*gauss(z,-.11,.018)
   if big:
    # Keep a visible nostril in the wall of the muzzle.
    x*=1-.055*gauss(z,.307,.041)*gauss(Y,-.138,.022)
  else:
   col*=1-.33*smooth((c+.37)/.54)
  if not big:
   lip=gauss(c,1 if lower else -1,.142)*smooth((z-.029)/.15)
   col=col.lerp(color(0x211810),lip*.84)
   col*=1+.16*tip*cos(162*z+31*Y)
  return x,Y,z,col

 # Skin pattern follows the cross-section, with quieter markings over
 # the belly and folded throat. Light and shade on small grooves are
 # baked into the cage. No new animal material or runtime draw calls.
 t=z*(.57 if big else 1.)
 upper=smooth((c-.05)*1.13)
 ventral=smooth((-c-.16)*1.26)
 shaft=gauss(c,.034,.58)
 tail=smooth((-z-(1.26 if big else .78))/(2.37 if big else 1.65))
 wave=.11*sin(4*t+2.17*c)+.074*sin(11*t+sin(5*c))+ .04*sin(21*t+4*c)
 band=sin(8.7*t+2*c+1.18*sin(3.21*t+1.11*c)+.34*sin(9*c-4*t))
 bars=smooth((band+.086)*1.41)*smooth((c+.37+wave)*1.58)
 mottling=gauss(c,.33+wave,.114)*smooth((.42+cos(14*t+2*c))*1.41)
 tone=field.lerp(belly,smooth((-c-.052+wave*.48)*1.51))
 tone=tone.lerp(charcoal,smooth((c+.071+wave)*1.39)*.74)
 tone=tone.lerp(charcoal,bars*(.38 if mark in {'high','deep'} else .71))
 tone=tone.lerp(rust,mottling*.58)
 col=col.lerp(tone,.69)
 if big:
  shoulder=gauss(z,1.19+.44*c,.331)*shaft
  pelvis=gauss(z,-.88-.21*c,.433)*shaft
  underarm=gauss(z,.71+.54*c,.124)*gauss(c,-.1,.42)
  # Tendon ridges and ventral cervical folds, fading out underneath
  # the jaw where the neck joins the independent head mesh.
  throat=gauss(z,2.964,.84)
  tendon=gauss(c,-.071+.18*sin(3*z),.145)*throat
  pleat=sin(31*z+4.37*c+.92*cos(z*7.26))*gauss(c,-.54,.41)*throat
  x*=1+.074*shoulder+.062*pelvis-.066*underarm+.063*tendon+.037*pleat
  col*=1-.36*underarm+.17*tendon+.152*pleat
  Y-=ventral*throat*(.047+.026*pleat)
  if mark=='high':
   # High shoulders and steep thoracic incline, comparatively short
   # tail. Keep the transition between scapula and neck continuous.
   Y+=upper*(.342*gauss(z,1.19,.929)-.11*gauss(z,-.97,1.11))
   Y+=.186*gauss(z,1.48,.67)*shaft
   x*=1+.127*gauss(z,1.1,.68)*gauss(c,.17,.46)
   Y-=.33*tail
   z-=min(z+1.77,0)*.186*tail
   col=col.lerp(rust,.33*throat*gauss(c,-.24+.19*sin(z*3),.231))
  elif mark=='whip':
   # Long attenuated tail and comparatively light horizontal thorax.
   Y+=.203*upper*gauss(z,-1.03,1.11)-.18*gauss(z,1.33,.67)*upper
   Y-=.38*gauss(z,2.66,.711)
   x*=1-.192*throat-.123*tail
   Y+=tail*(.331+.22*sin(z*1.12))
   col=col.lerp(charcoal,.69*tail*smooth((cos(z*4.74)+.11)*1.9))
  elif mark=='deep':
   # Stockier neck, broad paired hypaxial masses over cervical ribs.
   Y+=.181*gauss(z,-1.11,1.33)*upper
   Y-=.242*gauss(z,2.44,.651)*ventral
   x*=1+.279*throat+.17*gauss(z,-1.31,1.091)*gauss(c,-.29,.37)
   Y-=.16*ventral*gauss(z,.13,.96)
   col*=1-.23*gauss(c,-.33,.096)*throat
  elif mark=='comb':
   # Amargasaurus: paired, rear-raked neural spines with a continuous
   # tissue envelope down each side. The sacral and anterior caudal
   # extensions are single and much lower than the cervical pair.
   nape=smooth((z-.73)/1.33)*smooth((3.83-z)/.841)
   rib=cos(23.15*z+.34*sin(8*z))
   pair=gauss(abs(side),.282,.154)*smooth((c-.73)*4.41)
   height=nape*pair*(.991+.129*rib)
   Y+=height+.251*gauss(z,-.782,1.41)*smooth((c-.54)*2.22)
   x+=side*.196*height
   col=col.lerp(rust,smooth(height*1.19)*.8)
   col*=1+.175*rib*nape*upper
   z-=.161*height
 else:
  hip=gauss(z,-.47,.56)
  shoulder=gauss(z,.713+.264*c,.214)*shaft
  pleat=sin(43*z+16*c+sin(13*z))*gauss(c,-.42,.51)*gauss(z,1.31,.27)
  x*=1+.112*shoulder+.097*hip*shaft+.043*pleat
  Y+=upper*(.164*hip+.207*gauss(z,-.117,.423))
  Y-=.068*gauss(z,1.43,.26)*ventral
  col*=1+.146*pleat-.37*gauss(z,.51+.23*c,.086)*shaft
  if mark=='bill':
   # Broad trunk and a deep laterally compressed tail.
   Y+=.161*gauss(z,-1.72,.88)*c+.047*gauss(z,.258,.64)*upper
   x*=1-.14*tail+.129*gauss(z,.17,.47)*gauss(c,-.24,.386)
   Y-=.097*gauss(z,.39,.45)*ventral
  elif mark=='thumb':
   # Iguanodon: expanded pectoral region and solid, braced tail root.
   x*=1+.127*shoulder+.214*gauss(z,-1.167,.781)*shaft
   Y+=.13*gauss(z,-1.18,.87)*c-.18*tail
   Y-=.123*ventral*gauss(z,.592,.31)
   col=col.lerp(belly,.33*gauss(c,.128+.77*wave,.104))
  elif mark=='helmet':
   Y+=.128*gauss(z,-.86,.679)*upper
   x*=1-.096*gauss(z,.918,.54)*shaft
   col=col.lerp(rust,.44*gauss(z,1.253,.316)*gauss(c,-.43,.279))
  elif mark=='fin':
   # A single broad silhouette supported by the tall vertebral
   # processes. The tallest part is above the forward trunk.
   sail=gauss(z,.27,.898)+.581*gauss(z,-.87,1.016)
   stria=sin(23.7*z+.78*c)
   fin=smooth((c-.628)*2.71)*sail*(.716+.016*stria)
   Y+=fin
   x*=1-.41*smooth((c-.613)*2.58)
   col=col.lerp(rust,smooth(fin*1.26)*.82)
   col*=1+.27*stria*fin-.23*gauss(c,.978,.054)
 return x,Y,z,col
