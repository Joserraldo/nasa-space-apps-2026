"""Shoulder, hip and wrist of the finished Tess, bent one at a time: how much each mesh stretches and shortens there, whether skin comes out of the cloth, and a picture.
blender -b tess-juego.blend -P dobla.py -- <folder>"""
import bpy, sys, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from foto import *; from mathutils.bvhtree import BVHTree as BT
S = sys.argv[-1]; sc, ca = escena('color', 20); R = bpy.data.objects['Huesos']; C = Cuerpo(R, S); ob = bpy.data.objects; sc.render.resolution_x = sc.render.resolution_y = 600; ME = [ob[n] for n in ('Piel', 'Sueter', 'Pantalon', 'Franela')]
def pts(o): d = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(d); m = e.to_mesh(); a = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', a); e.to_mesh_clear(); return a.reshape(-1, 3)
C.pon(C.brazos(0), C.J['cadera']); bpy.context.view_layer.update(); P0 = {o.name: pts(o) for o in ME}; E = {o.name: np.array([e.vertices[:] for e in o.data.edges]) for o in ME}
def pon(o): C.pon(o, C.J['cadera']); [setattr(ob[n].data.shape_keys.key_blocks[k], 'value', claves(C, o)[k]) for n in CLAVES if ob[n].data.shape_keys for k in CLAVES[n]]; bpy.context.view_layer.update()
def muneca(): o = {n: Q() for n in C.orden}; [o.__setitem__(n, Q((1, 0, 0), radians(-45))) for n in C.orden if n == 'manoI' or n[0] in 'dp' and n[1].isdigit() and n[-1] == 'I']; return o
for i, (n, hu, po, vis, z) in enumerate((('brazos al costado', 'brazoI', alza(C, 'lado', 1.), 0, 1.15), ('brazos al frente', 'brazoI', alza(C, 'frente', 1.), 50, 1.15), ('sentada', 'musloI', alza(C, 'sentada', 1.), 55, .66), ('muneca 45', 'manoI', muneca(), 70, .88))):
    pon(po); J = np.array(C.J[hu]); P1 = {o.name: pts(o) for o in ME}
    for o in ME:
        a, b = E[o.name].T; k = np.linalg.norm(P0[o.name][a]-J, axis=1) < .13
        if k.sum() < 60: continue
        r = np.linalg.norm(P1[o.name][a[k]]-P1[o.name][b[k]], axis=1)/np.maximum(np.linalg.norm(P0[o.name][a[k]]-P0[o.name][b[k]], axis=1), 1e-5); print('JOINT', n, o.name, 'shortens to', np.percentile(r, 5).round(2), 'stretches to', np.percentile(r, 95).round(2), 'most', r.max().round(2))
    cl = 'Sueter' if hu[0] == 'b' else 'Pantalon' if hu[:2] == 'mu' and hu != 'manoI' else None
    if cl: B_ = BT.FromPolygons(P1[cl].tolist(), [tuple(p.vertices) for p in ob[cl].data.polygons]); k = np.flatnonzero((np.linalg.norm(P0['Piel']-J, axis=1) < .16) & (P0['Piel'][:, 2] < 1.24)); s = [(lambda q: (V(P1['Piel'][v])-q[0]).dot(q[1]) if q[0] else -1)(B_.find_nearest(V(P1['Piel'][v]), .02)) for v in k]; print('JOINT', n, 'skin out of', cl, 'mm', round(max([0]+s)*1000, 1))
    mira(ca, vis, z, .80); sg = V((sin(radians(vis-36)), -cos(radians(vis-36)), 1.)); ob['sol'].rotation_euler = (-sg).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/dob-{i}.png'; bpy.ops.render.render(write_still=True)
