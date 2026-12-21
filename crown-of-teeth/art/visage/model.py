"""Generate individual maxillae, dentaries and their game meshes. Blender 4.3."""
from pathlib import Path
import bpy, math, gzip, struct, random
import numpy as np
from math import *
ROOT=Path(__file__).resolve().parents[2]
target=ROOT/'dist/play/visage'
target.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Rostrocaudal station, transverse radius, rictus height, roof, mandible depth.
# Relative to the orbit, in animal space prior to the species scaling in fauna.
profiles={
 'quill':[(-.245,.008,-.071,.058,.02),(-.21,.087,-.092,.094,.045),(-.151,.139,-.086,.118,.089),(-.091,.161,-.088,.131,.118),(-.043,.161,-.084,.127,.123),(.008,.144,-.091,.117,.11),(.061,.127,-.101,.106,.094),(.105,.103,-.113,.081,.082),(.18,.087,-.117,.052,.061),(.255,.077,-.114,.029,.053),(.30,.071,-.105,.014,.052),(.346,.071,-.104,.007,.057),(.392,.073,-.115,-.002,.058),(.431,.067,-.123,-.019,.05),(.46,.052,-.128,-.046,.043),(.478,.031,-.132,-.08,.022),(.486,.003,-.132,-.127,.002)],
 'mane':[(-.259,.012,-.072,.048,.036),(-.219,.118,-.09,.106,.071),(-.159,.176,-.081,.148,.115),(-.091,.19,-.077,.161,.147),(-.038,.183,-.088,.15,.145),(.024,.169,-.095,.139,.119),(.079,.149,-.111,.131,.097),(.121,.13,-.116,.112,.09),(.178,.108,-.127,.088,.085),(.251,.099,-.139,.063,.078),(.30,.093,-.134,.057,.079),(.342,.093,-.125,.054,.084),(.395,.096,-.131,.046,.078),(.43,.088,-.137,.022,.069),(.468,.063,-.145,-.038,.046),(.482,.038,-.15,-.086,.025),(.49,.002,-.155,-.15,.003)],
 'plume':[(-.201,.008,-.017,.043,.027),(-.176,.068,-.054,.077,.064),(-.128,.118,-.065,.104,.081),(-.069,.138,-.055,.122,.083),(-.008,.124,-.051,.109,.067),(.053,.108,-.059,.091,.058),(.106,.09,-.068,.064,.055),(.165,.079,-.078,.023,.047),(.226,.069,-.094,-.01,.035),(.301,.063,-.103,-.032,.034),(.38,.069,-.122,-.05,.037),(.416,.075,-.13,-.058,.039),(.461,.066,-.129,-.078,.029),(.488,.037,-.128,-.104,.014),(.497,.005,-.132,-.129,.003)],
 'wing':[(-.225,.02,-.059,.067,.041),(-.181,.123,-.072,.13,.099),(-.114,.176,-.077,.161,.122),(-.053,.177,-.078,.172,.13),(.008,.164,-.074,.167,.122),(.054,.148,-.075,.152,.108),(.098,.121,-.078,.13,.095),(.135,.102,-.079,.088,.085),(.196,.088,-.086,.051,.067),(.226,.085,-.081,.035,.064),(.267,.083,-.083,.019,.058),(.301,.077,-.089,-.002,.055),(.335,.064,-.096,-.028,.051),(.36,.043,-.104,-.055,.033),(.382,.028,-.113,-.087,.012),(.39,.003,-.123,-.117,.002)],
 'scythe':[(-.218,.014,-.072,.051,.027),(-.173,.102,-.077,.113,.066),(-.124,.142,-.081,.135,.091),(-.077,.155,-.085,.137,.116),(-.011,.141,-.085,.124,.116),(.056,.116,-.094,.109,.096),(.116,.095,-.105,.081,.083),(.186,.093,-.116,.058,.068),(.218,.091,-.117,.041,.069),(.295,.084,-.116,.009,.071),(.352,.08,-.115,-.009,.067),(.393,.084,-.113,-.023,.061),(.438,.073,-.118,-.049,.058),(.469,.051,-.131,-.081,.032),(.487,.02,-.157,-.121,.006),(.493,.003,-.162,-.157,.002)]
}
# XY in profile plane, diameter of nares / orbit and crown, cheek, throat,
# facial accent, keratin and eye pigments.
study={
 'quill':[.033,.391,-.046,.027,.010,.038,.057,.11,'3d302a 855335 bd9d78 c68948 3b3028 b87d37'],
 'mane':[.032,.38,-.022,.031,.013,.057,.081,.111,'2b2321 774034 c59e74 b9744a 463328 aa6632'],
 'plume':[.046,.29,-.063,.028,.008,.163,.066,.059,'524b3b 8b7559 f3d6a4 c4a173 826146 875936'],
 'wing':[.047,.209,-.017,.026,.014,.173,.058,.076,'632d25 bf5425 edc691 f99340 563d32 b48543'],
 'scythe':[.034,.32,-.043,.031,.011,.273,.069,.096,'493029 835544 bf9062 b9845c 48382d a16d44']
}
def color(x):
 return np.array([int(x[i:i+2],16)/255 for i in [0,2,4]])**2.15
