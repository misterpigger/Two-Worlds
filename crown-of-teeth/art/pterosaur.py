"""Section cages of the cranium, toothless rhamphotheca and grounded wing.
Station coordinates are (forward, elevation, half breadth, half depth).
"""
from math import *
import bpy
from mathutils import Vector

def build(collection,origin,colour):
 def shell(name,stations,part):
  verts=[];faces=[];pigment=[];uv=[]
  for i,(z,y,w,h) in enumerate(stations):
   for j in range(24):
    a=j*pi/12;f=cos(a);s=sin(a)
    x=w*s;Y=y+h*f
    c=Vector((.12,.065,.037))
    if part=='skull':
     # Concave crest base curves down to the antorbital fossa.
     eye=exp(-(z/.051)**2-((Y-.016)/.038)**2)
     shelf=exp(-(z/.076)**2-((Y-.061)/.016)**2)
     nasal=exp(-((z-.192)/.077)**2-((Y+.02)/.023)**2)
     x*=1-.14*eye+.09*shelf-.23*nasal
     c=Vector((.136,.069,.037)).lerp(Vector((.73,.54,.27)),max(0,f)*.67)
     if z<-.06:
      t=min(1,(-z-.06)*2.65)
      c=c.lerp(Vector((.52,.092,.019)),t)
      c*=.98+.26*cos(z*26-Y*14)+.13*sin(70*Y+z*13)
     if z>.105:c=c.lerp(Vector((.49,.265,.091)),min(1,(z-.105)*3.1))
     c*=1-.86*eye-.8*nasal+.51*shelf
     c*=.91+.103*sin(67*z+15*Y)+.097*sin(131*z-7*f)
     c=c.lerp(Vector((.68,.434,.187)),.66*exp(-((Y-.044+.14*z)/.021)**2-((z-.018)/.163)**2))
     c*=1-.69*exp(-((Y-.006+.22*z)/.021)**2-((z-.013)/.109)**2)
     c*=1-.75*max(0,-f)**5
     if z>.77:c*=max(.11,1-(z-.77)*2.8)
    if part=='mandible':
     c=Vector((.33,.183,.076)).lerp(Vector((.064,.038,.027)),max(0,f)**3)
     if z>.77:c*=max(.11,1-(z-.77)*2.8)
    if part=='fold':
     # The folded fourth digit is a long leading spar, with the
     # membrane pleating back toward the hips under tension.
     line=cos(a*13+z*2.15+.4*sin(5*z))
     x*=.75+.151*line
     c=Vector((.139,.083,.045))*(.91+.28*line+.14*f)
     c=c.lerp(Vector((.46,.279,.124)),min(1,max(0,(f-.67)*3.1)))
     c*=1-.62*max(0,sin(z*11+f*2.8))*max(0,min(1,-z))
     c*=.93+.26*sin(39*z+9*f+sin(11*a))
    if part=='limb':
     c=Vector((.172,.092,.043))*(.94+.24*cos(a*8+z*13)+.29*sin(64*Y+z*6))
     c*=1-.55*min(1,max(0,-Y*1.7))
    verts.append((x,-z,Y));pigment.append((*c,1));uv.append((z,Y+.58*x,0))
    if i:
     k=i*24+j;m=i*24+(j+1)%24
     faces.append((k-24,k,m,m-24))
  faces.extend([tuple(range(24)),tuple(reversed(range(len(verts)-24,len(verts))))])
  g=bpy.data.meshes.new(name);g.from_pydata(verts,[],faces);g.update()
  g.color_attributes.new(name='hide',type='FLOAT_COLOR',domain='POINT');g.attributes.new('grain','FLOAT_VECTOR','POINT')
  for i,c in enumerate(pigment):
   g.color_attributes['hide'].data[i].color=c;g.attributes['grain'].data[i].vector=uv[i]
  g.materials.append(bpy.data.materials['Integument'])
  o=bpy.data.objects.new(name,g);collection.objects.link(o);o.location=origin
  if part in ('fold','limb'):o.location+=Vector((.36,.96,-.55))
  o.modifiers.new('Contour','SUBSURF').levels=2
 for length,name in [(1,'blade'),(.54,'fan'),(1.27,'sweep')]:
  crest=[(z*length,.084+(y-.084)*(.78 if name=="sweep" else length),w,h*(.78+.22*length)) for z,y,w,h in [(-.714,.411,.003,.004),(-.662,.402,.015,.029),(-.47,.343,.023,.059),(-.285,.252,.038,.085)]]
  shell('Pteranodon '+name,crest+[(-.144,.137,.071,.112),(-.098,.068,.096,.125),(-.045,.032,.112,.129),(0,.018,.104,.116),(.052,-.001,.096,.098),(.112,-.018,.081,.082),(.192,-.027,.058,.075),(.28,-.04,.05,.065),(.43,-.052,.044,.052),(.69,-.047,.031,.034),(.935,-.023,.014,.017),(1.095,.015,.002,.003)],'skull')
 shell('Pteranodon mandible',[(-.086,-.063,.041,.013),(.01,-.092,.075,.035),(.11,-.115,.067,.04),(.249,-.135,.045,.045),(.382,-.137,.034,.048),(.51,-.128,.029,.035),(.82,-.075,.015,.015),(1.057,.001,.002,.002)],'mandible')
 shell('Pteranodon folded',[(-1.83,.744,.005,.006),(-1.67,.708,.012,.02),(-1.32,.62,.021,.043),(-1.04,.502,.029,.081),(-.81,.374,.043,.144),(-.59,.204,.052,.203),(-.36,.109,.063,.272),(-.13,.061,.071,.304),(.15,.021,.098,.253),(.36,-.117,.081,.176),(.52,-.392,.047,.096),(.61,-.548,.028,.023)],'fold')
 shell('Pteranodon haunch',[(-.85,-.326,.034,.027),(-.791,-.306,.062,.078),(-.691,-.243,.078,.104),(-.524,-.15,.105,.119),(-.44,-.111,.095,.105),(-.36,-.092,.075,.069),(-.288,-.063,.044,.036)],'limb')
