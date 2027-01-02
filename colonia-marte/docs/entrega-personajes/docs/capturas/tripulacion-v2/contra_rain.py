"""Are the bones of Tess right? Her body and Rain's are the same mesh, so in the same pose each point can be told how far it falls from where the rig of the studio puts it.
blender -b tess-huesos.blend -P contra_rain.py -- <folder>      after rain_dobla.py"""
import bpy, sys, json, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *; import mueve
S = sys.argv[-1]; R = bpy.data.objects['Huesos']; C = Cuerpo(R, S); o = bpy.data.objects['Cuerpo entero']; A = np.load(S+'/rain-cuerpo-poses.npz'); JR = json.load(open(S+'/rain-juntas.json')); P0 = np.array([v.co for v in o.data.vertices]); print('SAME mesh', len(P0), A['lado'].shape)
def sin_girdle(t): g = mueve.escapula; mueve.escapula = lambda C, o: o; q = alza(C, t, 1.); mueve.escapula = g; return q
for t in ('lado', 'frente', 'sentada'):
    q = sin_girdle(t)
    if t == 'sentada': q['cadera'] = Q(); q['cintura'] = Q()
    C.pon(q, C.J['cadera']); bpy.context.view_layer.update(); m = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.array([v.co for v in m.vertices]); z = P0[:, 2]; br = np.abs(P0[:, 0]) > .10
    zonas = {'hombro y brazo': br & (z > 1.0), 'antebrazo': br & (z > .87) & (z < 1.0) & (np.abs(P0[:, 0]) > .17)} if t != 'sentada' else {'cadera': (z > .74) & (z < .92) & ~(np.abs(P0[:, 0]) > .18), 'muslo': (z > .54) & (z < .74) & (np.abs(P0[:, 0]) < .2), 'rodilla': (z > .40) & (z < .54), 'pantorrilla': (z > .12) & (z < .40)}
    for n, k in zonas.items(): d = np.linalg.norm(P[k]-A[t][k], axis=1)*1000; print('AGAINST RAIN', t, n, 'mm: middle', round(float(np.median(d)), 1), '95 %', round(float(np.percentile(d, 95)), 1))
    for a, b in (('brazoI', 'DEF-Upperarm1.L'), ('anteI', 'DEF-Forearm1.L'), ('manoI', 'DEF-Hand.L')) if t != 'sentada' else (('musloI', 'DEF-Thigh1.L'), ('piernaI', 'DEF-Shin1.L'), ('pieI', 'DEF-Foot.L')): print('  joint', a, 'mm', round((R.pose.bones[a].head-V(JR[t][b])).length*1000, 1))
