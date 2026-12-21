"""Generate signed fields for the Spinosaurus hide. Run with Python 3, scipy, skimage."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from skimage.measure import marching_cubes
from scipy.ndimage import gaussian_filter
import sys
from pathlib import Path
out=Path(sys.argv[1])
def smooth(a,b,k):
 return np.minimum(a,b)-.25*k*np.maximum(1.-abs(a-b)/k,0.)**2
def clip(x):return np.clip(x,0.,1.)
def e(x):return np.exp(-x*x)
def loft(a,u):
 t=np.array(a).T
 return PchipInterpolator(t[0],t[1:].T)(np.clip(u,t[0,0],t[0,-1])).astype('f').transpose((u.ndim,*range(u.ndim)))
def grid(start,end,d):
 return np.ix_(*(np.arange(a,b,d,dtype='f') for a,b in zip(start,end)))
def unit(x,y):return np.sqrt(x*x+y*y)
def field(name,xyz,f,spacing,paint):
 p,t,_,_=marching_cubes(gaussian_filter(f.astype('f'),.73),0.,allow_degenerate=False,gradient_direction='ascent')
 p=p*spacing+np.array([a.min() for a in xyz])
 result=paint(*p.T); col=result[0]; w=result[1]
 # cross-sections use x as lateral, y as positive height, z as animal's forward
 channels=np.column_stack([p,np.maximum(.0001,col)**2.1,w])
 np.savez(out/(name+'.npz'),v=channels.astype('f'),t=t)
 print(name,p.shape,t.shape,flush=True)
def mix(a,b,x):
 x=clip(x)[...,None]
 return a+(b-np.asarray(a))*x
def paint(x,y,z):
 oil=.07*np.sin(29*z+7*x+1.9*np.sin(14*y))*np.cos(21*y+2*np.sin(47*x))+.18*np.sin(57*z)*np.cos(36*y)*np.sin(43*x)
 return oil+.035*np.sin(127*z+57*x+149*y)
# Skeletal section, ordinate of keel, dorsum, projected half width and outer fin heights.
trunk=[[-4.34,.565,.57,.001,.57],[-4.275,.548,.627,.014,.657],[-4.08,.56,.71,.023,.829],
 [-3.88,.597,.803,.034,1.034],[-3.63,.65,.885,.046,1.106],[-3.3,.715,.956,.058,1.171],[-2.8,.82,1.042,.079,1.262],[-2.25,.913,1.148,.109,1.312],
 [-1.6,.982,1.27,.146,1.386],[-1.2,1.008,1.337,.182,1.479],[-.83,.994,1.45,.212,1.586],[-.68,.98,1.49,.222,1.61],[-.52,.962,1.535,.232,1.89],
 [-.433,.93,1.54,.244,2.24],[-.294,.888,1.57,.246,2.72],[-.14,.86,1.58,.26,2.857],[.04,.815,1.59,.281,2.815],[.35,.72,1.6,.31,2.693],[.76,.70,1.57,.331,2.67],
 [1,.734,1.525,.32,2.693],[1.22,.798,1.508,.293,2.612],[1.412,.82,1.45,.251,2.475],[1.567,.866,1.4,.221,2.17],[1.674,.92,1.375,.195,1.737],
 [1.737,.981,1.39,.177,1.416],[1.914,1.072,1.504,.163,1.5],[2.12,1.255,1.747,.148,1.747],[2.32,1.48,1.952,.13,1.95],[2.471,1.614,2.035,.13,2.035],[2.642,1.684,2.092,.131,2.09],[2.736,1.722,2.068,.109,2.06],[2.796,1.845,1.86,.003,1.86]]
def mantle(x,y,z):
 b,d,r,s=loft(trunk,z)
 my=(b+d)*.5
 lat=(y-my)/(.5*(d-b))
 # Longissimus, oblique rib folds, overlying scapula and nuchal tendon
 f=z+.31*y-.092*y*y
 tendon=1+.1*e((lat-.41)/.21)-.088*e((lat-.17)/.14)
 tendon+=clip((z-.35)*1.5)*(.012*np.cos(49*f)*e((lat-.07)/.51)+.047*e((lat+.4)/.22))
 tendon+=.146*e((z+.46*y-1.855)/.17)*e((y-1.133)/.24)
 trunkD=(unit(x/(r*tendon),lat)-1)*np.minimum(.5*(d-b),r)
 # Everted dorsal spines fan towards the shoulders. Soft scallops avoid a comb edge.
 a=clip((y-d+.09)/(s-d+.09))
 ray=2*np.pi*(7.4*z-.91*(z-.644)*(y-1.41))
 fin=(.036+.022*e((z-.29)/1.44)+.12*clip(1-4*(y-d+.165))**2)*(1-.487*a)
 fin*=clip((z+4.35)*2.46)*(.933-.176*clip((-z-1)*.33))
 fin+=.012*e(np.sin(.5*ray)/.435)*clip(a*6)
 top=s+.014*np.cos(ray)*clip((s-d)*2.1)
 D=np.maximum(abs(x)-np.maximum(.022,fin),y-top)
 D=np.maximum(D,my-y)
 torso=smooth(trunkD,D,.039)
 thigh=[ [.047,.281,-.05,.001,.002],[.078,.281,-.054,.049,.069],[.116,.281,-.073,.056,.073],[.221,.281,-.148,.042,.069],[.307,.281,-.218,.059,.084],
 [.376,.282,-.189,.048,.083],[.484,.284,-.11,.066,.12],[.608,.281,.005,.109,.171],[.72,.274,.123,.128,.173],[.799,.27,.11,.144,.229],[.945,.266,.036,.154,.306],[1.101,.246,-.027,.179,.331],[1.238,.22,-.07,.162,.29],[1.394,.166,-.066,.15,.182],[1.49,.118,-.06,.02,.02] ]
 cx,cz,rx,rz=loft(thigh,y)
 ratio=(z-cz)/rz
 rx=rx*(1+.126*e((ratio-.436)/.235)*e((y-.97)/.28)-.048*e((ratio-.04)/.144))
 limb=(unit((abs(x)-cx)/rx,ratio)-1)*rx
 limb=np.maximum(limb,np.maximum(y-1.486,.05-y))
 return np.maximum(torso,np.maximum(z-2.785,-4.323-z)),limb
def coloring(x,y,z):
 b,d,r,s=loft(trunk,z);h=(y-b)/(d-b)
 vein=2*np.pi*(7.4*z-.91*(z-.644)*(y-1.41))
 f=paint(x,y,z)
 stripe=np.sin(13.71*z+1.712*y+.72*np.sin(5.5*y-.5*z)+.27*np.cos(38*y+z)+f*3.86)
 h+=f*.215
 p=mix([.779,.695,.526],[.481,.46,.363],(h-.105)*4.3)
 p=mix(p,[.215,.264,.259],h*.94+.5*clip(3*stripe)*clip(5*(h-.2)))
 p=mix(p,[.125,.139,.129],(h-.284)*clip((stripe-.075)*4))
 # Irregular pale cranial and flank ocelli below the main bands.
 marbling=np.sin(28.6*z+1.6*y+f*2.7+.7*np.sin(y*12.7))+.82*np.cos(31.3*y+f*1.6+1.14*np.sin(z*12.33))
 p=mix(p,[.75,.603,.381],1.29*clip((marbling-1.11)*2)*e((h-.513)/.235))
 p=mix(p,[.164,.172,.143],.69*clip((-marbling-1.21)*2)*e((h-.341)/.208))
 # Broken belly bars and post-ocular swathe
 p=mix(p,[.196,.197,.159],(stripe-.66)*1.88*e((h-.206)/.143))
 p=mix(p,[.148,.146,.136],.82*e((h-.55)/.144)*clip((z-1.635)*1.39))
 p=mix(p,[.605,.424,.192],.47*e((h-.728)/.103)*clip((z-1.696)*1.81))
 border=(s-y)
 ridge=clip((y-d+.066)*2.3)
 rays=clip((stripe+.48)*2.8)
 fin=mix([.231,.121,.092],[.673,.303,.175],.47+f+.25*np.cos(vein)+.26*rays)
 fin=mix(fin,[.168,.167,.148],(np.cos(7*z+.53*y+f*3)-.19)*1.61*clip((y-d)*1.4))
 fin=mix(fin,[.801,.586,.324],1.3*e((border-.137-.019*np.sin(vein))/ .032)*rays)
 fin=mix(fin,[.138,.102,.111],( .139-border+.17*f)*11)
 fin=mix(fin,[.866,.547,.28],.82*clip((marbling-1.18)*2)*e((border-.594)/.315))
 p=mix(p,fin,ridge*clip((z+.85)*3))
 torso,limb=mantle(x,y,z)
 w=clip((torso-limb+.115)/.23)
 m=np.interp(y,[.1,.307,.75,1.19],[3,2,1,0])*w
 leg=mix([.216,.181,.146],[.326,.31,.272],(y-.17)*1.56)
 leg=mix(leg,[.135,.145,.143],clip(2.6*(np.cos(21*z+5*y+f*3)-.46))*clip(y-.115))
 p=mix(p,leg,w*clip((1.296-y)*2.48))
 return p*(.992+f[...,None]),m
if "--face" not in sys.argv:
 d=.014
 xyz=grid([-.51,-.008,-4.38],[.51,2.93,2.87],d)
 field('body',xyz,smooth(*mantle(*xyz),.105),d,coloring)
# The terminal rosette is broader than the midline of the bill. Do not straighten
# the mouth line. The interlocking lower teeth fill the subnarial notch.
bill=[[-.235,-.066,-.04,.01],[-.202,-.113,.046,.078],[-.154,-.148,.091,.119],[-.08,-.145,.116,.147],[.026,-.148,.114,.137],[.124,-.124,.068,.107],[.248,-.111,.034,.095],[.357,-.105,.02,.079],[.481,-.105,.01,.063],[.549,-.103,-.002,.059],[.652,-.104,-.01,.058],[.705,-.101,-.008,.056],[.772,-.082,-.004,.066],[.869,-.118,-.012,.086],[.936,-.132,-.024,.069],[.965,-.126,-.039,.042],[.984,-.109,-.067,.023],[.989,-.097,-.086,.004]]
lower=[[-.176,-.165,-.137,.032],[-.131,-.19,-.122,.096],[-.039,-.217,-.123,.128],[.095,-.223,-.119,.115],[.226,-.202,-.111,.092],[.354,-.177,-.108,.073],[.556,-.162,-.106,.054],[.689,-.159,-.103,.052],[.772,-.161,-.089,.061],[.864,-.168,-.112,.077],[.926,-.179,-.13,.052],[.968,-.162,-.136,.008]]
def headfield(x,y,z,mandibular=False):
 a=lower if mandibular else bill
 bottom,top,r=loft(a,z)
 middle=(top+bottom)/2; h=(top-bottom)/2
 lat=(y-middle)/h
 if mandibular:
  r=r*(1-.09*lat)
  bulk=((abs(x)/r)**2.32+abs(lat)**3.6)**(1/3)-1
  d=np.maximum(bulk*np.minimum(h,r),np.maximum(z-a[-1][0],a[0][0]-z))
  return d
 orbit=e((z+.004)/.043)
 r=r*(1-.148*lat-.039*e((z-.325)/.078))
 # brow, ear opening, maxillary ridge and the line of foramina
 r=r+.012*e((y+.065-.125*z)/.014)*e((z-.122)/.17)
 r=r+.021*e((y-.045+.21*z)/.018)*e((z-.011)/.081)
 r=r-.021*orbit*e(y/.032)-.01*e((z+.118)/.031)*e((y+.036)/.018)
 r=r+.006*e((y-bottom-.023)/.018)*(.74+.26*np.cos(173*z))
 r=r-.003*e((y-bottom-.03)/.004)*clip(2.5*np.sin(182*z))*clip((z-.172)*11)
 bulk=((abs(x)/np.maximum(r,.0004))**2.35+abs(lat)**3.28)**(1/2.5)-1
 d=bulk*np.minimum(h,np.maximum(r,.0004))
 # compressed, ridged nasal boss with posterior and anterior declivities
 ridge=loft([[-.05,.08],[.052,.128],[.122,.157],[.177,.162],[.21,.136],[.27,.087],[.382,.021],[.47,-.011]],z)[0]
 rim=np.maximum(abs(x)-(.021-.011*clip((y-top)*7.5))-.002*np.sin(174*z),y-ridge)
 rim=np.maximum(rim,np.maximum(middle-y,np.maximum(z-.464,-.041-z)))
 d=smooth(d,rim,.019)
 # external nares sit well posterior to the rosette
 nose=unit((z-.445)/.043,(y-.002+.126*(z-.445))/.012)
 d=np.maximum(d,np.minimum((1.-nose)*.014,abs(x)-.025))
 return np.maximum(d,np.maximum(z-a[-1][0],a[0][0]-z))
def headcolor(x,y,z,mandibular=False):
 f=paint(x,y,z)
 b,t,r=loft(lower if mandibular else bill,z);j=(y-b)/(t-b)
 p=mix([.704,.644,.519],[.235,.243,.197],j*1.35)
 if mandibular:
  p=mix(p,[.211,.175,.146],clip(2.4*(j-.376))+clip((z-.62)*2.22))
  p=mix(p,[.214,.172,.121],.85*e((y-b-.023)/.006)*clip(2.5*np.sin(152*z))*clip((z-.2)*8))
  p=mix(p,[.393,.182,.167],clip((j-.726)*5)*clip((r-abs(x))/.021))
 else:
  p=mix(p,[.272,.256,.20],e((j-.304)/.249)*clip((z+.12)*3.29))
  p=mix(p,[.136,.119,.101],clip(e((y+.05*z)/.047)+.36*(z+.543)))
  p=mix(p,[.683,.491,.24],.86*e((y-.05+.17*z)/.025)*e((z-.018)/.186))
  p=mix(p,[.136,.104,.079],1.3*e(y/.037)*e((z-.004)/.059))
  p=mix(p,[.485,.345,.202],.76*e((y+.049+.139*z)/.034)*e((z-.2)/.28))
  p=mix(p,[.094,.087,.07],.85*e((y+.019+.107*z)/.028)*e((z-.216)/.359))
  p=mix(p,[.078,.077,.068],.83*e((y-b-.028)/.007)*clip(2.5*np.sin(182*z))*clip((z-.172)*11))
  p=mix(p,[.071,.058,.042],1.76*e((z-.445)/.047)*e((y-.002+.126*(z-.445))/.014))
  p=mix(p,[.384,.215,.114],clip((y-t+.017)*19))
  p=mix(p,[.706,.363,.174],clip((y-t-.042)*18))
  p=mix(p,[.144,.097,.084],clip((y-t-.079)*36))
  p=mix(p,[.253,.134,.126],clip((.23-j)*6)*clip((r-abs(x))/.02))
 p*=1+.124*np.sin(67*z+18*y+f*10)[...,None]+f[...,None]
 return p,np.zeros_like(z)
if '--torso' not in sys.argv:
 for jaw in [False,True]:
  d=.00285; xyz=grid([-.189,-.254 if jaw else -.18,-.247],[.19,-.052 if jaw else .19,1.],
                 d)
  field('jaw' if jaw else 'skull',xyz,headfield(*xyz,jaw),d,lambda *v:headcolor(*v,jaw))
