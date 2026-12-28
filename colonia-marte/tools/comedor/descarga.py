"""C3: descarga de la misma caja en el módulo bajo el huerto."""
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

base = Path(bpy.data.filepath)
assert base.name == 'Jezero-pasaje-C3-v5c.blend'
dest = base.with_name('Jezero-pasaje-C3-v6.blend')
assert not dest.exists()
scene = bpy.context.scene
scene.frame_set(256)
cart = bpy.data.objects['Traslado']
group = cart.users_collection[0]
parts = [o for o in cart.children if o.name.startswith('Caja_')]
assert len(parts)==7

# Retirar solo las islas del antiguo panel de control bajo la encimera.
for obj in list(scene.objects):
    if not obj.name.startswith(('Marco_', 'Hidroponia_Goma','Hidroponia_Titanio')):
        continue
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    pending = set(bm.verts)
    removed = []
    while pending:
        stack = [pending.pop()]
        island = set(stack)
        while stack:
            v = stack.pop()
            for e in v.link_edges:
                w = e.other_vert(v)
                if w in pending:
                    stack.append(w)
                    pending.remove(w)
                    island.add(w)
        points = [obj.matrix_world@v.co for v in island]
        if max(p.z for p in points)<.805 and min(p.y for p in points)<-1.7:
            if obj.name.startswith('Marco_') or min(p.x for p in points)<10:
                removed.extend(island)
    if len(removed)==len(bm.verts):
        bpy.data.objects.remove(obj,do_unlink=True)
    elif removed:
        bmesh.ops.delete(bm,geom=removed,context='VERTS')
        obj.data = obj.data.copy()
        bm.to_mesh(obj.data)
    bm.free()

def empty(name):
    obj = bpy.data.objects.new(name,None)
    group.objects.link(obj)
    obj.empty_display_size = .05
    return obj


drawer = empty('Gaveta de cosecha')
def panel(name,mat,x,y,z,w,d,h,parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co = (v.co.x*w,v.co.y*d,v.co.z*h)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(bpy.data.materials['C3 | '+mat])
    obj = bpy.data.objects.new(name,mesh)
    group.objects.link(obj)
    obj.parent = parent
    obj.location = (9.48+x,-y,z)
    mod = obj.modifiers.new('Canto','BEVEL')
    mod.width = min(.009,.22*min(w,d,h))
    mod.segments = 2
    return obj


panel('Cuerpo posterior','Grafito',.54,1.19,.4,2.528,.89,.8)
panel('Armario derecho','Grafito',1.175,1.993,.4,1.258,.715,.8)
panel('Zócalo de recepción','Grafito',-.089,1.993,.16,1.27,.715,.32)
panel('Travesaño','Grafito',-.089,1.993,.753,1.27,.715,.094)
panel('Pilar izquierdo','Grafito',-.585,1.993,.513,.278,.715,.386)
panel('Pilar derecho','Grafito',.496,1.993,.513,.10,.715,.386)
panel('Faldón','Piso',-.068,2.377,.209,1.16,.054,.20)
for i in range(4):
    panel('Retorno frío','Grafito',-.068,2.409,.159+i*.025,.825,.01,.012)
panel('Bandeja extraíble','Aluminio',0,2.09,.398,.79,.546,.024,drawer)
panel('Respaldo','Salvia',0,1.827,.475,.79,.02,.13,drawer)
for s in (-1,1):
    panel('Guía fija','Aluminio',s*.438,2.005,.403,.016,.682,.054)
    rail = panel('Extensión','Piso',s*.422,2.03,.403,.016,.632,.04,drawer)
    rail['extension'] = True
    panel('Patín','Aluminio',s*.406,2.09,.403,.016,.53,.028,drawer)
    panel('Lateral','Salvia',s*.387,2.09,.475,.016,.50,.13,drawer)
    panel('Jamba','Piso',s*.375,2.381,.507,.106,.036,.36,drawer)
panel('Frente inferior','Piso',0,2.381,.382,.644,.036,.11,drawer)
panel('Frente superior','Piso',0,2.381,.631,.644,.036,.112,drawer)
panel('Tirador','Aluminio',0,2.434,.635,.41,.026,.029,drawer)
for s in (-1,1):
    panel('Anclaje de asa','Aluminio',s*.186,2.410,.635,.03,.022,.03,drawer)
glass = panel('Ventana de reservas','Visor',0,2.38,.506,.644,.006,.138,drawer)
panel('Indicador de frío','Guía',.362,2.401,.641,.064,.004,.011,drawer)

# Cambiar el soporte sin discontinuidad: conservar transformaciones del carro
# hasta la llegada, luego compensar su retroceso en el espacio local de la caja.
start = cart.location.copy()
bottom = min((o.matrix_world@v.co).z for o in parts for v in o.data.vertices)
local = {o:o.location.copy() for o in parts}
wheels = [o for o in cart.children_recursive if o.name.startswith('Neumático')]
initial = {w:w.rotation_euler.x for w in wheels}
def ease(frame,a,b):
    t = max(0,min(1,(frame-a)/(b-a)))
    return t*t*(3-2*t)


scene.frame_end = 480
for f in range(256,481):
    back = 1.63*ease(f,320,362)
    slide = .625*(ease(f,364,391)-ease(f,450,479))
    cart.location = start-Vector((0,back,0))
    cart.keyframe_insert(data_path='location',frame=f)
    for w in wheels:
        w.rotation_euler.x = initial[w]+back/.068
        w.keyframe_insert(data_path='rotation_euler',frame=f)
    drawer.location.y = -slide
    drawer.keyframe_insert(data_path='location',frame=f)
    for rail in drawer.children:
        if rail.get('extension'):
            rail.location.y = -2.03+slide*.5
            rail.keyframe_insert(data_path='location',frame=f)
    z = (bottom+(1.028-bottom)*ease(f,256,272)
         - (1.028-.8802)*ease(f,300,318)
         + .124*ease(f,392,403)-.5942*ease(f,422,447))
    y = (.76*ease(f,272,300)-.595*ease(f,403,422)
         +.625*ease(f,450,479))
    for obj in parts:
        obj.location = local[obj]+Vector((0,y+back,z-bottom))
        obj.keyframe_insert(data_path='location',frame=f)

scene.frame_set(1)
scene.render.filepath = str(dest.with_suffix('.png'))
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest))
scene = bpy.context.scene
cart = bpy.data.objects['Traslado']
drawer = bpy.data.objects['Gaveta de cosecha']
parts = [o for o in scene.objects if o.name.startswith('Caja_')]
assert len(parts)==7 and all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
scene.frame_set(256)
deps = bpy.context.evaluated_depsgraph_get()


