# From dist run blender -b -t 2 -Y --python-exit-code 1 -P ../tests/intersections.py -- ../../foundry/checkfull
import numpy as np,sys
from mathutils.bvhtree import BVHTree as B
def check(folder):
 def ar(file):return np.fromfile(folder+'/'+str(file),np.float32)
 i=np.fromfile(folder+'/ix',np.uint32).reshape(-1,3)
 r=ar('rest').reshape(-1,3)
 w=ar('muscle')
 c=r[i].mean(1)
 i=i[(c[:,1]<1.6)&(c[:,1]>.38)&(abs(c[:,2])<.66)]
 c=r[i].mean(1)
 print('tri',len(i))
 fl=i.tolist();counts=[];peak=0
 for h in ['base','rest',*range(0,360,1)]:
  p=ar(h).reshape(-1,3)
  tree=B.FromPolygons(p.tolist(),fl,all_triangles=True)
  pairs=[(j,k) for j,k in tree.overlap(tree) if j<k and not set(fl[j]).intersection(fl[k])]
  counts.append(len(pairs))
  if len(pairs)>peak:
   peak=len(pairs);best=h
   t=np.array(pairs)
   a=c[t].mean(axis=1)
   stats=(a.min(0),a.max(0),np.round(c[t[::max(1,len(t)//3)]],3))
 print(folder,counts, sum(counts))
 if peak:raise AssertionError((best,stats))
check(sys.argv[-1])
