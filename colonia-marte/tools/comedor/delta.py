"""Paisaje de Alba: del bus solar al borde del delta, en metros."""
from math import sin,cos,pi,exp,hypot
from pathlib import Path
from random import Random
import bpy,sys
from mathutils import Vector,noise
from mathutils.bvhtree import BVHTree

src=Path(bpy.data.filepath)
assert src.parent.name=='alba-v5b'
out=src.parents[1]/sys.argv[-1]
out.mkdir(exist_ok=False)
s=bpy.context.scene
s.frame_set(10)
def count():
    dg=bpy.context.evaluated_depsgraph_get()
    return sum(len(o.evaluated_get(dg).data.loop_triangles) for o in s.objects if not o.hide_render and o.type=='MESH')
before=count()
group=bpy.data.collections.new('Delta | Enlace este')
s.collection.children.link(group)
clay=bpy.data.materials['Horizonte | Arcilla estratificada']
def mesh(name,pts,faces,material,colors=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata(pts,[],faces)
    me.update()
    me.materials.append(material)
    if colors:
        attr=me.color_attributes.new(name='Sedimento',type='FLOAT_COLOR',domain='POINT')
        for c,rgb in zip(attr.data,colors): c.color=(*rgb,1)
    ob=bpy.data.objects.new(name,me)
    group.objects.link(ob)
    return ob

def smooth(v):
    t=max(0,min(1,v))
    return t*t*(3-2*t)

def relief(u,y,a):
    n=noise.noise((u*.36,y*.37,a*.55))
    d=y+13.2+.2*(u-13)
    lip=17+.76*sin(y*1.29)+1.18*sin(y*.52)+.8*n
    breach=1-.93*exp(-((d-1.7)/2.45)**2)
    shelf=(.52*smooth((u-lip+6)/4.8)+.48*smooth((u-lip+.55)/.96))
    shelf*=smooth((24-u)/5)*breach*(3.86+.36*sin(y)+.42*n)
    valley=exp(-((y+8.1)/3.7)**2)
    far=(4.9-2.55*valley)*exp(-((u-29-.35*d)/4.4)**2)*(.87+.18*sin(y*.57)+.08*cos(y*1.7)+.11*n)
    return -.69+.093*sin(u*2.4+y)+.25*n+shelf+far+.52*smooth((u-11)/8)

# Mantener todos los vértices del patio. Concentrar las muestras lejanas en el escarpe.
for a,name in [(-1,'Ladera'),(1,'Ladera.001')]:
    old=s.objects[name]
    assert len(old.data.vertices)==71*81
    pts,colors,faces=[],[],[]
    rows=list(range(81))
    cols=list(range(12))+list(range(12,26,2))+list(range(26,41))+list(range(41,70,2))+[70]
    for i,k in enumerate(cols):
        for j in rows:
            x,y,z=old.data.vertices[k*81+j].co
            u=abs(x-8)
            if k>10:
                z=relief(u,y,a)
                if a==1:
                    z+=(-.53-z)*smooth((1.35-hypot(x-16.5,y+11.68))/.65)
            pts.append((x,y,z))
            t=smooth((u-10)/18)
            light=.89+.085*sin(z*8+.54*y)+.047*sin(x*1.8+y)
            slope=relief(u+.26,y,a)-relief(u-.26,y,a)
            rim=smooth((slope-.08)/.42)
            colors.append(((.68-.27*t-.29*rim*(1-.79*t))*light,
                           (.186-.036*t-.086*rim*(1-.8*t))*light,
                           (.063+.149*t+.048*rim)*light))
            if i and j:
                q=len(pts)-1
                faces.append((q-82,q-81,q,q-1)[::a])
    old.hide_render=old.hide_viewport=True
    obj=mesh('Estratos del delta',pts,faces,clay,colors)
    assert obj.data.polygons[0].normal.z>0
    for p in obj.data.polygons: p.use_smooth=True

bpy.context.view_layer.update()
dg=bpy.context.evaluated_depsgraph_get()
east=BVHTree.FromObject(obj,dg)
def ground(x,y):
    point=east.ray_cast((x,y,12),(0,0,-1))[0]
    assert point is not None,(x,y)
    return point.z

# Bancos de arenisca con diaclasas y capas de distinto espesor.
rng=Random(385)
def mesa(x,y,rx,ry,h,lean,phase,n):
    z=ground(x,y)
    pts,faces,colors=[],[],[]
    angles=[2*pi*(j+rng.uniform(-.16,.16))/n for j in range(n)]
    radii=[rng.uniform(.82,1.1) for j in range(n)]
    rings=[(-.88,1.24,.58),(.17,1,.91),(.52,.72,.76),(.58,.76,1.13),(.83,.66,.89),(1,.51,1.25)]
    if n<8: rings=[rings[i] for i in (0,1,4,5)]
    for k,(v,r,b) in enumerate(rings):
        for j,t in enumerate(angles):
            f=r*radii[j]*(1+.035*sin(k*11+j))
            pts.append((x+rx*f*cos(t)+lean*v,y+ry*f*sin(t),z+h*(v+.067*sin(t+phase)+.026*sin(3*t))))
            l=b*(.7+.27*cos(t+1.95)+.07*sin(5*t))
            colors.append((.74*l,.211*l,.106+.025*l))
            if k:
                i=(k-1)*n+j
                m=(k-1)*n+(j+1)%n
                faces.append((i,m,m+n,i+n))
    faces.extend([tuple(reversed(range(n))),tuple(range(len(pts)-n,len(pts)))])
    mesh('Testigo de erosión',pts,faces,clay,colors)

for i,p in enumerate([(19.35,-13.66,1.28,1.08,3.15,.27),(19.78,-15.88,1.02,.59,1.86,-.1),
                      (21.4,-9.42,1.18,.71,1.79,.15),(17.86,-13.02,.74,.63,1.38,.11),
                      (16.51,-14.53,.68,.92,.96,.2),(17.14,-10.6,.51,.44,.71,-.04)]):
    mesa(*p,i,11)
for i in range(25):
    x,y=rng.uniform(15.65,18.9),rng.uniform(-15.9,-12.48)
    r=rng.uniform(.08,.32)
    if any(hypot(x-u,y-v)<t+r for u,v,t in [(19.35,-14.1,1.5),(17.86,-13.02,.74),(16.51,-14.53,.92)]):
        continue
    mesa(x,y,r,r*rng.uniform(.44,1.28),r*rng.uniform(.63,1.36),.08,i,6)

ink,ivory,orange,steel,light=[bpy.data.materials[k] for k in
    ('Alba | Grafito','Alba | Carcasa','Brote | Calabaza','Cerámica de titanio','Alba | Rebote')]
def rod(name,p,q,r,m,n=8,top=None):
    axis=(Vector(q)-Vector(p)).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    pts=[Vector(c)+radius*(cos(j*2*pi/n)*u+sin(j*2*pi/n)*v)
         for c,radius in [(p,r),(q,r if top is None else top)] for j in range(n)]
    faces=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
    return mesh(name,pts,faces+[tuple(reversed(range(n))),tuple(range(n,2*n))],m)

# Baliza y reflector sobre tres zapatas. La acometida parte del lateral del bus.
x,y=16.5,-11.68
feet=[]
for i in range(3):
    t=i*2*pi/3
    a,b=x+.49*cos(t),y+.49*sin(t)
    z=ground(a,b)
    feet.append((a,b,z))
    rod('Zapata',(a,b,z-.18),(a,b,z+.14),.18,steel)
    rod('Riostra',(a,b,z+.14),(x,y,.71),.053,ivory)
rod('Registro de potencia',(x,y,-.67),(x,y,.1),.238,ink)
for lo,hi,r,m in [(.1,.72,.126,ivory),(.72,.86,.144,orange),(.86,1.86,.089,steel),
                  (1.86,1.97,.114,orange),(1.97,2.26,.122,ivory)]:
    rod('Fuste',(x,y,lo),(x,y,hi),r,m)
rod('Canalización enterrada',(13.485,y,-.33),(13.75,y,-.33),.048,ink)
depth=min(ground(13.75+i*.055,y) for i in range(51))-.26
rod('Bajante',(13.75,y,-.33),(13.75,y,depth),.048,ink)
rod('Línea de enlace',(13.75,y,depth),(x,y,depth),.048,ink)
rod('Entrada sellada',(x,y,depth),(x,y,-.67),.048,ink)
axis=Vector((-.39,-.71,.65)).normalized()
c=Vector((x,y,2.26))
rod('Rótula',c-axis*.1,c+axis*.08,.145,ink)
u=axis.orthogonal().normalized()
v=axis.cross(u)
def rim(i,r):
    t=2*pi*i/16
    return c+axis*(.08+.29*r*r)+r*(cos(t)*u+sin(t)*v)
pts=[rim(i,r) for r in (.095,.36,.63) for i in range(16)]
faces=[(i,i-j+(j+1)%16,i-j+(j+1)%16+16,i+16) for i in range(32) for j in [i%16]]
mesh('Reflector',pts,faces,ivory)
for i in range(16):
    rod('Borde de antena',rim(i,.63),rim(i+1,.63),.017,orange,5)
for i in (1,6,12):
    rod('Araña',rim(i,.63),c+axis*.52,.017,ink,5)
rod('Receptor',c+axis*.48,c+axis*.62,.068,orange)
rod('Testigo',c+axis*.62,c+axis*.65,.06,light)

dest=out/'Alba.blend'
s.camera=s.objects['Mirador']
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s=bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
assert count()<=before
print('TRIS',before,count(),'APOYOS',feet)
for key,cam,f in [('lateral','Mirador',10),('entrada','Umbral',10),('frente','Niño',-45)]:
    s.frame_set(f)
    s.camera=s.objects[cam]
    s.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
