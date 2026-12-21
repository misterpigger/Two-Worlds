"""Generate two original, decorrelated stereo shore loops, 27s each."""
import numpy as np
from scipy.signal import butter,sosfilt
from pathlib import Path
import subprocess
sr=32000
length=27
rng=np.random.default_rng(625)
t=np.arange(length*sr)/sr
def noise(lo,hi):
    s=rng.standard_normal(sr*length)
    x=sosfilt(butter(3,[lo,hi],fs=sr,btype='bandpass',output='sos'),np.r_[s[-sr:],s])[sr:]
    return x/x.std()
def wash(start,rise,tail):
    d=(t-start)%length
    return (1-np.exp(-d/rise))*np.exp(-d/tail)*np.minimum(1,(length-d)/2)
def terrain(k):
    if k=='surf':
        bed=.11*noise(65,300)+.025*noise(260,2300)
        channel=[bed.copy(),bed.copy()]
        for n,start in enumerate([.6,4.9,10.7,14,18.9,23.2]):
            strength=[.65,.91,.48,.73,1,.65][n]
            shared=noise(41,160)
            for i,out in enumerate(channel):
                at=start+i*(-1)**n*.175
                surge=wash(at,.31,1.08)
                foam=wash(at+.23,.62,1.41)
                out+=strength*(surge*(.28*shared+.42*noise(90,560))+.24*foam*noise(500,4700))
                out+=strength*wash(at+2.35,.61,1.07)*.13*noise(550,2500)
    else:
        bed=.16*noise(79,280)
        channel=[bed.copy(),bed.copy()]
        for i,out in enumerate(channel):
            gust=sum(wash(s+.14*i,.88,2.4) for s in [.15,5.7,8.35,15.7,19])
            out+=gust*(noise(120,600)*.48+noise(500,1800)*.20+.13*noise(1300,6200))
            for s in rng.uniform(0,length,32):out+=wash(s,.19,.4)*noise(1000,4300)*.05
    signal=np.column_stack(channel)
    data=.91*np.tanh(.155*signal/signal.std())
    path=Path(__file__).resolve().parents[1]/'dist'/'sfx'/('amb-'+k+'.mp3')
    subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ac','2','-ar',str(sr),'-i','pipe:0','-c:a','libmp3lame','-b:a','112k',str(path)],input=data.astype('<f4').tobytes(),check=True)
for k in ['surf','wind']:terrain(k)
