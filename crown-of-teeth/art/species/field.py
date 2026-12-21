"""Generate new field morphologies from species-specific longitudinal lofts, voxel-merge the legs into each hip.
Run blender -b -t 2 -Y -P field.py . Input is the previous study coast.bin, untouched nonspecialized records pass through.
Coordinates in the loft table run down the animal's long axis in game space, heights and half-widths in m.
"""
import bpy as b, os, numpy as np, struct, gzip, math, sys
from pathlib import Path
from math import sin,cos,pi,sqrt
root=Path(__file__).resolve().parents[2]
src=root.parent/'dist/animals/coast.bin'
out=root/'dist/play/animals/coast.bin'
if not src.is_file():src=out
b.ops.wm.read_factory_settings(use_empty=True)
# Trunk plans, caudal tip to atlas, with Z,Y,width and depth. The cervicals blend into the skull at the eye joint.
plans={
'quill':[(-3.04,1.14,.02,.02),(-2.51,1.24,.045,.054),(-1.3,1.31,.073,.083),(-.67,1.29,.132,.154),(-.22,1.22,.22,.262),(.18,1.2,.232,.27),(.51,1.21,.211,.285),(.69,1.235,.183,.263),(.805,1.318,.141,.182),(.834,1.44,.107,.144),(.89,1.568,.111,.14),(1.,1.667,.131,.159),(1.142,1.699,.141,.15),(1.194,1.708,.074,.072)],
'mane':[(-2.97,1.07,.028,.022),(-2.4,1.234,.053,.085),(-1.73,1.332,.073,.098),(-1.12,1.353,.117,.146),(-.5,1.269,.209,.242),(-.11,1.21,.273,.365),(.36,1.197,.285,.353),(.65,1.24,.256,.351),(.846,1.36,.174,.21),(.96,1.539,.155,.191),(1.094,1.694,.154,.181),(1.203,1.76,.159,.178),(1.307,1.787,.135,.14),(1.327,1.784,.057,.085)],
'plume':[(-2.57,1.079,.024,.021),(-2.34,1.204,.047,.056),(-1.95,1.348,.064,.083),(-1.36,1.312,.077,.102),(-.87,1.268,.091,.11),(-.31,1.23,.178,.207),(.11,1.211,.205,.243),(.49,1.212,.177,.227),(.687,1.24,.158,.22),(.873,1.344,.119,.133),(.972,1.515,.084,.093),(.988,1.732,.075,.078),(.965,1.949,.069,.073),(.988,2.139,.072,.077),(1.075,2.238,.08,.096),(1.205,2.256,.088,.09),(1.254,2.256,.046,.054)],
'wing':[(-1.16,1.39,.022,.021),(-.89,1.377,.08,.111),(-.64,1.306,.131,.179),(-.258,1.198,.214,.251),(.12,1.195,.25,.329),(.424,1.212,.253,.367),(.635,1.286,.18,.249),(.722,1.421,.122,.161),(.724,1.61,.092,.107),(.729,1.758,.095,.102),(.819,1.852,.113,.126),(.97,1.895,.11,.115),(1.07,1.906,.045,.058)],
'scythe':[(-1.931,.722,.018,.018),(-1.709,.933,.066,.079),(-1.263,.994,.094,.111),(-.83,1.012,.151,.21),(-.406,1.115,.275,.353),(-.02,1.232,.373,.508),(.328,1.351,.395,.545),(.566,1.52,.302,.385),(.724,1.774,.21,.23),(.86,2.027,.158,.174),(.881,2.273,.126,.132),(.923,2.536,.113,.133),(1.,2.692,.109,.131),(1.164,2.784,.124,.14),(1.297,2.791,.034,.052)],
'twin':[(-3.19,.727,.018,.015),(-2.76,1.01,.036,.051),(-2.18,1.166,.066,.119),(-1.28,1.17,.087,.139),(-.67,1.205,.122,.18),(-.204,1.215,.218,.268),(.258,1.199,.251,.341),(.597,1.2,.229,.292),(.807,1.293,.163,.187),(.953,1.45,.113,.133),(1.08,1.628,.102,.136),(1.197,1.742,.122,.136),(1.325,1.784,.151,.158),(1.402,1.817,.079,.081)],
'bull':[(-3.13,.77,.018,.015),(-2.649,1.026,.061,.079),(-2.215,1.061,.099,.144),(-1.503,1.074,.159,.224),(-.864,1.146,.212,.254),(-.43,1.213,.26,.324),(-.1,1.256,.322,.389),(.325,1.247,.354,.459),(.687,1.263,.31,.397),(.874,1.324,.257,.316),(1.033,1.47,.224,.233),(1.161,1.653,.206,.224),(1.275,1.748,.197,.224),(1.397,1.759,.12,.128)],
'dome':[(-2.51,.854,.013,.018),(-1.961,1.073,.063,.071),(-1.393,1.108,.118,.145),(-.885,1.134,.163,.203),(-.369,1.186,.228,.292),(-.031,1.194,.297,.346),(.355,1.154,.327,.389),(.637,1.15,.282,.351),(.829,1.224,.202,.232),(.955,1.394,.166,.187),(1.027,1.535,.149,.173),(1.128,1.647,.163,.178),(1.243,1.697,.147,.165),(1.29,1.71,.057,.071)],
'spurs':[(-2.17,.865,.015,.011),(-1.928,1.083,.042,.062),(-1.47,1.162,.091,.102),(-.854,1.214,.159,.173),(-.392,1.226,.202,.245),(-.024,1.217,.244,.308),(.316,1.172,.259,.356),(.626,1.173,.239,.323),(.791,1.247,.169,.232),(.892,1.419,.138,.152),(.946,1.586,.117,.15),(1.039,1.707,.119,.132),(1.202,1.75,.119,.13),(1.231,1.76,.052,.045)]}
# Iris stripe, flank, bib, plumage tip
inks={'quill':'312c28 70544a d1b99a ac713e','mane':'272626 684643 d3b691 86604a','wing':'312b2c 9c4a31 dfac6d cadacb','plume':'2a2425 7d7062 d4bea1 a6ac9c','scythe':'342324 5c4034 a3866c 694f3f','dome':'29221e 6a472d cbac76 be8b44','spurs':'392b21 8d7649 d3b998 d89942','twin':'302523 68513c d1b992 b86d39','bull':'2c2525 6e4033 cc9162 dcaa72'}
legsize={'quill':.88,'mane':1.14,'wing':.75,'plume':.69,'scythe':1.23,'twin':.95,'bull':1.19,'dome':1.,'spurs':.88}
def color(x):return np.array([int(x[i:i+2],16)/255 for i in [0,2,4]])**2.15
def ga(a,v):return np.exp(-((a/v)**2))
def smooth(u):
 u=np.clip(u,0,1)
 return u*u*(3-2*u)
