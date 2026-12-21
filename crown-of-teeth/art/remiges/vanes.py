"""Generate a linear microstructure atlas from bent barbs and a central rachis.
R diffuse, G ivory fleck, B height, A silhouette. Run with numpy and Pillow."""
from pathlib import Path
import numpy as np
from PIL import Image
n=512
y,x=np.meshgrid(np.linspace(1.,0.,1024),np.linspace(-1.,1.,n),indexing='ij')
rng=np.random.default_rng(1168)
def interp(t,n):
 return np.interp(t,np.linspace(-.2,1.12,n),rng.random(n))
def sat(a):return np.clip(a,0,1)
a=[]
for j in range(4):
 s=x+.11*np.sin(y*np.pi)*(-1 if j%2 else 1)
 r=np.abs(s);u=y-r*(.028+.083*y)+.012*r*r*np.cos(y*7+j)
 strand=interp(u,427)
 w=.736*np.maximum(0,np.sin(np.pi*y))**.45*(.88+.189*y)*(1+.119*np.sign(s))
 w*=.93+.051*interp(u,28)+.081*strand
 for i in range(26):
  w-=rng.uniform(.07,.51)*np.exp(-((u-rng.uniform(.19,.89))/rng.uniform(.0009,.006))**2)*(s*(-1 if i%2 else 1)>0)
 w+=.128*(interp(u,210)-.5)
 shaft=np.exp(-(r/(.008+.017*(1-y)))**2)
 ink=.29+.42*strand+.227*interp(u,36)+.05*rng.random(u.shape)+.36*shaft-.125*r**1.4
 ink*=.98+.184*np.cos((u*4.83+.133*np.sin(y*13)+j*.17)*6.283)
 ivory=(sat((y-.737+.014*strand+.019*np.cos(j*2.7)+.018*r)*41)*sat((.807-y+.02*strand+.015*np.cos(j*2.7)-.014*r)*52)*(.69+.3*strand)*[.88,.5,.18,.63][j])
 height=sat(.18+.43*strand+.26*shaft+.25*(1-r))
 alpha=sat((w-r)*190)*sat((y-.013)*79)
 a.append(np.stack([sat(ink),ivory,height,alpha],-1))
im=Image.fromarray((np.hstack(a)*255).astype('uint8'),'RGBA')
im.resize((1536,768),Image.Resampling.LANCZOS).save(Path(__file__).resolve().parents[2]/'dist/play/remiges/rachis.webp',lossless=True)
