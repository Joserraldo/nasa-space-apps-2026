"""Bends an elbow and a knee of any character by the same angle and measures what its mesh does there. Heights are normalised to one metre.
blender -b --disable-autoexec <file | nothing> -P probar_doblez.py -- <label> <out folder> [file.glb]
Of each joint: how much edges shorten and stretch (5 % and 95 %), what is left of the thickness, faces folded over and crossings that were not there at rest."""
import bpy, bmesh, sys, json; from math import *; from mathutils import Vector as V, Matrix; from mathutils.bvhtree import BVHTree as BT
a = sys.argv[sys.argv.index('--')+1:]; et, out = a[:2]; glb = a[2] if len(a) > 2 else None; sc = bpy.context.scene
if glb: bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; bpy.ops.import_scene.gltf(filepath=glb)
R = next(o for o in bpy.data.objects if o.type == 'ARMATURE' and not o.name.startswith('META')); P = R.pose.bones
if R.animation_data: R.animation_data.action = None
if glb: HU = dict(codo=('brazoI', 'anteI', 'manoI'), rodilla=('musloI', 'piernaI', 'pieI'))
else:
    sc.frame_set(1); R.data.pose_position = 'POSE'
    for b_ in P:
        for k in [k for k in b_.keys() if k.startswith('ik_') and 'stretch' not in k]:
            if isinstance(b_[k], (int, float)): b_[k] = type(b_[k])(0)
    n = lambda *t: next((x for x in t if x in P), None); HU = dict(codo=(n('FK-Upperarm.L', 'FK-UpperArm.L'), n('FK-Forearm.L'), n('FK-Hand.L', 'FK-Wrist.L', 'FK-W-Hand.L')), rodilla=(n('FK-Thigh.L'), n('FK-Shin.L', 'FK-Knee.L'), n('FK-Foot.L')))
R.update_tag(); bpy.context.view_layer.update(); print('BONES', et, HU, flush=True)
ms = [o for o in sc.objects if o.type == 'MESH' and (glb or o.visible_get()) and len(o.data.polygons) > 300 and any(m.type == 'ARMATURE' for m in o.modifiers) and not o.name.startswith('WGT')]
for o in ms:
    for m in o.modifiers:
        if m.type in ('SUBSURF', 'SOLIDIFY', 'MASK'): m.show_viewport = m.show_render = False
        if m.type == 'ARMATURE' and glb: m.use_deform_preserve_volume = True                       # as the game does it
W = R.matrix_world; alto = max((o.matrix_world @ V(c)).z for o in ms for c in o.bound_box); E = 1/alto; fr = -1
if glb: fr = 1 if (W @ P['ojoI'].head).y > (W @ P['cabeza'].head).y else -1
def foto_malla():
    dg = bpy.context.evaluated_depsgraph_get(); L = []
    for o in ms: e = o.evaluated_get(dg); m = e.to_mesh(); L.append((o, [o.matrix_world @ v.co for v in m.vertices])); e.to_mesh_clear()
    return L
