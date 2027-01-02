"""From the simulated cloth to what the game can play back, for one garment: how much each point follows each bone (least squares with shares that cannot be negative, four bones at most), and the folds that the bones cannot give, shared out among the angles the game already asks for. The two are fitted over every frame at once, so hip and knee bent together are right too.
python aprende.py <folder> <pantalon|campera>      reads ropa.npz and poses-<garment>.npz; writes ropa-nueva.npz and nueva-pose_<garment>.npz"""
import sys, os, numpy as np; from scipy.optimize import nnls; from poses import *
D, PR = sys.argv[1:3]; N = Nina(D); H = N.H; f_ = D+'/ropa-nueva.npz' if os.path.exists(D+'/ropa-nueva.npz') else D+'/ropa.npz'; R = dict(np.load(f_)); R0 = prenda(D, PR, H); X0, F = R0[PR+'|r'], R0[PR+'|f']; W0 = R0[PR+'|w']
Q = list(cuadros(N, PR)); PM = np.load(f'{D}/poses-{PR}.npz'); E = np.array(sorted({tuple(sorted((f[i], f[i-1]))) for f in F for i in range(4)})); gra = np.bincount(E.ravel(), minlength=len(X0))
def suave(X, n, k=.5, peso=None):
    for _ in range(n): s = np.zeros_like(X); np.add.at(s, E[:, 0], X[E[:, 1]]); np.add.at(s, E[:, 1], X[E[:, 0]]); Y = (1-k)*X+k*s/gra.reshape(-1, *[1]*(X.ndim-1)); X = Y if peso is None else X+(Y-X)*peso
    return X
quieta = PM['quieta']; GA = [G for _, _, G in Q]; YA = np.stack([PM[n][i] for n, i, _ in Q])
CO = np.ones((len(GA), len(X0)))
# 1. the bones
MV = [h for h in H if W0[:, H.index(h)].max() > .02]; A = np.stack([[np.einsum('ij,vj->vi', G[h][0], quieta)+G[h][1] for h in MV] for G in GA])      # frame, bone, point
lado = np.sign(X0[:, 0])*(np.abs(X0[:, 0]) > .022); B0 = W0[:, [H.index(h) for h in MV]]; W = np.zeros_like(B0)
for v in range(len(X0)):
    k = [j for j, h in enumerate(MV) if not (h[-1] in 'ID' and h not in ('cadera',) and lado[v] and (h[-1] == 'D') != (lado[v] > 0))]
    def res(k): a = (A[:, k, v]*CO[:, v, None, None]).transpose(0, 2, 1).reshape(-1, len(k)); g = .35; return nnls(np.r_[a, np.full((1, len(k)), 30.), np.eye(len(k))*g], np.r_[(YA[:, v]*CO[:, v, None]).ravel(), 30., B0[v, k]*g])[0]
    w = res(k); q = [k[i] for i in np.argsort(-w)[:4]]; w = res(q); W[v, q] = w/w.sum()
