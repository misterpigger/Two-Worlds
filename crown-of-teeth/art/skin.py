"""Periodic pebbled hide, broken pigment, ridges and pores. Python + scipy."""
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from PIL import Image
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'dist/animals'
r=np.random.default_rng(814)
n=1024
y,x=np.mgrid[:n,:n]
def noise(k):
 a=gaussian_filter(r.normal(size=x.shape),k,mode='wrap')
 return a/a.std()
def cells(k):
 a,b=np.mgrid[:k,:k]
 q=(np.stack((a,b),-1).reshape(-1,2)+r.uniform(-.42,.42,(k*k,2)))*n/k
 d,i=cKDTree(q%n,boxsize=n).query(np.stack((x+1.4*noise(6)+6*noise(40),y+1.3*noise(6)+5*noise(48)),-1)%n,k=2)
 return np.tanh((d[:,:,1]-d[:,:,0])*k/n*5),r.normal(size=k*k)[i[:,:,0]]
cell,spot=cells(46)
pit,freckle=cells(132)
folds=np.exp(-(noise(35)*7)**2)
height=cell*.58+pit*.09+noise(.7)*.047-folds*.21+noise(4)*.06+noise(14)*.06
value=.81+.105*noise(46)+.053*noise(12)+.026*noise(3)+.055*spot+.026*freckle-.21*(1-cell)-.12*folds+.04*noise(.4)
for name,a in [('hide',value),('grain',height+.16)]:
 Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(out/(name+'.jpg'),quality=92)
# Slanted scale edges catch a grazing key light. Calculate tangent-space
# slopes at source resolution so the effect survives screen-size changes.
relief=cell*1.5+.23*pit+.17*spot+.075*noise(1)+noise(8)*.44-.78*folds
grad=lambda j:np.roll(relief,1,axis=j)-np.roll(relief,-1,axis=j)
norm=np.stack([grad(1),grad(0),np.ones_like(cell)*2.15],-1)
norm/=np.linalg.norm(norm,axis=-1,keepdims=True)
Image.fromarray(np.uint8(127.5*(norm+1))).save(out/'scale.jpg',quality=94,subsampling=0)
pigment=.79+.136*spot+.052*freckle-.31*(1-cell)+.095*noise(42)+.076*noise(15)-.16*folds
Image.fromarray(np.uint8(np.clip(pigment,0,1)*255)).save(out/'hide.jpg',quality=95)

# A second tile in physical space. Mix small basement scales with scattered,
# larger feature scales, split creases and scale-by-scale colour. Pack the
# tangent slopes in RG, value and smoothness together in B.
def mosaic(k):
 a,b=np.mgrid[:k,:k]
 q=(np.stack((a+.5*(b%2),b),-1).reshape(-1,2)+r.uniform(-.255,.255,(k*k,2)))*n/k
 warped=np.stack((x+1.3*noise(7)+7*noise(48),y+.96*noise(7)+9*noise(46)),-1)%n
 d,i=cKDTree(q%n,boxsize=n).query(warped,k=2)
 attr=lambda a:a[i[:,:,0]]
 rim=np.tanh((d[:,:,1]-d[:,:,0])*k/n*5.7)
 centre=np.maximum(0,1-(d[:,:,0]*k/n*1.52)**2)
 return rim,centre,attr(r.normal(size=k*k)),attr(r.random(k*k))
rim,centre,shade,choice=mosaic(55)
large,dome,patch,scute=mosaic(21)
boss=(scute>.917)*large
wave=noise(42)*2.1+.31*noise(12)+.073*noise(3)
wrinkle=np.exp(-wave**2*20)
ridge=np.exp(-(wave+.29)**2*15)
low=1-boss
relief=(.39*rim+.25*centre+.055*shade)*low+boss*(.7+.66*dome)+.028*noise(.51)+.06*noise(2.5)+.19*ridge-.38*wrinkle+.31*noise(17)
value=low*(.67+.12*centre+.077*shade-.31*(1-rim))+boss*(.73+.19*dome+.106*patch)+.069*noise(26)+.026*noise(3)-.18*wrinkle+.065*ridge
packed=np.stack([.5+grad(1)*.86,.5+grad(0)*.86,value],-1)
Image.fromarray(np.uint8(np.clip(packed,0,1)*255)).save(out/'dermis.webp',quality=97,method=6)