rep = foto_malla()
def cruces(co, caras): b = BT.FromPolygons(co, caras); return sum(1 for i, j in b.overlap(b) if i < j and not set(caras[i]) & set(caras[j]))
for art, (h0, h1, h2) in HU.items():
    if None in (h0, h1): print('NO BONE', et, art); continue
    A, B, C = (W @ P[h0].head).copy(), (W @ P[h1].head).copy(), (W @ (P[h2].head if glb else P[h1].tail)).copy(); M1 = P[h1].matrix.copy(); u = (B-A).normalized(); hacia = V((0, fr, 0)) if art == 'codo' else V((0, -fr, 0)); eje = (C-B).normalized().cross(hacia).normalized()
    for g in (90, 120):
        P[h1].matrix = W.inverted() @ Matrix.Translation(B) @ Matrix.Rotation(radians(g), 4, eje) @ Matrix.Translation(-B) @ W @ M1; bpy.context.view_layer.update(); do = foto_malla(); C2 = (W @ (P[h2].head if glb else P[h1].tail)).copy(); giro = degrees((C-B).angle(C2-B)); r_ = .060*alto; res = []
        for (o, c0), (_, c1) in zip(rep, do):
            z = {i for i, p in enumerate(c0) if (p-B).length < r_ and i < len(c1)}
            if len(z) < 40 or len(c0) != len(c1): continue
            ca = [tuple(p.vertices) for p in o.data.polygons if all(v in z for v in p.vertices)]; ed = [e.vertices for e in o.data.edges if e.vertices[0] in z and e.vertices[1] in z]; q = sorted((c1[i]-c1[j]).length/(c0[i]-c0[j]).length for i, j in ed if (c0[i]-c0[j]).length > 1e-5)
            def eje_d(p, D, E_, F_): d = []; [d.append((p-(X+(Y-X)*max(0, min(1, (p-X).dot(Y-X)/(Y-X).length_squared)))).length) for X, Y in ((D, E_), (E_, F_))]; return min(d)
            g0 = [(eje_d(c0[i], A, B, C), eje_d(c1[i], A, B, C2)) for i in z]; fino = sum(b for _, b in g0)/max(1e-9, sum(b for b, _ in g0)); adj = {}
            for f in ca:
                for i in range(len(f)): adj.setdefault(tuple(sorted((f[i], f[(i+1) % len(f)]))), []).append(f)
            def nor(c, f): n = V(); [n.__iadd__((c[f[i]]-c[f[0]]).cross(c[f[i+1]]-c[f[0]])) for i in range(1, len(f)-1)]; return n
            def dob(c): return sum(1 for v in adj.values() if len(v) == 2 and nor(c, v[0]).length > 1e-12 and nor(c, v[1]).length > 1e-12 and nor(c, v[0]).angle(nor(c, v[1])) > radians(150))
            res.append(dict(malla=o.name[:28], caras=len(ca), caras_por_dm2=round(len(ca)/max(1e-9, sum(nor(c0, f).length/2 for f in ca)*E*E*100)), encoge=round(q[int(len(q)*.05)], 2), estira=round(q[int(len(q)*.95)], 2), grosor=round(fino, 2), dobladas=dob(c1)-dob(c0), cruces=cruces(c1, ca)-cruces(c0, ca)))
        for x in res: print('BEND', json.dumps(dict(p=et, art=art, giro=round(giro), **x)))
        if g == 90:                                                                                   # picture in clay with wires
            r = sc.render; r.engine = 'BLENDER_WORKBENCH'; s = sc.display.shading; s.light = 'STUDIO'; s.color_type = 'SINGLE'; s.single_color = (.72, .66, .60); s.show_cavity = True; sc.render.resolution_x = sc.render.resolution_y = 560; r.resolution_percentage = 100; r.use_compositing = r.use_sequencer = False; r.film_transparent = False
            if hasattr(r.image_settings, 'media_type'): r.image_settings.media_type = 'IMAGE'
            r.image_settings.file_format = 'PNG'
            for o in sc.objects:
                if o.type == 'MESH' and o not in ms: o.hide_render = True
            co = []
            for o, c in do:
                if len(c) != len(o.data.vertices): continue
                n = bpy.data.meshes.new('w'); n.from_pydata(c, [], [tuple(p.vertices) for p in o.data.polygons]); q_ = bpy.data.objects.new('w', n); sc.collection.objects.link(q_); w = q_.modifiers.new('w', 'WIREFRAME'); w.thickness = .0011*alto; w.use_replace = True; w.use_even_offset = False; q_.color = (.05, .12, .35, 1); co.append(q_)
            s.color_type = 'OBJECT'; [setattr(o, 'color', (.74, .67, .60, 1)) for o in ms]
            cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = .26*alto; cam.data.clip_start = .001; d = V((.9, .55*fr if art == 'codo' else .25*fr, .15)).normalized(); cam.location = B+d*.6*alto; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); r.filepath = f'{out}/doblez-{et}-{art}.png'; bpy.ops.render.render(write_still=True)
            for q_ in co: bpy.data.objects.remove(q_)
    P[h1].matrix = M1; bpy.context.view_layer.update()
