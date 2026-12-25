"""Comprueba el paso cuadro a cuadro y renderiza el corte sin alterar el editable."""
import bpy
from pathlib import Path
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from collections import Counter
import sys

s = bpy.context.scene
out = Path(bpy.data.filepath).parent
group = bpy.data.collections['C03 | Mecanismo']
leaves = [o for o in group.objects if o.name.startswith('Hoja C03')]
movers = [o for leaf in leaves for o in leaf.children_recursive]
cart = [o for o in s.objects['Traslado'].children_recursive if o.type=='MESH' and not o.hide_render]
mode = sys.argv[-1]
if mode=='rodadura':
    wheels = [o for o in cart if o.name.startswith('Neumático')]
    assert len(wheels)==4
    for o in cart:
        o.hide_set(True)
    g = bpy.context.evaluated_depsgraph_get()
    gaps = []
    for f in range(-45,105):
        s.frame_set(f)
        for o in wheels:
            p = o.matrix_world.translation
            hits = [s.ray_cast(g,(p.x,p.y+dy,.01),(0,0,-1)) for dy in (-.004,0,.004)]
            floor = max(h[1].z for h in hits if h[0])
            gaps.append(min((o.matrix_world@v.co).z for v in o.data.vertices)-floor)
    print('RUEDAS',len(gaps),min(gaps),max(gaps))
    sys.exit(0)
if mode=='paso':
    # Envolvente conservadora: incluye salientes del arco, rueda y asa.
    def bounds(o):
        pts = [o.matrix_world@Vector(c) for c in o.bound_box]
        return [(min(p[i] for p in pts),max(p[i] for p in pts)) for i in range(3)]
    margin = []
    for f in range(-45,105):
        s.frame_set(f)
        b = [bounds(o) for o in cart]
        left,right = min(p[0][0] for p in b),max(p[0][1] for p in b)
        lo,hi = min(p[1][0] for p in b),max(p[1][1] for p in b)
        top = max(p[2][1] for p in b)
        if lo < -11.70 and hi > -12.22:
            assert top < 1.608
            gap = min(left-(8-.826),8+.826-right)
            if lo < -11.83 and hi > -12.09:
                gap = min(gap,min(abs(o.location.x-8) for o in leaves)-max(8-left,right-8))
            margin.append((f,gap))
    print('PASO',margin[0],margin[-1],min(d for f,d in margin))
    assert min(d for f,d in margin) > .35
    sys.exit(0)
if mode=='prueba':
    g = bpy.context.evaluated_depsgraph_get()
    def tree(o):
        ev = o.evaluated_get(g)
        m = ev.to_mesh()
        t = BVHTree.FromPolygons([o.matrix_world@v.co for v in m.vertices],[p.vertices[:] for p in m.polygons])
        ev.to_mesh_clear()
        return t
    fixed_groups = [group]
    if 'C03 | Semilla' in bpy.data.collections:
        fixed_groups.append(bpy.data.collections['C03 | Semilla'])
    if 'C03 | Alba' in bpy.data.collections:
        fixed_groups.append(bpy.data.collections['C03 | Alba'])
    parts = [o for collection in fixed_groups for o in collection.objects
             if not o.hide_render and o not in movers and o.type in ('MESH','CURVE','FONT')]
    fixed = {o:tree(o) for o in parts if not o.animation_data}
    contacts = Counter()
    margins = []
    for f in range(-45,105):
        s.frame_set(f)
        for part in parts:
            if part.animation_data:
                fixed[part] = tree(part)
        if 'permiso_inicial' in s:
            opening = abs(leaves[0].location.x-leaves[1].location.x)
            if s['permiso_inicial']=='HOLD':
                assert opening==0 and s.objects['Traslado'].location.y < -12.6
            if opening>.0001:
                assert s.objects['Pestillo'].location.y < -12.036
                assert s.objects['Junta perimetral C03'].scale.y<.5
                assert s.objects['Zapata de umbral'].scale.z<.2
            if f in (-45,104):
                junta = s.objects['Junta perimetral C03']
                cara = min((junta.matrix_world@v.co).y for v in junta.data.vertices)
                for o in movers:
                    if o.name.startswith(('Larguero','Zapata de umbral','Panel nido')) and (o.location.z>1 or o.name.startswith('Zapata')):
                        assert abs(cara-max((o.matrix_world@v.co).y for v in o.data.vertices))<.00001
        pts = [o.matrix_world@Vector(c) for o in cart for c in o.bound_box]
        if min(p.y for p in pts)<-11.83 and max(p.y for p in pts)>-12.09:
            margins.append(min(abs(o.location.x-8) for o in leaves)-max(abs(p.x-8) for p in pts))
        for o in movers:
            t = tree(o)
            for b,other in fixed.items():
                if t.overlap(other):
                    contacts[o.name.split('.')[0],b.name.split('.')[0]]+=1
        if f in (-45,10,104):
            print('APERTURA',f,abs(leaves[0].location.x-leaves[1].location.x))
    print('MARGEN',len(margins),min(margins,default=None),'CONTACTOS',dict(contacts))
    assert not margins if s.get('permiso_inicial')=='HOLD' else min(margins)>.35
    assert all(i.packed_file for i in bpy.data.images if i.type=='IMAGE')
    sys.exit(0)

