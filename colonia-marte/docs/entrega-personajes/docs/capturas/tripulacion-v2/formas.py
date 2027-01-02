"""The shapes the clothes take when she lifts an arm or sits: they come from dropping the cloth in that very pose (suelta.py with POSES=...), not from stretching the one at rest. They go in the game as morphs, called by the angle of each joint (mueve.claves).
blender -b tess-juego.blend -P formas.py -- <folder>      reads poses-sueter.npy (lado, frente) and poses-pantalon.npy (sentada); writes over tess-juego.blend"""
import bpy, sys, numpy as np; from pathlib import Path; sys.path.insert(0, str(Path(__file__).resolve().parent)); from mueve import *
S = sys.argv[-1]; sc = bpy.context.scene; ob = bpy.data.objects; R = ob['Huesos']; C = Cuerpo(R, S); J = C.J
def evalua(o): e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); a = np.empty(len(m.vertices)*3, 'f4'); m.vertices.foreach_get('co', a); e.to_mesh_clear(); return a.reshape(-1, 3).astype(float)
def giro(o, pose):                                                              # the turn each point gets from its bones
    nom = [g.name for g in o.vertex_groups]; out = []
    for v in o.data.vertices:
        q = None
        for g in v.groups:
            b = pose[nom[g.group]] if nom[g.group] in pose else Q(); b = b if q is None or b.dot(r0) >= 0 else -b
            if q is None: r0 = b.copy(); q = [b.w*g.weight, b.x*g.weight, b.y*g.weight, b.z*g.weight]
            else: q = [a+c*g.weight for a, c in zip(q, b)]
        out.append(Q(q).normalized())
    return out
[(C.pon({x: Q() for x in C.orden}, J['cadera']), [setattr(k, 'value', 0) for k in ob[n].data.shape_keys.key_blocks[1:]], ob[n].shape_key_clear()) for n in (*CLAVES, 'Cosas') if ob[n].data.shape_keys]      # it can be run again
def suave(X, E, n, k=.5):
    w = np.zeros(len(X)); np.add.at(w, E[:, 0], 1); np.add.at(w, E[:, 1], 1)
    for _ in range(n): s = np.zeros_like(X); np.add.at(s, E[:, 0], X[E[:, 1]]); np.add.at(s, E[:, 1], X[E[:, 0]]); X = (1-k)*X+k*s/np.maximum(w, 1)[:, None]
    return X
