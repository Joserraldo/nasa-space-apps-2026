"""The place of every bone in each frame of what was simulated with POSES, for ajusta.py.   blender -b tess-huesos.blend -P matrices.py -- <folder>"""
import bpy, sys, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *
S = sys.argv[-1]; R = bpy.data.objects['Huesos']; C = Cuerpo(R, S); N = list(C.orden); o = {}
for g, tipos in RECORRIDOS.items():
    M = []
    for t in tipos:
        for k in [ss(0, 34, i) for i in range(1, 35)]+[1.]*22+[1-ss(0, 24, i) for i in range(1, 25)]: C.pon(alza(C, t, k), C.J['cadera']); bpy.context.view_layer.update(); M.append([np.array(R.pose.bones[n].matrix @ R.data.bones[n].matrix_local.inverted()) for n in N])
    o[g] = np.array(M, 'f4')
np.savez(S+'/matrices.npz', nombres=N, **o); print('MATRICES', {k: v.shape for k, v in o.items()})
