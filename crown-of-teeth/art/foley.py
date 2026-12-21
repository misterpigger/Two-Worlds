"""Rebuild the shore sound banks. Requires Python, NumPy, SciPy and ffmpeg.
Run python art/foley.py, or pass bank names to rebuild a subset.
The original fall.mp3 is retained as recorded. All inputs are local CC0.
"""
import numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
from functools import lru_cache
import sys,subprocess
root=Path(__file__).resolve().parents[1]
src=root/'art'/'recordings'
out=root/'dist'/'foley'
out.mkdir(exist_ok=True)
sr=32000
tau=2*np.pi
def norm(x):return x/max(1e-5,np.max(abs(x)))
def filt(x,lo,hi):return sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),x)
def sec(t):return int(t*sr)
@lru_cache(None)
def source(name,n):
 ext='ogg' if name[0].isupper() else 'mp3'
 raw=subprocess.check_output(['ffmpeg','-loglevel','error','-threads','1','-i',str(src/f'{name}-{n}.{ext}'),'-filter_threads','1','-ac','1','-ar',str(sr),'-f','f32le','pipe:1'])
 x=norm(np.frombuffer(raw,'<f4'))
 return x[max(0,np.argmax(abs(x)>.045)-96):]
def add(x,start,weight):
 s=sec(start)
 n=min(len(y)-s,len(x))
 y[s:s+n]+=weight*norm(x[:n])
def lay(name,weight,rate=1,delay=0,lo=65,hi=10800,dur=3,start=0,offset=0):
 x=source(name,1+(take+offset)%3)
 i=np.arange(sec(start),len(x)-1,rate*rand.uniform(.97,1.03))[:sec(dur)]
 x=filt(np.interp(i,np.arange(len(x)),x),lo,hi)
 x*=np.minimum(1,np.arange(len(x),0,-1)/sec(.022))
 if start:x*=np.minimum(1,np.arange(len(x))/sec(.005))
 add(x,delay,weight)
def voice(i):
 # Crocodilian display calls, short paired alarms, crest resonance and
 # abbreviated calls. These are speculative animal analogues.
 if i==0:
  lay('croc-call',1,.84,0,34,4200,start=.38)
  lay('croc-hurt',.16,.52,.24,100,2100)
 elif i==1:
  lay('crow',1,.75,0,180,7040,dur=.4)
  lay('crow',.68,.78,.4,165,5800,dur=.41,offset=1)
  lay('croc-hurt',.29,.89,.06,110,1800,dur=.36)
 elif i==2:
  # Sandia's CT-based Parasaurolophus model informed this register.
  # Excite an uneven harmonic series with a single rising/falling breath.
  t=np.arange(len(y))/sr
  arc=np.interp(t,[0,.23,.55,1.23,1.9,2.4],[.88,.97,1,1,.96,.78])
  p=tau*np.cumsum([24,22.9,24.6][take]*arc+.21*np.sin(21*t+.1*take))/sr
  env=np.interp(t,[0,.2,.39,1.17,1.86,2.2,2.4],[0,.4,.92,1,.54,.08,0])
  for k,g in [(1,.42),(3,.92),(4,.61),(5,.29),(6,.39),(9,.14),(11,.08)]:
   rough=filt(rand.standard_normal(len(y)),1,34)
   add(env*(1+.26*norm(rough))*np.sin(k*p+rand.random()*tau),0,g)
  lay('croc-call',.53,.81,0,55,1200)
 else:
  lay('croc-hurt',.64,.63,.03,95,3550)
  lay('croc-call',1,1.09,0,60,2200,dur=.68,start=.45)
  lay('frog-call',.25,.78,.024,140,1100,dur=.45)