if mode=='interior':
    s.camera = s.objects['Brote pasaje']
    s.frame_set(2 if 'permiso_inicial' in s else 1)
    s.render.filepath = str(out/'interior.png')
    bpy.ops.render.render(write_still=True)
else:
    s.camera = s.objects['Corte frontal']
    for o in s.objects:
        if o.hide_render:
            continue
        if o.name in group.objects:
            o.hide_render = bool(o.get('retirar_en_corte'))
        elif o not in cart and not o.name.startswith(('Losa antideslizante','Perfil de borde','Rejilla','Canal de retorno','Guía de piso')):
            o.hide_render = True
    # Prolongaciones de la pista en el corte; las losas del centro son las originales.
    for y,d,z in [(-14.79,1.22,0),(-10.98,2,0),(-9.24,1.48,-.00265)]:
        bpy.ops.mesh.primitive_cube_add(size=1,location=(8,y,z-.027))
        o = bpy.context.object
        o.dimensions = (1.38,d,.054)
        o.data.materials.append(s.objects['Losa antideslizante'].active_material)
    world = bpy.data.worlds.new('Taller')
    if not world.node_tree:
        world.use_nodes = True
    world.node_tree.nodes['Background'].inputs[0].default_value = (.033,.052,.115,1)
    s.world = world
    for p,col,power in [((5,-15,5),(1,.74,.52),390),((11,-14,3),(.56,.71,1),240),((8,-10,4),(1,.58,.26),210)]:
        lamp = bpy.data.lights.new('Banco','AREA')
        lamp.energy,lamp.color,lamp.size = power,col,3
        obj = bpy.data.objects.new('Banco',lamp)
        s.collection.objects.link(obj)
        obj.location = p
        obj.rotation_euler = (Vector((8,-12,1))-obj.location).to_track_quat('-Z','Y').to_euler()
    s.cycles.samples = 8
    s.render.resolution_x,s.render.resolution_y = 1200,756
    if mode=='video':
        s.cycles.samples = 3
        s.render.resolution_x,s.render.resolution_y = 864,544
        (out/'frames').mkdir(exist_ok=True)
    for i,f in enumerate(range(-45,105,2) if mode=='video' else [-40,20]):
        s.frame_set(f)
        name = f'frames/{i:03d}' if mode=='video' else ('cerrado' if f<0 else 'abierto')
        s.render.filepath = str(out/(name+'.png'))
        bpy.ops.render.render(write_still=True)
