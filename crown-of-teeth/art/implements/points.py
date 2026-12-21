"""Stone hunting points. Loaded into toolsmith's Blender export context.
Dimensions are m. The outer contours are inspired by willow leaf bifaces,
shouldered tangs, basal channels and stemmed projectile points. The tang
continues into the split stave. Feather and notch positions follow game rig.
"""
# Local random stream keeps the other builders independent of these meshes.
def _stone_head(arrowhead,base,length,span,radius,col):
    seed=random.Random(137*style+182+int(arrowhead))
    outlines=[
        [(0,.25),(.16,.33),(.195,.44),(.232,.74),(.28,.86),(.36,.955),(.445,1),(.55,.925),(.71,.71),(.89,.305),(1,0)],
        [(0,.24),(.2,.3),(.237,.36),(.264,.96),(.297,1),(.43,.885),(.61,.625),(.84,.21),(1,0)],
        [(0,.58),(.12,.77),(.23,.84),(.36,.93),(.52,1),(.65,.98),(.83,.74),(.96,.19),(1,0)],
        [(0,.21),(.13,.29),(.205,.32),(.265,.33),(.31,.74),(.37,1),(.47,.885),(.61,.69),(.75,.43),(.92,.15),(1,0)]
    ]
    if arrowhead:
        outlines=[
            [(0,.29),(.13,.46),(.19,.81),(.25,1),(.5,.706),(.72,.42),(.91,.142),(1,0)],
            [(0,.39),(.12,.54),(.18,.71),(.21,.57),(.245,.39),(.28,.64),(.307,1),(.35,.984),(.58,.667),(.81,.324),(1,0)],
            [(0,.32),(.19,.56),(.37,.95),(.48,1),(.63,.86),(.89,.31),(1,0)],
            [(0,.23),(.22,.31),(.29,.83),(.36,1),(.46,.93),(.62,.78),(.87,.286),(1,0)]
        ]
    profile=outlines[style]
    count=32 if arrowhead else 67
    rows=[0]
    for (a,start),(b,end) in zip(profile,profile[1:]):
        n=max(1,round((b-a)*count))
        for i in range(1,n+1):rows.append(a+(b-a)*i/n)
    # Oblique pressure scars struck repeatedly from each edge. Intersect
    # the elliptical negative bulbs; leave sharp ridges where cuts meet.
    nodes=[];tris=[];idx={}
    lanes=[-1,-.925,-.81,-.65,-.47,-.28,-.105,.075,.27,.46,.66,.82,.94,1]
    if arrowhead:lanes=[-1,-.89,-.67,-.39,-.08,.24,.55,.81,.94,1]
    lanes=sorted(lanes+[(l+r)/2 for l,r in zip(lanes,lanes[1:])])
    def width(t):
        return float(np.interp(t,[x[0] for x in profile],[x[1] for x in profile]))
    for side in (-1,1):
        scars=[]
        for edge in (-1,1):
            t=.11
            while t<1.04:
                scars.append((edge,t,seed.uniform(.48,.83),seed.uniform(.038,.066),seed.uniform(.025,.121),seed.uniform(.24,.43)))
                t+=seed.uniform(.054,.103)
        for i,t in enumerate(rows):
            for j,u in enumerate(lanes):
                rim=abs(u)==1 or i==0
                if side==1 and rim:
                    idx[side,i,j]=idx[-1,i,j]
                    continue
                if i==len(rows)-1:
                    if j==0 and side==-1:
                        tip=len(nodes)
                        nodes.append(((0,0,base+length),shade(col,1.31),(.98,.5)))
                    idx[side,i,j]=tip
                    continue
                s=t+(.015 if arrowhead else .008)*sin(u*7+t*34+.86*sin(u*13+t*19))*sin(pi*t)
                # Retouch only chips the outline away; no sawtooth additions.
                chip=seed.uniform(.001,.069)*(abs(u)**5)*sin(pi*t)**.36
                x=span*width(s)*(u*(1-chip)+.034*sin(t*8+style)+.017*cos(t*19))
                d=radius*(.29+.79*sin(pi*t)**.61)*(1-abs(u)**1.39)**.73
                d*=min(1,(1-t)*5,t*12)
                if style==2 and not arrowhead:
                    d*=1-.56*exp(-(u/.42)**4)*clamp((.56-t)*6)
                cut=0
                for edge,mid,r,wd,angle,take in scars:
                    a=u*edge
                    if a<-.19:continue
                    scar=1-((a-.58)/r)**2-((s-mid-angle*(1-a))/wd)**2
                    cut=max(cut,scar*take)
                # Second, shorter run of fine retouch along the edge.
                rim_chip=max(0,sin(s*141+u*5+2.3*side))*.28*abs(u)**3
                d*=1-max(cut,rim_chip)
                ridge=sin(19*s+1.23*sin(u*4+10*s)+u*style)
                tone=1.25-1.38*cut+.11*ridge+.083*sin(s*45+u)+.16*(ridge>.87)
                tone+=(.45+.31*sin(53*t+3*u)+.36*rim_chip)*abs(u)**6
                # Warm inclusions under a translucent, grey silica crust.
                band=sin(10*t+1.6*u+.43*sin(t*16+1.4*u)+side)
                mineral=clamp((band-.82)*4)*(.21+.36*abs(u))
                silica=shade('b1a99a' if style!=3 else 'd39c72',tone)
                if arrowhead:mineral*=.6
                if style==3:tone+=.16*sin(x*138+u*1.6+t*32)
                if style==1:tone+=.22*abs(u)**8
                if t<.24:tone*=.67+.33*t/.24
                # A continuous arris joins both chipped faces.
                y=side*d+.035*radius*sin(s*14+u*3.2)*sin(pi*t)
                idx[side,i,j]=len(nodes)
                stone=tuple(a*(1-mineral)+b*mineral for a,b in zip(shade(col,tone),silica))
                nodes.append(((x,y,base+s*length),stone,(s,.5+.47*u)))
        for i in range(1,len(rows)):
            for j in range(1,len(lanes)):
                a,b,c,d=[idx[side,h,k] for h,k in [(i-1,j-1),(i-1,j),(i,j),(i,j-1)]]
                faces=((a,b,c),(a,c,d)) if (i+j)%2 else ((a,b,d),(b,c,d))
                for face in faces:
                    if len(set(face))==3:tris.append(face[::-1] if side==1 else face)
    m=build('Bifacial pressure scars',1,nodes,tris)
    m.set_sharp_from_angle(angle=.485)
    m['sharpFlint']=True

