"""Axial sections for the three lineages of heavy quadrupeds.

Distances in metres. The cranial section at the orbits and the seam where
the lips meet stay shared across the moving parts. See the NHM Dino Directory
for the genera and Mateus, Maidment & Christiansen (2009) for Miragaia.
"""
from math import sin, cos, exp
from mathutils import Vector

CERA={'star','trident','shield'}
ANKY={'club','shieldclub','thorn'}
STEGO={'plate','lance','tines'}
MARKS=CERA|ANKY|STEGO
def tint(hexcode):
 return Vector([((hexcode>>n & 255)/255.)**2.2 for n in (16,8,0)])
def g(d,r):
 return exp(-(d/r)**2)
def ramp(t):
 u=max(0.,min(1.,t))
 return u*u*(3-2*u)

# Dorsal pigment, flank, belly, width at the ribs, width across the hips.
traits={
 'trident':(0x46342d,0x875e45,0xb59572,1.08,1.04),
 'star':(0x532e28,0x985e3c,0xc3a17c,1.00,.97),
 'shield':(0x433e31,0x796e56,0xc8ae80,1.09,1.07),
 'club':(0x423e32,0x756345,0xb09269,1.16,1.11),
 'shieldclub':(0x4e3a32,0x957052,0xb39c88,1.04,1.12),
 'thorn':(0x374134,0x6a7053,0xac9f76,1.00,1.01),
 'plate':(0x53412e,0x866044,0xb8a280,1.00,1.09),
 'tines':(0x2e4140,0x5c7671,0xc1aa83,.92,1.06),
 'lance':(0x483a30,0x79624a,0xd1ad77,.92,.99),
}
palette={k:(tint(a),tint(b),tint(c),r,p) for k,(a,b,c,r,p) in traits.items()}
def adapt(mark,name,x,Y,z,col,side,c):
 dark,tone,light,ribs,pelvis=palette[mark]
 if name=='mantle':
  hip=g(z+.38,.53)
  rib=g(z-.39,.51)
  throat=g(z-1.10,.31)
  x*=1+((ribs-1)*rib+(pelvis-1)*hip)*(.54+.46*side**2)
  lateral=g(c-.12,.41)
  if mark in CERA:
   # High muscular withers carry the shield. The crest of the shoulder
   # falls into skin folds before the narrow base of the parietal.
   n={'trident':.107,'shield':.145,'star':.068}[mark]
   Y+=n*g(z-.73,.42)*ramp(c+.24)-.036*throat*ramp(-c)
   x*=1+(.064*throat+.035*g(z-.7,.45))*side**2+.023*throat*sin(z*31-3*c)
  elif mark in ANKY:
   # The back broadens into low, transverse bands over the rib basket.
   band=cos(21*z+1.6*c)
   Y+=((.016*band-.034)*(rib+hip)+.03*g(z-.84,.3))*ramp(c+.23)
   x*=1+.061*g(c-.39,.34)*(rib+hip)-.07*g(c+.5,.25)*rib
   if mark=='thorn':x*=1+.105*g(z-.77,.32)*g(c-.17,.43)
   if mark=='club':Y-=.041*g(z-1.13,.37)*ramp(-c)
  else:
   # High pelvic arch, deep but tucked rear of belly, progressively
   # slimmer pre-scapular neck for the long-cervical Iberian form.
   height={'plate':.132,'tines':.098,'lance':.056}[mark]
   Y+=height*hip*ramp(c+.43)-.074*g(z-.77,.36)*ramp(c+.18)
   Y-=.054*g(z-.03,.45)*ramp(-c)
   if mark=='lance':
    x*=1-.29*g(z-1.07,.38)
    Y-=.077*throat*c
   elif mark=='tines':x*=1-.13*g(z-.86,.32)
  border=.35+.095*sin(4.6*z+.44*cos(8*z))
  skin=tone.lerp(dark,ramp((c-border+.28)*2))
  skin=skin.lerp(light,.88*ramp((-c-.27)*1.74))
  skin*=1+.078*cos(14*z+6*c)+.052*sin(31*z-3*c)*lateral
  col=col.lerp(skin,.61 if mark in CERA else .73)
  col*=1-.17*g(c-border,.055)*(.45+.55*sin(11*z))**2
 else:
  active=ramp(abs(z)/.079)
  bridge=g(z-.164,.098)*ramp(c+.12)
  beak=ramp((z-.275)*9.4)
  cheek=g(z+.118,.07)*g(Y+.084,.119)
  if mark in CERA:
   x*=1+active*(.064*cheek-.079*beak+.088*bridge)
   if name=='skull':
    Y+=bridge*active*({'shield':.087,'star':.032,'trident':.017}[mark])
    if mark=='shield':
     x*=1+.23*bridge*active
     col=col.lerp(dark,.75*bridge)
  elif mark in ANKY:
   x*=1+active*(.145*cheek+(.114 if mark=='club' else -.041 if mark=='thorn' else .021)*beak)
   if name=='skull':Y+=active*(.018*bridge+.034*g(z+.14,.077)*ramp(c))
  else:
   x*=1-active*(.15+.18*beak+.07*cheek)
   # Do not move the narrow external naris under the skin.
   x*=1+.147*g(z-.248,.046)*g(Y+.018,.035)
  col=col.lerp(tone,.33*(1-beak)*active)
  col*=1-.26*g(Y+.01+.25*z,.034)*(1-beak)
 return x,Y,z,col