def ga(x,d):return np.exp(-np.square(x/d))
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def mix(a,b,q):
 u=np.broadcast_to(np.asarray(q),x.shape)[...,None]
 return a*(1-u)+b*u
def curve(seq,n=5):
 a=np.array([seq[0]]+seq+[seq[-1]])
 a,b,c,d=a[:-3,None],a[1:-2,None],a[2:-1,None],a[3:,None]
 t=np.arange(n)[None,:,None]/n
 return np.vstack([(b+t*.5*((c-a)+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d)))).reshape(-1,5),seq[-1]])
stream=bytearray()
for num,(m,profile) in enumerate(profiles.items()):
 hunter=m in ('quill','mane')
 r,nz,ny,na,nb,bill,uw,lh,col=study[m]
 crown,flesh,throat,flash,horn,iris=map(color,col.split())
 brown=color('4e3226'); black=color('211910'); dark=color('1b1412')
 for lower in [False,True]:
  z,w,lip,roof,h=curve(profile,5 if lower else 6).T[:,:,None]
  n=36 if lower else 56
  t=np.arange(n)[None,:]*2*pi/n
  k,c=np.sin(t),np.cos(t)
  back=smooth((-.031-z)/.124)
  bulb=smooth((z-.32)/.14)
  if lower:
   w=w*(.935-.12*back-.029*bulb)
   w*=1-.915*smooth((z-profile[-1][0]+.043)/.035)
   top=lip+.006-.002*bulb-.045*back
   bottom=top-h
  else:
   top=roof
   bottom=lip
  mid=.5*(top+bottom)
  # A crested roof, tucked-in corners of the mouth and narrow jaw point.
  x=w*np.sign(c)*abs(c)**(.68 if lower else .79)
  y=mid+.5*(top-bottom)*np.sign(k)*abs(k)**np.where(k>0,(.405 if lower else .901),(.84 if lower else .414))
  z=z+np.zeros_like(x)
  side=abs(c);u=np.sign(x);ss=np.sign(k)
  if lower:
   y+=np.maximum(0,k)**1.85*(.0075 if hunter else .004)
   x*=1+.086*ga(y-top+.027,.014)-.091*ga(y-bottom-.013,.012)
   band=ga(y-top+.016,.016)*smooth((z+.07)/.04)
  else:
   # The lachrymal, jugal and postorbital define the soft outer profile.
   socket=ga(z,r*1.65)*ga(y,r*1.35)
   bar=ga(z+.074-.24*y,.028)*ga(y+.009,.071)
   arch=ga(y-.059+.27*z,.023)*ga(z-.001,.093)
   cheek=ga(y+.075-.16*z,.024)*ga(z+.02,.11)
   hinge=ga(y+.053-.1*z,.03)*ga(z+.118,.065)
   sweep=ga(y+.003+.27*(z-.15),.041)*ga(z-.203,.087)
   naris=ga(z-nz,na*1.54)*ga(y-ny+.22*(z-nz),nb*1.4)
   crest=ga(z-.071,.036)*ga(y-roof+.013,.033)
   band=ga(y-lip-.019,.015)*smooth((z+.06)/.047)
   x+=u*side**2*(.014*bar-.022*socket+.016*arch+.009*cheek+.009*hinge-.011*sweep-.007*naris+.006*band)
   y+=(.006 if m!='mane' else .011)*crest*side+.007*band*np.square(np.maximum(k,0))
   y+=.008*arch*side
   y+=.011*ga(z-.046,.123)*np.maximum(0,k)**1.8
   y-=np.maximum(0,-k)**1.85*(.006 if hunter else .002)
  # Low-frequency masseter and bone texture. Retain the beak's hard edge.
  beak=smooth((z-bill-.127*y+.007*np.cos(34*y))/.057) if not hunter else np.zeros_like(y)
  x*=1+.003*np.sin(z*146-y*66)+.006*np.cos(y*74+z*28)
  y+=.002*np.cos(37*z+8*c)*ga(z+.026,.083)
  # Occlusion and distinctive head markings in bind space.
  noise=np.sin(81*z+16*y+4*np.sin(y*55))+.56*np.sin(138*y-47*z+.7*np.sin(z*189))
  warm=ga(z+.017,.110)*ga(y+.016,.095)
  stripe=ga(y-.108*z+.004*noise,.033)*ga(z+.066,.173)
  colorized=mix(flesh,crown,smooth((y-.081*z+.1+.008*noise)/.182))
  colorized=mix(colorized,flash,.48*warm)
  if not lower:
   colorized=mix(colorized,black,.74*stripe)
   colorized=mix(colorized,black,.68*socket)
   colorized=mix(colorized,flash,.56*arch+.15*crest+.19*ga(z+.109,.06)*cheek)
   colorized=mix(colorized,throat,.53*ga(y+.06-.18*z+.003*noise,.011)*ga(z+.084,.119))
   colorized=mix(colorized,brown,.55*sweep)
   colorized=mix(colorized,black,.72*naris)
   colorized=mix(colorized,throat,.16*cheek)
   colorized*=1-.19*ga(z+.033,.134)[...,None]*ga(y+.092,.029)[...,None]
  else:
   colorized=mix(colorized,throat,.42+.48*smooth((-.05-z)/.19)+.05*noise)
   colorized=mix(colorized,crown,.29*band+.31*ga(z-.335,.133))
   colorized=mix(colorized,throat,.47*smooth((-y-.112)/.106))
  colorized=mix(colorized,horn,beak*.91)
  colorized=mix(colorized,dark,.46*smooth((z-.375)/.094)*beak)
  colorized=mix(colorized,throat if not hunter else flash,band*(.19+.075*noise))
  # Keratin shield, opposing canthal lines and a broken pale supercilium.
  marl=.5+.36*np.sin(78*z+17*y+np.cos(y*92))+.14*noise
  if not lower:
   canthus=ga(y+.009+.152*z+.0024*noise,.025)*ga(z+.011,.193)
   colorized=mix(colorized,black,.76*canthus)
   colorized=mix(colorized,black,.79*ga(z,.059)*ga(y,.042))
   colorized=mix(colorized,iris,.48*arch*(.68+.46*marl))
   colorized=mix(colorized,throat,.44*ga(y-.052+.261*z+.003*noise,.011)*ga(z-.013,.112))
   colorized=mix(colorized,throat,.52*ga(y+.058-.06*z+.002*noise,.01)*ga(z+.079,.111))
   colorized=mix(colorized,black,.51*ga(y+.083-.11*z+.008*noise,.013)*ga(z+.079,.127))
   colorized=mix(colorized,black,(.4+.22*marl)*ga(z-.359,.074)*ga(y-ny+.22*(z-nz),nb*1.77))
   colorized=mix(colorized,black,.48*ga(y+.036+.198*(z-.146)+.009*marl,.013)*ga(z-.198,.125))
  else:
   colorized=mix(colorized,black,.53*ga(y-top+.011,.016))
   colorized=mix(colorized,black,.42*ga(z+.053,.129)*ga(y-top+.035-.014*np.sin(80*z),.036))
  colorized=mix(colorized,dark,(.59+.116*marl)*beak)
  colorized=mix(colorized,throat,.15*beak*ga(y-lip,.013))
  colorized*=np.clip(.77+.21*noise+.23*marl,.35,1.52)[...,None]
  # Pigment in the lining of the mouth follows its dynamic lower surface.
  oral=smooth(((top-y if not lower else y-bottom)/(top-bottom+.00001)-.84)/.132)*smooth((.76-side)/.37)
  colorized=mix(colorized,color("542223"),oral)
  rim=(1-smooth(abs(y-lip)/.013))*smooth((z+.13)/.13)
  colorized=mix(colorized,dark,.77*rim)
  colorized*=np.clip(.975+.085*noise-.19*band*(.4+.6*np.cos(321*z))-.18*beak+.22*beak*side,.36,1.3)[...,None]
  pos=np.stack([x,y,z],-1).reshape(-1,3)
  # Unroll from the midline using actual arc length along every profile.
  # Keep the seam inside the mouth. A planar cheek projection smeared the
  # scales into stripes across the bridge of the nose at steep angles.
  seam=n//4 if lower else 3*n//4
  delta=lambda arr:np.diff(np.roll(arr,-seam,axis=1),axis=1,prepend=arr[:,seam:seam+1])
  arc=np.cumsum(np.hypot(delta(x),delta(y)),axis=1)
  arc=np.roll(arc-arc[:,n//2:n//2+1],seam,axis=1)
  uv=np.stack([z+.021*(1-side),arc],-1).reshape(-1,2)
  i=np.arange(n*(len(z)-1));j=i//n*n+(i+1)%n
  faces=np.vstack([np.column_stack([i,j,j+n]),np.column_stack([i,j+n,i+n])])
  # End caps keep the closing surfaces solid for contact traces.
  faces=np.vstack([faces,[[0,q+1,q] for q in range(1,n-1)],[[len(pos)-n,len(pos)-n+q,len(pos)-n+q+1] for q in range(1,n-1)]])
  name=m+' '+('jaw' if lower else 'skull')
  mesh=bpy.data.meshes.new(name)
  mesh.from_pydata(pos.tolist(),[],faces.tolist())
  mesh.validate();mesh.update()
  obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
  obj.location=(num*.57,0,0)
  mesh.polygons.foreach_set('use_smooth',np.ones(len(mesh.polygons),dtype=bool))
  clr=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
  clr.data.foreach_set('color',np.column_stack([colorized.reshape(-1,3),np.ones(len(pos))]).astype('f').ravel())
  uvmap=mesh.uv_layers.new(name='Detail')
  uvmap.data.foreach_set('uv',uv[faces.ravel()].astype('f').ravel())
  stream.extend(struct.pack('<II',len(pos),faces.size))
  data=np.column_stack([pos*32767,uv*16384,colorized.reshape(-1,3)*24576]).round().astype('<i2')
  stream.extend(data.tobytes());stream.extend(faces.astype('<u2').tobytes())
(target/'skulls.bin').write_bytes(gzip.compress(stream,compresslevel=7,mtime=0))
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).resolve().with_name('Crania.blend')),compress=True)