def _tie(z,turns,radius,width,col,flatten=.85,offset=0):
    # Slightly crossed, tensioned sinew partly bedded into resin.
    line=[]
    tick=8 if radius<.007 else 11
    for j in range(tick*turns+1):
        a=j*2*pi/tick+offset
        w=radius+width*(.13*sin(3*a+.47)+.051*sin(7*a+.9))
        h=z+width*(j/tick*1.64+.86*sin(a+.81)+.51*sin(.91*a)+.24*sin(.41*a))
        line.append((w*cos(a),w*flatten*sin(a),h))
    wire('Twisted sinew',line,width,col,m=3 if radius<.007 else 4)

def _shaft(arrowhead,z,rad,col):
    start=.008 if arrowhead else -.59
    def rod(t,a):
        # Tighten the mesh at the butt to give a scraped chamfer and end grain.
        if not arrowhead:
            t=.009+.991*(t*48-3)/45 if t>=3/48 else [0,.001,.004][round(t*48)]
        h=start+t*(z-start)
        turn=sin(a*7+t*8)*.015+sin(a*3+9*t)*.018
        turn+=.009*cos(a*5-17*t+style)
        f=1-.12*t+.12*clamp((t-.86)/.11) if arrowhead else 1+.115*sin(t*4+.4)+.04*sin(13*t)+.06*clamp((t-.84)/.09)
        if not arrowhead:
            f*=min(1,.38+380*t)
        r=rad*(f+turn)
        crook=rad*(.045 if arrowhead else .161)*sin(pi*t)*sin(t*12+style)
        wear=.97+.094*sin(a*8+t*4)+.064*sin(a*11-t*4.9)+.062*cos(a*3-5*t)
        if not arrowhead:
            # Knots and local darkening in the hollows left by side shoots.
            for pos,az in [(.197,1.8),(.417,3.8),(.663,5.2),(.815,.24),(.931,4.7)]:
                dist=((pos-t)/.024)**2+5*(1-cos(a-az-style))
                r+=rad*.119*exp(-dist)
                wear+=.218*exp(-dist)-.74*exp(-dist*2.9)
            wear-=.15*exp(-(h/.13)**4)+.11*exp(-((h-.52)/.13)**4)
        wear-=.21*clamp((t-.948)/.052)
        return ((crook+r*cos(a),r*sin(a),h),shade(col,wear))
    m=10 if arrowhead else 15
    tube('Scraped shaft',0,21 if arrowhead else 48,m,rod)
    # Endgrain is visible when viewed from behind the drawing hand.
    cap=[]
    for j in range(m):
        a=j*2*pi/m
        cap.append((rod(0,a)[0],shade(col,.82+.16*sin(4*a)),(.5+.32*cos(a),.5+.32*sin(a))))
    build('Shaft endgrain',0,cap,[tuple(reversed(range(m)))],False)