def mix(a,c,u):
 u=u[:,None]
 return (1-u)*a+u*c
def curve(seq,n=6):
 r=np.array([seq[0],*seq,seq[-1]])
 A,B,C,D=r[:-3,None,:],r[1:-2,None,:],r[2:-1,None,:],r[3:,None,:]
 u=np.arange(n)[None,:,None]/n
 return np.concatenate([(B+u*.5*((C-A)+u*((2*A-5*B+4*C-D)+u*(-A+3*B-3*C+D)))).reshape(-1,r.shape[-1]),r[-1:]])
def tube(seq,k=20,foot=False):
 a=curve(seq,4)
 t=np.arange(k)*2*pi/k
 i=np.arange(k*(len(a)-1))
 j=i//k*k+(i+1)%k
 f=np.vstack([np.column_stack([i,j,j+k]),np.column_stack([i,j+k,i+k]),np.array([[0,e+1,e] for e in range(1,k-1)])])
 l=(len(a)-1)*k
 f=np.vstack([f,np.array([[l,l+e,l+e+1] for e in range(1,k-1)])])
 if foot:
  y,z,mid,w,h=a.T[:,:,None]
  x=mid+w*np.cos(t)
  r=np.stack([x,y+0*x,z+h*np.sin(t)],-1)
 else:
  z,y,w,h=a.T[:,:,None]
  an=np.arctan2(np.gradient(a[:,1]),np.gradient(a[:,0]))[:,None]
  r=np.stack([w*np.cos(t),y+h*np.sin(t)*np.cos(an),z-h*np.sin(t)*np.sin(an)],-1)
 return r.reshape(-1,3),f
