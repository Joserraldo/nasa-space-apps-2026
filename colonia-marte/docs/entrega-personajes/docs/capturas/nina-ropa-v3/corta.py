"""Her trousers as they are cut, before they fall: smooth, loose, without one fold, and 5 cm longer than the leg. One sheet of squares: each leg a tube of N columns, the inner columns of both sewn to one seam that goes under her, and from there up one tube to the waist. Nothing is taken from the old trousers.
blender -b --factory-startup -P corta.py -- <folder>      reads cuerpo.npz and exploradora.json; writes prenda.npz"""
import sys, json, numpy as np; from mathutils import Vector as V3; from mathutils.bvhtree import BVHTree
D = sys.argv[sys.argv.index('--')+1]; C = np.load(D+'/cuerpo.npz'); J = {k: np.array([v[0], -v[2], v[1]]) for k, v in json.load(open(D+'/exploradora.json'))['juntas'].items()}; N, K, LARGO = 32, 8, .030; ss = lambda a, b, x: (lambda t: t*t*(3-2*t))(np.clip((np.asarray(x, float)-a)/(b-a), 0, 1))
P, F = C['P'], C['F']; brazo = C['W'][:, [i for i, h in enumerate(C['H']) if str(h)[:-1] in ('brazo', 'ante', 'mano', 'giro') or str(h)[0] in 'dp' and str(h)[1].isdigit()]].sum(1) > .3; quad = [tuple(dict.fromkeys(f)) for f in F.tolist() if not brazo[f].any()]                     # without her arms, that hang beside the waist
todo = BVHTree.FromPolygons([V3(p) for p in P], quad); una = [BVHTree.FromPolygons([V3(p) for p in P], [f for f in quad if g*P[list(f), 0].sum() > 0]) for g in (-1, 1)]; bota = [BVHTree.FromPolygons([V3(p) for p in C['bota']], [tuple(dict.fromkeys(f)) for f in C['botaF'].tolist() if g*C['bota'][f, 0].sum() > 0]) for g in (-1, 1)]
def radio(t, c, d, alto):
    h = t.ray_cast(V3(c)+V3(d)*alto, -V3(d), alto)[0]; return np.nan if h is None else float((np.array(h)-c)@np.array(d))
def redondo(r, k): r = np.interp(np.arange(len(r)), np.flatnonzero(np.isfinite(r)), r[np.isfinite(r)], period=len(r)); r = np.maximum(r, (np.roll(r, 1)+np.roll(r, -1))/2); return [r := (np.roll(r, 1)+2*r+np.roll(r, -1))/4 for _ in range(k)][-1]
ZE = todo.ray_cast(V3((0, -.03, .30)), V3((0, 0, 1)))[0].z-.012; ZH = .180; ZB = ZH-LARGO; nr = 1+2*round((ZE-ZB)/.0196); zs = np.linspace(ZB, ZE, nr); th = 2*np.pi*np.arange(N)/N; X = []; add = lambda p: (X.append(np.array(p, float)), len(X)-1)[1]; LEG = np.zeros((2, nr, N), int); HEM = np.zeros((2, N, 3))
for l, g in enumerate((-1, 1)):
    q = 'ID'[l]; pc = np.array([J['pie'+q][:2]+(g*.004, -.004), J['pie'+q][:2]+(g*.004, -.004), J['pierna'+q][:2], J['muslo'+q][:2]]); c = np.stack([np.interp(zs, [.10, .18, J['pierna'+q][2], J['muslo'+q][2]], pc[:, k]) for k in (0, 1)], 1); ZZ = zs[:, None]+.046*(1+np.cos(th))/2*ss(.36, ZE, zs)[:, None]; RR = np.zeros((nr, N))
    for i in range(nr):
        r = np.array([max([x for x in (radio(una[l], np.array((*c[i], ZZ[i, j])), (g*np.cos(t), np.sin(t), 0), .11), radio(bota[l], np.array((*c[i], ZZ[i, j])), (g*np.cos(t), np.sin(t), 0), .11) if False else np.nan) if np.isfinite(x)], default=np.nan) for j, t in enumerate(th)]); RR[i] = redondo(r, 3)
    for _ in range(8): RR[1:-1] = np.maximum(RR[1:-1], (RR[:-2]+2*RR[1:-1]+RR[2:])/4)
    RR += np.interp(zs, [ZB, ZB+.012, ZB+.050, J['pierna'+q][2], ZE], [.0035, .0045, .0170, .0125, .0085])[:, None]          # a cuff that holds the ankle, and room above it
    LEG[l] = [[add((*(c[i]+RR[i, j]*np.array([g*np.cos(t), np.sin(t)])), ZZ[i, j])) for j, t in enumerate(th)] for i in range(nr)]; rh = redondo(np.array([radio(una[l], np.array((*c[0], ZH)), (g*np.cos(t), np.sin(t), 0), .11) for t in th]), 2)+.0035; HEM[l] = [(*(c[0]+rh[j]*np.array([g*np.cos(t), np.sin(t)])), ZH) for j, t in enumerate(th)]; print('ankle', rh.min().round(4), rh.max().round(4))
