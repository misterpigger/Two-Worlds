import numpy as np
from skimage.measure import marching_cubes
from scipy import ndimage as d
x=np.fromfile('flex1/base','f').reshape(-1,3)
ix=np.fromfile('flex1/ix','I').reshape(-1,3)
cell=.012
base=x.min(0)-.12
p=(x-base)/cell
a,b,c=p[ix].transpose(1,0,2)
w=np.zeros((np.ceil(p.max(0)).astype(int)+12),np.uint8)
cnt=np.maximum(3,np.ceil(np.maximum.reduce([np.linalg.norm(q-r,axis=1) for q,r in [(a,b),(b,c),(a,c)]])*2.4)).astype(int)
for k in np.unique(cnt):
 r=cnt==k
 t,u=np.tril_indices(k+1)
 t=(t-u)/k;u=u/k
 pt=a[r,None,:]+t[None,:,None]*(b-a)[r,None,:]+u[None,:,None]*(c-a)[r,None,:]
 w[tuple(np.round(pt.reshape(-1,3)).astype(int).T)]=1
w=d.binary_closing(w,iterations=2)
for m in range(w.shape[0]):w[m]=d.binary_fill_holes(w[m])
for m in range(w.shape[2]):w[:,:,m]=d.binary_fill_holes(w[:,:,m])
for m in range(w.shape[1]):w[:,m]=d.binary_fill_holes(w[:,m])
w=d.binary_fill_holes(w);print(w.sum())
pot=d.gaussian_filter(w.astype('f'),1.4);pot[:,:,:37]=d.gaussian_filter(w.astype('f'),.57)[:,:,:37]
v,f,_,_=marching_cubes(pot,.634,allow_degenerate=False,gradient_direction='ascent')
v=v*cell+base
v=np.array([v[:,0],-v[:,2],v[:,1]]).T
np.savez('shell.npz',v=v,f=f)
print(v.shape)