def blender(pos,faces,label):
 m=b.data.meshes.new(label)
 m.from_pydata(np.stack([pos[:,0],-pos[:,2],pos[:,1]],1).tolist(),[],faces.tolist())
 o=b.data.objects.new(label,m)
 b.context.collection.objects.link(o)
 b.context.view_layer.objects.active=o
 return o
def hull():
 points,faces=tube(plans[m],32)
 s=legsize[m]
 x=.172*width
 for side in (-1,1):
  legs=[(1.48,-.04,.5*x,.038,.057),(1.338,-.06,.81*x,.111*s,.24*s),(1.164,-.026,x,.152*s,.267*s),(.986,.066,x+.021,.148*s,.202*s),(.851,.128,x+.039,.122*s,.15*s),(.726,.169,x+.032,.107*s,.132*s),(.629,.088,x+.031,.094*s,.142*s),(.523,-.036,x+.036,.096*s,.136*s),(.415,-.156,x+.043,.067*s,.091*s),(.326,-.214,x+.046,.053*s,.069*s),(.232,-.146,x+.046,.043*s,.062*s),(.137,-.09,x+.046,.044*s,.054*s),(.073,-.056,x+.046,.046*s,.057*s)]
  a,i=tube(legs,22,True)
  a[:,0]*=side
  faces=np.vstack([faces,(i if side>0 else i[:,::-1])+len(points)])
  points=np.vstack([points,a])
 o=blender(points,faces,name)
 o.data.remesh_voxel_size=.014
 b.ops.object.voxel_remesh()
 for kind in ['SMOOTH','DECIMATE']:
  md=o.modifiers.new('Field '+kind,kind)
  if kind=='DECIMATE':md.ratio=min(1.,8180/len(o.data.vertices))
  else:md.factor=.77;md.iterations=5
  b.ops.object.modifier_apply(modifier=md.name)
 p=np.array([v.co[:] for v in o.data.vertices])
 f=np.array([t.vertices[:] for t in o.data.loop_triangles])
 if not len(f):
  o.data.calc_loop_triangles()
  f=np.array([t.vertices[:] for t in o.data.loop_triangles])
 b.data.objects.remove(o,do_unlink=True)
 p=p[:,[0,2,1]];p[:,2]*=-1
 x,y,z=p.T
 # Match knee, tarsus and foot bindings. Never assign chest points to the femur.
 w=np.interp(y,[.12,.314,.53,.694,.812,1.06,1.21,1.413],[3,2,1.437,1,.64,.27,.12,0])
 w*=1-smooth((z-.24)/.28)*smooth((y-.497)/.183)
 w*=smooth((abs(x)-.025)/.13)+(1-smooth((abs(x)-.025)/.13))*(1-smooth((y-.51)/.27))
 w*=smooth((z+.55)/.27)
 return p,f,w