fijo = ss(.186, .245, X0[:, 2])*(1-ss(.565, .59, X0[:, 2])) if PR == 'pantalon' else (1-ss(.80, .92, R0['campera|l']))*ss(.592, .625, X0[:, 2])          # cuffs, boots and waist keep the shares they had
if PR == 'campera': W = B0.copy()                                              # the builder ties the jacket to the straps with its own shares: they stay, only the folds are new
W = suave(W, 4); W = B0+(W-B0)*ss(0, .5, fijo)[:, None]; 
if PR == 'pantalon': k_ = N.J['piernaD']; PAD = ss(.062, .044, np.abs(X0[:, 2]-k_[2]+.012))*ss(-.004, .010, X0[:, 1]-k_[1]); W = suave(W, 34, peso=PAD[:, None])          # under the knee pad there are two cloths sewn together: no small folds
WN = np.zeros_like(W0); WN[:, [H.index(h) for h in MV]] = W; WN = cuatro(WN)
# 2. the folds
def sin_huesos(W): return np.stack([np.einsum('vji,vj->vi', r, Y-t) for (r, t), Y in ((rigido(W, G, H, N.P), Y) for G, Y in zip(GA, YA))])-quieta
def pide(G): return [N.pide_pierna(G, 'I'), N.pide_pierna(G, 'D')] if PR == 'pantalon' else [N.pide_brazo(G, 'I', -1), N.pide_brazo(G, 'D', 1)]
Z = np.array([pide(G) for G in GA]); DO = ('rodilla', 'cadera') if PR == 'pantalon' else ('arriba', 'delante', 'codo'); Y = sin_huesos(WN); L0 = np.linalg.norm(sin_huesos(W0), axis=2)*1000; L1 = np.linalg.norm(Y, axis=2)*1000; S = np.zeros((len(DO), len(X0), 3))
for v in range(len(X0)): a = Z[:, int(X0[v, 0] >= 0)]; w = CO[:, v, None]; S[:, v] = np.linalg.solve((a*w).T@a+.5*np.eye(len(DO)), (a*w).T@Y[:, v])
S = np.array([suave(s, 2) for s in S])*fijo[None, :, None]
if PR == 'pantalon': S = np.array([suave(s, 34, peso=PAD[:, None]) for s in S])
q = np.einsum('fk,kvi->fvi', Z[:, 1], S); q[:, X0[:, 0] < 0] = np.einsum('fk,kvi->fvi', Z[:, 0], S)[:, X0[:, 0] < 0]; L2 = np.linalg.norm(Y-q, axis=2)*1000; z = fijo > .9
for n, l in (('shares it had', L0), ('shares learned', L1), ('and folds', L2)): print('FIT', PR, f'{n:15s}', 'mm from the cloth: middle', np.median(l[:, z]).round(1), '95 %', np.percentile(l[:, z], 95).round(1), 'worst', l[:, z].max().round(1))
# 3. played back, a knee bent all the way still went 7 mm into itself, and the calf has to keep its roundness: each fold is corrected looking at what the game will draw (the builder fades the folds near the cuffs and evens them twice)
z = X0[:, 2]; VE = (ss(.186, .245, z)*(1-ss(.565, .59, z)) if PR == 'pantalon' else (1-ss(.80, .92, R0['campera|l']))*ss(.592, .625, z))[None, :, None]; argv = sys.argv; t_ = {'__name__': 'tela'}; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tela.py'), encoding='utf8').read(), t_); iz = X0[:, 0] < 0; PRU = [dict(rodillaI=a, rodillaD=a, caderaI=b, caderaD=b) for a, b in ((60, 0), (80, 20), (100, 0), (100, 50), (100, 85), (85, 60))] if PR == 'pantalon' else [dict(codo=90), dict(codo=100), dict(codo=60), dict(delante=.6, codo=80), dict(arriba=.5, codo=70)]; eje_ = 0 if PR == 'pantalon' else 2; S_ = S.copy(); pg = [(lambda G: (G, rigido(WN, G, H, N.P), np.where(iz[:, None], *[z_[None] for z_ in pide(G)]), t_['planos'](G)))(N.pierna(**a) if PR == 'pantalon' else N.brazo(1, **a)) for a in PRU]
def dibuja(S, r, t, zz): D_ = np.array([suave(s, 2) for s in S*VE]); return np.einsum('vij,vj->vi', r, X0+np.einsum('vk,kvi->vi', zz, D_))+t
TOL = .0055 if PR == 'pantalon' else .0030                                                                    # metres; deep in the crease this is not seen, and pushing to zero left her calf thin
for it in range(60):
    mas = np.zeros_like(X0); cu = np.zeros(len(X0))
    for G, (r, t), zz, Pl in pg:
        X = dibuja(S, r, t, zz)
        for K, nn, ab, m1, m2, f, d0 in Pl:
            s = (X-K)@nn; den = (X-K)@ab > .003
            for m, sg in ((m1, 1), (m2, -1)): q = m & den & (s*sg < -TOL); mas[q] += np.einsum('vji,j->vi', r[q], nn*sg)*((-TOL+.0005-s[q]*sg)/np.maximum(zz[q, eje_], .35))[:, None]; cu[q] += 1
    if not cu.any(): break
    S[eje_] += suave(mas/np.maximum(cu, 1)[:, None], 4)*fijo[:, None]*.7
print('CREASE rounds', it+1, 'points still to push', int(cu.sum()), '| added mm', round(float(np.linalg.norm(S-S_, axis=2).max()*1000), 1))
OUT = {}; n0 = normales(X0, F)
for i, n in enumerate(DO): G = {'rodilla': N.pierna(rodillaI=100, rodillaD=100), 'cadera': N.pierna(caderaI=80, caderaD=80), 'arriba': N.brazo(1, arriba=1), 'delante': N.brazo(1, delante=1), 'codo': N.brazo(1, codo=95)}[n]; r, t = rigido(WN, G, H, N.P); X = np.einsum('vij,vj->vi', r, X0+S[i])+t; OUT[n+'|d'] = S[i]; OUT[n+'|n'] = np.einsum('vji,vj->vi', r, normales(X, F))-n0
np.savez(f'{D}/nueva-pose_{PR}.npz', base=X0, **OUT); 
if PR == 'pantalon': R[PR+'|w'] = WN[:, :R[PR+'|w'].shape[1]]
np.savez(D+'/ropa-nueva.npz', **R); print('FOLDS mm', {n: np.percentile(np.linalg.norm(S[i], axis=1)*1000, [50, 95, 100]).round(1).tolist() for i, n in enumerate(DO)})
