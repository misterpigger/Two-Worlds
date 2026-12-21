"""Generate a linear height tile of the fine furrows between skin islands."""
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter as blur
from scipy.spatial import cKDTree
R=np.random.default_rng(140)
n=512
y,x=np.mgrid[:n,:n]
def noise(r):return blur(R.normal(size=x.shape),r,mode='wrap')*r
p=np.stack((x+noise(4)*3,y+noise(6)*4),-1)
def network(count):
 tree=cKDTree(R.uniform(0,n,(count,2)),boxsize=n)
 near,far=tree.query(p%n,k=2)[0].transpose(2,0,1)
 return 1-np.exp(-((far-near)/1.8)**2)
val=.38*network(1893)+.19*network(537)+.25+.14*noise(.57)+.08*noise(3)+.15*noise(11)
Image.fromarray(np.uint8(np.clip(val,0,1)*255)).save('dist/furrows.jpg',quality=93)
# The two creases under the fingers and the thenar fold are swept profiles
# in millimetres. A second channel carries nail-bed edging and flexion lines.
from PIL import ImageDraw, ImageFilter
im=Image.new('L',(1024,512))
draw=ImageDraw.Draw(im)
def spline(points,w=3,opacity=180):
 a=np.array(points)
 u=np.linspace(0,1,100)[:,None]
 path=(1-u)**3*a[0]+3*u*(1-u)**2*a[1]+3*u**2*(1-u)*a[2]+u**3*a[3]
 path=np.array([4*(path[:,0]-700),4*(path[:,1]+21)]).T
 for j in range(len(path)-1):
  draw.line([tuple(path[j]),tuple(path[j+1])],fill=int(opacity*np.sin(j/99*np.pi)**.62),width=w)
for line in [[(754,14),(773,51),(799,55),(815,67)],[(802,68),(815,41),(816,23),(799,-8)],[(814,52),(831,24),(809,10),(818,-8)],[(737,47),(743,26),(742,16),(738,-3)],[(739,48),(751,19),(746,4),(744,-10)],[(779,-5),(795,17),(805,40),(815,74)]]:
 spline(line,4)
for a,b,c,z,r in [(840,870,897,66,11),(844,883,914,36,11),(840,874,903,14,9),(833,857,875,-5,8)]:
 for f in [a+4,b,c]:
  for dx in [0,-2.14]:
   j=f+dx
   spline([(j,z-r),(j+1.48,z-r*.45),(j+1.32,z+r*.61),(j-.45,z+r)],4,202 if dx==0 else 112)
im.filter(ImageFilter.GaussianBlur(1.05)).save('dist/flexion.png')