def head(lower):
 # Orbit, back of maxilla, premaxilla dimensions. Angle blends to a hard edge on beaks.
 w,h,a,d,e={
 'quill':(.158,.136,.092,.057,.091),'mane':(.19,.168,.125,.082,.132),'twin':(.165,.151,.093,.062,.109),'bull':(.23,.232,.157,.111,.169),
 'wing':(.173,.179,.104,.062,.134),'plume':(.122,.122,.075,.074,.054),'scythe':(.138,.143,.078,.073,.102),'dome':(.186,.148,.11,.071,.104),'spurs':(.159,.119,.099,.063,.089)
 }[m]
 bird=m in ['plume','wing','scythe']
 predator=m in ['quill','mane','twin','bull']
 lip=-.124 if predator else -.127 if m!='plume' else -.086
 end=.076 if m=='bull' else .034
 shape=[(-.237,.03,-.05,.04),(-.193,.77*w,-.062,h*.71),(-.109,1.052*w,-.095,h*.96),(-.036,w,-.101,h),(.026,w*.952,-.109,h*.94),(.082,.843*w,lip,h*.76),(.16,a,lip,e*.51),(.28,a*.91,lip-.012,e*.24),(.36,d,lip-.01,e*.088),(.422,d,lip-.013,e*.09-.013),(.46,d*.813,lip-.018,-.029),(.482,d*.33,lip-.021,-.08),(.487,.006,lip-.02,-.112)]
 shape=curve(shape,8)
 z,widths,bottom,top=shape.T
 bottom=bottom+.014*ga(z-.34,.041)*(m=='twin')-.034*ga(z-.19,.28)*(m=='bull')
 if m in ['wing','scythe','dome','spurs']:top-=.059*ga(z-.441,.108)
 if m=='plume':
  top-=.044*ga(z-.377,.175)
  top=np.maximum(top,bottom+.007)
 if m=='bull':top+=.064*ga(z-.235,.133)
 if lower:
  widths*=.918
  top=bottom+.004-(.04 if predator else .003)*smooth((-z-.05)/.11)
  bottom=top-(.056+.014*ga(z-.32,.095)+.073*ga(z+.011,.153))*(1-smooth((z-.441)/.043))*(.79 if bird else 1.15 if m=='bull' else 1)
  widths*=1-.96*smooth((z-.444)/.047)
 theta=np.arange(40)*2*pi/40
 i=np.arange(40*(len(z)-1));j=i//40*40+(i+1)%40
 f=np.vstack([np.column_stack([i,j,j+40]),np.column_stack([i,j+40,i+40])])
 k=np.sin(theta)[None,:]
 c=np.cos(theta)[None,:]
 mid=(top+bottom)[:,None]*.5
 y=mid+.5*(top-bottom)[:,None]*np.sign(k)*abs_np(k)**.7
 X=widths[:,None]*np.sign(c)*abs_np(c)**.714
 Z=z[:,None]+0*y
 X*=1+.095*ga(Z+.015,.082)*ga(y-.055,.043)-.065*ga(y,.04)*ga(Z,.041)+.104*ga(y+.074,.036)*ga(Z-.034,.081)
 X*=1+.019*np.cos(32*Z-21*y)+.006*np.sin(224*Z+145*y)
 y+=.0052*ga(Z,.142)*np.cos(8*theta)
 Z-=.112*smooth(Z/.485)*(m=='bull')
 Z-=.093*smooth(Z/.485)*(m=='wing')
 if m=='twin':Z+=.052*smooth(Z/.485)
 p=np.stack([X,y,Z],-1).reshape(-1,3)
 x,y,z=p.T
 # hand painted orbital mask, contrasting preorbital markings and rich dark keratin on the nipper.
 col=mix(secondary,dark,smooth((y-.009)/.164))
 col=mix(col,light,.61*ga(y+.098,.052)*ga(z+.023,.154))
 col=mix(col,accent,.71*ga(y-.045,.026)*ga(z+.073,.162))
 col=mix(col,dark,.95*ga(y-.085*z,.034)*ga(z+.044,.159))
 if not predator:
  col=mix(col,dark*.72,smooth((z-.088)/.149))
  col=mix(col,accent,.51*smooth((z-.23)/.25)*smooth((y+.081)/.06))
 if lower:col=mix(col,light,.6*ga(z+.1,.214)*ga(y+.202,.106))
 col*=.88+.12*np.sin(133*z[:,None]+34*y[:,None])+rng.random((len(x),1))*.14
 return p,f,np.zeros(len(x)),col
