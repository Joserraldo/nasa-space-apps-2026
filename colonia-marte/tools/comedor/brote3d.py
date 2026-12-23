"""Señalética de cosecha sobre el recorrido animado de C3."""
from pathlib import Path
from math import pi, cos, sin
import sys
import bpy
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view

src = Path(bpy.data.filepath)
assert src.name == 'Jezero-C3-vidrio-v3.blend'
out = src.parents[3] / 'identidad' / sys.argv[-1]
out.mkdir(exist_ok=False)
dest = out / 'Primera-cosecha.blend'
s = bpy.context.scene
s.frame_set(392)
box = s.objects['Caja_Ceramica']
drawer = s.objects['Gaveta de cosecha']

def pigment(name, rgb, shine):
    m = bpy.data.materials['Amanecer | C3 | Marfil'].copy()
    m.name = 'Brote | '+name
    nodes = m.node_tree.nodes
    ramp = next(n.color_ramp for n in nodes if n.type=='VALTORGB')
    for stop,k in zip(ramp.elements,(.79,1.08)):
        stop.color = (*[v*k for v in rgb],1)
    shader = nodes.get('Principled BSDF').inputs
    shader['Emission Color'].default_value = (*rgb,1)
    shader['Emission Strength'].default_value = shine
    return m

ink = pigment('Tinta',(.025,.047,.125),.21)
sun = pigment('Calabaza',(1,.345,.055),.34)
paper = pigment('Nata',(1,.79,.45),.54)
mint = pigment('Menta',(.18,.63,.45),.22)

def place(o,name,mat,p,parent):
    o.name = name
    o.data.materials.append(mat)
    o.location = p
    if parent:
        o.parent = parent
        o.matrix_parent_inverse = parent.matrix_world.inverted()
    return o

def relief(name,p,outline,mat,d,parent=None):
    verts = [(x,y,z) for y in (0,-d) for x,z in outline]
    n = len(outline)
    faces = [tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    o = bpy.data.objects.new(name,mesh)
    s.collection.objects.link(o)
    mod = o.modifiers.new('Esmalte','BEVEL')
    mod.width,mod.segments = min(.002,d*.28),3
    return place(o,name,mat,p,parent)

def plate(p,w,h,mat,d,parent=None):
    r = min(h*.29,.038)
    shape = []
    for j,(a,b) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for k in range(9):
            t = (j+k/8)*pi/2
            shape.append((a*(w/2-r)+r*cos(t),b*(h/2-r)+r*sin(t)))
    return relief('Cartela',p,shape,mat,d,parent)

def bowl(p,w,parent=None):
    x,y,z = p
    arc = [(.47*cos(pi+i*pi/24),-.055+.34*sin(pi+i*pi/24)) for i in range(25)]
    relief('Cuenco',(x,y,z),[(a*w,b*w) for a,b in arc],paper,.001,parent)
    plate((x,y,z-.414*w),.37*w,.067*w,paper,.001,parent)
    for j in (-1,0,1):
        curve = bpy.data.curves.new('Vapor','CURVE')
        curve.dimensions = '3D'
        curve.bevel_depth = .036*w
        path = curve.splines.new('POLY')
        path.points.add(15)
        for i,q in enumerate(path.points):
            t = i/15
            q.co = ((j*.23+.037*sin(t*pi*2))*w,0,(.065+t*(.31 if j else .41))*w,1)
        o = bpy.data.objects.new('Vapor',curve)
        s.collection.objects.link(o)
        place(o,'Vapor',paper,(x,y,z),parent)

font = bpy.data.fonts.load('C:/Windows/Fonts/trebucbd.ttf')
font.pack()
def label(p,text,width,mat,parent=None):
    curve = bpy.data.curves.new(text,'FONT')
    curve.body,curve.font = text,font
    curve.align_x = curve.align_y = 'CENTER'
    curve.extrude = .002
    o = bpy.data.objects.new(text,curve)
    s.collection.objects.link(o)
    place(o,text,mat,p,parent)
    o.rotation_euler.x = pi/2
    bpy.context.view_layer.update()
    o.scale = (width/o.dimensions.x,)*3

for parent,x,y,z,w,h,number in [
    (box,9.48,-2.331,.946,.29,.087,'01'),
    (drawer,9.22,-3.024,.631,.105,.099,None),
    (None,8,-11.986,2.398,.88,.152,'Galley'),
    (None,10.52,-2.406,.575,.37,.093,'Seeds')]:
    plate((x,y,z),w,h,ink,.006,parent)
    bx = x-w/2+h*.53 if number else x
    if number == 'Seeds':
        for side in (-1,1):
            leaf = [(side*(.31*t/16),.29*t/16+k*.093*sin(pi*t/16))
                    for k in (-1,1) for t in (range(16) if k==-1 else range(16,0,-1))]
            relief('Brote',(bx,y-.006,z-.1*h),[(u*h,v*h) for u,v in leaf[::side]],mint,.002)
        plate((bx,y-.006,z-.21*h),.004,.024,mint,.002)
    else:
        plate((bx,y-.006,z),h*.89,h*.89,sun,.002,parent)
        bowl((bx,y-.008,z),h*.69,parent)
    if number:
        label((x+h*.45,y-.0065,z),'Harvest  01' if parent else number,
              min(w-h*1.4,h*2.75),paper,parent)

for o in s.objects:
    if o.name.startswith(('Cuenco','Vapor','Señal')) and 11.96 < -o.matrix_world.translation.y < 11.986:
        o.hide_render = True

views = [
    ('cajon',392,(8.61,-4.64,1.28),(9.54,-2.35,.751),27),
    ('ventana',392,(10.94,-4.18,1.29),(9.26,-2.21,.77),26),
    ('pasaje',1,(8,-14.34,1.56),(8,-9.8,1.39),18)]
s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage = 1600,900,100
s.cycles.samples = 16
s.cycles.use_denoising = True
for name,f,eye,focus,lens in views:
    cam = s.camera.copy()
    cam.data = s.camera.data.copy()
    cam.name = 'Brote '+name
    s.collection.objects.link(cam)
    cam.location = eye
    cam.rotation_euler = (Vector(focus)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens = lens
s.camera = s.objects['Brote cajon']
bpy.ops.wm.save_as_mainfile(filepath=str(dest))
bpy.ops.wm.open_mainfile(filepath=str(dest))
s = bpy.context.scene
assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
for name,f,*_ in views:
    s.camera = s.objects['Brote '+name]
    s.frame_set(f)
    p = world_to_camera_view(s,s.camera,Vector((9.65,-3.063,.67)))
    print('PUNTO',name,round(p.x*1600),round((1-p.y)*900))
    s.render.filepath = str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