def _joint(z,r,col,small):
    # Socket section in shaft radii. Flare over the tang and pinch the
    # cheeks toward the stone. The ties use the same section at each height.
    cheek=([1.66,1.3,1.22,1.48] if small else [1.44,1.27,1.39,1.08])[style]
    rings=[(-3.55,.90,.88),(-3.29,1.04,1.025),(-2.87,1.078,1.05),(-2.21,1.056,1.04),
           (-1.32,1.08,1.036),(-.74,1.11,1.0),(-.31,1.19,.921),(.02,1.19,.81),
           (.31,cheek,.57),(.49,cheek*.99,.29),(.64,.73,.11),(.71,.18,.04)]
    def seat(h,a,extra=0):
        k=next((i for i in range(1,len(rings)) if rings[i][0]>=h),len(rings)-1)
        p,w,d=rings[k-1];q,u,v=rings[k]
        g=clamp((h-p)/(q-p))
        skin=.024*sin(3*a+.8*h)+.019*sin(6*a-.74*h)
        lip=clamp(-h-2.65)*(.34*sin(3*a+style)+.19*cos(5*a))
        lip+=clamp(h+.32)*(.17*sin(4*a+style)+.14*sin(3*a))
        return (r*(w+g*(u-w)+skin+extra)*cos(a),r*(d+g*(v-d)+skin+extra)*sin(a),z+r*(h+lip))
    def pitch(t,a):
        h=rings[round(t*(len(rings)-1))][0]
        hue=['31231b','3f2a1e','35271b','472b1a'][style]
        return seat(h,a),shade(hue,1+.21*sin(a*7+t*7)+.13*sin(a*2-t*21))
    tube('Moulded birch pitch',2,len(rings)-1,10 if small else 16,pitch)
    # A thin, wet-formed strip of rawhide with compressed selvages. Hand
    # tension varies as the strip beds into warm mastic. Finish under the turn.
    def strip(begin,end,turns,start,width,slope,color,depth=.033):
        count=round(turns*(10 if small else 14))
        def fibre(t,b):
            a=start+2*pi*t*turns
            h=begin+t*(end-begin)+slope*cos(a)+.11*sin(a+.7)+.058*sin(.68*a)
            taper=.52+.48*min(1,9*t,9*(1-t))
            h+=width*(1+.085*sin(1.7*a))*cos(b)*taper
            lift=depth*(.98+sin(b))+.036*min(1,abs(slope))-.13*max(0,1-26*min(t,1-t))
            light=.78+.17*cos(b)+.17*sin(a*.74)+.185*sin(b)+.092*sin(4*a+.24)
            return seat(h,a,lift),shade(color,light)
        tube('Rawhide passing over pitch',2 if width>.19 else 3,count,6,fibre,True)
        # One raised selvage. Part of each strand sinks back under
        # the wet hide, leaving occasional picked fibres catching light.
        if width>.19:
            rail=[fibre(i/count,.68+.28*sin(.24*i))[0] for i in range(count+1)]
            wire('Exposed sinew edge',rail,r*.024,'bd935f',3,m=4)
    offset=.56+style*1.1
    strip(-2.95,-.63,[3.53,4.1,4.65,3.15][style],offset,[.368,.31,.267,.41][style],-.106,col,.051)
    strip(-1.31,-.27,1.79,offset+1.12,.127,.86,['bc9364','99724d','b79162','a77a57'][style],.051)
    if style!=2:
        strip(-.5,-1.23,1.44,offset-.72,.142,-.705,col,.064)
    if not small:
        strip(-2.82,-2.36,2.14,offset+.9,.084,.133,['765137','876246','a68259','60412e'][style],.066)
        # A narrow finishing strand bites into the wider damp rawhide.
        strip(-2.87,-1.23,1.56,offset+.87,.048,-.31,['c8a576','ceaa78','ad8561','986f47'][style],.082)
        # One loose end emerges between two passes, then is tucked back.
        path=[seat(-2.57+i*.138,4.3+.39*sin(i*.27+style),.13*sin(pi*i/12)) for i in range(13)]
        wire('Tucked rawhide',path,.064*r,col,m=4)

