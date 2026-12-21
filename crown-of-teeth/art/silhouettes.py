"""Rest-pose tuning in rig coordinates. Each row handles one species.
From left to right, distal tail extension, vertical arch of the sacrum,
depth of the rib basket, cervical width, radius of thigh and metatarsal.
These are visual fit corrections to the exported surfaces.
"""
from math import exp, sin, cos
# Long necks have their own axial profiles. Leave the register between
# jaws, eye and neck intact, particularly on the high browsing rig.
fit={
 'high':(1,.08,.04,1.08,1.04,1.02), 'deep':(1,.03,.096,1.17,1.08,1.13),
 'comb':(1,.054,.031,1.03,1.05,.97),'whip':(1,.09,.024,.98,.93,.91),
 'quill':(1.13,.052,-.028,.93,.84,.83),'mane':(1.11,.064,.043,1.1,1.05,.98),
 'jaw':(1.05,.142,-.037,1.04,.93,.96),'bull':(1.09,.127,.014,1.13,.92,.89),
 'plume':(1.16,.19,-.074,.75,.73,.68),'wing':(.83,.084,.013,.81,.82,.77),
 'twin':(1.075,.061,-.027,.93,.91,.79),'fisher':(1.08,.083,.013,.98,.91,.87),
 'sail':(1.19,.06,.114,1.08,.94,.94),'scythe':(.85,.098,.091,1.02,1,1.05),
 'spurs':(.96,.025,.014,.92,.87,.79),'dome':(1.04,.086,.038,1,.97,.94),
 'trident':(1.06,.118,.074,1.26,1.06,1.08),'star':(1,.077,.035,1.16,1.02,1.03),
 'shield':(.99,.106,.066,1.28,1.05,1.07),'thorn':(1.19,.011,.043,.94,.96,1.02),
 'club':(1.14,-.024,.075,1.17,1,1.14),'shieldclub':(1.18,.03,.074,1.03,.96,1.15),
 'plate':(1.39,.159,.124,.81,1.12,1.07),'tines':(1.24,.12,.068,.92,1.04,1.02),
 'lance':(1.15,.095,.052,.77,.94,1.02),'bill':(1.21,.096,.037,1.05,1.04,.91),
 'helmet':(1.14,.084,.018,1.03,.96,.93),'thumb':(1.19,.118,.08,1.13,1.08,1),
 'fin':(1.22,.066,.015,.97,.98,.87),'pipe':(1,.025,.014,1,.98,1)
}
def g(t,m,w):return exp(-((t-m)/w)**2)
def shape(mark,x,y,z,c,s):
 tail,arch,chest,neck,*_=fit[mark]
 taper=min(1,max(0,(-z-.66)/1.34))
 z*=1+(tail-1)*taper*taper*(3-2*taper)
 y+=arch*g(z,-.3,.64)*max(0,c)-chest*g(z,.23,.55)*max(0,-c)
 x*=1+(neck-1)*g(z,1,.235)
 if mark in ('plate','tines','lance'):
  y+=.147*taper-.122*g(z,1.39,.278)
  x*=1-.13*g(z,1.19,.23)
 if mark=='jaw':
  # Carry the tail high at its base. Draw in the lower abdominal wall
  # behind the ribs and lift the sternum clear of the carpus.
  y+=.168*g(z,-1.37,1.12)+(.077*g(z,-.3,.51)+.116*g(z,.55,.3))*max(0,-c)
  x*=1-.146*g(z,.59,.26)-.053*g(z,-.25,.25)
  # Supraspinous ligament curves from sacrum to the nape.
  y+=.096*g(z,.789,.27)*max(0,c)-.053*g(z,1.075,.182)*max(0,-c)
  x*=1-.16*g(z,-.63,.65)+.076*g(z,.94,.119)
  x*=1+.044*g(z-.166*c,1.062,.193)*cos(66*(z-.166*c)+s)
 return x,y,z
