"""Extiende el pasaje v4b hasta la posición de descarga de la cosecha."""
from math import atan2, hypot
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree

base = Path(bpy.data.filepath)
assert base.name == 'Jezero-pasaje-C3-v4b.blend'
dest = base.with_name('Jezero-pasaje-C3-v5c.blend')
assert not dest.exists()
scene = bpy.context.scene
cart = bpy.data.objects['Traslado']
group = cart.users_collection[0]
deck = bpy.data.objects['Piso_Cubierta']
deck.data = deck.data.copy()
bm = bmesh.new()
bm.from_mesh(deck.data)
pending = set(bm.verts)
tiles = 0
while pending:
    island = {pending.pop()}
    stack = list(island)
    while stack:
        v = stack.pop()
        for edge in v.link_edges:
            other = edge.other_vert(v)
            if other in pending:
                pending.remove(other)
                island.add(other)
                stack.append(other)
    center = sum((v.co for v in island), Vector()) / len(island)
    i,j = int(center.x/1.6),int(-center.y/1.25)
    if not (4 <= i <= 6 and 2 <= j <= 7):
        continue
    tiles += 1
    for v in island:
        # Retener UV y biseles inferiores, junta nominal de 7 mm.
        if v.co.z > -.006:
            v.co.z = -.00265
            for axis,mid,half in ((0,1.6*i+.8,.8),(1,-1.25*j-.625,.625)):
                delta = v.co[axis]-mid
                if abs(delta)>half-.02:
                    v.co[axis] = mid+(half-.0035)*(1 if delta>0 else -1)
assert tiles == 18, tiles
bm.to_mesh(deck.data)
bm.free()

# Las cuatro horquillas pivotan juntas. El bastidor mantiene el frente paralelo
# al mostrador durante la aproximación oblicua.
scene.frame_set(1)
casters = []
for wheel in [o for o in cart.children if o.name.startswith('Neumático')]:
    pivot = bpy.data.objects.new('Dirección',None)
    group.objects.link(pivot)
    pivot.parent = cart
    pivot.location = wheel.location
    pivot.empty_display_size = .035
    for part in list(cart.children):
        if part.name.startswith(('Neumático','Llanta','Horquilla','Eje')) and (
                part.location-pivot.location).length < .06:
            part.location -= pivot.location
            part.parent = pivot
    assert len(pivot.children)==6
    casters.append((pivot,wheel))
assert len(casters)==4
scene.frame_end = 256
distance = 3.8
previous = (8,-8.99)
advance = 8.99-2.88  # Marco a 2,505 m, envolvente de 0,30 m y 75 mm libres.
for frame in range(97,257):
    t = (frame-96)/160
    u = t*t*(3-2*t)
    x = 8+1.48*u**3*(10-15*u+6*u*u)
    y = -8.99+advance*u
    distance += hypot(x-previous[0],y-previous[1])
    previous = x,y
    cart.location = (x,y,.068-.00265)
    cart.rotation_euler.x = 0
    cart.keyframe_insert(data_path='location',frame=frame)
    cart.keyframe_insert(data_path='rotation_euler',frame=frame)
    for pivot,wheel in casters:
        pivot.rotation_euler.z = -atan2(1.48*30*u*u*(1-u)**2,advance)
        pivot.keyframe_insert(data_path='rotation_euler',frame=frame)
        wheel.rotation_euler.x = -distance/.068
        wheel.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.frame_set(1)
scene.render.filepath = str(dest.with_suffix('.png'))
bpy.ops.wm.save_as_mainfile(filepath=str(dest),compress=True)
bpy.ops.wm.open_mainfile(filepath=str(dest))
scene = bpy.context.scene
cart = bpy.data.objects['Traslado']
wheels = [o for o in cart.children_recursive if o.name.startswith('Neumático')]
assert len(wheels)==4 and all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
deps = bpy.context.evaluated_depsgraph_get()
floors = [o for o in scene.objects if o.name.startswith(
    ('Losa antideslizante','Vestíbulo_Titanio','Vestíbulo_Aluminio','Paso Jezero_Titanio','Piso_Cubierta'))]
# Envolvente conservadora sobre el suelo; dejar fuera carro y caja.
verts,faces = [],[]
for obj in scene.objects:
    if obj.type!='MESH' or obj.hide_render or obj in cart.children_recursive:
        continue
    ev = obj.evaluated_get(deps)
    offset = len(verts)
    verts.extend(ev.matrix_world@v.co for v in ev.data.vertices)
    faces.extend(tuple(offset+k for k in f.vertices) for f in ev.data.polygons)
room = BVHTree.FromPolygons(verts,faces)
extent = Vector((.405,.30,1.30))
box = [(a,b,c) for a in (-extent.x,extent.x) for b in (-extent.y,extent.y) for c in (.025,extent.z)]
sides = [(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]
worst = 0
for frame in range(1,257):
    scene.frame_set(frame)
    deps = bpy.context.evaluated_depsgraph_get()
    center = cart.matrix_world.translation
    volume = BVHTree.FromPolygons([(center.x+x,center.y+y,z) for x,y,z in box],sides)
    assert not volume.overlap(room),frame
    for wheel in wheels:
        p = wheel.matrix_world.translation
        support = []
        for floor in floors:
            m = floor.matrix_world
            inv = m.inverted()
            # Los 52 mm de banda apoyan a ambos lados de juntas longitudinales.
            basis = wheel.parent.matrix_world.to_3x3()
            for dx,mm in ((a,b) for a in (-20,0,20) for b in range(-12,13,2)):
                origin = p+basis@Vector((dx/1000,mm/1000,0))
                hit,q,_,_ = floor.ray_cast(inv@origin,inv.to_3x3()@Vector((0,0,-1)),depsgraph=deps)
                if hit:
                    support.append((m@q).z+(.068**2-(mm/1000)**2)**.5)
        error = abs(p.z-max(support))
        assert error<.001,(frame,p,error)
        worst = max(worst,error)
print('ENTREGA',center,'apoyos',256*4,'error mm',worst*1000,'recorrido',distance)
cam = scene.camera
cam.location = (8.12,-4.14,1.52)
cam.rotation_euler = (Vector((9.53,-2.48,.94))-cam.location).to_track_quat('-Z','Y').to_euler()
cam.data.lens = 30
bpy.ops.render.render(write_still=True)