def spear():
    length=[.192,.153,.17,.138][style]
    span=[.033,.032,.022,.034][style]
    radius=[.0087,.0081,.0065,.0094][style]
    socket=1.84-length+[.036,.036,.027,.028][style]
    r=[.0141,.013,.0127,.0156][style]
    wood=['946f4a','936944','bc976c','875537'][style]
    _shaft(False,socket-.49*r,r,wood)
    _stone_head(False,1.84-length,length,span,radius,['343b44','3d3936','938b7e','87583c'][style])
    _tie(socket-.167,6,r*1.016,.00156,'b48d62',1) if style!=2 else None
    _joint(socket,r,['926745','b8966e','674a35','855333'][style],False)
    if style==2:
        # Pale socket of a short replaceable foreshaft.
        loft('Foreshaft',0,[(0,0,socket+h,w*r,w*r,c) for h,w,c in [
            (-.208,.77,'714e31'),(-.194,1,'8d6a48'),(-.182,1.08,'e0c899'),(-.069,1.04,'e5d3b1'),(-.045,.96,'bca57e')
        ]],13)
        _tie(socket-.188,5,1.1*r,.00121,'947658',1)
    if style in (0,1,3):
        # A low-profile, palm-length rawhide splice with a flesh-side seam.
        def palm(t,a):
            z=-.102+t*.201
            b=((a/2/pi+t*3.47)%1)
            w=r*(1.213+.025*sin(3*a-3*t))+.00069*b
            w*=min(1,.86+6*t,.86+6*(1-t))
            return ((w*cos(a),w*sin(a),z),shade('71503a' if style==1 else '74432c' if style==0 else 'a77a57',.66+.43*b+.09*sin(7*a)))
        tube('Grain-side palm leather',2,32,14,palm)
        _tie(-.094,3,r*1.26,.00117,'cab18b',.995)
        _tie(.086,3,r*1.245,.00101,'77583c',.995)

