"""Arrange native test renders on synchronized timelines.

    python tests/comparison_pack.py /tmp/studies /tmp/comparisons
Requires FFmpeg with xstack, drawtext, libx264 and DejaVu Sans fonts.
"""
import json,re,subprocess,sys
from itertools import groupby
from pathlib import Path

source=Path(sys.argv[1]).resolve()
destination=Path(sys.argv[2]).resolve()
destination.mkdir(parents=True,exist_ok=True)
dist=Path(__file__).resolve().parents[1]/'dist'
titles={k:t.split('|') for k,t in re.findall(r"entry\('([a-z]+)','[^']+','([^']+)'",(dist/'trials22.js').read_text())}
subjects=['bite','tear','wound','reaction','fall','blood']
fps=12
w,h=520,312
gutter,bar=4,44


def annotation(phase,data,j):
    sample=data[j]
    elapsed=max(0,(sample['t']+1)/60)
    if phase=='wound':
        return ''
    if phase=='free':
        shut=next((x for x in data[:j+1] if x['gape']<=0),None)
        if shut:
            return f"Closed   {(shut['t']+1)/60:.2f} s"
        return 'Free bite   0.2×'
    if phase in ['bite','tear']:
        damage=data[0]['hp']-sample['hp']
        if damage<.001:
            return 'Contact   0.2×' if phase=='bite' else 'Grip   0.6×'
        state='Grip' if sample['lock'] else 'Free'
        return f'{state}   −{damage:.1f} HP'
    rate={'reaction':0.4,'fall':0.8,'blood':0.2}[phase]
    return f"{rate:.1f}×    {elapsed:.2f} s"


def make(key):
    phases=['free','bite'] if key=='bite' else [key]
    names=titles[key]
    image=key=='wound'
    args=['ffmpeg','-loglevel','error','-y','-filter_complex_threads','1']
    filters=[]
    out=[]
    for phase in phases:
        samples=[json.loads((source/f'{phase}{i}.json').read_text()) for i in range(4)]
        frames=len(samples[0])
        assert all([a['t'] for a in b]==[a['t'] for a in samples[0]] for b in samples)
        for i in range(4):
            args+=['-threads','1','-framerate',str(fps),'-i',str(source/f'{phase}{i}-%02d.jpg')]
            assert len(list(source.glob(f'{phase}{i}-??.jpg')))==frames
        start=len(out)*4
        overlay=''.join(f'[{start+i}:v]' for i in range(4))
        overlay+=f'xstack=inputs=4:layout=0_{bar}|{w+gutter}_{bar}|0_{h+2*bar+gutter}|{w+gutter}_{h+2*bar+gutter}:fill=0x141d1b'
        # xstack fills unused pixels. Frame pixels stay at their native size.
        for i,data in enumerate(samples):
            x=(i%2)*(w+gutter)
            y=(i//2)*(h+bar+gutter)
            overlay+=f",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:fontsize=24:text={'ABCD'[i]}:fontcolor=0xe7b56e:x={x+13}:y={y}+({bar}-text_h)/2"
            overlay+=f",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf:fontsize=22:text='{names[i]}':fontcolor=0xf5eddc:x={x+45}:y={y}+({bar}-text_h)/2"
            for label,seq in groupby(range(frames),key=lambda j:annotation(phase,data,j)):
                if not label:continue
                indices=list(seq)
                overlay+=f",drawtext=fontfile=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf:fontsize=20:text='{label}':fontcolor=0xd0ddd8:x={x+w-15}-text_w:y={y}+({bar}-text_h)/2:enable='between(n,{indices[0]},{indices[-1]})'"
        if not image:
            if key=='blood':
                overlay+=',trim=end_frame=18'  # Drops have left the macro view
            overlay+=',scale=920:-2:flags=lanczos,tpad=start=3:start_mode=clone:stop=8:stop_mode=clone'
        filters.append(overlay+f'[{phase}]')
        out.append(f'[{phase}]')
    if len(phases)>1:
        filters+=[''.join(out)+f'concat=n={len(phases)}:v=1:a=0[combined]']
        out=['[combined]']
    args+=['-filter_complex',';'.join(filters),'-map',out[0],'-threads','2','-an']
    filename=destination/(key+('.jpg' if image else '.mp4'))
    if image:
        args+=['-frames:v','1','-q:v','2','-pix_fmt','yuvj444p']
    else:
        args+=['-c:v','libx264','-preset','fast','-crf','22','-maxrate','2200k','-bufsize','1800k','-pix_fmt','yuv420p','-r',str(fps),'-movflags','+faststart']
    subprocess.run(args+[str(filename)],check=True)
    print(filename,filename.stat().st_size,flush=True)

for subject in sys.argv[3:] or subjects:
    make(subject)
