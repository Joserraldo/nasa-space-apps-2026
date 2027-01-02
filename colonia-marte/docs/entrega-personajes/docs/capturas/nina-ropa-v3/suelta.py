"""The trousers are cut with her half seated, as a space suit is cut for a body at ease, so that seat and knee have the cloth they need; then she stands up, or bends further, and the cloth of Blender falls: gravity of Mars, her body, her boots and the cloth itself as things it hits. The garment goes with the bones by the shares of her body (softly) and the cloth puts it right. The boots go on once the elastic is at the ankle.
blender -b --factory-startup -P suelta.py -- <folder> <parada | a movement of poses.py>      reads prenda.npz, cuerpo.npz; writes caida.npz (parada) or pose-<movement>.npz"""
import bpy, sys, os, time, numpy as np; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'nina-ropa-v2')); from poses import *; from mathutils import Vector as V3; from mathutils.bvhtree import BVHTree; from mathutils.kdtree import KDTree
a = sys.argv[sys.argv.index('--')+1:]; D, MOV = a[0], a[1] if len(a) > 1 else 'parada'; G = np.load(D+'/prenda.npz'); C = np.load(D+'/cuerpo.npz'); N = Nina(D); ve = lambda n, d: float(os.environ.get(n, d)); FPS = 30; VA = int(ve('VA', 80)); ASI = 24; sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; sc.render.fps = FPS; sc.gravity = (0, 0, -3.71); _h, _r = ve('CADERA', 65), ve('RODILLA', 85); MEDIO = dict(caderaI=_h, caderaD=_h, rodillaI=_r, rodillaD=_r); FIN_ = {} if MOV == 'parada' else PIERNAS[MOV]
def ob(n, P, F): m = bpy.data.meshes.new(n); m.from_pydata(P.tolist(), [], [list(dict.fromkeys(f)) for f in np.asarray(F).tolist()]); o = bpy.data.objects.new(n, m); sc.collection.objects.link(o); return o
def parte(X, F):                                                   # each square in four; the old points first
    E, inv = np.unique(np.sort(np.concatenate([F[:, [i, (i+1) % 4]] for i in range(4)]), 1), axis=0, return_inverse=True); inv = inv.reshape(4, -1)+len(X); c = np.arange(len(F))+len(X)+len(E); return np.r_[X, X[E].mean(1), X[F].mean(1)], np.concatenate([np.c_[F[:, i], inv[i], c, inv[i-1]] for i in range(4)]), E
VEST = 'parada' if os.path.exists(D+'/vestida.npz') else None; X0, F0 = (np.load(D+'/vestida.npz')['X'].astype(float) if VEST else G['X']), G['F'];          # vestida.npz: the garment as it fell, with the shares of transfer.npz
n0 = len(X0); FINA = int(ve('FINA', 1)); X1, F1, E0 = parte(X0, F0) if FINA else (X0.copy(), F0, None); alto = X1.copy(); hem = np.zeros(len(X1), bool)
for l in (0, 1): i = G['pierna'][l, 0]; alto[i] = G['hem'][l]; hem[i] = True
if FINA: q = hem[E0].all(1); hem[n0:n0+len(E0)] = q; alto[n0:n0+len(E0)][q] = alto[E0[q]].mean(1)
cint = np.zeros(len(X1)); cint[G['torso'][-1]] = 1; cint[G['torso'][-2]] = 1
if FINA: cint[n0:n0+len(E0)] = cint[E0].min(1); cint[n0+len(E0):] = cint[F0].min(1)
pin = np.maximum(cint, hem)
# her body bends as the game bends it, and flesh gives: where calf meets thigh, or thigh meets belly, both stop a little before the plane between them, so there is room for the two layers of cloth
H = [str(h) for h in C['H']]; W = np.zeros((len(C['P']), len(N.H))); [W.__setitem__((slice(None), N.H.index(h)), C['W'][:, k]) for k, h in enumerate(H) if h in N.H]; W = cuatro(W); brazo = W[:, [i for i, h in enumerate(N.H) if h[:-1] in ('brazo', 'ante', 'mano', 'giro') or h[0] in 'dp' and h[1].isdigit()]].sum(1) > .3
# thighs leave room for the two layers of cloth between them
BP, BW = C['P'], W; vivos = np.flatnonzero(~brazo); nu = np.full(len(BP), -1); nu[vivos] = np.arange(len(vivos)); BF = [f for f in nu[C['F']].tolist() if min(f) >= 0]; BP, BW = BP[vivos], BW[vivos]; _q = (BP[:, 2] < .452) & (np.abs(BP[:, 0]) < .013); BP[_q, 0] = np.where(BP[_q, 0] < 0, -1, 1)*.013; HUECO = .0062
def cuerpo(G_):
    Y = aplica(BP, BW, G_, N); la = np.sign(BP[:, 0])
    for l, s in (('I', -1), ('D', 1)):
        p = lambda h: G_[h][0]@N.J[h]+G_[h][1]
        for A, K, Z, corte in (('muslo', 'pierna', 'pie', BP[:, 2] > N.J['pierna'+l][2]), (None, 'muslo', 'pierna', sum(BW[:, i] for i, h in enumerate(N.H) if h in ('muslo'+l, 'pierna'+l, 'pie'+l, 'punta'+l)) < .5)):
            k = p(K+l); u = un(p(A+l)-k) if A else G_['cadera'][0]@np.array([0, 0, 1.]); v = un(p(Z+l)-k); ab = np.pi-ang(u, v)
            if ab < .5: continue
            n, d = un(u-v), un(u+v); m = (la == s) & ((Y-k)@d > .004); h = (Y-k)@n; g_ = HUECO*min(1, (ab-.5)/.5); q = m & corte & (h < g_); Y[q] += np.outer(g_-h[q], n); q = m & ~corte & (h > -g_); Y[q] -= np.outer(h[q]+g_, n)
    return Y
