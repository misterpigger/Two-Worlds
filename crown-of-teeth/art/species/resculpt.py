"""Run from dist in Blender. Editable sculpt sources sit next to this file.
Coordinates in the compressed runtime stream are right-handed, Y up. Keep
original triangles & UVs to preserve every skin, gait and wound lookup."""
import bpy,struct,gzip,re,os,numpy as np
from numpy import exp,sin,cos,abs
from pathlib import Path
src=Path('live/animals/coast.bin')
catalog={n:(f,m,name) for n,f,m,name in re.findall(r"\['([^']+)','([^']+)','([^']+)',[^\]\n]+,'([^']+)'\]",Path('range.js').read_text())}
assert len(catalog)==30
# Four strata per animal. Hue changes are reconstruction decisions, not claims.
palettes="""
high 393832 887753 dcc291 937748
pipe 292729 886039 d2b284 a54027
quill 312b2c 786557 d8c9ad a45325
whip 233433 6c8071 c4b68e ba9247
trident 362e2a 755644 af9270 a04531
club 292623 6b5843 be9f6b 987d53
plate 372c27 925730 c6a777 bb673a
fisher 253234 5b7068 bfb598 b9804b
plume 4a3530 ac8259 e3c498 694236
dome 312627 735344 bbaa81 af7242
bill 303832 74816a c7b88c ad7150
twin 3a302a 877050 c2ad89 ac4e2a
deep 352e2a 846754 bca681 956438
star 2b2423 644935 bba785 ae6341
thorn 243030 736e56 bfb790 907f63
tines 302e2e 6b6b57 bfb493 a05332
bull 2b2626 84422d c09a77 ab512a
wing 362923 a77043 e8c58f c27735
thumb 2f2a22 7b7352 bda37d 6a472e
helmet 342827 995f34 d3ae7b b9532c
sail 262b29 616352 b59b77 95442e
comb 303632 828165 c8b68d b66f42
shield 392421 916247 bda789 805235
shieldclub 2d2c2a 676455 b29e75 675645
lance 342b24 806147 c2a282 a05a33
spurs 302b28 73634e c2a37d 9b7347
scythe 23302e 788062 bfb48c 864a2a
fin 392a24 985632 d3af82 a05634
mane 212223 5a4f47 bca58e 984a30
"""
def color(h):return ((np.frombuffer(bytes.fromhex(h),dtype='u1').astype(float)/255+.055)/1.055)**2.4
colors={k:list(map(color,x)) for k,*x in [s.split() for s in palettes.strip().splitlines()]}
def G(x,o,w):return exp(-((x-o)/w)**2)
def S(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def mix(a,b,x):return a+(b-a)*np.asarray(x)[...,None]
def grain(x,y,z):
 return (sin(1.7*x-1.6*y+.54*z)*cos(y+.91*z)+.61*sin(y*1.72+2.3*z)*sin(2.07*x-.51*z)+.39*cos(y*3.1+x*2.7-z*2.9))/2
bpy.ops.wm.read_factory_settings(use_empty=True)
data=gzip.decompress(src.read_bytes());p=0;out=bytearray()
units=np.array([8192,4096,2048,2048,2048,8192,8192,8192,8192])
while p<len(data):
 name,n,m=struct.unpack_from('<32sII',data,p);name=name.decode().rstrip('\0')
 raw=data[p:p+40+n*18+m*2];p+=len(raw)
 k,part=name.rsplit(' ',1)
 if k not in catalog or k=='Bonejaw' or part not in ('mantle','skull','jaw'):
  out.extend(raw);continue
 family,mark,ref=catalog[k]
 a=np.frombuffer(raw,'<i2',count=n*9,offset=40).reshape(-1,9)/units
 idx=np.frombuffer(raw,'<u2',offset=40+n*18).reshape(-1,3)
 x,y,z=a[:,:3].T.copy();u=abs(x);w=abs(a[:,8]);old=a[:,5:8]
 body=part=='mantle';big=family=='sauropod';pred=family in ('hunter','runner');horn=family=='horned';low=family in ('armoured','plated')
 D,M,L,R=colors[mark]
 scale=(.57 if big else 1) if body else 4.7
 d=grain(x*6*scale,y*6*scale,z*6*scale)+.45*grain(x*14*scale,y*14*scale,z*14*scale)
 fine=grain(x*41*scale,y*41*scale,z*41*scale)
 if body:
  # Recover the local dorsal and lateral profiles, following the tail and neck.
  rings=np.linspace(z.min(),z.max(),115);row=np.searchsorted(rings,z)
  top=np.full(len(rings),-10.);bot=-top
  pure=w<.24
  np.maximum.at(top,row[pure],y[pure]);np.minimum.at(bot,row[pure],y[pure])
  def interp(values):
   valid=top>-9
   tmp=np.interp(rings,rings[valid],values[valid])
   return np.interp(z,rings,np.convolve(np.pad(tmp,2,mode='edge'),[.06,.22,.44,.22,.06],'valid'))
  h=interp(top);l=interp(bot)
  back=np.maximum(.17,h-l)
  t=(y-l)/back
  # Scapular envelope, flank tuck, tail depressors and quadriceps.
  center,shoulder,girth,pelvis=((2.03,1.08,1.12,-.91) if big else (1.14,.55,.44,-.06) if pred else (1.,.72,.59,-.41) if low or horn else (1.46,.83,.62,-.48))
  scap=G(z,shoulder-.19*(y-center),girth*.52)*G(y,center,girth*.97)
  chest=G(z,shoulder*.41,girth*.85)*G(y,center-.08,girth*1.08)
  root=G(z,pelvis-girth,girth*.96)*G(t,.44,.41)
  quad=G(z,pelvis+.04,girth*.61)*G(y,center-.21,girth*.73)
  rib=sin(21*z/girth+7*y+1.6*d)*G(y,center,girth*.63)*chest
  neck=G(z,shoulder+girth,girth*.78)*G(t,.29,.41)
  base=1-S(w/.87)
  x*=1+base*(scap*(.08 if not horn else -.056)+chest*(.096 if not low else .026)+root*.134+neck*.08+.010*rib+.013*d+.013*neck*sin((y*29-z*35)*scale+2*d))+.062*quad*S(w*2.2)
  y+=base*(.043*root+.038*scap*G(t,.92,.21)-.041*neck+.006*d*S(back/.34))
  if horn:
   # The earlier ventral mass dipped nearly to the metatarsals and obscured elbows.
   y+=.235*G(z,.57,.97)*S((1.22-y)/.72)*S((.88-w)/.78)
   x*=1-.106*G(z,.73,.58)*G(y,1.,.72)*base
  if mark in ('quill','mane','plume','wing','scythe'):
   # Vary quill lengths, broad rectrices on Caudipteryx and a narrow vaned
   # fan in the dromaeosaurs. Vary width separately from sagittal depth.
   fan=G(z,z.min()*.793,.635)
   x+=.068*np.sign(x)*fan
   y+=.035*fan*S((t-.35)*2)
  if family=='duckbill':
   x*=1+.07*G(z,.24,.76)*G(t,.56,.45)
   y-=.059*G(z,.09,.75)*G(t,.09,.24)
  if big:
   y+=.083*G(z,1.24,.73)*G(t,.9,.29)
   x*=1+.088*G(z,-1.92,.88)*G(t,.56,.33)

  if big:y-=base*.146*G(z,.04,1.04)*G(t,.015,.24)
  if pred:y+=base*(.076*G(z,.58,.32)*G(t,.92,.22)-.05*chest*G(t,.01,.34))
  if mark in ('quill','mane','plume','wing','scythe'):
   # Insulating mantle above spine, compressed at mobile joints.
   x*=1+.19*S((t-.36)*2)*S((1.37-z)*4)
   y+=.061*S((t-.54)*2)*S((1.37-z)*4)*(1+.23*fine)
  if mark=='pipe':
   y+=.049*G(z,-.02,.57)*G(t,.015,.25)
   x*=1+.098*G(z,.04,.5)*G(t,.47,.35)
  # Countershade at the belly, not at a fixed world height.
  t=t+.09*d
  line=z*(4.1+sum(map(ord,mark))%5)*scale+sin(y*4*scale+z*2*scale)+.8*d
  band=sin(line)+.31*cos(1.91*line+1.7*y)+.55*d
  c=mix(L,M,S((t-.11)*3.3))
  c=mix(c,D,S((t-.59)*2.12)*.87)
  if mark in ('pipe','bill','wing','quill','mane','plume','helmet','twin','whip','sail','bull'):
   c=mix(c,D,.84*S((band-.21)*2.41)*S((t-.33+.05*sin(6*z))*4.2))
   c=mix(c,R,.65*S((-band-.46)*2.12)*G(t,.58,.13))
   c=mix(c,L,.58*G(t,.41+.028*sin(3.2*z),.036)*S((.4-band)*1.3))
  else:
   patches=grain(4*x*scale,5*y*scale,4*z*scale)+.46*d
   c=mix(c,D,.72*S((patches+.16)*2.34)*S((t-.15)*3.4))
   c=mix(c,R,.56*S((-patches-.065)*2.6)*G(t,.57,.29))
   c=mix(c,L,.41*S((fine-.25)*2.55)*G(t,.52,.31))
  c=mix(c,M,.91*S(w*1.36));c=mix(c,D,.84*S((w-1.32)*.76))
  c=mix(c,old,.106)
  if mark in ('quill','mane','plume','wing','scythe'):
   # Dark vanes crested by buff barbs, laid out from the nape.
   pattern=sin(23*z+6*d-9*y+1.6*sin(z*9+y*12))
   c=mix(c,D,S((pattern+.4)*1.15)*S((t-.24)*2.6)*.8)
   c=mix(c,L,.51*S((-pattern-.41)*2.3)*G(t,.56,.17))
  if mark=='pipe':c=mix(c,color('3f4437'),.57*S((t-.42)*2.2))

 else:
  # Keratin transitions, suborbital soft tissue, muscle behind jaw hinge.
  cy=-.029 if horn else 0
  cheek=G(z,-.083,.095)*G(y,-.115,.086)
  brow=G(z,-.003,.094)*G(y,cy+.061,.026)
  eye=G(z,0,.112)*G(y,cy,.043)
  x*=1+.077*cheek+.053*brow+.011*d
  y-=.012*cheek
  if mark=='pipe' and part=='skull':
   # Long, relatively straight posterior tube, blunt and slightly depressed tip.
   crest=S((-z-.15)*4.7)*S((y-.005)*9)
   y+=crest*(.072*S((-z-.41)*2)-.026*G(z,-.48,.21))
   x*=1+.107*crest
  if horn:y-=.017*G(z,.407,.051)
  if big:y-=.029*G(y,.28,.1)
  if pred and part=='skull' and family=='hunter':
   # Cover more of the dental roots at rest, retain tooth exposure.
   y-=.018*G(z,.303,.155)*S((-y-.037)*13)
  c=mix(M,L,S((-y-.052)*4.9))
  c=mix(c,D,.74*S((y+.015)*7.4))
  c=mix(c,R,.82*brow)
  c=mix(c,D,.91*eye)
  c=mix(c,old,.205)
  # A dark malar stripe, paler under the orbit, a recessed supratemporal edge.
  c=mix(c,L,.43*G(y,cy-.054+.06*z+.008*d,.021)*G(z,.04,.147))
  c=mix(c,D,.77*G(y,cy+.015-.18*z+.008*d,.025)*G(z,-.043,.164))
  if mark in ('quill','mane','plume','wing','scythe'):
   c=mix(c,L,.66*G(y,cy+.032-.1*z+.008*d,.018)*G(z,-.03,.168))
   x*=1-.058*G(z,.25,.105)
  if mark in ('quill','mane'):
   y-=G(z,.32,.115)*S((y+.095)*6)*.046
   y+=.029*G(z,.319,.161)*S((-y-.132)*12)
  if mark in ('bill','pipe','thumb','helmet','fin'):
   # Broaden the lateral lip of the duckbill sheath.
   x*=1+.17*S((z-.28)*9)
  if mark in ('club','thorn','shieldclub'):
   y+=.014*G(y,.12,.064)*(sin(73*x+z*13)+cos(42*z+2*d))
  if horn:
   # Deep cheek and lower beak recurvature.
   x*=1+.068*G(z,.06,.113)*G(y,-.129,.085)
   y-=.024*G(z,.4,.064)*G(y,-.28,.101)

  if family=='duckbill':
   crest=S((y-.055)*11)*S((-z+.35)*4)
   c=mix(c,mix(R,D,S((-.36-z)*1.62+.36*d)),crest)
   c=mix(c,D,.49*crest*G(y,.11-.23*z,.027))
   c=mix(c,L,.51*crest*G(y,.086-.23*z,.018))
  if not pred or family=='runner':c=mix(c,color('201f1c'),.985*S((z-(.271 if not big else .352))*11))
 a[:,:3]=np.column_stack([x,y,z]);a[:,5:8]=c*np.clip(1+.39*d+.27*fine,.37,1.68)[:,None]
 if body and mark in ('quill','mane','wing','plume','scythe'):
  fan=[]
  extra=[]
  stop=z.min()
  for side in (-1,1):
   for j in range(19):
    r=j/18.
    start=stop*(.57+.385*r)
    center=G(z,start,.047)
    yy=(center*y).sum()/max(.000001,center.sum())
    if not yy:continue
    wide=(.242 if mark=='wing' else .143)*(.61+.39*sin(r*np.pi))
    length=(.5 if mark=='wing' else .394)*(.8+.34*r)
    off=n+len(fan)
    for kf in range(7):
     t=kf/6
     for column in range(3):
      q=column-1
      width=(.049 if mark=='wing' else .037)*(.11+.95*sin(t*np.pi)**.72)
      xx=side*(.004+wide*(t+.14*sin(t*np.pi))+q*width)
      zz=start-length*t+.029*sin(4*t)+q*.017
      elev=yy+.012*t*sin(3*t+j*.3)-.127*t**2-.009*abs(q)
      if mark=='wing':elev+=.026*t
      pigment=mix(M,D,.56+.33*t)
      pigment=mix(pigment,L,.67*G(t,.77,.09)+.123*(1-abs(q)))
      fan.append([xx,elev,zz,r,t,*pigment,0])
      if kf and column:
       fi=off+kf*3+column
       extra.extend([[fi-4,fi-1,fi],[fi-4,fi,fi-3]])
  a=np.vstack([a,fan]);idx=np.vstack([idx,extra]).astype('<u2')
  n=len(a)
  x,y,z=a[:,:3].T
 assert np.isfinite(a).all() and (abs(a*units)<32767).all(),name
 me=bpy.data.meshes.new(name)
 me.from_pydata(np.column_stack([x,-z,y]).tolist(),[],idx.tolist());me.update()
 obj=bpy.data.objects.new(ref+' '+part,me);bpy.context.scene.collection.objects.link(obj)
 tint=me.color_attributes.new(name='pigment',domain='POINT',type='FLOAT_COLOR')
 tint.data.foreach_set('color',np.ascontiguousarray(np.column_stack([a[:,5:8],np.ones(n)]),np.float32).reshape(-1))
 me.attributes.new(name='gait',domain='POINT',type='FLOAT').data.foreach_set('value',np.ascontiguousarray(a[:,8],np.float32))
 # Place bind objects on a legible studio grid. Local coordinates stay unchanged.
 row=list(catalog).index(k)
 obj.location.x=9*(row%6)
 obj.location.y=18*(row//6)
 if not body:
  obj.location.x+=2.6
  obj.location.z+=1.6
  obj.scale=(2.7,2.7,2.7)
 me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),dtype=bool))
 if not bpy.data.materials.get('Study hide'):
  material=bpy.data.materials.new('Study hide');material.use_nodes=True
  node=material.node_tree.nodes.new('ShaderNodeVertexColor');node.layer_name='pigment'
  material.node_tree.links.new(node.outputs['Color'],material.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 me.materials.append(bpy.data.materials['Study hide'])
 # Export Blender's edited mesh and painted layers, preserving signed joint weights.
 verts=np.empty(n*3,np.float32);me.vertices.foreach_get('co',verts);verts=verts.reshape(n,3)
 a[:,:3]=np.column_stack([verts[:,0],verts[:,2],-verts[:,1]])
 painted=np.empty(n*4,np.float32);me.color_attributes['pigment'].data.foreach_get('color',painted)
 a[:,5:8]=painted.reshape(n,4)[:,:3]
 packed=np.round(a*units).astype('<i2').tobytes()
 out.extend(raw[:32]+struct.pack('<II',n,idx.size)+packed+idx.tobytes())
print('MESHES',len(bpy.data.objects))
assert len(bpy.data.objects)==87
path=Path('../../art/species/new.bin');path.write_bytes(gzip.compress(out,6,mtime=0));path.replace('animals/coast.bin')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('../../art/species/herd.blend'),compress=True)