def abs_np(x):return np.abs(x)
def mantle():
 p,f,w=hull()
 x,y,z=p.T
 refs=curve(plans[m])
 idx=np.abs(refs[:,None,0]-z[None,:]).argmin(0)
 r=refs[idx]
 darken=np.cos(y*23+4*np.sin(z*26)+x*15)
 g=(y-r[:,1])/(r[:,3]+.025)-darken*.038
 col=mix(secondary,dark*.63,smooth((g-.091)/.69))
 col=mix(col,light,smooth((-g-.21)/.62)*(.73+.24*ga(z-.67,.51))*(1-smooth((w-.08)/.21)))
 col=mix(col,dark,smooth((w-.66)/1.53)*.76)
 col=mix(col,accent,.51*ga(g-.44,.14)*smooth((z-.17)/.414))
 stripes=np.sin(18*z+2.6*np.cos(3*z+g*1.6)+g*1.5+np.cos(z*7.2+y*23))
 col=mix(col,dark*.61,smooth((stripes-.3)/.6)*smooth((g+.5)/.52)*.66)
 col=mix(col,accent,ga(stripes+.94,.199)*smooth((g+.33)/.68)*.53)
 col*=.74+.13*darken[:,None]+.39*rng.random((len(x),1))
 # Paint localized folds at the scapula and a tapering crural extensor.
 x*=1+.02*ga(z-.5,.2)*np.cos((z-.43)*29+y*9)+.038*np.sin((z-x*.86)*47)*ga(y-.426,.18)
 x*=1+.014*np.sin(57*z-y*21)*ga(z-.97,.255)
 if m in ['quill','mane','wing','plume','scythe']:
  # Paired, layered rectrices. The attachment point and tip follow the same caudal deformation as the core of the tail.
  plume=[];pf=[];pc=[];cw=[]
  reach={'wing':.79,'quill':.57,'mane':.69,'plume':.22,'scythe':.29}[m]
  flare={'wing':.55,'quill':.146,'mane':.142,'plume':.112,'scythe':.13}[m]
  count={'wing':22,'quill':28,'mane':26,'plume':16,'scythe':12}[m]
  for side in (-1,1):
   for j in range(count):
    u=j/(count-1)
    pos=refs[int((.019+u*(.174 if m!='wing' else .125))*len(refs))]
    span=reach*(1-.59*u)+rng.uniform(-.041,.051)
    for k in range(10):
     s=k/9
     spread=flare*s*(.21+u*1.54 if m=='wing' else 1.-u*.5)
     chord=(.058 if m=='wing' else .052)*(.22+sin(s*pi)**.66)
     c=secondary*(.41+.38*sin(7*j))
     if k in (3,6,7):c=.87*light if m=='wing' and k>5 else .41*accent
     if m=="plume":chord*=.71
     for a in range(-1,2):
      arc=(.139-.261*u)*s*(m in ["quill","mane"])
      pp=(side*(pos[2]*.74+spread+a*chord),pos[1]+arc+.048*s-(.079+.066*u)*s*s+(.12*u-.076)*s*(m=='plume')+.017*sin(j+2*s)-.019*a*a+.022*u+.27*s*(m=='wing'),pos[0]-s*span+(.009-(.027 if m=='plume' else .117)*u)*s*a)
      n=len(plume)+len(p)
      plume.append(pp);pc.append(c*(1.15 if a==0 else .86));cw.append(0)
      if k and a>-1:pf.extend([[n-4,n-3,n],[n-4,n,n-1]])
  # Curved contour feathers follow the neck and flank. Vary width and tips,
  # retaining the rest-point weight of the anchor to follow the shoulder.
  sel=np.where((g>.026)&(z>-.54)&(z<plans[m][-1][0]-.093)&(w<.2))[0]
  for i in rng.choice(sel,min(len(sel),496),replace=False):
   height=.042+.047*rng.random()
   h=x[i];v=y[i];q=z[i]
   neck=smooth((v-1.42)/.26)
   dorsal=smooth((g[i]-.24)/.76)
   tan=np.array([.52*np.sign(h)*(1-dorsal),.52*dorsal,-1.])
   if m=="plume":height*=1-neck*.34
   tan*=height
   tan[2]*=1-.78*neck
   tan[1]-=height*neck*1.14
   side=np.array([dorsal,np.sign(-h)*(1-dorsal),0])*.018
   if m=="plume":side*=1-neck*.37
   tip=col[i]*(.84+rng.random()*.51)
   for k in range(4):
    u=k/3
    for a in range(-1,2):
     o=tan*u+side*(.26+.69*sin(pi*u)+.05*a)*(1-u**6)*a
     o[1]+=height*(.12*(1-a*a)-.115-.19*u*u)
     n=len(plume)+len(p)
     plume.append(p[i]+o);pc.append(tip*(.9+.43*u-.23*a*a));cw.append(w[i])
     if k and a>-1:pf.extend([[n-4,n-3,n],[n-4,n,n-1]])
  p=np.vstack([p,plume]);col=np.vstack([col,pc]);w=np.append(w,cw);f=np.vstack([f,pf])
 return p,f,w,col
