"""Rebuild the original barb atlas in play/mantle from Python, Pillow and numpy."""
from pathlib import Path
from math import sin,cos,pi,sqrt
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import distance_transform_edt
out=Path(__file__).resolve().parents[2]/'dist/play/mantle'
rng=np.random.default_rng(116831)
U=rng.uniform
W,H,S=256,512,3
atlas=Image.new('RGBA',(W*4,H*2))
def smooth(x):
 x=min(1.,max(0.,x))
 return x*x*(3-2*x)
def cell(i):
 img=Image.new('RGBA',(W*S,H*S))
 pen=ImageDraw.Draw(img)
 def line(points,width,lum,ivory=0,ink=0):
  c=[int(min(255,max(0,k*255))) for k in (lum,ivory,ink,1)]
  pen.line([((x*.5+.5)*W*S,(1.-y)*H*S) for x,y in points],tuple(c),max(1,int(width*S)),joint='curve')
 wispy=i in (0,1)
 tail=i in (6,7)
 # Splay, taper and fragment the barbs in small groups along either side of the rachis.
 for side in (-1,1):
  a,b,c,d=U(0,6,4)
  tips=U(.3,.89,7)
  for k in range(220 if wispy else 460):
   t=(k+1)/(221 if wispy else 461)
   f=.031+.922*t
   p=[.6,.68,.85,.77,.71,.67,.49,.39][i]
   root=smooth((t-.05)*4)
   width=sin(pi*t)**p*(.52+.32*root)
   step=smooth((t-.91)/.09)
   curl=sin(21*f+a)*.014+sin(93*t+c)*.009
   shiver=.025*sin(41*t+b)+.023*sin(26*t+a)+.02*sin(14*t+d)
   split=1.
   for r in tips:
    split-=.25*max(0,1-abs(r-t)*140)
   fluff=(.046+.061*(1-root)) if not wispy else .28
   weight=split*U(1-fluff,1+fluff*.63)+shiver
   edge=side*width*weight
   fan=(.36 if wispy else .23 if i<4 else .183)*sin(pi*t)**.75
   fan=min(fan,(1.-f)*.57)
   v=fan*(.6+.4*weight)
   if wispy:
    v+=U(-.115,.033)*sin(pi*t)
    edge+=U(-.11,.12)*sin(pi*t)
   if k%4==0:strand=U(-.094,.068)
   lum=.715+(.08 if side==1 else -.032)+strand+U(-.085,.1)+.038*sin(113*f+c)
   points=[]
   for j in range(11):
    u=j/10
    x=edge*(u+.19*u*(1-u))+curl*u*u
    y=f+v*u*(.83+.17*u)
    if not tail:
     taper=smooth((y-.38)/.64)
     x*=1.-taper*(.74 if i<4 else .27)
     y-=abs(x)*(.16 if wispy else .097)
     if wispy:
      y-=.13*abs(sin(x*13.9+a))*smooth((y-.52)*2.1)
     x+=.13*taper*sin(i*7.9+1.6)
    points.append((x,y))
   for j in range(10):
    x,y=points[j+1]
    u=(j+.5)/10
    base=(.57+.43*root)*(1+.12*sin(5*u)-.08*u)
    ivory=0;ink=0
    if tail:
     bar=y-.028*x*x+.014*abs(x)+.006*sin(21*x+d)
     ivory=.92*smooth((.048-abs(bar-.819))*101)
     ink=max(.94*smooth((bar-.852)*54),.84*smooth((.053-abs(bar-.73))*62))
     if i==7:
      ink+=.76*smooth((.036-abs(bar-.47))*76)
      ivory+=.53*smooth((.035-abs(bar-.531))*72)
     if j>=9:ivory+=.11
    elif i in (4,5):
     # Concentric edging and a broken teardrop, interrupted at the shaft.
     band=y-.109*(1.-abs(x))**2
     ink=(.62 if i==4 else .28)*smooth((.066-abs(band-.674))*28)
     ivory=.28*smooth((.049-abs(band-.762))*44)+.12*smooth((u-.8)*8)
     if i==5:ink+=.75*smooth((1-((x/.25)**2+((y-.57)/.154)**2))*4)
    elif i==2:
     ivory=.18*smooth((u-.77)*6)
     ink=.53*smooth((.11-abs(x))*14)
    elif i==3:
     ivory=.27*smooth((.08-abs(x))*12)
     ink=.46*smooth((u-.72)*5)
    elif i==1:
     ivory=.27*smooth((y-.47)*4)
    line(points[j:j+2],1.65 if not wispy else .83,lum*base,ivory,ink)
 if not wispy:
  for k in range(1,110):
   y=k*.00862
   w=(3.8 if tail else 2.67)*(1-y**1.21)
   line([(0,y),(0,y+.012)],w+1,.41,0,.26)
   line([(.002,y),(.002,y+.012)],w,.924,.31*(1.-smooth((y-.68)*4)),.1)
 img=img.resize((W,H),Image.Resampling.LANCZOS)
 ar=np.array(img)
 # Extend pigment into transparent texels to keep trilinear edges clean.
 nearest=distance_transform_edt(ar[:,:,3]<70,return_distances=False,return_indices=True)
 ar[:,:,:3]=ar[nearest[0],nearest[1],:3]
 atlas.paste(Image.fromarray(ar),(W*(i%4),H*(i//4)))
for i in range(8):cell(i)
atlas.save(out/'vanes.webp',quality=92,method=4,exact=True)
