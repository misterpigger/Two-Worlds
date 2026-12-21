"""Blender -b -t 2 -P art/strand_seed.py. Star-shaped aggregate seed follicles.
Reference for fruit topology: plants.ces.ncsu.edu/plants/illicium-floridanum/
Exaggerated size for the existing game's harvest radius. Positions in metres.
"""
import bpy,bmesh,json,random
from math import sin,cos,tau,pi
from pathlib import Path
from mathutils import Vector as V
R=random.Random(236)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
xyz=[];faces=[];rgb=[]
def surface(m,n,fn):
    first=len(xyz)
    for i in range(m):
        for j in range(n):
            pos,c=fn(i/(m-1),j)
            xyz.append(tuple(pos));rgb.append(tuple(c))
            if i:
                a=first+(i-1)*n+j;b=first+(i-1)*n+(j+1)%n
                faces.append((a,b,b+n,a+n))
def tube(a,b,r):
    ax=(b-a).normalized()
    u=ax.cross(V((0,1,0))).normalized()
    v=ax.cross(u)
    def f(t,j):
        phase=j*tau/8
        s=(1-.51*t)*r
        return a.lerp(b,t)+(u*cos(phase)+v*sin(phase))*s,V((.21,.102,.016))*(.55+t*.33+.14*cos(phase))
    surface(2,8,f)
low=V((.018,.006,.003));branch=V((-.014,-.011,.092))
tube(low,branch,.015)
for count,center,normal,radius in [(9,V((-.022,.003,.195)),V((-.09,-.36,1)),.146),
                                  (7,V((.081,-.058,.114)),V((.73,-.84,.49)),.098)]:
    N=normal.normalized()
    U=N.cross(V((.3,.8,.2))).normalized()
    W=N.cross(U)
    tube(branch,center,.01)
    for k in range(count):
        theta=(k+.105*R.random())*tau/count
        X=U*cos(theta)+W*sin(theta);Y=N.cross(X)
        length=radius*R.uniform(.84,1.05);tip=R.uniform(.12,.45)
        def origin(t):
            return center+X*length*(.028+.972*t)+N*length*(tip*t*t+.029*sin(7*t+theta))
        # Asymmetric woody lips around a recessed, darker interior.
        cross=[(0,-1,.37),(.84,-.74,.65),(1,.12,.87),(.89,.82,1.26),(.64,.9,1.76),(.52,.38,.38),(0,-.58,.13),(-.49,.47,.42),(-.63,.88,1.54),(-.8,.74,1.1),(-1,.16,.95),(-.87,-.71,.56)]
        base=V((.256,.055,.046)).lerp(V((.496,.201,.039)),.67*R.random())
        def side(t,j):
            y,h,c=cross[j]
            a=.036+sin(pi*t)**.62
            w=min(t*.303,.194*a)
            pos=origin(t)+length*(Y*(y*w*(1+.051*sin(t*34+theta)))+N*(h*a*.221+.032*y*sin(7*t+theta)))
            tone=base*c*R.uniform(.79,1.2)*(.54+.72*t)
            if j in (4,8):tone=tone.lerp(V((.96,.6,.207)),.46)
            return pos,tone
        surface(7,len(cross),side)
        if k%4!=3:
            def grain(t,j):
                a=t*pi;g=j*tau/6
                pos=origin(.558-.181*cos(a))+N*length*.089+length*sin(a)*(Y*.073*sin(g)+N*.119*cos(g))
                return pos,V((.096,.024,.006))*(.7+cos(g)*.46+.76*t)+V((.193,.114,.046))*(cos(g)*sin(a))**12
            surface(5,6,grain)
mesh=bpy.data.meshes.new('Open woody follicles')
mesh.from_pydata(xyz,[],faces)
mesh.validate();mesh.update()
bm=bmesh.new();bm.from_mesh(mesh)
bmesh.ops.triangulate(bm,faces=list(bm.faces))
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh);bm.free()
color=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
packed=[]
for v,c in zip(mesh.vertices,rgb):
    color.data[v.index].color=(*c,1)
    packed.extend([round(t*10000) for t in (v.co.x,v.co.z,-v.co.y)])
    packed.extend([min(255,round(t*255)) for t in c])
for p in mesh.polygons:p.use_smooth=True
item=bpy.data.objects.new('Star pod',mesh);bpy.context.scene.collection.objects.link(item)
root=Path(__file__).absolute().parent.parent
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'strand_seed.blend'),compress=True)

(root/'dist'/'grove'/'star.json').write_text(json.dumps([packed,[i for p in mesh.polygons for i in p.vertices]],separators=(',',':')))