def tree(objects):
    vertices,faces = [],[]
    for obj in objects:
        ev = obj.evaluated_get(deps)
        n = len(vertices)
        vertices.extend(ev.matrix_world@v.co for v in ev.data.vertices)
        faces.extend(tuple(n+j for j in p.vertices) for p in ev.data.polygons)
    return BVHTree.FromPolygons(vertices,faces)


chassis = [o for o in cart.children_recursive if o.type=='MESH' and o not in parts]
fixed = tree([o for o in scene.objects if o.type=='MESH' and not o.hide_render
              and o not in chassis+parts+list(drawer.children)])
for f in range(256,481):
    scene.frame_set(f)
    deps = bpy.context.evaluated_depsgraph_get()
    crate = tree(parts)
    tray = tree(drawer.children)
    if f==256 or 320<=f<=362:
        body = tree(chassis)
    assert not crate.overlap(fixed),('encimera',f)
    if f>256:
        assert not crate.overlap(body),('carro',f)
    assert not tray.overlap(body),('retiro',f)
    if f<447:
        assert not crate.overlap(tray),('bajada',f)
    if f in (256,318,362,447,480):
        low = min((o.matrix_world@v.co).z for o in parts for v in o.data.vertices)
        print('APOYO',f,low,parts[0].matrix_world.translation)
        assert abs(low-(bottom if f==256 else .8802 if f<=362 else .41))<.0001
print('DESCARGA: 225 cuadros, una caja')
cam = scene.camera
cam.data.lens = 34
for f,label in [(340,'encimera'),(448,'abierta'),(480,'guardada')]:
    scene.frame_set(f)
    cam.location = (8.51,-3.96,1.36 if f!=480 else .82)
    cam.rotation_euler = (Vector((9.52,-2.43,.78 if f==340 else .54))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = str(dest.with_name(f'{dest.stem}-{label}.png'))
    bpy.ops.render.render(write_still=True)