units=np.array([8192,4096,2048,2048,2048,8192,8192,8192,8192])
pack=gzip.decompress(src.read_bytes())
acc=bytearray()
import re
table={key:(mark,float(width)) for key,mark,width in re.findall(r"\['([^']+)','[^']+','([^']+)',[\d.]+,0x\w+,([\d.]+),", (root/'dist/play/range.js').read_text())}
slot=-1
while pack:
 raw,n,ix=struct.unpack('<32sII',pack[:40])
 name=raw.split(b'\0')[0].decode()
 data,pack=pack[:40+18*n+2*ix],pack[40+18*n+2*ix:]
 kind=name.split()[-1];key=name.rsplit(' ',1)[0]
 m,width=table.get(key,('x',1))
 if m not in plans:acc.extend(data);continue
 if kind=='mantle':slot+=1
 print(name,m,width,flush=True)
 dark,secondary,light,accent=map(color,inks[m].split())
 rng=np.random.default_rng(8149+sum(map(ord,name)))
 p,f,w,col=mantle() if kind=='mantle' else head(kind=='jaw')
 o=blender(p,f,name)
 attr=o.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 attr.data.foreach_set('color',np.column_stack([col,np.ones(len(p))]).astype('f').ravel())
 o.data.attributes.new('Flex','FLOAT','POINT').data.foreach_set('value',w.astype('f'))
 for poly in o.data.polygons:poly.use_smooth=True
 o.location=(slot*2.7,-(kind!='mantle')*3,0)
 if kind=='jaw':o.location.z=-.42
 uv=p[:,[0,2]]
 rawdata=np.column_stack([p,uv,col,w])
 assert len(p)<65536 and f.max()<len(p) and np.isfinite(rawdata).all()
 # Discard zero-area triangles created by 16-bit quantization near the bill.
 q=np.rint(rawdata*units).clip(-32767,32767).astype('<i2')
 tri=q[f,:3].astype(np.int64)
 f=f[np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]).any(1)]
 acc.extend(struct.pack('<32sII',raw,len(p),f.size))
 acc.extend(q.tobytes());acc.extend(f.astype('<u2').tobytes())
print('objects',len(b.data.objects))
assert len(b.data.objects)==27
b.context.preferences.filepaths.save_version=0
b.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_suffix('.blend')),compress=True)
temp=out.with_suffix('.tmp')
temp.write_bytes(gzip.compress(acc,6,mtime=0));temp.replace(out)
