"""Generate tileable skin relief, using varying keratin plate sizes."""
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from pathlib import Path
size=768
rng=np.random.default_rng(11660)
y,x=np.mgrid[:size,:size]/size
def blur(a,q):return gaussian_filter(a,q,mode='wrap')
def warp(q):
 n=blur(rng.normal(size=x.shape),q)
 return n/n.std()
def sat(a):return np.clip(a,0,1)
def scales(n):
 seeds=rng.random((n*n,2))
 points=np.stack((x+.005*warp(21)+.00093*warp(3.2),y+.002*warp(12)+.00083*warp(2.6)),-1)%1.
 d,i=cKDTree(seeds,boxsize=1).query(points,k=3)
 p,t,r=np.moveaxis(d*n,-1,0)
 edge=(t-p)
 ridge=sat(edge*4.4)**.55
 c=rng.uniform(-.135,.19,len(seeds))[i[:,:,0]]
 close=sat((r-t)*8.4)
 bowl=ridge*(.37+.53*np.exp(-p**2*1.1))
 return .68*(bowl+c*ridge)+.32*ridge*(.66+.21*close)
a=scales(18);b=scales(39);c=scales(83)
height=blur(.59*a+.26*b+.15*c+.046*warp(.72),.8)
pigment=sat(.29+.29*b+.29*a+.071*warp(9)+.048*warp(1.7)+.043*warp(23))
p=Path(__file__).resolve().parents[2]/'dist/play/visage/surface.webp'
Image.fromarray(np.stack([255*sat(height),255*pigment,255*sat(blur(.5+.18*warp(7)+.1*warp(1.6)+.065*warp(16),.58))],-1).astype('uint8'),'RGB').save(p,quality=95)
