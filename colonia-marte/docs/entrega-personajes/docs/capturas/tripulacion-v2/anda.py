"""Makes Tess walk as the girl of the game walks, lets the hem of the shirt and the two ends swing, and measures what goes through what, frame by frame, on the meshes that are drawn.
blender -b tess-juego.blend -P anda.py -- <folder> [save]      prints for each pair the deepest point of the walk; with save, writes tess-camina.blend"""
import bpy, sys, json, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *; from mathutils.bvhtree import BVHTree as BT
S, *mas = sys.argv[sys.argv.index('--')+1:]; sc = bpy.context.scene; R = bpy.data.objects['Huesos']; C = Cuerpo(R, S); FPS = 30; sc.render.fps = FPS; i0, N = 30, 150; sc.frame_start, sc.frame_end = 1, N
def pendulos(C, i0, N, paso=2):                                                 # two cloths that hang from the waist: each a weight on a thread, at 3.71 m/s2, held back by the air. The legs push them, they never push the legs
    dt = 1/60; L_ = {'faldon': .13, 'puntas': .11}; A = {n: np.zeros((N+1, 2)) for n in L_}; th = {n: np.zeros(2) for n in L_}; w = {n: np.zeros(2) for n in L_}; P = np.array([[*(C.paso(i)[1])] for i in range(i0-2, i0+N*paso+3)]); ac = np.gradient(np.gradient(P, dt, axis=0), dt, axis=0); ker = np.ones(5)/5; ac = np.stack([np.convolve(ac[:, k], ker, 'same') for k in range(3)], 1)
    for k in range(N*paso):
        a = ac[k+2]; q = C.paso(i0+k)[0]; ade = [q['musloI'] @ V((0, 0, -1)), q['musloD'] @ V((0, 0, -1))]
        for n in L_:
            g = 3.71+float(a[2]); f = np.array([-(g*th[n][0])+float(a[1]), -(g*th[n][1])-float(a[0])])/L_[n]-5.5*w[n]-np.array([0., 18.])*th[n]; w[n] += f*dt; th[n] += w[n]*dt
            lo, hi = ((-.05, .30) if n == 'faldon' else (-.30, .03)); empuja = max(0, max(-v.y for v in ade)-.16)*.55 if n == 'puntas' else max(0, max(v.y for v in ade)-.05)*.75; lo, hi = (max(lo, empuja), hi) if n == 'faldon' else (lo, min(hi, -empuja))
            x = min(max(th[n][0], lo), hi); w[n][0] *= 0 if x != th[n][0] else 1; th[n][0] = x; th[n][1] = min(max(th[n][1], -.14), .14)
        if k % paso == paso-1: [A[n].__setitem__(k//paso, th[n]) for n in L_]
    return A
A = pendulos(C, i0, N)
for n in A: M_ = A[n]; A[n] = np.stack([np.convolve(np.pad(M_[:, k], 2, 'edge'), [.1, .2, .4, .2, .1], 'valid') for k in range(2)], 1)
for f in range(1, N+1):
    q, c = C.paso(i0+2*f); C.pon(q, c, f); z_ = claves(C, q)
    for n in CLAVES:                                                            # the shapes that the cloth learned
        for k in CLAVES[n]: y = bpy.data.objects[n].data.shape_keys.key_blocks[k]; y.value = z_[k]; y.keyframe_insert('value', frame=f)
    for n in A:                                                                 # the cloth hangs from the world, not from the tilt of her hips: half of that tilt is undone
        b = R.pose.bones[n]; b.rotation_mode = 'QUATERNION'; r0 = R.data.bones[n].matrix_local.to_quaternion(); h = q['cadera']; g = h.slerp(Q(), .5) if n == 'faldon' else h.slerp(Q(), .5); g = Q((1, 0, 0), float(A[n][f-1][0])) @ Q((0, 1, 0), float(A[n][f-1][1])) @ g; x = r0.inverted() @ (h.inverted() @ g) @ r0; b.rotation_quaternion = x; b.keyframe_insert('rotation_quaternion', frame=f)
sw = {n: np.degrees(A[n][:, 0]).round(1) for n in A}; print('SWING degrees', {n: (float(v.min()), float(v.max())) for n, v in sw.items()})
ob = bpy.data.objects; NOM = ['Piel', 'Pantalon', 'Sueter', 'Franela', 'Cosas']; PI = ob['Piel']; gr = {n: {g.name: g.index for g in ob[n].vertex_groups} for n in NOM}
def grupo(o, pref, m=.5): ix = {i for n, i in gr[o.name].items() if n.startswith(pref)}; return np.array([sum(g.weight for g in v.groups if g.group in ix) > m for v in o.data.vertices])
mano = grupo(PI, ('mano', 'ante', 'd', 'p0', 'p1', 'p2'), .8) & np.array([not (n := v.co).z > 1.1 for v in PI.data.vertices]); cosM = grupo(ob['Cosas'], ('muslo',)); peor = {}; serie = {}
def pts(n, dg): e = ob[n].evaluated_get(dg); m = e.to_mesh(); a = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', a); a = a.reshape(-1, 3); F = [tuple(p.vertices) for p in ob[n].data.polygons]; e.to_mesh_clear(); return a, F
def hondo(P, ids, B, tope=.03, nor=None):                                       # how deep points go behind a cloth: the nearest place of it, and on which side
    d = []
    for i in ids:
        q, n, _, r = B.find_nearest(V(P[i]), tope)
        if q is not None: s = (V(P[i])-q).dot(n); d.append((s, i))
    return d
rep = {}
for f in [0]+list(range(1, N+1, 3)):
    if f: sc.frame_set(f)
    else: R.data.pose_position = 'REST'; bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get(); G = {n: pts(n, dg) for n in NOM}; Bp, Bs, Bf = [BT.FromPolygons(G[n][0].tolist(), G[n][1]) for n in ('Pantalon', 'Sueter', 'Franela')]
    if not f: R.data.pose_position = 'POSE'
    X = {}; fr = np.arange(len(G['Franela'][0])); X['camisa dentro del pantalon'] = [(-s, i, 'Franela') for s, i in hondo(G['Franela'][0], fr, Bp, .025)]; X['mano dentro del pantalon'] = [(-s, i, 'Piel') for s, i in hondo(G['Piel'][0], np.flatnonzero(mano), Bp, .03)]; X['mano dentro de la camisa'] = [(-s, i, 'Piel') for s, i in hondo(G['Piel'][0], np.flatnonzero(mano), Bf, .02)]; X['piel fuera del sueter'] = [(s, i, 'Piel') for s, i in hondo(G['Piel'][0], np.flatnonzero(~mano & (np.array([v.co.z for v in PI.data.vertices]) < 1.24)), Bs, .02)]; X['suéter dentro de la camisa o al reves'] = [(-s, i, 'Franela') for s, i in hondo(G['Franela'][0], fr, Bs, .015)]; X['herramientas dentro del pantalon'] = [(-s, i, 'Cosas') for s, i in hondo(G['Cosas'][0], np.flatnonzero(cosM), Bp, .02)]
    bc = BT.FromPolygons(G['Cosas'][0].tolist(), [t for t in G['Cosas'][1] if cosM[t[0]]]); X['mano dentro de herramientas'] = [(-s, i, 'Piel') for s, i in hondo(G['Piel'][0], np.flatnonzero(mano), bc, .012)]
    for k, L in X.items():
        m = max(L, default=(0, 0, '')); n3 = sum(x[0] > .003 for x in L); serie.setdefault(k, []).append((round(1000*max(0, m[0]), 1), n3))
        if m[0] > peor.get(k, (0,))[0]: peor[k] = (m[0], f, n3, [round(float(x), 3) for x in G[m[2]][0][m[1]]] if m[2] else None)
for k, L in serie.items(): a = np.array(L); print('CROSS', k, '| at rest mm', a[0, 0], 'points', int(a[0, 1]), '| walking: worst mm', a[1:, 0].max(), 'points over 3 mm', int(a[1:, 1].max()), 'in frames', int((a[1:, 0] > 3).sum()), 'of', len(a)-1, '| where', peor.get(k, (0, 0, 0, 0))[1:])
if mas: bpy.ops.wm.save_as_mainfile(filepath=S+'/tess-camina.blend', compress=True); print('SAVED')