def bota(G_): P = C['bota']; Y = np.zeros_like(P); [Y.__setitem__(m, P[m]@G_['pierna'+l][0].T+G_['pierna'+l][1]) for l, m in (('I', P[:, 0] < 0), ('D', P[:, 0] >= 0))]; return Y
ARI = np.unique(np.sort(np.concatenate([F1[:, [i, (i+1) % 4]] for i in range(4)]), 1), axis=0); GR = np.bincount(ARI.ravel(), minlength=len(X1))[:, None]
def vecinos(Y): t = np.zeros_like(Y); np.add.at(t, ARI[:, 0], Y[ARI[:, 1]]); np.add.at(t, ARI[:, 1], Y[ARI[:, 0]]); return t/GR
def copia():                                                       # shares of the nearest points of her body, each leg from its own side, evened along the cloth
    o = np.zeros((len(X1), BW.shape[1])); sd = np.where(np.abs(X1[:, 0]) < .004, 0, np.sign(X1[:, 0]))
    for l in (-1, 0, 1):
        q = sd == l; b = np.flatnonzero(BP[:, 0]*l >= 0); t = KDTree(len(b)); [t.insert(BP[v], n) for n, v in enumerate(b)]; t.balance(); r = [t.find_n(p, 8) for p in X1[q]]; d = np.array([[x[2] for x in y] for y in r]); k = np.array([[x[1] for x in y] for y in r]); w = 1/(d+.004)**2; o[q] = np.einsum('vk,vkj->vj', w/w.sum(1, keepdims=True), BW[b][k])
    for _ in range(6): o = .5*o+.5*vecinos(o)
    return cuatro(o)
WX = np.load(D+'/transfer.npz')['w'] if VEST and not FINA else copia(); fin = 4+VA+ASI; kk = lambda f: float(su((f-4)/VA)); pose = lambda f: N.pierna(**{i: MEDIO[i]*(1-kk(f))+FIN_.get(i, 0)*kk(f) for i in MEDIO})
# the cut: carried to half seated, evened there and kept 6 mm off her
GM = pose(1); R_, t_ = rigido(WX, GM, N.H, N.P); XM = np.einsum('vij,vj->vi', R_, X1)+t_; BM = cuerpo(GM); AR = BVHTree.FromPolygons([V3(p) for p in BM], [tuple(dict.fromkeys(f)) for f in BF])
for v in range(0 if VEST else 40):
    Y = XM+(vecinos(XM)-XM)*.5; Y[pin > 0] = XM[pin > 0]
    for i, p in enumerate(Y):
        if pin[i]: continue
        h, n, _, d = AR.find_nearest(V3(p), .05)
        if h is not None: e = (V3(p)-h).dot(n); (e < .006) and Y.__setitem__(i, np.array(h)+np.array(n)*.006)
    XM = Y
