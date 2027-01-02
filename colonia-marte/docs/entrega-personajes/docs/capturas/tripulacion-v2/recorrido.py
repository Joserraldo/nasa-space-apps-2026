"""The clothes of the game against the cloth that was simulated, along each whole movement: the distance in every fourth frame, and pictures on the way.
blender -b tess-juego.blend -P recorrido.py -- <folder> [pictures]      after formas.py"""
import bpy, sys, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from foto import *
S, *fo = sys.argv[sys.argv.index('--')+1:]; sc, ca = escena('color', 20); ob = bpy.data.objects; R = ob['Huesos']; C = Cuerpo(R, S); K = [ss(0, 34, i) for i in range(1, 35)]+[1.]*22+[1-ss(0, 24, i) for i in range(1, 25)]; sc.render.resolution_x = sc.render.resolution_y = 480; VIS = {'lado': (0, 1.13, .80), 'frente': (55, 1.13, .80), 'codo': (35, 1.10, .80), 'zancadaI': (60, .55, 1.15), 'zancadaD': (-60, .55, 1.15), 'sentada': (55, .60, 1.0)}
def evalua(o): e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); a = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', a); e.to_mesh_clear(); return a.reshape(-1, 3).astype(float)
def pon(q):
    C.pon(q, C.J['cadera']); z = claves(C, q)
    for n in CLAVES:
        if ob[n].data.shape_keys: [setattr(ob[n].data.shape_keys.key_blocks[k], 'value', z[k]) for k in CLAVES[n] if k in ob[n].data.shape_keys.key_blocks]
    bpy.context.view_layer.update()
for g, tipos in RECORRIDOS.items():
    o = ob[g.capitalize()]; P = np.load(f'{S}/poses-{g}.npy'); n0 = len(P)-80*len(tipos); cr = np.empty(len(o.data.vertices), 'i4'); o.data.attributes['crudo'].data.foreach_get('value', cr); b = cr < P.shape[1]; pon({n: Q() for n in C.orden}); r0 = np.linalg.norm(evalua(o)[b]-P[n0-1][cr[b]], axis=1)
    for t, tipo in enumerate(tipos):
        E = []
        for f in range(0, 80, 4): pon(alza(C, tipo, K[f])); E.append(np.linalg.norm(evalua(o)[b]-P[n0+80*t+f][cr[b]], axis=1)*1000)
        E = np.array(E); print('PATH', g, tipo, 'mm from the simulated cloth: middle', np.median(E).round(1), '95 %', np.percentile(E, 95).round(1), 'worst frame, 95 %', np.percentile(E, 95, axis=1).max().round(1), '| at rest', np.median(r0*1000).round(1))
        if fo:
            for j, f in enumerate((8, 17, 25, 45)): vi, z, h = VIS[tipo]; pon(alza(C, tipo, K[f])); mira(ca, vi, z, h); d = V((sin(radians(vi-36)), -cos(radians(vi-36)), 1.)); ob['sol'].rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/re-{tipo}-{j}.png'; bpy.ops.render.render(write_still=True)
print('DONE')