def mix(group,i):
 def a(*args):return args[i]
 if group=='hit':
  lay('hit-leather',a(.72,.3,1,.22),a(.93,.68,1.1,.64),hi=7500,dur=.225)
  lay('Punch_heavy',a(1,.83,.4,.88),a(1,.74,1.24,.68),.009,hi=3700)
  lay('Soft_heavy',a(.22,.7,.13,.83),.8,.038,hi=850)
  if i==3:lay('Wood_heavy',.46,.75,hi=4500)
 elif group=='step':
  # The fifth design is only played when actually wading in water.
  lay(a('step-sand','step-dirt','step-leaves','step-stone','step-water'),1,a(1.09,.98,1.06,1.04,1.21),hi=a(5200,5600,6200,4600,6900))
  lay('Soft_heavy',.27,1.18,0,85,380,dur=.16)
  if i==2:lay('step-grass',.57,.96,.011,100,4050)
 elif group=='air':
  lay('swing-staff',1,a(.78,1.37,.64,.98),hi=7900)
  lay('swing-punch',a(.58,.26,.45,.18),a(.97,1.14,.91,.93),hi=2600)
  if i>=2:lay('swing-staff',a(0,0,.39,.61),a(1,1,1.25,1.42),.072,1150,7600,offset=2)
 elif group=='wood':
  lay(a('Wood_heavy','Wood_heavy','Wood_light','Plank_medium'),1,a(.93,.71,.96,.77),hi=8700)
  lay('Plank_medium',a(.47,.22,.38,.15),.62,.007,65,1360,offset=1)
  # Small fibre breaks follow the first transient. Crop out the crash
  # at the end of the field recordings of falling trees.
  lay('crackle',a(.42,.23,.72,.21),.89,.01,lo=740,hi=9500,dur=.19)
  lay('treant-death',a(.32,.23,.49,.19),a(1.22,.96,1.41,.84),.038,380,8500,.4)
  if i==2:lay('Wood_light',.32,1.17,.102,offset=2)
 elif group=='ore':
  lay('Mining',a(.5,.32,.12,.19),a(1.19,.92,1.08,.82),lo=230,hi=9700,dur=.063)
  lay('impact-earth-low',1,a(1.24,.91,1.1,.72),.003,52,9300)
  lay('impact-earth-low',a(.17,.48,.18,.57),.48,.018,75,2100,dur=.44,offset=1)
  if i in (2,3):
   lay('step-stone',.23,1.31,.129,800,8600,offset=1)
   lay('impact-earth-low',.17,1.48,.204,440,7000,dur=.3,offset=2)
 elif group=='jaw':
  # Contact, tooth stop, compression. No voice or mouth recordings.
  lay('hack',a(1,.81,.68,.77),a(.68,1.04,.92,.78),hi=6100)
  lay('Soft_heavy',a(.85,.33,.32,.72),.69,.019,hi=940)
  lay('slime-attack',a(.37,.28,.75,.49),1.31,.018,1030,7100,dur=.39)
  lay('crackle',.33,1.34,.008,535,8700,dur=.14)
  if i!=2:lay('Wood_light',a(.29,.64,0,.68),a(.8,1.28,1,.88),.035,455,6500)
  if i==3:lay('crackle',.54,.74,.092,dur=.19)
 elif group=='rend':
  lay('slime-attack',.67,a(1.14,1.18,.99,1.28),lo=1100,hi=8500)
  lay('step-water',.39,.88,.032,455,6500,dur=.31)
  lay('equip-leather',a(.4,.8,.42,.56),a(.89,.84,.64,1.11),hi=5400)
  lay('crackle',a(.18,.37,.31,.52),.87,.054,350,7700,dur=.28)
  delay=a(.33,.23,.42,.16)+rand.uniform(-.02,.04)
  lay('hack',a(.26,.55,.72,.83),a(.8,.96,.56,1.19),delay,hi=5200)
  if i==3:lay('Wood_light',.49,1.25,delay+.022,lo=410)
 elif group=='lift':
  lay('knuckles',a(.86,.43,.3,.43),1.17,hi=3900)
  lay(a('cloth-rustle','equip-leather','step-leaves','step-dirt'),1,1.28,.011,260,4800)
 elif group=='string':
  # Recorded longbow transient. Add a short, inharmonic decay of the
  # stave and string. Draw tension controls playback in foley.js.
  lay('arrow',1,a(.9,1.12,.8,1.04),hi=10900)
  lay('Wood_light',a(.08,.26,.18,.12),.9,.012,lo=145,hi=3150)
  t=np.arange(sec(.46))/sr
  f=a(149,184,121,172)*rand.uniform(.97,1.03)
  for harmonic,w,d in [(1,.23,.076),(2.02,.15,.043),(3.1,.11,.041),(4.18,.06,.034)]:
   add(np.sin(tau*f*harmonic*(t+.012*(1-np.exp(-12*t))))*np.exp(-t/d),.006,w)
  lay('swing-staff',.25,1.43,.052,lo=440,hi=9400)
 elif group=='craft':
  if i==0:
   lay('bow-draw',1,1.35,hi=6300)
   lay('knuckles',.74,1.1,.185,hi=6600)
  elif i==1:
   lay('step-leaves',.74,1.34,lo=655,hi=7300)
   lay('cloth-rustle',.91,.92,.086,hi=5800)
  elif i==2:
   for j,dt in enumerate([0,.148,.35]):
    lay('impact-earth-low',[.42,.58,1][j],1.6-.13*j,dt,365,7950,dur=.106,offset=j)
   lay('impact-earth-low',.36,1.44,.36,290,7400)
  else:
   lay('Wood_light',.69,1.12,hi=6800)
   lay('Wood_heavy',1,.96,.189,hi=6500)
   lay('equip-leather',.38,1.26,.227,hi=4700)
 elif group=='spark':
  lay('crackle',a(1,.62,.9,.42),a(1.3,1,.85,.66),hi=8150)
  lay('fire',a(.24,.94,.33,1),a(1.22,.88,1.04,.65),.027,96,4600)
  lay('crackle',a(.42,.38,.62,.49),1.19,.253,hi=6800,offset=1)
 elif group=='voice':voice(i)

slots=dict(hit=.48,step=.56,air=.49,wood=.68,ore=.74,jaw=.58,rend=.8,lift=.36,voice=2.4,string=.54,craft=.72,spark=.81)
for idx,(group,length) in enumerate(slots.items()):
 if len(sys.argv)>1 and group not in sys.argv[1:]:continue
 rand=np.random.default_rng(411+idx)
 bank=[]
 for i in range(5 if group=='step' else 4):
  for take in range(3):
   y=np.zeros(sec(length))
   mix(group,i)
   y=filt(y,24 if group=='voice' else 43,12200)
   if group not in ('step','lift','air'):
    for secds,amp in [(.031,.084),(.063,.056),(.104,.032)]:
     lag=sec(secds)
     y[lag:]+=filt(y[:-lag],100,3200)*amp
   end=sec(.089)
   y[-end:]*=np.clip((np.arange(end,0,-1)-1180)/(end-1180),0,1)
   y[:20]*=np.arange(20)/20
   # Light peak limiting. Preserve impact dynamics, quiet runout for
   # differences in MP3 padding across platforms.
   loud=np.sqrt(np.max(np.mean(y[:len(y)//320*320].reshape(-1,320)**2,axis=1)))
   bank.append(.82*np.tanh(y*.31/loud))
 data=np.concatenate(bank)
 subprocess.run(['ffmpeg','-loglevel','error','-y','-threads','1','-f','f32le','-ac','1','-ar',str(sr),'-i','pipe:0','-c:a','libmp3lame','-b:a','112k',str(out/(group+'.mp3'))],input=data.astype('<f4').tobytes(),check=True)
 print(group,round(len(data)/sr,3),flush=True)