XL = X1+np.einsum('vji,vj->vi', R_, XM-(np.einsum('vij,vj->vi', R_, X1)+t_)); L = lambda Y: np.linalg.norm(Y[F1]-Y[np.roll(F1, -1, 1)], axis=2); print('CUT half seated, against the standing one: sides', np.percentile(L(XM)/L(X1), [2, 50, 98]).round(2)); np.savez(D+'/molde-medio.npz', X=XM[:n0], F=F0, cuerpo=BM, bota=bota(GM))
pa = ob('pantalon', XM, F1); ATA = ve('ATA', .04); g = pa.vertex_groups.new(name='fija'); [g.add([i], float(max(ATA, pin[i])), 'REPLACE') for i in range(len(X1))]; cu, bo = ob('cuerpo', BM, BF), ob('botas', C['bota'], C['botaF'])
for o in (cu, bo): o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = .0022; o.collision.thickness_inner = .02; o.collision.cloth_friction = 6; o.collision.damping = .3; o.collision.use_culling = False
# keyed before the cloth starts: changing a mesh while it runs makes Blender begin again at every frame
bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
def anima(o, forma, fs):
    o.shape_key_add(name='Basis')
    for n, f in enumerate(fs):
        k = o.shape_key_add(name=f'f{f}'); k.data.foreach_set('co', forma(f).astype('f').ravel())
        for g_, v in ((fs[n-1] if n else 0, 0 if n else 1), (f, 1), (fs[n+1] if n+1 < len(fs) else fin+9, 0 if n+1 < len(fs) else 1)): k.value = v; k.keyframe_insert('value', frame=g_)
def sujeta(f): Y = XL.copy(); Y[hem] += (alto[hem]-XL[hem])*su((f-4)/34); return aplica(Y, WX, pose(f), N)
def calza(f): P = C['bota']-np.array([0, 0, .075])*(1-float(1 if VEST else su((f-34)/16))); G_ = pose(f); Y = np.zeros_like(P); [Y.__setitem__(m, P[m]@G_['pierna'+l][0].T+G_['pierna'+l][1]) for l, m in (('I', P[:, 0] < 0), ('D', P[:, 0] >= 0))]; return Y
FS = [1, *range(4, 4+VA+1, 3), 4+VA]; FS = sorted(set(FS)); anima(pa, sujeta, FS); anima(cu, lambda f: cuerpo(pose(f)), FS); anima(bo, calza, FS)
c = pa.modifiers.new('tela', 'CLOTH'); s = c.settings; s.quality = int(ve('CALIDAD', 12)); s.time_scale = 1/(FPS*.0319); s.mass = float(os.environ.get('MASA', .3))*(1 if FINA else 4); s.tension_stiffness = s.compression_stiffness = ve('TIRA', 15); s.shear_stiffness = 20; s.bending_model = 'ANGULAR'; s.bending_stiffness = float(os.environ.get('DOBLA', 3000)); s.tension_damping = s.compression_damping = s.shear_damping = 25; s.bending_damping = float(os.environ.get('AMORT', 30)); s.air_damping = float(os.environ.get('AIRE', 5)); s.vertex_group_mass = 'fija'; s.pin_stiffness = float(os.environ.get('TIRA', 1))
co = c.collision_settings; co.collision_quality = int(os.environ.get('CHOQUE', 6)); co.distance_min = .0018; co.use_self_collision = True; co.self_distance_min = .0022; co.self_friction = 5; c.point_cache.frame_start = 1; c.point_cache.frame_end = fin; sc.frame_end = fin; t0 = time.time(); Xa = XM
for f in range(1, fin+1):
    sc.frame_set(f); e = pa.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); Xn = np.empty(len(X1)*3, 'f'); m.vertices.foreach_get('co', Xn); e.to_mesh_clear(); Xn = Xn.reshape(-1, 3).astype(float); OUT = globals().setdefault('OUT', []); OUT.append((kk(f), Xn[:n0]))
    if f % 20 == 0 or f == fin: print('FRAME', MOV, f, 'speed mm/s', round(float(np.median(np.linalg.norm(Xn-Xa, axis=1)))*FPS*1000), round(time.time()-t0), 's', flush=True)
    Xa = Xn
extra = dict(F=F0, BF=np.array(BF), cuerpo=cuerpo(pose(fin)), bota=bota(pose(fin)), pasos=np.array([o[1] for o in OUT[3::8]]), cuanto=np.array([o[0] for o in OUT[3::8]])); np.savez(D+('/caida.npz' if MOV == 'parada' else f'/pose-{MOV}.npz'), X=Xn[:n0], fina=Xn, **extra)