def _feathers(r):
    # Three split quills. The broader, contrasting cock feather faces the
    # clearance side. Stagger each cut so vane gaps trail the barbs.
    start=.031
    span=[.124,.142,.118,.139][style]
    for wing in range(3):
        n=27
        nodes=[];faces=[]
        phase=.10+wing*2*pi/3
        def quill(t):
            return phase+t*.21+.025*sin(4*t+wing)
        for i in range(n+1):
            t=i/n
            base=start+span*t
            h=[(1-t)**.74,1-t**1.95,sin(pi*t)**.48,(1-t)**1.24][style]
            h*=clamp(t*10)*[.014,.011,.013,.016][style]*(1+.035*sin(i*1.83+wing))
            notch=[7+wing,19-wing,23+wing]
            for lane in range(3):
                w=lane/2
                a=quill(t)+.112*w*w+.052*sin(5*t+wing)*w
                d=r*.936+w*h*(.73 if i in notch and lane==2 else 1)
                z=base-w*.013*sin(t*pi)**.48
                c=['decdb1','ad987c','e6d6ba','92775f'][style] if wing else ['7e6653','e2d5b9','876c54','e3ccb1'][style]
                val=.61+.49*w+.14*sin(t*92+.52*w)
                bar=cos(t*[22,34,25,19][style]+.7*w+wing*2+.24*sin(t*27))
                val*=1-clamp(2.4*(bar-.32))*[.6,.68,.44,.74][style]
                if not wing:val*=.95
                nodes.append(((d*cos(a),d*sin(a),z),shade(c,val),(w,t)))
                if i and lane:
                    q=len(nodes)-1;faces.append((q-4,q-3,q,q-1))
        build('Barred split feather',2,nodes,faces,True)
        path=[(r*.982*cos(quill(t)),r*.982*sin(quill(t)),start+t*span) for t in np.linspace(0,1,7)]
        wire('Quill',path,.00058,'d2bd94',m=3)
    _tie(start-.003,3,r*1.035,.00072,'866348',1)
    _tie(start+span-.001,3,r*.99,.00066,'927457',1,.76)

def arrow():
    length=[.054,.049,.067,.059][style]
    width=[.013,.0135,.009,.014][style]
    radius=[.0031,.0032,.0027,.0039][style]
    socket=.89-length+[.009,.012,.014,.013][style]
    r=.0052
    _shaft(True,socket-.49*r,r,['ab7e52','ab7e52','c2a277','97704c'][style])
    _stone_head(True,.89-length,length,width,radius,['474955','59483b','c6b99f','996644'][style])
    _joint(socket,r,['916c51','937856','71503d','73462e'][style],True)
    _feathers(r)
    # Two cheeks pared from one round shaft. A short burnished groove at
    # the bottom seats the bowstring without widening the whole nock.
    for sign in (-1,1):
        rings=[(0,.71,.46,'bd9b72'),(.00069,1,.33,'ccaa80'),(.0022,1.04,.245,'b28c5e'),
               (.0069,1.035,.25,'ab7950'),(.0084,1,.03,'7e5838'),(.010,.94,0,'654930')]
        def cheek(t,a):
            z,outer,inner,c=rings[round(t*(len(rings)-1))]
            f=(1+cos(a))*.5
            x=inner+(outer-inner)*f**1.52
            y=sin(a)*outer*(1.015-.21*cos(a))
            y=max(-.97,min(.97,y))
            return ((sign*x*r,sign*y*r,z),shade(c,.74+.25*f))
        tube('Carved self nock',0,len(rings)-1,10,cheek)
        end=[]
        for i in range(10):
            a=2*pi*i/10
            end.append((cheek(0,a)[0],shade('c5986b',.9),(.45+.28*cos(a),.55+.28*sin(a))))
        build('Polished nock end',0,end,[tuple(reversed(range(10)))],False)
    _tie(.008,3,r*1.04,.0007,'795537',1)