KK = [ss(0, 34, i) for i in range(1, 35)]+[1.]*22+[1-ss(0, 24, i) for i in range(1, 25)]
for g, tipos in RECORRIDOS.items():                                             # what the bones cannot repeat of each whole movement is shared out among the angles that were moving: a least squares fit, not masks drawn by hand
    n = g.capitalize(); o = ob[n]; me = o.data; nv = len(me.vertices); X = np.array([v.co for v in me.vertices]); cr = np.empty(nv, 'i4'); me.attributes['crudo'].data.foreach_get('value', cr); D = np.load(f'{S}/patron-{g}.npz'); P = np.load(f'{S}/poses-{g}.npy').astype(float); n0 = len(P)-80*len(tipos); i = np.arange(P.shape[1])
    for _ in range(6): m = np.minimum(i[D['C'][:, 0]], i[D['C'][:, 1]]); np.minimum.at(i, D['C'][:, 0], m); np.minimum.at(i, D['C'][:, 1], m); i = i[i]
    def cose(A): s = np.zeros_like(A); w = np.zeros(len(A)); np.add.at(s, i, A); np.add.at(w, i, 1); return (s/np.maximum(w, 1)[:, None])[i]
    if n == 'Sueter':                                                           # the cloth crumples in the armpit: evened there, and only there
        U_ = D['VF'][:, [0, 2]]; U_ = np.c_[np.minimum(np.abs(U_[:, 0]), np.abs(U_[:, 0]-1.1)), U_[:, 1]]; pk = np.clip(1-(np.linalg.norm(U_-D['axila'], axis=1)-.045)/.05, 0, 1)[:, None]; EG = np.concatenate([D['F'][:, [a, (a+1) % 4]] for a in range(4)]); EG = i[EG]; cose_ = cose
        def cose(A, c0=cose_): A = c0(A); return A*(1-pk)+suave(A, EG, 8)[i]*pk
    K = KDTree(nv); base = cr < P.shape[1]; [K.insert(X[v], v) for v in np.flatnonzero(base)]; K.balance(); de = np.array([v if base[v] else K.find(X[v])[1] for v in range(nv)]); E = np.array([e.vertices[:] for e in me.edges]); P0 = cose(P[n0-1])[cr[de]]; tmp = o.copy(); tmp.data = o.data.copy(); sc.collection.objects.link(tmp); tmp.data.vertices.foreach_set('co', P0.astype('f4').ravel()); tmp.data.update(); A, Y = [], []
    for t, tipo in enumerate(tipos):
        for f in [6, 11, 15, 19, 23, 28, 34, 42, 50, 55, 62, 68]: q = alza(C, tipo, KK[f]); C.pon(q, J['cadera']); bpy.context.view_layer.update(); r = cose(P[n0+80*t+f])[cr[de]]-evalua(tmp); G = giro(o, q); R_ = np.array([np.array(x.to_matrix()) for x in G]); Y.append(np.einsum('vji,vj->vi', R_, r)); z = claves(C, q); A.append([z[k] for k in CLAVES[n]])
    ob.remove(tmp); A, Y = np.array(A), np.array(Y); M = np.linalg.solve(A.T @ A+.12*np.eye(A.shape[1]), A.T); SH = np.einsum('kf,fvi->kvi', M, Y); o.shape_key_add(name='Basis'); antes = np.linalg.norm(Y, axis=2); SH = np.array([suave(s, E, 2) for s in SH]); queda = np.linalg.norm(Y-np.einsum('fk,kvi->fvi', A, SH), axis=2); print('SHAPES', n, 'what the bones miss, mm: middle', round(float(np.median(antes))*1000, 1), '95 %', round(float(np.percentile(antes, 95))*1000, 1), '| with the shapes', round(float(np.median(queda))*1000, 1), round(float(np.percentile(queda, 95))*1000, 1))
    if 'cuello' in D:                                                           # the collar stays on the neck whatever the arms do
        nk = P0*0; cu_ = cose(P[n0-1])[D['cuello']]; kc = np.array([ss(.006, .048, float(np.linalg.norm(cu_-p, axis=1).min())) for p in P0])*base; SH = SH*kc[None, :, None]
    for k, d in zip(CLAVES[n], SH):
        L = np.linalg.norm(d, axis=1); d = d*np.minimum(1, .070/np.maximum(L, 1e-9))[:, None]
        y = o.shape_key_add(name=k, from_mix=False); y.slider_min, y.slider_max, y.value = 0, 1, 0; y.data.foreach_set('co', (X+d).astype('f4').ravel())
# the two straps of the holster hold the cloth: they go where it goes
co, pa = ob['Cosas'], ob['Pantalon']; es = np.empty(len(co.data.vertices), 'i4'); co.data.attributes['correa'].data.foreach_get('value', es); qu = es.copy(); es = np.flatnonzero(qu == 1); K = KDTree(len(pa.data.vertices)); [K.insert(v.co, v.index) for v in pa.data.vertices]; K.balance(); nom = [g.name for g in pa.vertex_groups]; co.shape_key_add(name='Basis'); [g.remove([int(i) for i in es]) for g in co.vertex_groups]; cer = {}
for i in es:
    L = K.find_n(co.data.vertices[int(i)].co, 4); t = [1/(r+.003) for _, _, r in L]; cer[int(i)] = [(j, x/sum(t)) for (_, j, _), x in zip(L, t)]; w = {}
    for j, x in cer[int(i)]:
        for g in pa.data.vertices[j].groups: w[nom[g.group]] = w.get(nom[g.group], 0)+x*g.weight
    q = sorted(w.items(), key=lambda x: -x[1])[:4]; z = sum(x for _, x in q)
    for k, x in q: (co.vertex_groups.get(k) or co.vertex_groups.new(name=k)).add([int(i)], x/z, 'REPLACE')