a, b = N//2-K//2, N//2+K//2; fr, tr = (np.mean([X[LEG[l, -1, j]] for l in (0, 1)], 0) for j in (a, b)); COS = [add((0, fr[1]*(1-t)+tr[1]*t, ZE+.022*(2*t-1)**2)) for t in np.linspace(0, 1, K+1)]; fuera = [*range(a, -1, -1), *range(N-1, b-1, -1)]; MED = np.array([[add((np.array(X[COS[k]])+X[LEG[l, -1, a+k]])/2) for k in range(K+1)] for l in (0, 1)])
ANI = [[COS[0], MED[1, 0], *[LEG[1, -1, j] for j in fuera], MED[1, -1], COS[-1], MED[0, -1], *[LEG[0, -1, j] for j in fuera[::-1]], MED[0, 0]]]; M = len(ANI[0]); base = np.array([X[i] for i in ANI[0]]); cy, ZC = -.030, .603; nt = 12; f0 = np.unwrap(np.arctan2(base[:, 0], base[:, 1]-cy)); f1 = np.linspace(0, 2*np.pi, M, endpoint=False)+f0[0]
for i in range(1, nt+1):
    t = i/nt; an = f0*(1-ss(0, 1, t))+f1*ss(0, 1, t); z = base[:, 2]*(1-t)+ZC*t; d = np.c_[np.sin(an), np.cos(an), 0*an]; r = redondo(np.array([radio(todo, np.array((0, cy, z[j])), d[j], .2) for j in range(M)]), 2)+.0085*(1-t)+.0040*t; ANI.append([add((d[j, 0]*r[j], cy+d[j, 1]*r[j], z[j])) for j in range(M)])
ANI = np.array(ANI); X = np.array(X); Q = []
for l in (0, 1): Q += [(LEG[l, i, j], LEG[l, i, (j+1) % N], LEG[l, i+1, (j+1) % N], LEG[l, i+1, j])[::1 if l else -1] for i in range(nr-1) for j in range(N)]; Q += [(u[k], u[k+1], v[k+1], v[k])[::1 if l else -1] for u, v in ((LEG[l, -1, a:b+1], MED[l]), (MED[l], COS)) for k in range(K)]
Q += [(ANI[i, j], ANI[i, (j+1) % M], ANI[i+1, (j+1) % M], ANI[i+1, j])[::-1] for i in range(nt) for j in range(M)]; Q = np.array(Q)
E, cu = np.unique(np.sort(np.concatenate([Q[:, [i, (i+1) % 4]] for i in range(4)]), 1), axis=0, return_counts=True); gr = np.bincount(E.ravel(), minlength=len(X))[:, None]; fijo = np.zeros(len(X), bool); fijo[LEG[:, 0]] = True; fijo[ANI[-1]] = True
for v in range(40):                                                                              # even the squares; never closer to her than 5 mm
    S = np.zeros_like(X); np.add.at(S, E[:, 0], X[E[:, 1]]); np.add.at(S, E[:, 1], X[E[:, 0]]); Y = X+(S/gr-X)*.5; Y[fijo] = X[fijo]
    for i, p in enumerate(Y):
        if fijo[i]: continue
        h, n, _, d = todo.find_nearest(V3(p), .03)
        if h is not None: e = (V3(p)-h).dot(n); (e < .005) and Y.__setitem__(i, np.array(h)+np.array(n)*.005)
    X = Y; X[COS, 0] = 0
# mirrored: what differs from one side to the other are the folds, and those come later
par = np.arange(len(X)); par[LEG[0]], par[LEG[1]] = LEG[1], LEG[0]; par[ANI[1:]] = ANI[1:][:, (-np.arange(M)) % M]; par[COS] = COS; par[MED[0]], par[MED[1]] = MED[1], MED[0]; X = (X+X[par]*[-1, 1, 1])/2; HEM = (HEM+HEM[::-1]*[-1, 1, 1])/2
b_ = {}; bi = lambda a: b_.setdefault(int(a), len(b_)); L2, A2, C2 = LEG[:, ::2, ::2], ANI[::2, ::2], np.array(COS)[::2]; n2, m2, k2 = L2.shape[2], A2.shape[1], K//2; a2 = a//2
Q2 = [[bi(v) for v in f] for l in (0, 1) for f in [(L2[l, i, j], L2[l, i, (j+1) % n2], L2[l, i+1, (j+1) % n2], L2[l, i+1, j]) for i in range(L2.shape[1]-1) for j in range(n2)]+[(L2[l, -1, a2+k], L2[l, -1, a2+k+1], C2[k+1], C2[k]) for k in range(k2)]]+[[bi(v) for v in (A2[i, j], A2[i, (j+1) % m2], A2[i+1, (j+1) % m2], A2[i+1, j])] for i in range(len(A2)-1) for j in range(m2)]; XB = X[list(b_)]; print('BASE', len(XB), 'points', len(Q2), 'squares; the game wears it divided once, the cloth falls divided twice')
dirs = {}; [dirs.__setitem__((f[i], f[(i+1) % 4]), dirs.get((f[i], f[(i+1) % 4]), 0)+1) for f in Q.tolist() for i in range(4)]; L = np.linalg.norm(X[Q]-X[np.roll(Q, -1, 1)], axis=2); asp = np.maximum(L[:, 0]+L[:, 2], L[:, 1]+L[:, 3])/np.minimum(L[:, 0]+L[:, 2], L[:, 1]+L[:, 3]); pol = np.bincount(E.ravel()); bor = np.zeros(len(X), bool); bor[E[cu == 1]] = True
print('CUT', len(X), 'points', len(Q), 'squares, 0 triangles | repeated points', len(X)-len(np.unique(X.round(5), axis=0)), '| edges with three faces', int((cu > 2).sum()), '| faces turned round', sum(v > 1 for v in dirs.values()), '| long over 3', int((asp > 3).sum()), '| worst', round(float(asp.max()), 1), '| special joints', int(((pol != 4) & ~bor).sum()), '| side mm', np.percentile(L*1000, [1, 50, 99]).round(1))
np.savez(D+'/prenda.npz', X=X, F=Q, pierna=LEG, torso=ANI, costura=COS, medio=MED, N=N, hem=HEM); np.savez(D+'/base.npz', X=XB, F=np.array(Q2))
