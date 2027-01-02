"""Shared hands for the things of Jezero: small modelling helpers, materials with wear and dust, and the bake to one picture per thing."""
import bpy, bmesh, sys
from math import acos, asin, sin, cos, pi, sqrt, atan2, radians, tan, hypot
from mathutils import Vector, Matrix, noise
from random import Random
V = Vector
def nuevo():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; p = bpy.context.preferences.addons['cycles'].preferences
    for k in ('OPTIX', 'CUDA'):
        try: p.compute_device_type = k; break
        except TypeError: pass
    p.get_devices()
    for d in p.devices: d.use = True
    s.cycles.device = 'GPU'; return s
MATS, PARTE = {}, ['cuerpo']; AIRE, BAJO, HUECO = .30, 1.5, .75        # reach of the corner shade, how high the red dust climbs, how much of it stays in corners
def lin(h): return tuple((lambda c: c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4)(int(h[i:i+2], 16)/255) for i in (1, 3, 5))
def mat(nombre, color, otro=None, gasto='#cfc8be', polvo=1., trama=None, escala=6., relieve=.15, brilla=False):
    """Colour with stains, bare metal on the edges, dirt in the corners and red dust on what looks up or lies low. All of it goes to the picture."""
    m = bpy.data.materials.new(nombre); m.use_nodes = True; t = m.node_tree; n, l = t.nodes, t.links; n.clear()
    out = n.new('ShaderNodeOutputMaterial'); e = n.new('ShaderNodeEmission'); geo = n.new('ShaderNodeNewGeometry'); co = n.new('ShaderNodeTexCoord')
    def mix(f, a, b, tipo='MIX'): x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = tipo; [l.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v) for i, v in ((0, f), (6, a), (7, b))]; return x.outputs[2]
    def ruido(s, d=6, r=.6): x = n.new('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = s; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = r; l.new(co.outputs['Object'], x.inputs['Vector']); return x.outputs[0]
    def rampa(f, a, b, y0=0., y1=1.): x = n.new('ShaderNodeMapRange'); x.interpolation_type = 'SMOOTHSTEP'; l.new(f, x.inputs[0]); x.inputs[1].default_value = a; x.inputs[2].default_value = b; x.inputs[3].default_value = y0; x.inputs[4].default_value = y1; return x.outputs[0]
    def op(o, a, b): x = n.new('ShaderNodeMath'); x.operation = o; x.use_clamp = True; [l.new(v, x.inputs[i]) if hasattr(v, 'links') else setattr(x.inputs[i], 'default_value', v) for i, v in ((0, a), (1, b))]; return x.outputs[0]
    c = (*lin(color), 1); base = mix(rampa(ruido(escala), .38, .66), c, (*lin(otro), 1) if otro else tuple(v*.80 for v in c[:3])+(1,))
    alto = ruido(escala*9, 4)
    if trama:                                                              # woven threads
        w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value = trama; w.inputs['Distortion'].default_value = .4; l.new(co.outputs['Object'], w.inputs['Vector']); alto = w.outputs[1]; base = mix(rampa(alto, .2, .8, 0, .22), base, tuple(v*.62 for v in c[:3])+(1,))
    if not brilla:
        ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = AIRE; ao.samples = 16
        ed = n.new('ShaderNodeAmbientOcclusion'); ed.inputs['Distance'].default_value = .010; ed.inside = True; ed.samples = 12
        base = mix(op('MULTIPLY', rampa(ed.outputs[1], .80, .45), rampa(ruido(22), .42, .62)), base, (*lin(gasto), 1))
        sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Normal'], sep.inputs[0]); pz = n.new('ShaderNodeSeparateXYZ'); l.new(geo.outputs['Position'], pz.inputs[0])
        arriba = op('MULTIPLY', rampa(sep.outputs[2], .15, 1.), rampa(ruido(3.1), .30, .62)); bajo = op('MULTIPLY', rampa(pz.outputs[2], BAJO, .02), rampa(ruido(5.3), .25, .60, .35, 1)); hueco = op('MULTIPLY', rampa(ao.outputs[1], .60, .10), HUECO)
        base = mix(op('MULTIPLY', op('MAXIMUM', op('MAXIMUM', op('MULTIPLY', arriba, .62), op('MULTIPLY', bajo, .80)), hueco), polvo), base, mix(rampa(ruido(14), .35, .65), (*lin('#b8764c'), 1), (*lin('#d3a07a'), 1)))
        base = mix(1., base, mix(rampa(ao.outputs[1], .05, .95), (.30, .22, .27, 1), (1, 1, 1, 1)), 'MULTIPLY')
    l.new(base, e.inputs[0]); l.new(e.outputs[0], out.inputs[0])
    b = n.new('ShaderNodeBsdfDiffuse'); bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = relieve; bu.inputs['Distance'].default_value = .01; l.new(alto, bu.inputs['Height']); l.new(bu.outputs[0], b.inputs['Normal']); m['relieve'] = b.name; m['color'] = e.name
    MATS[nombre] = m; return m
def malla(nombre, v, f, m, liso=True, uv=None):
    d = bpy.data.meshes.new(nombre); d.from_pydata([tuple(p) for p in v], [], f); d.materials.append(m); o = bpy.data.objects.new(nombre, d); bpy.context.scene.collection.objects.link(o); o['parte'] = PARTE[0]
    for p in d.polygons: p.use_smooth = liso
    return o
def fin(o, bisel=0., seg=2, angulo=35):
    if bisel: b = o.modifiers.new('B', 'BEVEL'); b.width = bisel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = radians(angulo); b.harden_normals = False
    return o
def caja(c, t, m, bisel=.01, gira=None, seg=2):
    x, y, z = (k/2 for k in t); v = [V((a*x, b*y, d*z)) for a in (-1, 1) for b in (-1, 1) for d in (-1, 1)]
    o = malla('Caja', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bisel > 0); M = Matrix.Translation(V(c)) @ (gira.to_4x4() if gira else Matrix()); o.data.transform(M); return fin(o, min(bisel, min(t)*.49), seg)
def torno(perfil, m, n=48, a=None, eje=None, abierto=False):
    """Turned piece: profile [(radius, along)], from point `a` along `eje`."""
    a = V(a or (0, 0, 0)); e = V(eje or (0, 0, 1)).normalized(); q = e.to_track_quat('Z', 'Y').to_matrix(); v, f = [], []
    for r, h in perfil: v += [a+q@V((r*cos(2*pi*i/n), r*sin(2*pi*i/n), h)) for i in range(n)]
    for j in range(len(perfil)-1): f += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
    if not abierto: f += [tuple(reversed(range(n))), tuple(range((len(perfil)-1)*n, len(perfil)*n))]
    o = malla('Torno', v, f, m); s = o.modifiers.new('S', 'EDGE_SPLIT') if False else None; return liso_por_angulo(o)
def liso_por_angulo(o, g=38):
    bm = bmesh.new(); bm.from_mesh(o.data)
    for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < radians(g)
    bm.to_mesh(o.data); bm.free(); return o
def barra(a, b, r, m, n=12, r2=None): a, b = V(a), V(b); L = (b-a).length; return torno([(r, 0), (r if r2 is None else r2, L)], m, n, a, b-a)
def tubo(p, r, m, n=8, cierra=False):
    p = [V(x) for x in p]; k = len(p); v, f = [], []; ref = None
    for i in range(k):
        d = ((p[(i+1) % k]-p[i-1]) if cierra else p[min(i+1, k-1)]-p[max(i-1, 0)]).normalized(); ref = (ref-ref.dot(d)*d).normalized() if ref else d.orthogonal().normalized(); w = d.cross(ref); v += [p[i]+r*(cos(2*pi*j/n)*ref+sin(2*pi*j/n)*w) for j in range(n)]
    for i in range(k if cierra else k-1): f += [(i*n+j, i*n+(j+1) % n, ((i+1) % k)*n+(j+1) % n, ((i+1) % k)*n+j) for j in range(n)]
    if not cierra: f += [tuple(reversed(range(n))), tuple(range((k-1)*n, k*n))]
    return liso_por_angulo(malla('Tubo', v, f, m), 60)
def curva(p, n=10):
    p = [V(x) for x in p]; q = [p[0]*2-p[1]]+p+[p[-1]*2-p[-2]]; s = []
    for i in range(1, len(q)-2):
        for j in range(n): t = j/n; a, b, c, d = q[i-1:i+3]; s.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return s+[p[-1]]
def cinta(p, nor, ancho, grueso, m, cierra=False):
    """A strap: follows points `p`, lies on the surface whose outward directions are `nor`."""
    p, nor = [V(x) for x in p], [V(x).normalized() for x in nor]; k = len(p); v, f = [], []
    for i in range(k):
        d = ((p[(i+1) % k]-p[i-1]) if cierra else p[min(i+1, k-1)]-p[max(i-1, 0)]).normalized(); w = d.cross(nor[i]).normalized()*ancho/2; g = nor[i]*grueso; v += [p[i]-w-g*.6, p[i]-w*.94+g, p[i]+w*.94+g, p[i]+w-g*.6]
    for i in range(k if cierra else k-1): j = (i+1) % k; f += [(i*4+a, i*4+a+1, j*4+a+1, j*4+a) for a in range(3)]
    return liso_por_angulo(malla('Cinta', v, f, m), 45)
def perno(c, eje, r, m): torno([(r*1.5, 0), (r*1.5, r*.35), (r, r*.35), (r, r*1.1)], m, 6, c, eje)
def hornear(salida, partes, pivotes, lado=4096, muestras=24, margen=6):
    """Joins every part, unwraps all of them in one atlas, bakes colour and relief, and writes the model. Pivots become the origins of the parts."""
    s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); listos = []
    for p in partes:
        ob = [o for o in list(s.collection.objects) if o.type == 'MESH' and o.get('parte') == p]; nuevos = []
        for o in ob:
            d = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); d.transform(o.matrix_world)
            bm = bmesh.new(); bm.from_mesh(d)                                # every face looks outwards, whatever hand made it
            if not o.get('suelta'):
                bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
                if all(len(e.link_faces) == 2 for e in bm.edges) and bm.calc_volume(signed=True) < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
            bm.to_mesh(d); bm.free(); nuevos.append(bpy.data.objects.new(p, d))
        for o in ob: bpy.data.objects.remove(o)
        for o in nuevos: s.collection.objects.link(o)
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in nuevos]; bpy.context.view_layer.objects.active = nuevos[0]; bpy.ops.object.join(); j = bpy.context.view_layer.objects.active; j.name = p; listos.append(j)
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in listos]; bpy.context.view_layer.objects.active = listos[0]
    for o in listos: [o.data.uv_layers.remove(u) for u in list(o.data.uv_layers)]; o.data.uv_layers.new(name='UV')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=radians(58), island_margin=.0009, area_weight=.2, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=.0009, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
    s.cycles.samples = muestras; s.render.bake.margin = margen; s.render.bake.use_clear = False; im = {}
    for que in ('color', 'relieve'):
        i = bpy.data.images.new(que, lado, lado, float_buffer=False); im[que] = i
        if que == 'relieve': i.colorspace_settings.name = 'Non-Color'; i.generated_color = (.5, .5, 1, 1)
        for m in MATS.values():
            t = m.node_tree; x = t.nodes.new('ShaderNodeTexImage'); x.image = i; t.nodes.active = x; t.links.new(t.nodes[m[que]].outputs[0], next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL').inputs[0])
        bpy.ops.object.bake(type='EMIT' if que == 'color' else 'NORMAL'); i.filepath_raw = f'{salida}-{que}.png'; i.file_format = 'PNG'; i.save(); print('BAKED', que)
    f = bpy.data.materials.new('Horneado'); f.use_nodes = True
    for o in listos:
        o.data.materials.clear(); o.data.materials.append(f)
        for p in o.data.polygons: p.material_index = 0
        c = V(pivotes.get(o.name, (0, 0, 0))); o.data.transform(Matrix.Translation(-c)); o.location = c
    bpy.ops.export_scene.gltf(filepath=f'{salida}.glb', export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True, export_apply=False, export_attributes=True); print('EXPORTED', {o.name: len(o.data.polygons) for o in listos})