for k in CLAVES['Pantalon']:
    y = co.shape_key_add(name=k, from_mix=False); y.slider_min, y.slider_max, y.value = 0, 1, 0; kb = pa.data.shape_keys.key_blocks; b0, b1 = kb['Basis'].data, kb[k].data
    for i, L in cer.items(): y.data[i].co = co.data.vertices[i].co+sum(((b1[j].co-b0[j].co)*x for j, x in L), V())
    for base, otros in ((4, (2, 4)), (5, (3, 5))):                              # the holster with its tools, and the pocket with its meter: each moves as one thing with the cloth under it
        L = [K.find(co.data.vertices[int(i)].co)[1] for i in np.flatnonzero(qu == base)]; d = sum(((b1[j].co-b0[j].co) for j in L), V())/len(L)
        for i in np.flatnonzero(np.isin(qu, otros)): y.data[int(i)].co = co.data.vertices[int(i)].co+d
print('STRAPS follow the cloth, points', len(es))
# the tied shirt learns to stay outside the trousers when she sits
from mathutils.bvhtree import BVHTree as BT
o, pa = ob['Franela'], ob['Pantalon']; q = alza(C, 'sentada', 1.); o.shape_key_add(name='Basis'); [setattr(pa.data.shape_keys.key_blocks[k], 'value', claves(C, q)[k]) for k in CLAVES['Pantalon']]; C.pon(q, J['cadera']); bpy.context.view_layer.update(); A, S0 = evalua(pa), evalua(o); B_ = BT.FromPolygons(A.tolist(), [tuple(p.vertices) for p in pa.data.polygons]); E = np.array([e.vertices[:] for e in o.data.edges]); nv = len(S0); d = np.zeros((nv, 3))
for v in range(9):
    e = np.zeros((nv, 3)); n_ = 0
    for i, p in enumerate(S0+d):
        c, n, _, r = B_.find_nearest(V(p), .05)
        if c is not None:
            h = (V(p)-c).dot(n)
            if h < .0045: e[i] = np.array(n)*(.0045-h); n_ += h < 0
    if v == 0: print('SHIRT inside the trousers when seated, points', n_)
    for _ in range(3 if v < 7 else 0): s = np.zeros_like(e); w = np.zeros(nv); [(np.add.at(s, a, e[b]), np.add.at(w, a, 1)) for a, b in ((E[:, 0], E[:, 1]), (E[:, 1], E[:, 0]))]; m = s/np.maximum(w, 1)[:, None]; e = np.where((np.linalg.norm(m, axis=1) > np.linalg.norm(e, axis=1))[:, None], m*.7, e)
    d += e
print('left inside', n_); G = giro(o, q); X = np.array([v.co for v in o.data.vertices]); d = np.array([(g.inverted() @ V(x))[:] for g, x in zip(G, d)])
for l, sg in (('I', 1), ('D', -1)): k = np.array([ss(-.03, .03, x*sg) for x in X[:, 0]]); y = o.shape_key_add(name='cadera'+l, from_mix=False); y.slider_min, y.slider_max, y.value = 0, 1, 0; y.data.foreach_set('co', (X+d*k[:, None]).astype('f4').ravel())
[setattr(k, 'value', 0) for k in pa.data.shape_keys.key_blocks[1:]]
C.pon({x: Q() for x in C.orden}, J['cadera']); bpy.ops.wm.save_as_mainfile(filepath=S+'/tess-juego.blend', compress=True); print('SAVED')
